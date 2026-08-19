import { SheetInspectionRow } from '../types';

export const DEFAULT_SHEET_ID = '1bKlPMV-3ARPnuigEiafLtLrq5eE_BWSgQEnlu7Ibg14';
export const DEFAULT_FOLDER_ID = '1WSmBzA4COgfmalixvNsAA1XlLmmN67Jl';

export interface DriveUploadResult {
  id: string;
  name: string;
  webViewLink: string;
  webContentLink?: string;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

/**
 * Extract clean folder ID from direct ID or full Google Drive URL
 */
export function parseDriveFolderId(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  // Match https://drive.google.com/drive/folders/FOLDER_ID or /u/1/folders/FOLDER_ID
  const urlMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  // Match ?id=FOLDER_ID
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && idParamMatch[1]) {
    return idParamMatch[1];
  }
  // If user pasted bare ID
  return trimmed;
}

/**
 * Fetch folders in user's Google Drive
 */
export async function fetchUserDriveFolders(token: string): Promise<DriveFolderItem[]> {
  try {
    const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.folder' and trashed = false");
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,webViewLink)&pageSize=50&orderBy=folder,name`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return data.files || [];
  } catch (err) {
    console.warn('Could not fetch drive folders:', err);
    return [];
  }
}

/**
 * Fetch specific folder metadata
 */
export async function fetchDriveFolderDetails(
  folderId: string,
  token: string
): Promise<{ id: string; name: string; webViewLink: string } | null> {
  try {
    const cleanId = parseDriveFolderId(folderId);
    if (!cleanId) return null;
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${cleanId}?fields=id,name,webViewLink,mimeType`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return {
      id: data.id,
      name: data.name || cleanId,
      webViewLink: data.webViewLink || `https://drive.google.com/drive/folders/${data.id}`,
    };
  } catch {
    return null;
  }
}

/**
 * Create a new folder in Google Drive
 */
export async function createDriveFolder(
  folderName: string,
  token: string,
  parentFolderId?: string
): Promise<DriveFolderItem> {
  const metadata: Record<string, any> = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };

  if (parentFolderId && parentFolderId.trim()) {
    metadata.parents = [parentFolderId.trim()];
  }

  const response = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `ไม่สามารถสร้างโฟลเดอร์ใน Google Drive ได้ (${response.status})`
    );
  }

  return await response.json();
}

/**
 * Upload image to specified Google Drive folder using Google Drive v3 Resumable Upload
 * with graceful fallback to multipart upload and root folder if specific folder is inaccessible.
 */
export async function uploadPhotoToDrive(
  fileBlob: Blob,
  fileName: string,
  folderId: string,
  token: string
): Promise<DriveUploadResult> {
  const mimeType = fileBlob.type || 'image/jpeg';
  const description = `รูปภาพการตรวจสอบหม้อแปลงไฟฟ้า บันทึกเมื่อ ${new Date().toLocaleString('th-TH')}`;

  // Helper to attempt resumable upload with or without parent folder
  const attemptResumableUpload = async (targetFolderId?: string): Promise<DriveUploadResult | null> => {
    try {
      const metadata: Record<string, any> = {
        name: fileName,
        mimeType: mimeType,
        description: description,
      };

      if (targetFolderId && targetFolderId.trim()) {
        metadata.parents = [targetFolderId.trim()];
      }

      // Step 1: Initiate Resumable Session
      const initResponse = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink,webContentLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': mimeType,
          },
          body: JSON.stringify(metadata),
        }
      );

      if (!initResponse.ok) {
        // If 404 or 403 on folder, targetFolderId may not be writable
        return null;
      }

      const sessionUri = initResponse.headers.get('Location');
      if (!sessionUri) {
        return null;
      }

      // Step 2: Upload Binary Data to Session URI
      const uploadResponse = await fetch(sessionUri, {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
        },
        body: fileBlob,
      });

      if (!uploadResponse.ok) {
        return null;
      }

      const result = await uploadResponse.json();

      // Optional: Set reader permissions so anyone with the link can view
      try {
        await fetch(
          `https://www.googleapis.com/drive/v3/files/${result.id}/permissions`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              role: 'reader',
              type: 'anyone',
            }),
          }
        );
      } catch (permErr) {
        console.warn('Could not set public permission on Drive file:', permErr);
      }

      const directLink =
        result.webViewLink ||
        `https://drive.google.com/file/d/${result.id}/view?usp=drivesdk`;

      return {
        id: result.id,
        name: result.name,
        webViewLink: directLink,
        webContentLink: result.webContentLink,
      };
    } catch (e) {
      console.warn('Resumable upload attempt failed:', e);
      return null;
    }
  };

  // Helper to attempt multipart upload as secondary fallback
  const attemptMultipartUpload = async (targetFolderId?: string): Promise<DriveUploadResult> => {
    const boundary = '-------' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    const metadata: Record<string, any> = {
      name: fileName,
      mimeType: mimeType,
      description: description,
    };

    if (targetFolderId && targetFolderId.trim()) {
      metadata.parents = [targetFolderId.trim()];
    }

    const metadataPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
      metadata
    )}\r\n`;
    const mediaHeader = `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody = new Blob(
      [metadataPart, mediaHeader, fileBlob, closeDelimiter],
      { type: `multipart/related; boundary=${boundary}` }
    );

    const response = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartRequestBody,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message =
        errorData.error?.message ||
        `เกิดข้อผิดพลาดในการอัปโหลดไฟล์ไปยัง Google Drive (${response.status})`;
      throw new Error(message);
    }

    const result = await response.json();
    const directLink =
      result.webViewLink ||
      `https://drive.google.com/file/d/${result.id}/view?usp=drivesdk`;

    return {
      id: result.id,
      name: result.name,
      webViewLink: directLink,
      webContentLink: result.webContentLink,
    };
  };

  // 1. Try Resumable Upload with user specified folderId
  let uploadResult = await attemptResumableUpload(folderId);
  if (uploadResult) return uploadResult;

  // 2. If folderId failed (e.g. 404/403 permission), try Resumable Upload without folderId (into root)
  if (folderId) {
    uploadResult = await attemptResumableUpload(undefined);
    if (uploadResult) return uploadResult;
  }

  // 3. Fallback to Multipart Upload with folderId
  try {
    return await attemptMultipartUpload(folderId);
  } catch (err: any) {
    // 4. Fallback to Multipart Upload without folderId
    if (folderId) {
      return await attemptMultipartUpload(undefined);
    }
    throw err;
  }
}

/**
 * Fetch spreadsheet metadata to get the active sheet name
 */
export async function getFirstSheetTitle(sheetId: string, token: string): Promise<string> {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `ไม่สามารถเข้าถึง Google Sheets ได้ (${response.status})`
    );
  }

  const data = await response.json();
  const sheets = data.sheets || [];
  if (sheets.length > 0 && sheets[0].properties?.title) {
    return sheets[0].properties.title;
  }
  return 'Sheet1';
}

/**
 * Ensure headers exist in the sheet
 */
export async function ensureSheetHeaders(
  sheetId: string,
  sheetTitle: string,
  token: string
): Promise<void> {
  try {
    const checkRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(
        sheetTitle
      )}!A1:I1`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (checkRes.ok) {
      const data = await checkRes.json();
      if (data.values && data.values.length > 0 && data.values[0].length > 0) {
        return; // Headers already present
      }
    }

    // Write default headers
    const headers = [
      'วัน-เวลาที่ตรวจ',
      'หมายเลขหม้อแปลง',
      'ผลการตรวจสอบ',
      'รายละเอียด / ข้อสังเกต',
      'พิกัดตำแหน่ง (ละติจูด, ลองจิจูด)',
      'ลิงก์แผนที่ Google Maps',
      'ลิงก์รูปถ่ายหน้างาน (Google Drive)',
      'รหัสไฟล์รูปภาพ (Drive ID)',
      'ผู้บันทึกข้อมูล (Email)',
    ];

    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(
        sheetTitle
      )}!A1:I1?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range: `${sheetTitle}!A1:I1`,
          majorDimension: 'ROWS',
          values: [headers],
        }),
      }
    );
  } catch (err) {
    console.warn('Could not check or initialize headers, continuing:', err);
  }
}

/**
 * Append inspection report row to Google Sheet
 */
export async function appendInspectionToSheet(
  sheetId: string,
  rowValues: string[],
  token: string
): Promise<{ updatedRange: string }> {
  const sheetTitle = await getFirstSheetTitle(sheetId, token);
  await ensureSheetHeaders(sheetId, sheetTitle, token);

  const range = `${sheetTitle}!A:I`;
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(
      range
    )}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [rowValues],
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `ไม่สามารถบันทึกข้อมูลลง Google Sheet ได้ (${response.status})`
    );
  }

  const result = await response.json();
  return { updatedRange: result.updates?.updatedRange || '' };
}

/**
 * Read historical inspection entries from Google Sheet
 */
export async function fetchInspectionHistory(
  sheetId: string,
  token: string
): Promise<SheetInspectionRow[]> {
  const sheetTitle = await getFirstSheetTitle(sheetId, token);
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(
      sheetTitle
    )}!A1:I500`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `ไม่สามารถดึงข้อมูลจาก Google Sheet ได้ (${response.status})`
    );
  }

  const data = await response.json();
  const rows: string[][] = data.values || [];

  if (rows.length <= 1) {
    return [];
  }

  // Row 0 is usually header, slice from 1
  const records: SheetInspectionRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || !row[1]) continue; // Skip empty rows

    records.push({
      rowNumber: i + 1,
      dateTime: row[0] || '-',
      transformerId: row[1] || '-',
      status: row[2] || 'ปกติ',
      details: row[3] || '-',
      coordinates: row[4] || '-',
      mapsUrl: row[5] || '',
      driveFileUrl: row[6] || '',
      driveFileId: row[7] || '',
      inspectorEmail: row[8] || '-',
    });
  }

  // Return latest first
  return records.reverse();
}
