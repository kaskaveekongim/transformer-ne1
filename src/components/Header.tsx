import React from 'react';
import { Zap, LogIn, LogOut, CheckCircle2, Folder, FileSpreadsheet, ExternalLink, ShieldCheck } from 'lucide-react';
import { UserProfile } from '../types';
import { DEFAULT_FOLDER_ID, DEFAULT_SHEET_ID } from '../lib/googleApi';

interface HeaderProps {
  user: UserProfile | null;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
  activeTab: 'form' | 'history';
  setActiveTab: (tab: 'form' | 'history') => void;
  sheetId?: string;
  folderId?: string;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogin,
  onLogout,
  isLoggingIn,
  activeTab,
  setActiveTab,
  sheetId = DEFAULT_SHEET_ID,
  folderId = DEFAULT_FOLDER_ID,
}) => {
  return (
    <header className="bg-slate-900 border-b-4 border-indigo-500 text-white sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 sm:py-4">
        <div className="flex items-center justify-between">
          {/* Logo & Title */}
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-lg sm:text-xl text-white shadow-md shadow-indigo-600/30 flex-shrink-0">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-white leading-tight">
                  Transformer Inspection System
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-700/60 uppercase tracking-wider">
                  PEA / MEA
                </span>
              </div>
              <p className="text-slate-400 text-[11px] uppercase tracking-widest hidden sm:block">
                ระบบรายงานผลการตรวจสอบหม้อแปลงไฟฟ้าภาคสนาม
              </p>
            </div>
          </div>

          {/* Connection Status & User Profile */}
          <div className="flex items-center gap-2.5 sm:gap-4 text-xs">
            {/* Cloud Connected Indicator */}
            <div className="hidden lg:flex items-center gap-2 bg-slate-800/90 px-3 py-1.5 rounded-lg border border-slate-700/80 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-medium text-xs">Cloud Synced</span>
            </div>

            {/* Google Sheets Badge */}
            <a
              href={`https://docs.google.com/spreadsheets/d/${sheetId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700/80 px-3 py-1.5 rounded-lg border border-slate-700 font-mono text-indigo-300 transition text-xs"
              title="เปิด Google Sheet ปลายทาง"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sheet: ...{sheetId.slice(-8)}</span>
              <ExternalLink className="w-3 h-3 text-indigo-300/70" />
            </a>

            {/* User Auth */}
            {user ? (
              <div className="flex items-center gap-2.5 bg-slate-800/90 border border-slate-700 rounded-lg pl-3 pr-1.5 py-1">
                <div className="hidden xl:block text-right">
                  <p className="text-xs font-semibold text-slate-100 leading-tight truncate max-w-[130px]">
                    {user.displayName || 'Field Officer'}
                  </p>
                  <p className="text-[10px] text-indigo-300 font-mono truncate max-w-[130px]">
                    {user.email}
                  </p>
                </div>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Avatar'}
                    className="w-7 h-7 rounded-md border border-indigo-400/50 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-md bg-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                    {user.displayName?.charAt(0) || 'U'}
                  </div>
                )}
                <button
                  id="btn-logout"
                  onClick={onLogout}
                  title="ออกจากระบบ"
                  className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded-md transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                id="btn-login-google"
                onClick={onLogin}
                disabled={isLoggingIn}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-2 rounded-lg text-xs shadow-md shadow-indigo-600/30 transition active:scale-95 disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isLoggingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Geometric Balance Sub-Bar: Navigation Tabs & Folder IDs */}
        <div className="flex flex-wrap items-center justify-between pt-3 mt-3 border-t border-slate-800/80 gap-2">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
            <button
              id="tab-inspection-form"
              onClick={() => setActiveTab('form')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'form'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              📝 บันทึกผลการตรวจสอบ
            </button>
            <button
              id="tab-inspection-history"
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              📊 ประวัติการตรวจสอบล่าสุด
            </button>
          </div>

          {/* Quick Destination links */}
          <div className="flex items-center gap-2 text-[11px]">
            <a
              href={`https://drive.google.com/drive/folders/${folderId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-indigo-300 hover:border-indigo-500/50 transition font-mono"
              title="เปิดโฟลเดอร์ Google Drive สำหรับเก็บรูปภาพ"
            >
              <Folder className="w-3.5 h-3.5 text-indigo-400" />
              <span>Drive: ...{folderId.slice(-8)}</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};
