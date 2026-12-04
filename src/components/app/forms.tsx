import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { EntityForm, type Field, type Values } from "./EntityForm";
import { useCollection, useSave, useRemove } from "@/lib/data-hooks";
import { joinBi, pickBi } from "@/lib/bi";
import { useI18n } from "@/lib/i18n";
import {
  APPT_CATEGORIES,
  APPT_LOCATIONS,
  APPT_STATUS,
  DESTINATIONS,
  MOVEMENT_TYPES,
  NOTE_CATEGORIES,
  RECORD_STATUS,
  RECORD_TYPES,
  RESIDENT_STATUS,
  STAFF_ROLES,
  STAFF_STATUS,
  TRANSPORT_OPTIONS,
  type Col,
  type Resident,
  type Staff,
} from "@/lib/types";
import { todayISO, nowTime } from "@/lib/dates";

type Kind = "resident" | "movement" | "staff" | "record" | "appointment" | "note";
const COL: Record<Kind, Col> = {
  resident: "residents",
  movement: "resident_movements",
  staff: "staff",
  record: "staff_records",
  appointment: "appointments",
  note: "daily_notes",
};

type OpenFn = (kind: Kind, initial?: Values) => void;
const Ctx = createContext<OpenFn>(() => {});
export const useOpenForm = () => useContext(Ctx);

function FormHost({
  kind,
  initial,
  onClose,
}: {
  kind: Kind;
  initial: Values;
  onClose: () => void;
}) {
  const { lang, t, tv } = useI18n();
  const residents = useCollection<Resident>("residents").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const save = useSave(COL[kind]);
  const remove = useRemove(COL[kind]);

  const titleMap: Record<Kind, string> = {
    resident: t.forms.residentTitle,
    movement: t.forms.movementTitle,
    staff: t.forms.staffTitle,
    record: t.forms.recordTitle,
    appointment: t.forms.appointmentTitle,
    note: t.forms.noteTitle,
  };

  const opt = (list: string[]) => list.map((value) => ({ value, label: tv(value) }));
  const resOpts = residents.map((r) => ({
    value: r.id,
    label: `${pickBi(joinBi(r.firstName, r.lastName), lang)}${r.room ? ` · ${t.common.roomPrefix} ${r.room}` : ""}`,
  }));
  const staffOpts = staff.map((s) => ({
    value: s.id,
    label: `${pickBi(joinBi(s.firstName, s.lastName), lang)}${s.role ? ` · ${pickBi(s.role, lang)}` : ""}`,
  }));
  const staffNamesBi = staff.map((s) => joinBi(s.firstName, s.lastName));

  const fields: Record<Kind, Field[]> = {
    resident: [
      { name: "firstName", label: t.forms.firstName, type: "bilingual", required: true },
      { name: "lastName", label: t.forms.lastName, type: "bilingual", required: true },
      { name: "birthDate", label: t.forms.birthDate, type: "date", half: true },
      { name: "room", label: t.forms.room, half: true },
      { name: "address", label: t.forms.address, type: "bilingual" },
      { name: "admissionDate", label: t.forms.admissionDate, type: "date", half: true },
      { name: "departureDate", label: t.forms.departureDate, type: "date", half: true },
      {
        name: "status",
        label: t.forms.currentStatus,
        type: "select",
        options: opt(RESIDENT_STATUS),
      },
      { name: "dietaryNotes", label: t.forms.dietaryNotes, type: "bilingual-textarea" },
      { name: "contacts", label: t.forms.contacts, type: "contacts" },
    ],
    movement: [
      {
        name: "residentId",
        label: t.forms.resident,
        type: "select",
        options: resOpts,
        required: true,
      },
      {
        name: "movementType",
        label: t.forms.movementType,
        type: "select",
        options: opt(MOVEMENT_TYPES),
        required: true,
      },
      { name: "exitDate", label: t.forms.exitDate, type: "date", half: true },
      { name: "exitTime", label: t.forms.exitTime, type: "time", half: true },
      { name: "returnDate", label: t.forms.returnDate, type: "date", half: true },
      { name: "returnTime", label: t.forms.returnTime, type: "time", half: true },
      { name: "isReturned", label: t.forms.isReturned, type: "checkbox" },
      {
        name: "destination",
        label: t.forms.destination,
        type: "bilingual",
        suggestions: DESTINATIONS,
      },
      {
        name: "companion",
        label: t.forms.companion,
        type: "bilingual",
        suggestions: staffNamesBi.slice(0, 4),
      },
      { name: "notes", label: t.forms.observations, type: "bilingual-textarea" },
    ],
    staff: [
      { name: "firstName", label: t.forms.firstName, type: "bilingual", required: true },
      { name: "lastName", label: t.forms.lastName, type: "bilingual", required: true },
      { name: "role", label: t.forms.role, type: "bilingual", suggestions: STAFF_ROLES },
      { name: "phone", label: t.forms.phone, type: "tel", half: true },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(STAFF_STATUS),
        half: true,
      },
      { name: "address", label: t.forms.address, type: "bilingual" },
      { name: "hireDate", label: t.forms.hireDate, type: "date", half: true },
      { name: "endDate", label: t.forms.endDate, type: "date", half: true },
      { name: "notes", label: t.forms.notes, type: "bilingual-textarea" },
    ],
    record: [
      {
        name: "staffId",
        label: t.forms.employee,
        type: "select",
        options: staffOpts,
        required: true,
      },
      {
        name: "recordType",
        label: t.forms.type,
        type: "select",
        options: RECORD_TYPES.map((r) => ({ value: r.value, label: tv(r.value) })),
        half: true,
        required: true,
      },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(RECORD_STATUS),
        half: true,
      },
      { name: "startDate", label: t.forms.startDate, type: "date", half: true, required: true },
      { name: "endDate", label: t.forms.recordEndDate, type: "date", half: true },
      { name: "arrivalTime", label: t.forms.arrivalTime, type: "time", half: true },
      { name: "departureTime", label: t.forms.departureTime, type: "time", half: true },
      {
        name: "replacementName",
        label: t.forms.replacement,
        type: "bilingual",
        suggestions: staffNamesBi,
      },
      { name: "notes", label: t.forms.reasonNotes, type: "bilingual-textarea" },
    ],
    appointment: [
      {
        name: "residentId",
        label: t.forms.resident,
        type: "select",
        options: resOpts,
        required: true,
      },
      {
        name: "category",
        label: t.forms.category,
        type: "select",
        options: opt(APPT_CATEGORIES),
        half: true,
      },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(APPT_STATUS),
        half: true,
      },
      { name: "date", label: t.forms.date, type: "date", half: true, required: true },
      { name: "time", label: t.forms.time, type: "time", half: true },
      { name: "location", label: t.forms.location, type: "bilingual", suggestions: APPT_LOCATIONS },
      {
        name: "companion",
        label: t.forms.plannedCompanion,
        type: "bilingual",
        suggestions: staffNamesBi.slice(0, 3),
      },
      {
        name: "transport",
        label: t.forms.transport,
        type: "bilingual",
        suggestions: TRANSPORT_OPTIONS,
      },
      { name: "notes", label: t.forms.apptNotes, type: "bilingual-textarea" },
    ],
    note: [
      { name: "date", label: t.forms.date, type: "date", half: true, required: true },
      {
        name: "category",
        label: t.forms.category,
        type: "select",
        options: opt(NOTE_CATEGORIES),
        half: true,
      },
      { name: "author", label: t.forms.author, type: "bilingual" },
      { name: "content", label: t.forms.noteContent, type: "bilingual-textarea", required: true },
    ],
  };

  const submit = async (v: Values) => {
    const data = { ...v };
    if ("residentId" in data) {
      const r = residents.find((x) => x.id === data["residentId"]);
      if (r) data["residentName"] = joinBi(r.firstName, r.lastName);
    }
    if ("staffId" in data) {
      const s = staff.find((x) => x.id === data["staffId"]);
      if (s) data["staffName"] = joinBi(s.firstName, s.lastName);
    }
    const id = initial["id"] as string | undefined;
    await save.mutateAsync(id ? { id, data } : { data });
    toast.success(t.common.saved);
  };

  const id = initial["id"] as string | undefined;
  return (
    <EntityForm
      open
      onOpenChange={(o) => !o && onClose()}
      title={(id ? t.common.editPrefix : t.common.newPrefix) + titleMap[kind]}
      fields={fields[kind]}
      initial={initial}
      onSubmit={submit}
      {...(id
        ? {
            onDelete: () => remove.mutate(id, { onSuccess: () => toast.success(t.common.deleted) }),
          }
        : {})}
    />
  );
}

const DEFAULTS: Record<Kind, () => Values> = {
  resident: () => ({ status: "Présent", admissionDate: todayISO(), contacts: [] }),
  movement: () => ({
    movementType: "Sortie",
    exitDate: todayISO(),
    exitTime: nowTime(),
    returnDate: todayISO(),
    isReturned: false,
  }),
  staff: () => ({ status: "Actif", hireDate: todayISO() }),
  record: () => ({
    recordType: "presence",
    status: "En cours",
    startDate: todayISO(),
    endDate: todayISO(),
    arrivalTime: nowTime(),
  }),
  appointment: () => ({ category: "Médecin", status: "Programmé", date: todayISO() }),
  note: () => ({ date: todayISO(), category: "Général" }),
};

export function FormProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ kind: Kind; initial: Values; key: number } | null>(null);
  const open: OpenFn = (kind, initial) =>
    setState({ kind, initial: { ...DEFAULTS[kind](), ...initial }, key: Date.now() });
  return (
    <Ctx.Provider value={open}>
      {children}
      {state && (
        <FormHost
          key={state.key}
          kind={state.kind}
          initial={state.initial}
          onClose={() => setState(null)}
        />
      )}
    </Ctx.Provider>
  );
}
