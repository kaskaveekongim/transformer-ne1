export type InspectionStatus = 'normal' | 'warning' | 'critical';

export interface InspectionChecklist {
  oilLevel: 'normal' | 'low' | 'leak' | 'not_checked';
  temperature: string; // e.g. "45°C" or number
  bushingCondition: 'normal' | 'cracked' | 'dirty' | 'oil_stain';
  bodyCondition: 'normal' | 'rust' | 'damaged' | 'deformed';
  soundOdor: 'normal' | 'abnormal_sound' | 'burnt_odor' | 'sparking';
  grounding: 'normal' | 'loose' | 'broken';
  additionalNotes: string;
}

export interface InspectionFormData {
  transformerId: string;
  inspectionDateTime: string; // ISO string or Thai formatted date
  status: InspectionStatus;
  statusNotes: string;
  checklist: InspectionChecklist;
  latitude: string;
  longitude: string;
  locationAccuracy?: number;
  photoBlob?: Blob | null;
  photoPreviewUrl?: string;
  photoFileName?: string;
}

export interface SheetInspectionRow {
  rowNumber: number;
  dateTime: string;
  transformerId: string;
  status: string;
  details: string;
  coordinates: string;
  mapsUrl: string;
  driveFileUrl: string;
  driveFileId: string;
  inspectorEmail: string;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}
