import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Calendar,
  Clock,
  MapPin,
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ExternalLink,
  Trash2,
  Sparkles,
  Info,
  Thermometer,
  Droplet,
  Volume2,
  Activity,
  Send,
  Smartphone,
  FolderOpen,
  Image as ImageIcon,
  Copy,
  Folder,
  FolderCog,
} from 'lucide-react';
import { InspectionFormData, InspectionStatus, InspectionChecklist } from '../types';
import { compressImage, generateSampleTransformerPhoto } from '../lib/imageUtils';

interface InspectionFormProps {
  onSubmitRequest: (formData: InspectionFormData) => void;
  onOpenLiveCamera: () => void;
  externalPhotoBlob?: Blob | null;
  externalPhotoUrl?: string | null;
  onClearPhoto?: () => void;
  defaultTransformerId?: string;
  folderId?: string;
  folderName?: string;
  onOpenFolderModal?: () => void;
}

export const InspectionForm: React.FC<InspectionFormProps> = ({
  onSubmitRequest,
  onOpenLiveCamera,
  externalPhotoBlob,
  externalPhotoUrl,
  onClearPhoto,
  defaultTransformerId = '',
  folderId = '1WSmBzA4COgfmalixvNsAA1XlLmmN67Jl',
  folderName,
  onOpenFolderModal,
}) => {
  // File input refs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Form States
  const [transformerId, setTransformerId] = useState<string>(defaultTransformerId);
  const [inspectionDateTime, setInspectionDateTime] = useState<string>('');
  const [status, setStatus] = useState<InspectionStatus>('normal');
  const [statusNotes, setStatusNotes] = useState<string>('');

  // Checklist
  const [checklist, setChecklist] = useState<InspectionChecklist>({
    oilLevel: 'normal',
    temperature: '42',
    bushingCondition: 'normal',
    bodyCondition: 'normal',
    soundOdor: 'normal',
    grounding: 'normal',
    additionalNotes: '',
  });

  // GPS
  const [latitude, setLatitude] = useState<string>('');
  const [longitude, setLongitude] = useState<string>('');
  const [locationAccuracy, setLocationAccuracy] = useState<number | undefined>(undefined);
  const [isGettingLocation, setIsGettingLocation] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Photo
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [photoNotification, setPhotoNotification] = useState<string | null>(null);

  // Form Validation & Errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Sync external photo when updated (e.g. from Live Camera modal)
  useEffect(() => {
    if (externalPhotoBlob && externalPhotoUrl) {
      setPhotoBlob(externalPhotoBlob);
      setPhotoPreviewUrl(externalPhotoUrl);
      const name = `TRANS_${transformerId || 'PHOTO'}_${Date.now()}.jpg`;
      setPhotoFileName(name);
      setPhotoNotification('ถ่ายภาพจากกล้องสำเร็จแล้ว');
      setTimeout(() => setPhotoNotification(null), 3000);
    }
  }, [externalPhotoBlob, externalPhotoUrl]);

  // Set default date & time to current on mount
  useEffect(() => {
    setCurrentDateTime();
  }, []);

  const setCurrentDateTime = () => {
    const now = new Date();
    const formatted = now.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm
    setInspectionDateTime(formatted);
  };

  // Process incoming image from any channel (file input, camera, drag/drop, paste, sample generator)
  const processIncomingImage = async (fileOrBlob: File | Blob, customName?: string) => {
    try {
      setIsCompressing(true);
      const { blob, dataUrl } = await compressImage(fileOrBlob);
      setPhotoBlob(blob);
      setPhotoPreviewUrl(dataUrl);
      const cleanName =
        customName ||
        `TRANS_${transformerId || 'PHOTO'}_${Date.now()}.jpg`;
      setPhotoFileName(cleanName);
      if (errors.photo) {
        setErrors((prev) => ({ ...prev, photo: '' }));
      }
      setPhotoNotification('แนบรูปถ่ายเรียบร้อยแล้ว');
      setTimeout(() => setPhotoNotification(null), 3000);
    } catch (err) {
      console.error('Image processing failed:', err);
      // Fallback if compression throws
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        setPhotoBlob(fileOrBlob);
        setPhotoPreviewUrl(url);
        setPhotoFileName(customName || `TRANS_${transformerId || 'PHOTO'}_${Date.now()}.jpg`);
      };
      reader.readAsDataURL(fileOrBlob);
    } finally {
      setIsCompressing(false);
    }
  };

  // Clipboard paste listener (Ctrl+V / Cmd+V anywhere on form)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            processIncomingImage(file, `PASTE_${transformerId || 'IMAGE'}_${Date.now()}.jpg`);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [transformerId]);

  // Handle Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        processIncomingImage(file, file.name);
      }
    }
  };

  // Handle Photo File Upload from input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processIncomingImage(file, file.name);
    }
    // reset input value so re-selecting same file triggers change
    e.target.value = '';
  };

  // One-click Sample Test Photo Generator
  const handleUseSamplePhoto = () => {
    const { blob, dataUrl } = generateSampleTransformerPhoto(transformerId || 'TX-4402');
    setPhotoBlob(blob);
    setPhotoPreviewUrl(dataUrl);
    setPhotoFileName(`SAMPLE_${transformerId || 'TX-4402'}_${Date.now()}.jpg`);
    setPhotoNotification('สร้างรูปตัวอย่างหม้อแปลงสำเร็จ');
    setTimeout(() => setPhotoNotification(null), 3000);
  };

  // Quick Preset Transformer IDs for demo/convenience
  const sampleTransformerIds = ['TR-22-0498', 'TR-22-0512', 'PEA-BKK-0812', 'MEA-ST-1049'];

  // Geolocation fetcher
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('อุปกรณ์ของคุณไม่รองรับการดึงพิกัด Geolocation');
      return;
    }

    setIsGettingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        setLatitude(lat);
        setLongitude(lng);
        setLocationAccuracy(Math.round(position.coords.accuracy));
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('กรุณาอนุญาตการเข้าถึงตำแหน่ง GPS บนเบราว์เซอร์ของคุณ');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('ไม่สามารถระบุพิกัดตำแหน่งได้ในขณะนี้');
            break;
          case error.TIMEOUT:
            setLocationError('หมดเวลาในการค้นหาพิกัด GPS');
            break;
          default:
            setLocationError('เกิดข้อผิดพลาดในการดึงตำแหน่ง');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Remove photo
  const handleRemovePhoto = () => {
    setPhotoBlob(null);
    setPhotoPreviewUrl(null);
    setPhotoFileName('');
    if (onClearPhoto) onClearPhoto();
  };

  // Validate and submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!transformerId.trim()) {
      newErrors.transformerId = 'กรุณาระบุหมายเลขหม้อแปลงไฟฟ้า';
    }
    if (!inspectionDateTime) {
      newErrors.inspectionDateTime = 'กรุณาระบุวันและเวลาในการตรวจ';
    }
    if (!latitude || !longitude) {
      newErrors.location = 'กรุณาระบุพิกัดตำแหน่ง (หรือกดปุ่มดึงพิกัด GPS ปัจจุบัน)';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // Scroll to first error
      window.scrollTo({ top: 100, behavior: 'smooth' });
      return;
    }

    setErrors({});

    // Format readable datetime string
    let readableDate = inspectionDateTime;
    try {
      const d = new Date(inspectionDateTime);
      readableDate = d.toLocaleString('th-TH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      // fallback
    }

    const formData: InspectionFormData = {
      transformerId: transformerId.trim().toUpperCase(),
      inspectionDateTime: readableDate,
      status,
      statusNotes,
      checklist,
      latitude,
      longitude,
      locationAccuracy,
      photoBlob,
      photoPreviewUrl: photoPreviewUrl || undefined,
      photoFileName: photoFileName || `TRANS_${transformerId}_${Date.now()}.jpg`,
    };

    onSubmitRequest(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn pb-16">
      {/* Top Standard Card */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              แบบฟอร์มบันทึกผลการตรวจสอบหม้อแปลงไฟฟ้า
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">
            Field Inspection & Telemetry Form (Google Workspace Sync)
          </p>
        </div>
        <div className="text-[11px] font-mono text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 self-start sm:self-auto">
          5 Required Fields
        </div>
      </div>

      {/* Field 1 & 2: Transformer ID & Timestamp */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Transformer ID */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-3">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
            1. Transformer ID (หมายเลขหม้อแปลง) <span className="text-rose-500">*</span>
          </label>

          <div className="relative">
            <input
              id="input-transformer-id"
              type="text"
              value={transformerId}
              onChange={(e) => {
                setTransformerId(e.target.value);
                if (errors.transformerId) setErrors((prev) => ({ ...prev, transformerId: '' }));
              }}
              placeholder="e.g. TX-4402 หรือ TR-22-0498"
              className={`w-full px-4 py-3 bg-slate-50 border rounded-lg font-mono text-sm font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all ${
                errors.transformerId ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200'
              }`}
            />
          </div>
          {errors.transformerId && (
            <p className="text-xs text-rose-600 font-semibold">{errors.transformerId}</p>
          )}

          {/* Quick suggestions */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">
              Sample IDs:
            </span>
            {sampleTransformerIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTransformerId(id);
                  if (errors.transformerId) setErrors((prev) => ({ ...prev, transformerId: '' }));
                }}
                className="text-[11px] font-mono px-2 py-0.5 bg-slate-100 hover:bg-indigo-100 hover:text-indigo-900 border border-slate-200 rounded text-slate-600 transition"
              >
                {id}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Date & Time */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              2. Timestamp (วันและเวลาในการกรอก) <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={setCurrentDateTime}
              className="text-[11px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center transition"
            >
              <Clock className="w-3 h-3 mr-1 text-indigo-600" />
              Now
            </button>
          </div>

          <div className="relative">
            <input
              id="input-inspection-datetime"
              type="datetime-local"
              value={inspectionDateTime}
              onChange={(e) => {
                setInspectionDateTime(e.target.value);
                if (errors.inspectionDateTime)
                  setErrors((prev) => ({ ...prev, inspectionDateTime: '' }));
              }}
              className={`w-full px-4 py-3 bg-slate-50 border rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all ${
                errors.inspectionDateTime ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200'
              }`}
            />
          </div>
          {errors.inspectionDateTime && (
            <p className="text-xs text-rose-600 font-semibold">{errors.inspectionDateTime}</p>
          )}
          <p className="text-[11px] text-slate-400 font-medium">
            บันทึกเวลามาตรฐานตามไทม์โซนอุปกรณ์ภาคสนาม
          </p>
        </div>
      </div>

      {/* Field 3: Inspection Result */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            3. Inspection Result (ผลการตรวจสอบ) <span className="text-rose-500">*</span>
          </label>
          <p className="text-xs text-slate-500">
            เลือกผลการประเมินสภาพความพร้อมใช้งานและความปลอดภัยของหม้อแปลง
          </p>
        </div>

        {/* Geometric Status Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Normal */}
          <label className="cursor-pointer">
            <input
              type="radio"
              name="status-selection"
              className="hidden peer"
              checked={status === 'normal'}
              onChange={() => setStatus('normal')}
            />
            <div className="text-center py-4 px-3 rounded-lg border-2 border-slate-200 peer-checked:border-emerald-500 peer-checked:bg-emerald-50 text-slate-700 peer-checked:text-emerald-800 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-sm flex flex-col items-center gap-1.5">
              <span className="text-lg">🟢</span>
              <span>NORMAL (ปกติ)</span>
              <span className="text-[10px] text-slate-400 font-normal normal-case">
                ไม่มีความเสียหาย อยู่ในเกณฑ์ปกติ
              </span>
            </div>
          </label>

          {/* Warning */}
          <label className="cursor-pointer">
            <input
              type="radio"
              name="status-selection"
              className="hidden peer"
              checked={status === 'warning'}
              onChange={() => setStatus('warning')}
            />
            <div className="text-center py-4 px-3 rounded-lg border-2 border-slate-200 peer-checked:border-amber-500 peer-checked:bg-amber-50 text-slate-700 peer-checked:text-amber-800 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-sm flex flex-col items-center gap-1.5">
              <span className="text-lg">🟡</span>
              <span>WARNING (เฝ้าระวัง)</span>
              <span className="text-[10px] text-slate-400 font-normal normal-case">
                มีคราบน้ำมันซึม หรือเริ่มร้อน
              </span>
            </div>
          </label>

          {/* Critical */}
          <label className="cursor-pointer">
            <input
              type="radio"
              name="status-selection"
              className="hidden peer"
              checked={status === 'critical'}
              onChange={() => setStatus('critical')}
            />
            <div className="text-center py-4 px-3 rounded-lg border-2 border-slate-200 peer-checked:border-rose-500 peer-checked:bg-rose-50 text-slate-700 peer-checked:text-rose-800 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-sm flex flex-col items-center gap-1.5">
              <span className="text-lg">🔴</span>
              <span>CRITICAL (ชำรุดเร่งด่วน)</span>
              <span className="text-[10px] text-slate-400 font-normal normal-case">
                รั่วหนัก เสียงดัง กลิ่นไหม้ รอยร้าว
              </span>
            </div>
          </label>
        </div>

        {/* Detailed Inspection Checklist */}
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wider">
            <Activity className="w-4 h-4 text-indigo-600" />
            <span>Field Inspection Checklist & Parameters</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* Oil level */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                <Droplet className="w-3.5 h-3.5 text-blue-500" />
                ระดับน้ำมันหม้อแปลง (Oil Level)
              </label>
              <select
                value={checklist.oilLevel}
                onChange={(e) =>
                  setChecklist({ ...checklist, oilLevel: e.target.value as any })
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="normal">ระดับปกติ (Normal)</option>
                <option value="low">ระดับต่ำกว่าเกณฑ์ (Low Level)</option>
                <option value="leak">มีรอยรั่วซึม (Oil Leakage)</option>
                <option value="not_checked">ไม่ได้ตรวจสอบ (Not Checked)</option>
              </select>
            </div>

            {/* Temperature */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                <Thermometer className="w-3.5 h-3.5 text-rose-500" />
                อุณหภูมิผิวหม้อแปลง (°C)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value={checklist.temperature}
                  onChange={(e) => setChecklist({ ...checklist, temperature: e.target.value })}
                  placeholder="e.g. 45"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                />
                <span className="text-slate-500 font-bold">°C</span>
              </div>
            </div>

            {/* Sound & Odor */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                เสียงและกลิ่น (Sound & Odor)
              </label>
              <select
                value={checklist.soundOdor}
                onChange={(e) =>
                  setChecklist({ ...checklist, soundOdor: e.target.value as any })
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="normal">เสียงปกติ ไม่มีกลิ่นไหม้</option>
                <option value="abnormal_sound">เสียงฮัมหรือสั่นผิดปกติ</option>
                <option value="burnt_odor">มีกลิ่นไหม้ / น้ำมันฉุน</option>
                <option value="sparking">มีเสียงอาร์ก / ประกายไฟ</option>
              </select>
            </div>

            {/* Bushing */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 text-[11px] uppercase tracking-wide block">
                สภาพลูกถ้วยบุชชิ่ง (Bushings)
              </label>
              <select
                value={checklist.bushingCondition}
                onChange={(e) =>
                  setChecklist({ ...checklist, bushingCondition: e.target.value as any })
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="normal">สะอาด สมบูรณ์ ไม่แตกบิ่น</option>
                <option value="dirty">มีคราบฝุ่นสกปรกเกาะหนา</option>
                <option value="oil_stain">มีคราบน้ำมันซึมรอบข้อต่อ</option>
                <option value="cracked">มีรอยร้าว / แตกบิ่น (อันตราย)</option>
              </select>
            </div>

            {/* Body */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 text-[11px] uppercase tracking-wide block">
                สภาพตัวถังหม้อแปลง (Tank Body)
              </label>
              <select
                value={checklist.bodyCondition}
                onChange={(e) =>
                  setChecklist({ ...checklist, bodyCondition: e.target.value as any })
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="normal">สภาพดี สีไม่หลุดร่อน</option>
                <option value="rust">มีสนิมเกาะบางส่วน</option>
                <option value="damaged">สนิมกัดกร่อนลึก</option>
                <option value="deformed">ตัวถังบวมหรือบิดเบี้ยว</option>
              </select>
            </div>

            {/* Grounding */}
            <div className="space-y-1.5 bg-white p-3.5 rounded-lg border border-slate-200">
              <label className="font-bold text-slate-700 text-[11px] uppercase tracking-wide block">
                ระบบสายดิน (Grounding)
              </label>
              <select
                value={checklist.grounding}
                onChange={(e) =>
                  setChecklist({ ...checklist, grounding: e.target.value as any })
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="normal">ต่อแน่นหนา สภาพสมบูรณ์</option>
                <option value="loose">ข้อต่อหลวมคลอน</option>
                <option value="broken">สายดินขาด / สูญหาย</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div className="pt-1">
            <label className="block font-bold text-slate-700 text-xs uppercase tracking-wider mb-1">
              Notes & Observations (ข้อสังเกตเพิ่มเติม)
            </label>
            <textarea
              value={checklist.additionalNotes}
              onChange={(e) => setChecklist({ ...checklist, additionalNotes: e.target.value })}
              rows={2}
              placeholder="ระบุรายละเอียดเพิ่มเติม..."
              className="w-full p-3 bg-white border border-slate-200 rounded-lg text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Field 4: Location Coordinates */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              4. Location Coordinates (พิกัดตำแหน่ง) <span className="text-rose-500">*</span>
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              ตำแหน่งพิกัด GPS เพื่อการติดตามและการทำแผนที่
            </p>
          </div>

          {/* Auto-detect GPS button */}
          <button
            id="btn-get-gps-coords"
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={isGettingLocation}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition active:scale-95 disabled:opacity-50"
          >
            {isGettingLocation ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span>
              {isGettingLocation ? 'Acquiring GPS...' : '📍 ดึงพิกัดตำแหน่ง GPS'}
            </span>
          </button>
        </div>

        {locationError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{locationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Latitude (ละติจูด)
            </label>
            <input
              id="input-latitude"
              type="text"
              value={latitude}
              onChange={(e) => {
                setLatitude(e.target.value);
                if (errors.location) setErrors((prev) => ({ ...prev, location: '' }));
              }}
              placeholder="e.g. 13.756331"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Longitude (ลองจิจูด)
            </label>
            <input
              id="input-longitude"
              type="text"
              value={longitude}
              onChange={(e) => {
                setLongitude(e.target.value);
                if (errors.location) setErrors((prev) => ({ ...prev, location: '' }));
              }}
              placeholder="e.g. 100.501765"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        {errors.location && (
          <p className="text-xs text-rose-600 font-semibold">{errors.location}</p>
        )}

        {/* Location Status & Map Link */}
        {latitude && longitude && (
          <div className="flex flex-wrap items-center justify-between bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                Coordinates: <strong className="font-mono text-slate-900">{latitude}, {longitude}</strong>
              </span>
              {locationAccuracy && (
                <span className="text-[11px] text-slate-400 font-mono">
                  (±{locationAccuracy}m)
                </span>
              )}
            </div>

            <a
              href={`https://www.google.com/maps?q=${latitude},${longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-bold uppercase tracking-wider hover:underline transition text-xs"
            >
              <span>View on Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Field 5: Site Photograph */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              5. Site Photograph (แนบรูปถ่ายหน้างานจริง)
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              รูปภาพจะถูกจัดเก็บลงใน Google Drive Folder ที่เลือกไว้โดยตรง
            </p>
          </div>

          {photoNotification && (
            <div className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium rounded-md animate-fadeIn flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{photoNotification}</span>
            </div>
          )}
        </div>

        {/* Destination Google Drive Folder Selector Card */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <Folder className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Target Drive Folder:
                </span>
                <span className="font-mono text-[11px] bg-white text-indigo-700 font-bold px-1.5 py-0.2 rounded border border-slate-200">
                  {folderId ? `...${folderId.slice(-8)}` : 'Default'}
                </span>
              </div>
              <p className="font-bold text-xs text-slate-800 truncate">
                {folderName || 'โฟลเดอร์หลักการตรวจสอบ (Default Inspection Folder)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {onOpenFolderModal && (
              <button
                id="btn-open-folder-modal"
                type="button"
                onClick={onOpenFolderModal}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <FolderCog className="w-3.5 h-3.5" />
                <span>เลือกโฟลเดอร์</span>
              </button>
            )}
            <a
              href={`https://drive.google.com/drive/folders/${folderId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 transition"
              title="เปิดดูโฟลเดอร์ใน Google Drive"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Hidden inputs triggered programmatically */}
        {/* 1. Native Mobile Camera capture input */}
        <input
          ref={nativeCameraInputRef}
          id="native-camera-input"
          type="file"
          accept="image/*,image/heic,image/heif"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* 2. File browser / Gallery input */}
        <input
          ref={fileInputRef}
          id="file-upload-input"
          type="file"
          accept="image/*,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
          onChange={handleFileChange}
          className="hidden"
        />

        {photoPreviewUrl ? (
          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 group max-w-xl mx-auto shadow-sm">
            <img
              src={photoPreviewUrl}
              alt="Transformer Site Photo Preview"
              className="w-full max-h-80 object-contain mx-auto"
            />

            {/* Overlay Watermark Info Badge */}
            <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-sm border border-slate-700 text-white px-3 py-1.5 rounded-md text-xs space-y-0.5 font-mono">
              <p className="font-bold text-indigo-400">
                {transformerId ? `ID: ${transformerId}` : 'Transformer Inspection'}
              </p>
              <p className="text-[10px] text-slate-300">
                {inspectionDateTime ? new Date(inspectionDateTime).toLocaleString('th-TH') : ''}
              </p>
              {latitude && longitude && (
                <p className="text-[10px] text-slate-300">
                  GPS: {latitude}, {longitude}
                </p>
              )}
            </div>

            {/* Top right remove / retake buttons */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-800 text-white border border-slate-600 text-xs backdrop-blur-sm transition flex items-center gap-1 cursor-pointer"
                title="ถ่ายรูปใหม่ด้วยกล้องมือถือ"
              >
                <Smartphone className="w-3.5 h-3.5 text-indigo-300" />
                <span className="hidden sm:inline text-xs font-medium">Camera</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-800 text-white border border-slate-600 text-xs backdrop-blur-sm transition flex items-center gap-1 cursor-pointer"
                title="เลือกรูปใหม่"
              >
                <FolderOpen className="w-3.5 h-3.5 text-indigo-300" />
                <span className="hidden sm:inline text-xs font-medium">Browse</span>
              </button>
              <button
                id="btn-remove-photo"
                type="button"
                onClick={handleRemovePhoto}
                className="p-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs shadow transition cursor-pointer"
                title="ลบรูปภาพ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom info bar */}
            <div className="bg-slate-950 px-4 py-2 text-white flex items-center justify-between text-xs border-t border-slate-800">
              <span className="truncate text-slate-300 font-mono">{photoFileName}</span>
              <span className="text-emerald-400 font-medium flex items-center flex-shrink-0 ml-2">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                พร้อมอัปโหลดเข้า Drive
              </span>
            </div>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`w-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 sm:p-8 transition-all text-center cursor-pointer ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/80 scale-[1.01]'
                : 'border-slate-300 bg-slate-50/80 hover:bg-indigo-50/40 hover:border-indigo-400'
            }`}
          >
            <div className="max-w-xl mx-auto space-y-4">
              <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mx-auto border border-indigo-100 shadow-sm group-hover:scale-105 transition-transform">
                <Camera className="w-7 h-7" />
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-800 uppercase tracking-wide">
                  คลิกที่นี่เพื่อแนบรูปถ่ายหน้างาน (Click or Drag to Upload)
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  รองรับการถ่ายรูปจากกล้องมือถือ, เลือกไฟล์ภาพจากเครื่อง, ลากและวาง (Drag & Drop), หรือกด Ctrl+V เพื่อวางรูป
                </p>
              </div>

              {/* Action Buttons Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2" onClick={(e) => e.stopPropagation()}>
                {/* 1. Native Mobile Camera */}
                <button
                  id="btn-native-camera"
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/20 transition active:scale-95 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-indigo-200" />
                  <span>📷 ถ่ายรูปด้วยกล้องมือถือ</span>
                </button>

                {/* 2. File browser / Gallery */}
                <button
                  id="btn-browse-photo"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4 text-slate-600" />
                  <span>📁 เลือกไฟล์จากเครื่อง/คลังภาพ</span>
                </button>

                {/* 3. Live Webcam */}
                <button
                  id="btn-webcam-modal"
                  type="button"
                  onClick={onOpenLiveCamera}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs transition active:scale-95 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-slate-500" />
                  <span>💻 กล้องเว็บแคมในเว็บ (Webcam)</span>
                </button>

                {/* 4. Instant Sample Photo generator */}
                <button
                  id="btn-sample-photo"
                  type="button"
                  onClick={handleUseSamplePhoto}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-xs transition active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>✨ ใช้ภาพตัวอย่างจำลองหน้างาน</span>
                </button>
              </div>

              {/* Paste notification tip */}
              <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
                <Copy className="w-3 h-3" />
                <span>หรือแคปเจอร์หน้าจอแล้วกด <strong>Ctrl + V</strong> (หรือ <strong>Cmd + V</strong>) เพื่อวางรูปภาพได้ทันที</span>
              </div>

              {isCompressing && (
                <div className="text-xs text-indigo-700 flex items-center justify-center gap-1.5 pt-2 font-medium bg-indigo-50 py-2 rounded-lg border border-indigo-100">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                  <span>กำลังปรับปรุงและย่อขนาดรูปภาพให้เหมาะสม...</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sync to Cloud Database Button - Geometric Balance style */}
      <div className="pt-2">
        <button
          id="btn-submit-inspection"
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold text-base sm:text-lg shadow-lg shadow-indigo-200 flex justify-center items-center gap-3 transition-transform active:scale-[0.98] cursor-pointer"
        >
          <span>Sync to Cloud Database (บันทึกรายงานผล)</span>
          <Send className="w-5 h-5" />
        </button>
      </div>
    </form>
  );
};
