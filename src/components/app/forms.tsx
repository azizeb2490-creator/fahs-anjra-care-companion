import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { EntityForm, type Field, type Values } from "./EntityForm";
import { useCollection, useSave, useRemove } from "@/lib/data-hooks";
import {
  APPT_CATEGORIES, APPT_STATUS, DESTINATIONS, MOVEMENT_TYPES, NOTE_CATEGORIES, RECORD_STATUS, RECORD_TYPES,
  RESIDENT_STATUS, STAFF_ROLES, STAFF_STATUS, type Col, type Resident, type Staff,
} from "@/lib/types";
import { todayISO, nowTime } from "@/lib/dates";

type Kind = "resident" | "movement" | "staff" | "record" | "appointment" | "note";
const COL: Record<Kind, Col> = {
  resident: "residents", movement: "resident_movements", staff: "staff", record: "staff_records", appointment: "appointments", note: "daily_notes",
};
const TITLE: Record<Kind, string> = {
  resident: "Fiche résident", movement: "Entrée / sortie résident", staff: "Fiche employé",
  record: "Mouvement du personnel", appointment: "Rendez-vous", note: "Transmission",
};

type OpenFn = (kind: Kind, initial?: Values) => void;
const Ctx = createContext<OpenFn>(() => {});
export const useOpenForm = () => useContext(Ctx);

function FormHost({ kind, initial, onClose }: { kind: Kind; initial: Values; onClose: () => void }) {
  const residents = useCollection<Resident>("residents").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const save = useSave(COL[kind]);
  const remove = useRemove(COL[kind]);
  const resOpts = residents.map((r) => ({ value: r.id, label: `${r.firstName} ${r.lastName}${r.room ? ` · ch. ${r.room}` : ""}` }));
  const staffOpts = staff.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName} · ${s.role}` }));
  const staffNames = staff.map((s) => `${s.firstName} ${s.lastName}`);

  const fields: Record<Kind, Field[]> = {
    resident: [
      { name: "firstName", label: "Prénom", half: true, required: true }, { name: "lastName", label: "Nom", half: true, required: true },
      { name: "birthDate", label: "Date de naissance", type: "date", half: true }, { name: "room", label: "Chambre", half: true },
      { name: "admissionDate", label: "Date d'admission", type: "date", half: true }, { name: "departureDate", label: "Départ définitif", type: "date", half: true },
      { name: "status", label: "Statut actuel", type: "select", options: RESIDENT_STATUS },
      { name: "dietaryNotes", label: "Régime / allergies / notes importantes", type: "textarea" },
      { name: "contacts", label: "Contacts d'urgence / famille", type: "contacts" },
    ],
    movement: [
      { name: "residentId", label: "Résident", type: "select", options: resOpts, required: true },
      { name: "movementType", label: "Type de mouvement", type: "select", options: MOVEMENT_TYPES, required: true },
      { name: "exitDate", label: "Date de sortie", type: "date", half: true }, { name: "exitTime", label: "Heure de sortie", type: "time", half: true },
      { name: "returnDate", label: "Date de retour", type: "date", half: true }, { name: "returnTime", label: "Heure de retour", type: "time", half: true },
      { name: "isReturned", label: "Le résident est rentré", type: "checkbox" },
      { name: "destination", label: "Destination", suggestions: DESTINATIONS },
      { name: "companion", label: "Accompagnant / contact", suggestions: staffNames.slice(0, 4) },
      { name: "notes", label: "Observations", type: "textarea" },
    ],
    staff: [
      { name: "firstName", label: "Prénom", half: true, required: true }, { name: "lastName", label: "Nom", half: true, required: true },
      { name: "role", label: "Poste", suggestions: STAFF_ROLES }, { name: "phone", label: "Téléphone", type: "tel", half: true },
      { name: "status", label: "Statut", type: "select", options: STAFF_STATUS, half: true },
      { name: "hireDate", label: "Date d'embauche", type: "date", half: true }, { name: "endDate", label: "Date de départ", type: "date", half: true },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    record: [
      { name: "staffId", label: "Employé", type: "select", options: staffOpts, required: true },
      { name: "recordType", label: "Type", type: "select", options: RECORD_TYPES, half: true, required: true },
      { name: "status", label: "Statut", type: "select", options: RECORD_STATUS, half: true },
      { name: "startDate", label: "Date (début)", type: "date", half: true, required: true }, { name: "endDate", label: "Date de fin", type: "date", half: true },
      { name: "arrivalTime", label: "Heure d'arrivée", type: "time", half: true }, { name: "departureTime", label: "Heure de départ", type: "time", half: true },
      { name: "replacementName", label: "Remplaçant (employé ou externe)", suggestions: staffNames },
      { name: "notes", label: "Motif / notes", type: "textarea" },
    ],
    appointment: [
      { name: "residentId", label: "Résident", type: "select", options: resOpts, required: true },
      { name: "category", label: "Catégorie", type: "select", options: APPT_CATEGORIES, half: true },
      { name: "status", label: "Statut", type: "select", options: APPT_STATUS, half: true },
      { name: "date", label: "Date", type: "date", half: true, required: true }, { name: "time", label: "Heure", type: "time", half: true },
      { name: "location", label: "Lieu / destination", suggestions: ["Hôpital Mohammed V, Tanger", "Centre de santé Fahs-Anjra", "Commune Fahs-Anjra"] },
      { name: "companion", label: "Accompagnant prévu", half: true, suggestions: staffNames.slice(0, 3) },
      { name: "transport", label: "Transport", half: true, suggestions: ["Taxi", "Ambulance", "Véhicule du centre", "Famille"] },
      { name: "notes", label: "Notes / compte-rendu", type: "textarea" },
    ],
    note: [
      { name: "date", label: "Date", type: "date", half: true, required: true },
      { name: "category", label: "Catégorie", type: "select", options: NOTE_CATEGORIES, half: true },
      { name: "author", label: "Auteur" },
      { name: "content", label: "Note", type: "textarea", required: true },
    ],
  };

  const submit = async (v: Values) => {
    const data = { ...v };
    if ("residentId" in data) {
      const r = residents.find((x) => x.id === data["residentId"]);
      if (r) data["residentName"] = `${r.firstName} ${r.lastName}`;
    }
    if ("staffId" in data) {
      const s = staff.find((x) => x.id === data["staffId"]);
      if (s) data["staffName"] = `${s.firstName} ${s.lastName}`;
    }
    const id = initial["id"] as string | undefined;
    await save.mutateAsync(id ? { id, data } : { data });
    toast.success("Enregistré");
  };
  const id = initial["id"] as string | undefined;
  return (
    <EntityForm open onOpenChange={(o) => !o && onClose()} title={(id ? "Modifier · " : "Nouveau · ") + TITLE[kind]}
      fields={fields[kind]} initial={initial} onSubmit={submit}
      {...(id ? { onDelete: () => remove.mutate(id, { onSuccess: () => toast.success("Supprimé") }) } : {})} />
  );
}

const DEFAULTS: Record<Kind, () => Values> = {
  resident: () => ({ status: "Présent", admissionDate: todayISO(), contacts: [] }),
  movement: () => ({ movementType: "Sortie", exitDate: todayISO(), exitTime: nowTime(), returnDate: todayISO(), isReturned: false }),
  staff: () => ({ status: "Actif", hireDate: todayISO() }),
  record: () => ({ recordType: "presence", status: "En cours", startDate: todayISO(), endDate: todayISO(), arrivalTime: nowTime() }),
  appointment: () => ({ category: "Médecin", status: "Programmé", date: todayISO() }),
  note: () => ({ date: todayISO(), category: "Général" }),
};

export function FormProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ kind: Kind; initial: Values; key: number } | null>(null);
  const open: OpenFn = (kind, initial) => setState({ kind, initial: { ...DEFAULTS[kind](), ...initial }, key: Date.now() });
  return (
    <Ctx.Provider value={open}>
      {children}
      {state && <FormHost key={state.key} kind={state.kind} initial={state.initial} onClose={() => setState(null)} />}
    </Ctx.Provider>
  );
}
