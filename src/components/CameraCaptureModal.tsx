import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RefreshCw, Check, AlertCircle, SwitchCamera, Smartphone, FolderOpen } from 'lucide-react';
import { compressImage } from '../lib/imageUtils';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (blob: Blob, dataUrl: string) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const modalCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Initialize camera stream
  const startCamera = async () => {
    setIsInitializing(true);
    setCameraError(null);

    // Stop existing stream if any
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'เบราว์เซอร์ไม่อนุญาตการเข้าถึงกล้อง (Permission Denied) หรือรันอยู่ในโหมด Sandbox/iFrame'
          : 'ไม่สามารถเปิดกล้องเว็บแคมได้ในขณะนี้ กรุณาใช้ปุ่มถ่ายด้วยกล้องมือถือหรือเลือกไฟล์แทน'
      );
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    if (isOpen && !capturedPreview) {
      startCamera();
    } else if (!isOpen) {
      // Clean up stream
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
      setCapturedPreview(null);
      setCapturedBlob(null);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen, facingMode]);

  // Flip camera between front & back
  const handleToggleCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Take snapshot
  const handleTakeSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setCapturedBlob(blob);
          setCapturedPreview(url);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  // Handle fallback file upload from modal
  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { blob, dataUrl } = await compressImage(file);
      onCapture(blob, dataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to process image:', err);
    }
  };

  // Retake photo
  const handleRetake = () => {
    setCapturedPreview(null);
    setCapturedBlob(null);
    startCamera();
  };

  // Confirm photo
  const handleConfirm = () => {
    if (capturedBlob && capturedPreview) {
      onCapture(capturedBlob, capturedPreview);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm">
      {/* Hidden inputs for fallback */}
      <input
        ref={modalCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFallbackFile}
        className="hidden"
      />
      <input
        ref={modalFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFallbackFile}
        className="hidden"
      />

      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-indigo-400" />
            <span className="font-bold text-xs uppercase tracking-wider">Field Camera Capture</span>
          </div>
          <button
            id="btn-close-camera-modal"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[300px] sm:min-h-[400px] overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center text-slate-200 max-w-md space-y-4">
              <AlertCircle className="w-10 h-10 mx-auto text-amber-400" />
              <div>
                <p className="font-bold text-sm text-white mb-1">ไม่สามารถเข้าถึงกล้องเว็บแคมได้</p>
                <p className="text-xs text-slate-400">{cameraError}</p>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => modalCameraInputRef.current?.click()}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>📷 ถ่ายด้วยกล้องมือถือโดยตรง</span>
                </button>
                <button
                  type="button"
                  onClick={() => modalFileInputRef.current?.click()}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>📁 เลือกรูปจากคลังภาพในเครื่อง</span>
                </button>
              </div>
            </div>
          ) : capturedPreview ? (
            <img
              src={capturedPreview}
              alt="Captured preview"
              className="w-full h-full max-h-[60vh] object-contain"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full max-h-[60vh] object-contain"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Viewfinder crosshairs overlay */}
              <div className="absolute inset-8 border border-white/20 rounded-lg pointer-events-none flex flex-col justify-between p-3">
                <div className="flex justify-between">
                  <div className="w-4 h-4 border-t-2 border-l-2 border-indigo-400" />
                  <div className="w-4 h-4 border-t-2 border-r-2 border-indigo-400" />
                </div>
                <div className="flex justify-between">
                  <div className="w-4 h-4 border-b-2 border-l-2 border-indigo-400" />
                  <div className="w-4 h-4 border-b-2 border-r-2 border-indigo-400" />
                </div>
              </div>
            </>
          )}

          {isInitializing && !cameraError && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
              <span className="ml-2 text-xs font-bold uppercase tracking-wider">Initializing Camera...</span>
            </div>
          )}
        </div>

        {/* Controls Footer */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between">
          {capturedPreview ? (
            <div className="w-full flex items-center justify-between gap-3">
              <button
                id="btn-retake-photo"
                onClick={handleRetake}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake</span>
              </button>
              <button
                id="btn-confirm-captured-photo"
                onClick={handleConfirm}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm shadow-indigo-600/20 transition active:scale-95 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Use Photo</span>
              </button>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between">
              <button
                id="btn-switch-camera"
                onClick={handleToggleCamera}
                title="สลับกล้องหน้า / กล้องหลัง"
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition cursor-pointer"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>

              <button
                id="btn-shutter-click"
                onClick={handleTakeSnapshot}
                disabled={isInitializing || !!cameraError}
                className="w-14 h-14 rounded-full bg-white border-4 border-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30 hover:scale-105 active:scale-95 transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-indigo-600" />
              </button>

              <button
                type="button"
                onClick={() => modalFileInputRef.current?.click()}
                title="เลือกรูปจากเครื่อง"
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition cursor-pointer"
              >
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

