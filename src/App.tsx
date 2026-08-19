import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  initAuth,
  googleSignIn,
  logout,
  getAccessToken,
} from './lib/firebase';
import {
  DEFAULT_SHEET_ID,
  DEFAULT_FOLDER_ID,
  uploadPhotoToDrive,
  appendInspectionToSheet,
  DriveUploadResult,
} from './lib/googleApi';
import { UserProfile, InspectionFormData } from './types';
import { Header } from './components/Header';
import { InspectionForm } from './components/InspectionForm';
import { CameraCaptureModal } from './components/CameraCaptureModal';
import { ConfirmSubmitModal } from './components/ConfirmSubmitModal';
import { SubmissionProgressModal, SubmissionStep } from './components/SubmissionProgressModal';
import { DriveFolderSelectorModal } from './components/DriveFolderSelectorModal';
import { HistoryViewer } from './components/HistoryViewer';
import {
  Zap,
  CheckCircle2,
  FileSpreadsheet,
  Folder,
  ShieldCheck,
  MapPin,
  Camera,
  LogIn,
  AlertCircle,
} from 'lucide-react';

export default function App() {
  // Authentication states
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // App Navigation
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');

  // Sheet & Folder IDs
  const [sheetId, setSheetId] = useState<string>(DEFAULT_SHEET_ID);
  const [folderId, setFolderId] = useState<string>(DEFAULT_FOLDER_ID);
  const [folderName, setFolderName] = useState<string>('โฟลเดอร์หลักการตรวจสอบ (Default Inspection Folder)');
  const [isFolderModalOpen, setIsFolderModalOpen] = useState<boolean>(false);

  // Modals & Camera
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [capturedPhotoBlob, setCapturedPhotoBlob] = useState<Blob | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);

  // Submission Flow
  const [pendingFormData, setPendingFormData] = useState<InspectionFormData | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false);
  const [isProgressOpen, setIsProgressOpen] = useState<boolean>(false);
  const [submissionStep, setSubmissionStep] = useState<SubmissionStep>('idle');
  const [submissionError, setSubmissionError] = useState<string | undefined>(undefined);
  const [driveResult, setDriveResult] = useState<DriveUploadResult | null>(null);

  // Form Reset Trigger
  const [formKey, setFormKey] = useState<number>(1);
  const [defaultSelectedTransformer, setDefaultSelectedTransformer] = useState<string>('');

  // Init Auth Listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser: User, token: string) => {
        setUser({
          uid: authUser.uid,
          displayName: authUser.displayName,
          email: authUser.email,
          photoURL: authUser.photoURL,
        });
        setAccessToken(token);
      },
      () => {
        // User logged out or needs fresh token
        setUser(null);
        setAccessToken(null);
      }
    );

    return () => unsubscribe();
  }, []);

  // Handle Google Login
  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser({
          uid: result.user.uid,
          displayName: result.user.displayName,
          email: result.user.email,
          photoURL: result.user.photoURL,
        });
        setAccessToken(result.accessToken);
      }
    } catch (err: any) {
      console.error('Sign-in failed:', err);
      setAuthError(err.message || 'การเข้าสู่ระบบ Google ล้มเหลว กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
  };

  // Photo capture from live camera
  const handlePhotoCaptured = (blob: Blob, dataUrl: string) => {
    setCapturedPhotoBlob(blob);
    setCapturedPhotoUrl(dataUrl);
  };

  // Trigger Confirmation Modal from Form
  const handleFormSubmitRequest = (formData: InspectionFormData) => {
    if (!user || !accessToken) {
      handleLogin();
      return;
    }
    setPendingFormData(formData);
    setIsConfirmOpen(true);
  };

  // Execute Submission to Drive & Sheets
  const handleExecuteSubmission = async () => {
    if (!pendingFormData || !accessToken) {
      setIsConfirmOpen(false);
      return;
    }

    setIsConfirmOpen(false);
    setIsProgressOpen(true);
    setSubmissionStep('uploading_drive');
    setSubmissionError(undefined);
    setDriveResult(null);

    try {
      let uploadedDriveFile: DriveUploadResult | null = null;

      // 1. Upload Photo to Google Drive (if photo attached)
      if (pendingFormData.photoBlob) {
        setSubmissionStep('uploading_drive');
        const fileName =
          pendingFormData.photoFileName ||
          `TRANS_${pendingFormData.transformerId}_${Date.now()}.jpg`;

        uploadedDriveFile = await uploadPhotoToDrive(
          pendingFormData.photoBlob,
          fileName,
          folderId,
          accessToken
        );
        setDriveResult(uploadedDriveFile);
      }

      // 2. Append row to Google Sheets
      setSubmissionStep('saving_sheet');

      // Status text
      const statusThaiMap: { [key: string]: string } = {
        normal: '🟢 ปกติ (Normal)',
        warning: '🟡 เฝ้าระวัง (Warning)',
        critical: '🔴 ชำรุดเร่งด่วน (Critical)',
      };
      const statusLabel = statusThaiMap[pendingFormData.status] || pendingFormData.status;

      // Compile detailed notes
      const checklistSummary = [
        `ระดับน้ำมัน: ${pendingFormData.checklist.oilLevel}`,
        `อุณหภูมิ: ${pendingFormData.checklist.temperature}°C`,
        `บุชชิ่ง: ${pendingFormData.checklist.bushingCondition}`,
        `ตัวถัง: ${pendingFormData.checklist.bodyCondition}`,
        `เสียง/กลิ่น: ${pendingFormData.checklist.soundOdor}`,
        `สายดิน: ${pendingFormData.checklist.grounding}`,
        pendingFormData.checklist.additionalNotes
          ? `หมายเหตุ: ${pendingFormData.checklist.additionalNotes}`
          : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const coordinatesText =
        pendingFormData.latitude && pendingFormData.longitude
          ? `${pendingFormData.latitude}, ${pendingFormData.longitude}`
          : '-';

      const mapsLink =
        pendingFormData.latitude && pendingFormData.longitude
          ? `https://www.google.com/maps?q=${pendingFormData.latitude},${pendingFormData.longitude}`
          : '';

      const rowValues = [
        pendingFormData.inspectionDateTime, // วัน-เวลา
        pendingFormData.transformerId, // หมายเลขหม้อแปลง
        statusLabel, // ผลการตรวจสอบ
        checklistSummary, // รายละเอียด
        coordinatesText, // พิกัดตำแหน่ง
        mapsLink, // ลิงก์แผนที่
        uploadedDriveFile?.webViewLink || '-', // ลิงก์รูป Drive
        uploadedDriveFile?.id || '-', // รหัสไฟล์ Drive
        user?.email || 'Field Inspector', // ผู้บันทึก
      ];

      await appendInspectionToSheet(sheetId, rowValues, accessToken);

      // Complete
      setSubmissionStep('success');
    } catch (err: any) {
      console.error('Submission failed:', err);
      setSubmissionStep('error');
      setSubmissionError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
  };

  // Reset form for next entry
  const handleResetForNextInspection = () => {
    setIsProgressOpen(false);
    setPendingFormData(null);
    setCapturedPhotoBlob(null);
    setCapturedPhotoUrl(null);
    setFormKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Header */}
      <Header
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
        isLoggingIn={isLoggingIn}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sheetId={sheetId}
        folderId={folderId}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Auth Required Banner if not logged in */}
        {!user && (
          <div className="mb-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-xl border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start space-x-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base sm:text-lg">
                  เข้าสู่ระบบเพื่อบันทึกข้อมูลไปยัง Google Sheets & Drive
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-300">
                ระบบต้องใช้สิทธิ์การเข้าถึง Google Workspace เพื่อบันทึกข้อมูลและอัปโหลดรูปถ่ายหน้างานลงโฟลเดอร์ที่กำหนด
              </p>
            </div>

            <button
              id="btn-banner-login-google"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm shadow-lg shadow-amber-500/20 transition flex items-center space-x-2 flex-shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{isLoggingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
            </button>
          </div>
        )}

        {authError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {/* Content based on Active Tab */}
        {activeTab === 'form' ? (
          <InspectionForm
            key={formKey}
            onSubmitRequest={handleFormSubmitRequest}
            onOpenLiveCamera={() => setIsCameraOpen(true)}
            externalPhotoBlob={capturedPhotoBlob}
            externalPhotoUrl={capturedPhotoUrl}
            onClearPhoto={() => {
              setCapturedPhotoBlob(null);
              setCapturedPhotoUrl(null);
            }}
            defaultTransformerId={defaultSelectedTransformer}
            folderId={folderId}
            folderName={folderName}
            onOpenFolderModal={() => setIsFolderModalOpen(true)}
          />
        ) : (
          <HistoryViewer
            sheetId={sheetId}
            token={accessToken}
            onSelectTransformerForForm={(id) => {
              setDefaultSelectedTransformer(id);
              setActiveTab('form');
            }}
          />
        )}
      </main>

      {/* Google Drive Destination Folder Selector Modal */}
      <DriveFolderSelectorModal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        currentFolderId={folderId}
        onSelectFolder={(newId, newName) => {
          setFolderId(newId);
          if (newName) setFolderName(newName);
        }}
        token={accessToken}
        onRequireAuth={handleLogin}
      />

      {/* Live Camera Modal */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handlePhotoCaptured}
      />

      {/* Confirmation Dialog before Mutation */}
      {pendingFormData && (
        <ConfirmSubmitModal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          onConfirm={handleExecuteSubmission}
          data={pendingFormData}
          sheetId={sheetId}
          folderId={folderId}
        />
      )}

      {/* Submission Progress & Status Tracker */}
      <SubmissionProgressModal
        isOpen={isProgressOpen}
        step={submissionStep}
        errorMessage={submissionError}
        driveResult={driveResult}
        sheetId={sheetId}
        onClose={() => setIsProgressOpen(false)}
        onResetForm={handleResetForNextInspection}
        onReLogin={handleLogin}
      />
    </div>
  );
}
