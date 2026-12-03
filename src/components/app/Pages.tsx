import { Plus, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCollection, useSave } from "@/lib/data-hooks";
import type { Appointment, DailyNote, Resident, ResidentMovement, Staff, StaffRecord } from "@/lib/types";
import { RECORD_TYPES, recordLabel } from "@/lib/types";
import { ageFrom, formatLong, formatShort, nowTime, todayISO } from "@/lib/dates";
import { PageHeader, useSelectedDate } from "./AppShell";
import { DataTable } from "./DataTable";
import { StatusBadge } from "./StatusBadge";
import { useOpenForm } from "./forms";
import { DateBar } from "./DateBar";

const sortDesc = <T,>(rows: T[], k: (r: T) => string) => [...rows].sort((a, b) => k(b).localeCompare(k(a)));

export function ResidentsPage() {
  const open = useOpenForm();
  const rows = useCollection<Resident>("residents").data ?? [];
  return (
    <>
      <PageHeader title="Résidents" subtitle={`${rows.filter((r) => r.status !== "Parti").length} résidents actuellement`}
        actions={<Button size="sm" onClick={() => open("resident")}><Plus className="size-4" /> Nouveau résident</Button>} />
      <DataTable csvName="residents" rows={[...rows].sort((a, b) => (a.room || "").localeCompare(b.room || ""))} onRowClick={(r) => open("resident", { ...r })}
        columns={[
          { key: "name", label: "Résident", csv: (r) => `${r.firstName} ${r.lastName}`, render: (r) => <span className="font-medium">{r.firstName} {r.lastName}</span> },
          { key: "room", label: "Chambre" },
          { key: "age", label: "Âge", csv: (r) => ageFrom(r.birthDate) ?? "" },
          { key: "admissionDate", label: "Admission", csv: (r) => r.admissionDate, render: (r) => formatShort(r.admissionDate) },
          { key: "status", label: "Statut", render: (r) => <StatusBadge label={r.status} /> },
          { key: "dietaryNotes", label: "Régime / notes", className: "max-w-56 truncate" },
          { key: "contacts", label: "Contact famille", csv: (r) => (r.contacts ?? []).map((c) => `${c.name} (${c.relation}) ${c.phone}`).join(" / ") },
        ]} />
    </>
  );
}

export function MovementsPage() {
  const open = useOpenForm();
  const rows = useCollection<ResidentMovement>("resident_movements").data ?? [];
  const save = useSave("resident_movements");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const list = sortDesc(onlyOpen ? rows.filter((m) => m.movementType === "Sortie" && !m.isReturned) : rows, (m) => `${m.exitDate}${m.exitTime}`);
  return (
    <>
      <PageHeader title="Journal des entrées et sorties" subtitle="Sorties quotidiennes, retours, admissions et départs définitifs"
        actions={<Button size="sm" onClick={() => open("movement")}><Plus className="size-4" /> Nouveau mouvement</Button>} />
      <DataTable csvName="mouvements-residents" rows={list} onRowClick={(m) => open("movement", { ...m })}
        toolbar={<Button size="sm" variant={onlyOpen ? "default" : "outline"} onClick={() => setOnlyOpen(!onlyOpen)}>Sorties en cours</Button>}
        columns={[
          { key: "residentName", label: "Résident", render: (m) => <span className="font-medium">{m.residentName}</span> },
          { key: "movementType", label: "Type", render: (m) => <StatusBadge label={m.movementType} /> },
          { key: "exit", label: "Sortie", csv: (m) => `${m.exitDate} ${m.exitTime}`, render: (m) => `${formatShort(m.exitDate)} ${m.exitTime}` },
          { key: "ret", label: "Retour", csv: (m) => `${m.returnDate} ${m.returnTime}`, render: (m) => `${formatShort(m.returnDate)} ${m.returnTime}` },
          { key: "destination", label: "Destination" },
          { key: "companion", label: "Accompagnant" },
          { key: "isReturned", label: "État", csv: (m) => (m.isReturned ? "Rentré" : "En sortie"), render: (m) => m.movementType !== "Sortie" ? "—" : m.isReturned ? <StatusBadge label="Rentré" /> : (
            <Button size="sm" variant="outline" className="h-7" onClick={(e) => { e.stopPropagation(); save.mutate({ id: m.id, data: { isReturned: true, returnDate: todayISO(), returnTime: nowTime() } }, { onSuccess: () => toast.success("Retour enregistré") }); }}>
              <Check className="size-3.5" /> Marquer comme rentré
            </Button>) },
        ]} />
    </>
  );
}

export function StaffPage() {
  const open = useOpenForm();
  const staff = useCollection<Staff>("staff").data ?? [];
  const records = useCollection<StaffRecord>("staff_records").data ?? [];
  const [type, setType] = useState("");
  return (
    <div className="space-y-6">
      <div>
        <PageHeader title="Personnel" subtitle={`${staff.filter((s) => s.status !== "Ancien employé").length} employés`}
          actions={<><Button size="sm" variant="secondary" onClick={() => open("record")}><Plus className="size-4" /> Pointage / absence</Button><Button size="sm" onClick={() => open("staff")}><Plus className="size-4" /> Nouvel employé</Button></>} />
        <DataTable csvName="personnel" rows={staff} onRowClick={(s) => open("staff", { ...s })}
          columns={[
            { key: "name", label: "Employé", csv: (s) => `${s.firstName} ${s.lastName}`, render: (s) => <span className="font-medium">{s.firstName} {s.lastName}</span> },
            { key: "role", label: "Poste" }, { key: "phone", label: "Téléphone" },
            { key: "hireDate", label: "Embauche", render: (s) => formatShort(s.hireDate) },
            { key: "status", label: "Statut", render: (s) => <StatusBadge label={s.status} /> },
          ]} />
      </div>
      <div>
        <h2 className="mb-2 text-sm font-semibold">Présences, congés, maladies et remplacements</h2>
        <DataTable csvName="presences-personnel" rows={sortDesc(type ? records.filter((r) => r.recordType === type) : records, (r) => r.startDate)} onRowClick={(r) => open("record", { ...r })}
          toolbar={<div className="flex gap-1">{[{ value: "", label: "Tous" }, ...RECORD_TYPES].map((t) => <Button key={t.value} size="sm" variant={type === t.value ? "default" : "outline"} onClick={() => setType(t.value)}>{t.label}</Button>)}</div>}
          columns={[
            { key: "staffName", label: "Employé", render: (r) => <span className="font-medium">{r.staffName}</span> },
            { key: "recordType", label: "Type", csv: (r) => recordLabel(r.recordType), render: (r) => <StatusBadge label={recordLabel(r.recordType)} /> },
            { key: "period", label: "Période", csv: (r) => `${r.startDate} → ${r.endDate}`, render: (r) => r.startDate === r.endDate || !r.endDate ? formatShort(r.startDate) : `${formatShort(r.startDate)} → ${formatShort(r.endDate)}` },
            { key: "hours", label: "Arrivée / départ", csv: (r) => `${r.arrivalTime} - ${r.departureTime}`, render: (r) => r.recordType === "presence" ? `${r.arrivalTime || "—"} → ${r.departureTime || "—"}` : "—" },
            { key: "replacementName", label: "Remplaçant" },
            { key: "status", label: "Statut", render: (r) => <StatusBadge label={r.status} /> },
            { key: "notes", label: "Notes", className: "max-w-48 truncate" },
          ]} />
      </div>
    </div>
  );
}

export function AppointmentsPage() {
  const open = useOpenForm();
  const rows = useCollection<Appointment>("appointments").data ?? [];
  const [upcoming, setUpcoming] = useState(true);
  const t = todayISO();
  const list = (upcoming ? rows.filter((a) => a.date >= t) : rows).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return (
    <>
      <PageHeader title="Rendez-vous des résidents" subtitle="Médecin, hôpital, visites familiales, démarches"
        actions={<Button size="sm" onClick={() => open("appointment")}><Plus className="size-4" /> Nouveau RDV</Button>} />
      <DataTable csvName="rendez-vous" rows={upcoming ? list : list.reverse()} onRowClick={(a) => open("appointment", { ...a })}
        toolbar={<Button size="sm" variant="outline" onClick={() => setUpcoming(!upcoming)}>{upcoming ? "À venir" : "Tous"}</Button>}
        columns={[
          { key: "when", label: "Date", csv: (a) => `${a.date} ${a.time}`, render: (a) => <span className="tabular-nums">{formatShort(a.date)} · {a.time || "—"}</span> },
          { key: "residentName", label: "Résident", render: (a) => <span className="font-medium">{a.residentName}</span> },
          { key: "category", label: "Catégorie", render: (a) => <StatusBadge label={a.category} /> },
          { key: "location", label: "Lieu" }, { key: "companion", label: "Accompagnant" }, { key: "transport", label: "Transport" },
          { key: "status", label: "Statut", render: (a) => <StatusBadge label={a.status} /> },
        ]} />
    </>
  );
}

export function NotesPage() {
  const open = useOpenForm();
  const { date } = useSelectedDate();
  const rows = (useCollection<DailyNote>("daily_notes").data ?? []).filter((n) => n.date === date);
  return (
    <>
      <PageHeader title="Cahier de transmissions" subtitle={formatLong(date)}
        actions={<><DateBar /><Button size="sm" onClick={() => open("note", { date })}><Plus className="size-4" /> Nouvelle note</Button></>} />
      <DataTable csvName={`transmissions-${date}`} rows={rows} onRowClick={(n) => open("note", { ...n })} empty="Aucune transmission pour ce jour."
        columns={[
          { key: "category", label: "Catégorie", render: (n) => <StatusBadge label={n.category} /> },
          { key: "content", label: "Note", className: "whitespace-pre-wrap" },
          { key: "author", label: "Auteur" },
        ]} />
    </>
  );
}
