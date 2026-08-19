import React from 'react';
import { Loader2, CheckCircle2, AlertCircle, Folder, FileSpreadsheet, ExternalLink, ArrowRight } from 'lucide-react';
import { DriveUploadResult } from '../lib/googleApi';

export type SubmissionStep = 'idle' | 'compressing' | 'uploading_drive' | 'saving_sheet' | 'success' | 'error';

interface SubmissionProgressModalProps {
  isOpen: boolean;
  step: SubmissionStep;
  errorMessage?: string;
  driveResult?: DriveUploadResult | null;
  sheetId: string;
  onClose: () => void;
  onResetForm: () => void;
  onReLogin?: () => void;
}

export const SubmissionProgressModal: React.FC<SubmissionProgressModalProps> = ({
  isOpen,
  step,
  errorMessage,
  driveResult,
  sheetId,
  onClose,
  onResetForm,
  onReLogin,
}) => {
  if (!isOpen) return null;

  const isAuthError = errorMessage && (
    errorMessage.toLowerCase().includes('401') ||
    errorMessage.toLowerCase().includes('auth') ||
    errorMessage.toLowerCase().includes('permission') ||
    errorMessage.toLowerCase().includes('token') ||
    errorMessage.toLowerCase().includes('access')
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 p-6 text-center">
        {step === 'error' ? (
          <div>
            <div className="w-12 h-12 bg-rose-100 rounded-lg flex items-center justify-center mx-auto text-rose-600 mb-4">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-2 uppercase tracking-wider">
              Submission Error
            </h3>
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3.5 rounded-lg mb-5 text-left font-mono break-words leading-relaxed">
              {errorMessage || 'ไม่สามารถเชื่อมต่อกับบริการ Google ได้ กรุณาตรวจสอบสิทธิ์การเข้าถึง'}
            </div>

            <div className="flex flex-col gap-2">
              {onReLogin && isAuthError && (
                <button
                  id="btn-progress-relogin"
                  onClick={onReLogin}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  เข้าสู่ระบบ Google ใหม่อีกครั้ง (Re-authenticate)
                </button>
              )}
              <button
                id="btn-close-progress-error"
                onClick={onClose}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition cursor-pointer"
              >
                ปิดหน้าต่างและลองใหม่ (Close & Retry)
              </button>
            </div>
          </div>
        ) : step === 'success' ? (
          <div>
            <div className="w-14 h-14 bg-emerald-100 rounded-lg flex items-center justify-center mx-auto text-emerald-600 mb-4 animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1 uppercase tracking-wider">
              Inspection Logged Successfully
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              ข้อมูลถูกบันทึกลงใน Google Sheet และอัปโหลดรูปภาพลง Google Drive เรียบร้อยแล้ว
            </p>

            {/* Direct links to result */}
            <div className="space-y-2 mb-6 text-left">
              {driveResult && (
                <a
                  href={driveResult.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg text-xs text-slate-900 transition group"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Folder className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    <div className="truncate">
                      <span className="font-bold block text-slate-900 uppercase tracking-wider text-[11px]">Drive Image</span>
                      <span className="text-[11px] text-indigo-600 font-mono truncate block">
                        {driveResult.name}
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-indigo-600 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </a>
              )}

              <a
                href={`https://docs.google.com/spreadsheets/d/${sheetId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 rounded-lg text-xs text-slate-900 transition group"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <div className="truncate">
                    <span className="font-bold block text-slate-900 uppercase tracking-wider text-[11px]">Google Sheets Log</span>
                    <span className="text-[11px] text-emerald-600 font-mono truncate block">
                      ID: ...{sheetId.slice(-10)}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-emerald-600 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>

            <button
              id="btn-done-new-inspection"
              onClick={onResetForm}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider shadow-sm shadow-indigo-600/20 transition flex items-center justify-center gap-2"
            >
              <span>Record Next Transformer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div>
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mx-auto text-indigo-600 mb-4">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">
              Processing & Synchronizing...
            </h3>

            {/* Stepper */}
            <div className="space-y-2.5 text-left mb-4 font-mono text-xs">
              {/* Step 1 */}
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold bg-emerald-500 text-white">
                  ✓
                </div>
                <span className="font-bold text-slate-700">Image Compression Complete</span>
              </div>

              {/* Step 2 */}
              <div
                className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                  step === 'uploading_drive'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold'
                    : step === 'saving_sheet' || step === 'success'
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50/50 border-slate-200/50 text-slate-400'
                }`}
              >
                {step === 'uploading_drive' ? (
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                ) : step === 'saving_sheet' || step === 'success' ? (
                  <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold bg-emerald-500 text-white">
                    ✓
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded border border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                    2
                  </div>
                )}
                <span>Uploading Image to Google Drive</span>
              </div>

              {/* Step 3 */}
              <div
                className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                  step === 'saving_sheet'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                    : step === 'success'
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : 'bg-slate-50/50 border-slate-200/50 text-slate-400'
                }`}
              >
                {step === 'saving_sheet' ? (
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                ) : step === 'success' ? (
                  <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold bg-emerald-500 text-white">
                    ✓
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded border border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                    3
                  </div>
                )}
                <span>Appending Row to Google Sheets</span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Please do not refresh or navigate away during sync
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
