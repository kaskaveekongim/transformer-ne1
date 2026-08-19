import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, MapPin, Calendar, Image as ImageIcon, Send, X, ShieldAlert } from 'lucide-react';
import { InspectionFormData } from '../types';

interface ConfirmSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  data: InspectionFormData;
  sheetId: string;
  folderId: string;
}

export const ConfirmSubmitModal: React.FC<ConfirmSubmitModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  data,
  sheetId,
  folderId,
}) => {
  if (!isOpen) return null;

  const getStatusBadge = () => {
    switch (data.status) {
      case 'normal':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            NORMAL (ปกติ)
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase tracking-wider">
            <AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-600" />
            WARNING (เฝ้าระวัง)
          </span>
        );
      case 'critical':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 uppercase tracking-wider">
            <XCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            CRITICAL (ชำรุด)
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-sm uppercase tracking-wider">Confirm Inspection Record</h3>
          </div>
          <button
            id="btn-close-confirm-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700">
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-xs text-indigo-900 font-medium leading-relaxed">
            กรุณาตรวจสอบความถูกต้องของข้อมูลก่อนบันทึก ระบบจะอัปโหลดภาพถ่ายไปยัง{' '}
            <strong>Google Drive</strong> และบันทึกแถวข้อมูลลงใน{' '}
            <strong>Google Sheets</strong>
          </div>

          {/* Details Table */}
          <div className="space-y-2.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Transformer ID:</span>
              <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2.5 py-0.5 rounded border border-slate-200">
                {data.transformerId}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Timestamp:</span>
              <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                {data.inspectionDateTime}
              </span>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Result:</span>
              <div>{getStatusBadge()}</div>
            </div>

            <div className="flex justify-between items-center py-1.5 border-b border-slate-200">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Coordinates:</span>
              <span className="font-mono text-xs text-slate-800 flex items-center gap-1 font-bold">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                {data.latitude || '-'}, {data.longitude || '-'}
              </span>
            </div>

            {data.checklist.additionalNotes && (
              <div className="py-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px] block mb-1">Notes:</span>
                <p className="text-xs bg-white p-2.5 rounded border border-slate-200 text-slate-800 font-mono">
                  "{data.checklist.additionalNotes}"
                </p>
              </div>
            )}

            {/* Photo preview */}
            <div className="pt-2">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px] block mb-1.5 flex items-center gap-1">
                <ImageIcon className="w-3 h-3 text-slate-500" />
                Field Photo Evidence:
              </span>
              {data.photoPreviewUrl ? (
                <div className="relative rounded-lg overflow-hidden border border-slate-300 max-h-40 bg-slate-100 flex items-center justify-center">
                  <img
                    src={data.photoPreviewUrl}
                    alt="Preview"
                    className="max-h-40 w-full object-contain"
                  />
                  <div className="absolute bottom-1 right-1 bg-slate-950/80 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                    Ready to Upload
                  </div>
                </div>
              ) : (
                <span className="text-xs text-amber-700 font-bold">
                  ⚠️ ยังไม่ได้แนบรูปถ่าย
                </span>
              )}
            </div>
          </div>

          {/* Cloud Targets */}
          <div className="text-[10px] text-slate-400 space-y-1 font-mono uppercase tracking-wider">
            <p>• Google Sheet: <code className="text-slate-600 font-bold">{sheetId.slice(-12)}...</code></p>
            <p>• Google Drive: <code className="text-slate-600 font-bold">{folderId.slice(-12)}...</code></p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            id="btn-cancel-submit-modal"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider transition"
          >
            Cancel / Edit
          </button>
          <button
            id="btn-confirm-submit-modal"
            onClick={onConfirm}
            className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm shadow-indigo-600/20 transition flex items-center gap-1.5 active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Confirm & Submit</span>
          </button>
        </div>
      </div>
    </div>
  );
};
