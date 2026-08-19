import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  Search,
  ExternalLink,
  MapPin,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Filter,
  Eye,
  Folder,
  Zap,
} from 'lucide-react';
import { SheetInspectionRow } from '../types';
import { fetchInspectionHistory, DEFAULT_SHEET_ID, DEFAULT_FOLDER_ID } from '../lib/googleApi';

interface HistoryViewerProps {
  sheetId: string;
  token: string | null;
  onRefreshRequest?: () => void;
  onSelectTransformerForForm?: (transformerId: string) => void;
}

export const HistoryViewer: React.FC<HistoryViewerProps> = ({
  sheetId = DEFAULT_SHEET_ID,
  token,
  onSelectTransformerForForm,
}) => {
  const [records, setRecords] = useState<SheetInspectionRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);

  const loadHistory = async () => {
    if (!token) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchInspectionHistory(sheetId, token);
      setRecords(data);
    } catch (err: any) {
      console.error('Failed to fetch history:', err);
      setErrorMessage(err.message || 'ไม่สามารถโหลดประวัติจาก Google Sheets ได้');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadHistory();
    }
  }, [token, sheetId]);

  // Filtered records
  const filteredRecords = records.filter((r) => {
    const matchSearch =
      r.transformerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.inspectorEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchStatus =
      statusFilter === 'all'
        ? true
        : r.status.toLowerCase().includes(statusFilter.toLowerCase());

    return matchSearch && matchStatus;
  });

  const getStatusBadge = (status: string) => {
    if (status.includes('ปกติ') || status.toLowerCase().includes('normal')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
          <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
          NORMAL
        </span>
      );
    }
    if (status.includes('เฝ้าระวัง') || status.toLowerCase().includes('warning')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wider">
          <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
          WARNING
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 uppercase tracking-wider">
        <XCircle className="w-3 h-3 mr-1 text-rose-600" />
        CRITICAL
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Top Bar */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              Inspection Activity & History
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">
            Google Sheets Synchronized Database: <span className="font-mono text-indigo-600 font-bold">...{sheetId.slice(-10)}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-refresh-history"
            onClick={loadHistory}
            disabled={isLoading || !token}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold uppercase tracking-wider rounded-lg text-xs transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{isLoading ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <a
            href={`https://docs.google.com/spreadsheets/d/${sheetId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase tracking-wider rounded-lg text-xs shadow-sm shadow-indigo-600/20 transition"
          >
            <span>Open Sheets</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="input-search-history"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search Transformer ID, inspector..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">ALL STATUS</option>
            <option value="ปกติ">🟢 NORMAL (ปกติ)</option>
            <option value="เฝ้าระวัง">🟡 WARNING (เฝ้าระวัง)</option>
            <option value="ชำรุด">🔴 CRITICAL (ชำรุด)</option>
          </select>
        </div>
      </div>

      {/* Records Listing */}
      {errorMessage ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-xl text-center space-y-3">
          <p className="text-sm font-semibold">{errorMessage}</p>
          <button
            onClick={loadHistory}
            className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-rose-700 transition"
          >
            Retry Connection
          </button>
        </div>
      ) : isLoading ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200 space-y-3">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Fetching inspection log from Google Sheets...
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200 space-y-3">
          <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <Zap className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">No Inspection Records Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {records.length === 0
              ? 'ยังไม่มีการบันทึกข้อมูลใน Google Sheet เริ่มบันทึกได้ที่แท็บ "บันทึกผลการตรวจสอบ"'
              : 'ไม่พบรายการที่ตรงกับคำค้นหา'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecords.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:border-indigo-300 transition-colors space-y-3 flex flex-col justify-between"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                      {item.transformerId}
                    </span>
                    {getStatusBadge(item.status)}
                  </div>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1.5 font-mono">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {item.dateTime}
                  </p>
                </div>

                {onSelectTransformerForForm && (
                  <button
                    type="button"
                    onClick={() => onSelectTransformerForForm(item.transformerId)}
                    className="text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-1 rounded font-bold uppercase tracking-wider transition"
                    title="เริ่มตรวจหม้อแปลงตัวนี้อีกครั้ง"
                  >
                    + Inspect
                  </button>
                )}
              </div>

              {/* Details & Notes */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-700">
                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[10px] mb-1">
                  Parameters & Inspection Details:
                </span>
                <p className="line-clamp-3 font-mono text-[11px] text-slate-800">{item.details}</p>
              </div>

              {/* GPS Coordinates & Inspector */}
              <div className="space-y-1.5 text-xs text-slate-600">
                {item.coordinates && item.coordinates !== '-' && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center font-mono text-[11px]">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-indigo-600 flex-shrink-0" />
                      {item.coordinates}
                    </span>
                    {item.mapsUrl && (
                      <a
                        href={item.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-800 text-[11px] font-bold uppercase tracking-wider flex items-center gap-0.5 hover:underline"
                      >
                        <span>Map</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                )}

                <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="truncate text-slate-500">By: {item.inspectorEmail}</span>
                  <span className="font-mono text-[10px] text-slate-400">Row #{item.rowNumber}</span>
                </div>
              </div>

              {/* Drive Photo link button */}
              {item.driveFileUrl && (
                <div className="pt-1">
                  <a
                    href={item.driveFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 transition uppercase tracking-wider"
                  >
                    <Folder className="w-3.5 h-3.5 text-indigo-600" />
                    <span>View Photo in Google Drive</span>
                    <ExternalLink className="w-3 h-3 text-indigo-600" />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
