import { biText, type BiText, type BiValue } from "./bi";

export type Col =
  | "residents"
  | "resident_movements"
  | "staff"
  | "staff_records"
  | "appointments"
  | "daily_notes"
  | "attestation_templates"
  | "attestations";

export interface AttestationCustomField {
  key: string;
  label: BiText;
  type?: "text" | "date" | "textarea";
  required?: boolean;
  placeholder?: BiText;
}

export type AttestationSubjectType = "resident" | "staff" | "other";

export interface AttestationTemplate {
  id: string;
  code: string;
  title: BiText;
  description?: BiText;
  category?: string;
  subjectType?: AttestationSubjectType;
  bodyTemplate: BiText;
  customFields: AttestationCustomField[];
  active: boolean;
  updatedAt: string;
}

export interface Attestation {
  id: string;
  reference: string;
  templateId: string;
  templateCode: string;
  templateTitle: BiText;
  subjectType?: AttestationSubjectType;
  residentId?: string;
  residentSnapshot?: { fullName: BiText; birthDate?: string; room?: string };
  staffId?: string;
  staffSnapshot?: { fullName: BiText; role?: BiText; hireDate?: string };
  subjectName?: BiText;
  langMode: "fr" | "ar" | "bilingual";
  customValues: Record<string, string>;
  resolvedBody: BiText;
  issuedDate: string;
  createdAt: string;
}

export interface Contact {
  name: BiText;
  relation: BiText;
  phone: string;
}

export interface Resident {
  id: string;
  firstName: BiText;
  lastName: BiText;
  birthDate: string;
  room: string;
  address?: BiText;
  admissionDate: string;
  departureDate: string;
  status: string;
  dietaryNotes: BiText;
  contacts: Contact[];
  updatedAt?: string;
}

export interface ResidentMovement {
  id: string;
  residentId: string;
  residentName: BiText;
  movementType: string;
  exitDate: string;
  exitTime: string;
  returnDate: string;
  returnTime: string;
  destination: BiText;
  companion: BiText;
  notes: BiText;
  isReturned: boolean;
}

export interface Staff {
  id: string;
  firstName: BiText;
  lastName: BiText;
  role: BiText;
  phone: string;
  address?: BiText;
  hireDate: string;
  endDate: string;
  status: string;
  notes: BiText;
}

export interface StaffRecord {
  id: string;
  staffId: string;
  staffName: BiText;
  recordType: string;
  startDate: string;
  endDate: string;
  arrivalTime: string;
  departureTime: string;
  replacementName: BiText;
  status: string;
  notes: BiText;
}

export interface Appointment {
  id: string;
  residentId: string;
  residentName: BiText;
  category: string;
  date: string;
  time: string;
  location: BiText;
  companion: BiText;
  transport: BiText;
  status: string;
  notes: BiText;
}

export interface DailyNote {
  id: string;
  date: string;
  content: BiText;
  category: string;
  author: BiText;
}

// Canonical stored values — kept stable so day-logic and StatusBadge stay backward-compatible.
export const RESIDENT_STATUS = [
  "Présent",
  "En sortie quotidienne",
  "En séjour familial / voyage",
  "Hospitalisé",
  "Parti",
];
export const MOVEMENT_TYPES = ["Sortie", "Retour / Entrée", "Admission", "Départ définitif"];
export const STAFF_STATUS = ["Actif", "En congé", "En arrêt maladie", "Absent", "Ancien employé"];
export const RECORD_TYPES = [
  { value: "presence", label: "Présence" },
  { value: "conge", label: "Congé" },
  { value: "maladie", label: "Arrêt maladie" },
  { value: "absence", label: "Absence" },
];
export const RECORD_STATUS = ["Prévu", "En cours", "Terminé"];
export const APPT_CATEGORIES = [
  "Médecin",
  "Hôpital",
  "Voyage / Visite familiale",
  "Démarche administrative / Autre",
];
export const APPT_STATUS = ["Programmé", "Confirmé", "Effectué", "Reporté", "Annulé"];
export const NOTE_CATEGORIES = ["Général", "Cuisine", "Familles", "Soins", "Administratif"];

export const DESTINATIONS: BiValue[] = [
  biText("Balade commune Fahs-Anjra", "نزهة بجماعة فحص أنجرة"),
  biText("Médecin", "الطبيب"),
  biText("Hôpital Tanger", "مستشفى طنجة"),
  biText("Visite familiale", "زيارة عائلية"),
  biText("Voyage", "سفر"),
  biText("Courses / démarche", "قضاء أغراض / مسطرة إدارية"),
];

export const STAFF_ROLES: BiValue[] = [
  biText("Ménage", "النظافة"),
  biText("Cuisine", "المطبخ"),
  biText("Aide aux personnes âgées", "مساعدة المسنين"),
  biText("Administration / Autre", "الإدارة / آخر"),
];

export const APPT_LOCATIONS: BiValue[] = [
  biText("Hôpital Mohammed V, Tanger", "مستشفى محمد الخامس، طنجة"),
  biText("Centre de santé Fahs-Anjra", "المركز الصحي فحص أنجرة"),
  biText("Commune Fahs-Anjra", "جماعة فحص أنجرة"),
];

export const TRANSPORT_OPTIONS: BiValue[] = [
  biText("Taxi", "سيارة أجرة"),
  biText("Ambulance", "سيارة إسعاف"),
  biText("Véhicule du centre", "سيارة المركز"),
  biText("Famille", "العائلة"),
];

export const recordLabel = (v: string) => RECORD_TYPES.find((r) => r.value === v)?.label ?? v;
