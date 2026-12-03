export type Col = "residents" | "resident_movements" | "staff" | "staff_records" | "appointments" | "daily_notes";

export interface Contact { name: string; relation: string; phone: string }
export interface Resident {
  id: string; firstName: string; lastName: string; birthDate: string; room: string;
  admissionDate: string; departureDate: string; status: string; dietaryNotes: string;
  contacts: Contact[]; updatedAt?: string;
}
export interface ResidentMovement {
  id: string; residentId: string; residentName: string; movementType: string;
  exitDate: string; exitTime: string; returnDate: string; returnTime: string;
  destination: string; companion: string; notes: string; isReturned: boolean;
}
export interface Staff {
  id: string; firstName: string; lastName: string; role: string; phone: string;
  hireDate: string; endDate: string; status: string; notes: string;
}
export interface StaffRecord {
  id: string; staffId: string; staffName: string; recordType: string; startDate: string;
  endDate: string; arrivalTime: string; departureTime: string; replacementName: string;
  status: string; notes: string;
}
export interface Appointment {
  id: string; residentId: string; residentName: string; category: string; date: string;
  time: string; location: string; companion: string; transport: string; status: string; notes: string;
}
export interface DailyNote { id: string; date: string; content: string; category: string; author: string }

export const RESIDENT_STATUS = ["Présent", "En sortie quotidienne", "En séjour familial / voyage", "Hospitalisé", "Parti"];
export const MOVEMENT_TYPES = ["Sortie", "Retour / Entrée", "Admission", "Départ définitif"];
export const DESTINATIONS = ["Balade commune Fahs-Anjra", "Médecin", "Hôpital Tanger", "Visite familiale", "Voyage", "Courses / démarche"];
export const STAFF_ROLES = ["Ménage", "Cuisine", "Aide aux personnes âgées", "Administration / Autre"];
export const STAFF_STATUS = ["Actif", "En congé", "En arrêt maladie", "Absent", "Ancien employé"];
export const RECORD_TYPES = [
  { value: "presence", label: "Présence" },
  { value: "conge", label: "Congé" },
  { value: "maladie", label: "Arrêt maladie" },
  { value: "absence", label: "Absence" },
];
export const RECORD_STATUS = ["Prévu", "En cours", "Terminé"];
export const APPT_CATEGORIES = ["Médecin", "Hôpital", "Voyage / Visite familiale", "Démarche administrative / Autre"];
export const APPT_STATUS = ["Programmé", "Confirmé", "Effectué", "Reporté", "Annulé"];
export const NOTE_CATEGORIES = ["Général", "Cuisine", "Familles", "Soins", "Administratif"];

export const recordLabel = (v: string) => RECORD_TYPES.find((r) => r.value === v)?.label ?? v;
