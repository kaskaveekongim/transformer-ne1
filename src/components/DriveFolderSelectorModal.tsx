import React, { useState, useEffect } from 'react';
import {
  Folder,
  FolderPlus,
  Check,
  X,
  Search,
  ExternalLink,
  RefreshCw,
  FolderCheck,
  Sparkles,
  Link2,
} from 'lucide-react';
import {
  DriveFolderItem,
  fetchUserDriveFolders,
  createDriveFolder,
  parseDriveFolderId,
  DEFAULT_FOLDER_ID,
} from '../lib/googleApi';

interface DriveFolderSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFolderId: string;
  onSelectFolder: (folderId: string, folderName?: string) => void;
  token: string | null;
  onRequireAuth: () => void;
}

export const DriveFolderSelectorModal: React.FC<DriveFolderSelectorModalProps> = ({
  isOpen,
  onClose,
  currentFolderId,
  onSelectFolder,
  token,
  onRequireAuth,
}) => {
  const [folderList, setFolderList] = useState<DriveFolderItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customInput, setCustomInput] = useState<string>('');
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'browse' | 'custom' | 'create'>('browse');

  // Preset folders
  const presetFolders = [
    {
      id: DEFAULT_FOLDER_ID,
      name: 'โฟลเดอร์หลักการตรวจสอบ (Default Inspection Folder)',
      desc: 'ID: ' + DEFAULT_FOLDER_ID,
    },
  ];

  // Load folders from Drive
  const loadFolders = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const folders = await fetchUserDriveFolders(token);
      setFolderList(folders);
    } catch (err) {
      console.warn('Failed to load folders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && token) {
      loadFolders();
    }
  }, [isOpen, token]);

  // Handle Apply Custom ID/Link
  const handleApplyCustom = () => {
    const cleanId = parseDriveFolderId(customInput);
    if (!cleanId) return;
    onSelectFolder(cleanId, `Custom: ${cleanId.slice(0, 8)}...`);
    onClose();
  };

  // Handle Create New Folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !token) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createDriveFolder(newFolderName.trim(), token);
      onSelectFolder(created.id, created.name);
      onClose();
    } catch (err: any) {
      setCreateError(err.message || 'ไม่สามารถสร้างโฟลเดอร์ได้');
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  const filteredFolders = folderList.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Folder className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wider">
                Select Google Drive Destination Folder
              </h3>
              <p className="text-[11px] text-slate-400">
                เลือกโฟลเดอร์ปลายทางสำหรับจัดเก็บรูปถ่ายหน้างาน
              </p>
            </div>
          </div>
          <button
            id="btn-close-folder-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Selected Banner */}
        <div className="px-6 py-3 bg-indigo-50/80 border-b border-indigo-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 truncate">
            <FolderCheck className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            <span className="text-slate-600">โฟลเดอร์ปัจจุบัน:</span>
            <code className="font-bold text-indigo-900 bg-white px-2 py-0.5 rounded border border-indigo-200 font-mono truncate">
              {currentFolderId}
            </code>
          </div>
          <a
            href={`https://drive.google.com/drive/folders/${currentFolderId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-bold text-[11px] uppercase tracking-wider ml-2 flex-shrink-0"
          >
            <span>Open in Drive</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`pb-2.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
              activeTab === 'browse'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            📁 ค้นหาใน Drive
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`pb-2.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
              activeTab === 'custom'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            🔗 ระบุ Folder ID / Link
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`pb-2.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
              activeTab === 'create'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            ➕ สร้างโฟลเดอร์ใหม่
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'browse' && (
            <div className="space-y-4">
              {/* Presets */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Recommended / Default Folder:
                </span>
                {presetFolders.map((pf) => (
                  <div
                    key={pf.id}
                    onClick={() => {
                      onSelectFolder(pf.id, pf.name);
                      onClose();
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      currentFolderId === pf.id
                        ? 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-400'
                        : 'bg-slate-50 border-slate-200 hover:bg-indigo-50/50 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                        <Folder className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-xs text-slate-900">{pf.name}</p>
                        <p className="text-[10px] font-mono text-slate-500">{pf.desc}</p>
                      </div>
                    </div>
                    {currentFolderId === pf.id && (
                      <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        Active
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* User Google Drive Folders */}
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Folders in Your Google Drive:
                  </span>
                  {token && (
                    <button
                      type="button"
                      onClick={loadFolders}
                      disabled={isLoading}
                      className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  )}
                </div>

                {!token ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center space-y-2">
                    <p className="text-xs text-amber-900 font-medium">
                      เข้าสู่ระบบ Google เพื่อดูและเลือกโฟลเดอร์ทั้งหมดจากบัญชี Google Drive ของคุณ
                    </p>
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg uppercase tracking-wider transition cursor-pointer"
                    >
                      Sign In with Google
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Search bar */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาชื่อโฟลเดอร์ใน Google Drive..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {isLoading ? (
                      <div className="py-8 text-center text-slate-400 space-y-2">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-600" />
                        <p className="text-xs">กำลังโหลดรายชื่อโฟลเดอร์...</p>
                      </div>
                    ) : filteredFolders.length > 0 ? (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {filteredFolders.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => {
                              onSelectFolder(f.id, f.name);
                              onClose();
                            }}
                            className={`p-2.5 rounded-lg border flex items-center justify-between cursor-pointer transition ${
                              currentFolderId === f.id
                                ? 'bg-indigo-50 border-indigo-300'
                                : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <Folder className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                              <span className="text-xs font-semibold text-slate-800 truncate">
                                {f.name}
                              </span>
                            </div>
                            {currentFolderId === f.id ? (
                              <span className="text-[10px] text-indigo-600 font-bold uppercase flex items-center gap-1">
                                <Check className="w-3 h-3" /> Selected
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {f.id.slice(0, 6)}...
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
                        {searchQuery ? 'ไม่พบโฟลเดอร์ที่ตรงกับคำค้นหา' : 'ไม่พบโฟลเดอร์ใน Google Drive'}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="space-y-4">
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-indigo-600" />
                  วางลิงก์โฟลเดอร์ Google Drive หรือ Folder ID
                </p>
                <p className="text-[11px] text-indigo-700 leading-relaxed">
                  สามารถคัดลอก URL จากแถบเบราว์เซอร์ เช่น <br />
                  <code className="text-slate-800 font-mono bg-white px-1 rounded text-[10px]">
                    https://drive.google.com/drive/folders/1WSmBzA4...
                  </code>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Google Drive Folder Link หรือ Folder ID
                </label>
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={handleApplyCustom}
                disabled={!customInput.trim()}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                Apply Folder ID (นำรหัสโฟลเดอร์นี้ไปใช้)
              </button>
            </div>
          )}

          {activeTab === 'create' && (
            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  สร้างโฟลเดอร์ใหม่บน Google Drive
                </p>
                <p className="text-[11px] text-emerald-700">
                  ระบบจะสร้างโฟลเดอร์ใหม่บน Google Drive ให้ทันที และตั้งเป็นโฟลเดอร์ปลายทางสำหรับรูปถ่าย
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  ชื่อโฟลเดอร์ใหม่ (Folder Name)
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. รูปตรวจหม้อแปลง_เขตบางกะปิ_2026"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {createError && (
                <p className="text-xs text-rose-600 font-medium">{createError}</p>
              )}

              {!token ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 text-center">
                  กรุณาเข้าสู่ระบบ Google ก่อนสร้างโฟลเดอร์ใหม่
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={!newFolderName.trim() || isCreating}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isCreating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <FolderPlus className="w-4 h-4" />
                  )}
                  <span>{isCreating ? 'กำลังสร้างโฟลเดอร์...' : 'สร้างโฟลเดอร์และเลือกใช้งาน'}</span>
                </button>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
