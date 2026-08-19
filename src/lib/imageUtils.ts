/**
 * Helper utilities for client-side image optimization before upload
 */
export async function compressImage(
  file: File | Blob,
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.85
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) {
        // Fallback to original blob
        resolve({ blob: file, dataUrl: '' });
        return;
      }

      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        try {
          let width = img.width || 800;
          let height = img.height || 600;

          if (width > maxWidth || height > maxHeight) {
            if (width / height > maxWidth / maxHeight) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = Math.round((height * maxWidth) / width);
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            // Fallback
            resolve({ blob: file, dataUrl });
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve({ blob: file, dataUrl });
                return;
              }
              const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
              resolve({ blob, dataUrl: compressedDataUrl });
            },
            'image/jpeg',
            quality
          );
        } catch (e) {
          console.warn('Canvas compression fallback to original file:', e);
          resolve({ blob: file, dataUrl });
        }
      };

      img.onerror = () => {
        // Fallback to original
        resolve({ blob: file, dataUrl });
      };
    };

    reader.onerror = () => {
      resolve({ blob: file, dataUrl: '' });
    };
  });
}

/**
 * Generate a high quality realistic sample transformer inspection image canvas
 * for instant testing when user has no camera/photo available
 */
export function generateSampleTransformerPhoto(transformerId = 'TX-4402'): { blob: Blob; dataUrl: string } {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Sky / Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 960);
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(0.4, '#334155');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1280, 960);

    // Concrete pad
    ctx.fillStyle = '#475569';
    ctx.fillRect(140, 720, 1000, 200);

    // Transformer Main Body (Dark Teal / Industrial Gray)
    const bodyGrad = ctx.createLinearGradient(300, 300, 980, 720);
    bodyGrad.addColorStop(0, '#3b4252');
    bodyGrad.addColorStop(0.5, '#2e3440');
    bodyGrad.addColorStop(1, '#1e222a');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(320, 320, 640, 420);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(320, 320, 640, 420);

    // Cooling fins
    ctx.fillStyle = '#1e293b';
    for (let x = 360; x < 920; x += 36) {
      ctx.fillRect(x, 380, 20, 320);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(x, 380, 20, 320);
    }

    // High-voltage bushings (ceramic insulators)
    const bushingX = [420, 640, 860];
    bushingX.forEach((bx, idx) => {
      // Base
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx - 20, 280, 40, 40);

      // Ceramic rings
      const colors = ['#78350f', '#92400e', '#b45309'];
      for (let r = 0; r < 5; r++) {
        ctx.fillStyle = colors[r % 3];
        ctx.beginPath();
        ctx.ellipse(bx, 260 - r * 28, 30 - r * 2, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.stroke();
      }

      // Terminal
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx - 8, 110, 16, 30);

      // Phase labels
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`PH-${['A', 'B', 'C'][idx]}`, bx - 24, 90);
    });

    // Conservator tank on top
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(460, 220, 360, 80, 30);
    ctx.fill();
    ctx.stroke();

    // Oil level gauge
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(490, 245, 120, 30);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(494, 252, 80, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px sans-serif';
    ctx.fillText('OIL: 80% (NORMAL)', 496, 264);

    // Nameplate on transformer
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(520, 420, 240, 120);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(520, 420, 240, 120);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`TRANSFORMER ${transformerId}`, 532, 450);
    ctx.font = '12px monospace';
    ctx.fillText('3-PHASE 500 kVA 22kV / 400V', 532, 475);
    ctx.fillText('STATUS: FIELD INSPECTION', 532, 495);
    ctx.fillText(`DATE: ${new Date().toLocaleDateString('th-TH')}`, 532, 515);

    // Field HUD Overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(30, 30, 420, 100);
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, 420, 100);

    ctx.fillStyle = '#6366f1';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FIELD INSPECTION TELEMETRY', 45, 55);

    ctx.fillStyle = '#ffffff';
    ctx.font = '12px monospace';
    ctx.fillText(`UNIT ID : ${transformerId}`, 45, 78);
    ctx.fillText(`TIME    : ${new Date().toLocaleString('th-TH')}`, 45, 98);
    ctx.fillText(`GPS     : 13.756331, 100.501765`, 45, 118);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

  // Convert to blob
  const byteString = atob(dataUrl.split(',')[1]);
  const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  const blob = new Blob([ab], { type: mimeString });

  return { blob, dataUrl };
}

