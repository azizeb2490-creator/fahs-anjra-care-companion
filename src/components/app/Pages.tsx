import { Plus, Check, FileText } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { biSearchText, buildNameMap, joinBi, pickBi, readBi } from "@/lib/bi";
import { useCollection, useSave } from "@/lib/data-hooks";
import type {
  Appointment,
  Contact,
  DailyNote,
  Resident,
  ResidentMovement,
  Staff,
  StaffRecord,
} from "@/lib/types";
import { RECORD_TYPES } from "@/lib/types";
import { ageFrom, formatLong, formatShort, nowTime, todayISO } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { PageHeader, useSelectedDate } from "./AppShell";
import { BiLine } from "./BiLine";
import { DataTable } from "./DataTable";
import { StatusBadge } from "./StatusBadge";
import { useOpenForm } from "./forms";
import { DateBar } from "./DateBar";

const sortDesc = <T,>(rows: T[], k: (r: T) => string) =>
  [...rows].sort((a, b) => k(b).localeCompare(k(a)));

function formatContactsSide(contacts: Contact[] | undefined, side: "fr" | "ar") {
  return (contacts ?? [])
    .map((c) => {
      const name = readBi(c.name)[side];
      const rel = readBi(c.relation)[side];
      const label = [name, rel ? `(${rel})` : ""].filter(Boolean).join(" ");
      return [label, c.phone].filter(Boolean).join(" ");
    })
    .filter(Boolean)
    .join(" / ");
}

export function ResidentsPage() {
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const rows = useCollection<Resident>("residents").data ?? [];
  return (
    <>
      <PageHeader
        title={t.pages.residentsTitle}
        subtitle={t.pages.residentsSub(rows.filter((r) => r.status !== "Parti").length)}
        actions={
          <Button size="sm" onClick={() => open("resident")}>
            <Plus className="size-4" /> {t.pages.newResident}
          </Button>
        }
      />
      <DataTable
        csvName="residents"
        rows={[...rows].sort((a, b) => (a.room || "").localeCompare(b.room || ""))}
        onRowClick={(r) => open("resident", { ...r })}
        columns={[
          {
            key: "name",
            label: t.pages.colResident,
            getBi: (r) => joinBi(r.firstName, r.lastName),
            className: "font-medium",
          },
          { key: "room", label: t.pages.colRoom },
          { key: "age", label: t.pages.colAge, csv: (r) => ageFrom(r.birthDate) ?? "" },
          {
            key: "address",
            label: t.pages.colAddress,
            getBi: (r) => r.address,
            className: "max-w-48",
          },
          {
            key: "admissionDate",
            label: t.pages.colAdmission,
            csv: (r) => r.admissionDate,
            render: (r) => formatShort(r.admissionDate, lang),
          },
          {
            key: "status",
            label: t.pages.colStatus,
            csv: (r) => tv(r.status),
            render: (r) => <StatusBadge label={r.status} />,
          },
          {
            key: "dietaryNotes",
            label: t.pages.colDietary,
            getBi: (r) => r.dietaryNotes,
            className: "max-w-56",
          },
          {
            key: "contacts",
            label: t.pages.colContacts,
            searchText: (r) =>
              (r.contacts ?? [])
                .map((c) => `${biSearchText(c.name)} ${biSearchText(c.relation)} ${c.phone}`)
                .join(" "),
            csvCols: (r) => [
              [`${t.pages.colContacts} (${t.common.frTag})`, formatContactsSide(r.contacts, "fr")],
              [`${t.pages.colContacts} (${t.common.arTag})`, formatContactsSide(r.contacts, "ar")],
            ],
            render: (r) => {
              const list = r.contacts ?? [];
              if (!list.length) return "—";
              return (
                <div className="space-y-0.5 text-xs">
                  {list.map((c, idx) => (
                    <div key={idx} className="flex flex-wrap items-baseline gap-1">
                      <span className="font-medium">{pickBi(c.name, lang) || "—"}</span>
                      {pickBi(c.relation, lang) && (
                        <span className="text-muted-foreground">({pickBi(c.relation, lang)})</span>
                      )}
                      {c.phone && (
                        <span dir="ltr" className="text-muted-foreground">
                          {c.phone}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              );
            },
          },
          {
            key: "attestations",
            label: lang === "ar" ? "الشهادات" : "Attestations",
            render: (r) => <Button asChild variant="outline" size="sm"><Link to="/attestations" search={{ residentId: r.id }} onClick={(event) => event.stopPropagation()}><FileText className="size-4" />{lang === "ar" ? "السجل" : "Historique"}</Link></Button>,
          },
        ]}
      />
    </>
  );
}

export function MovementsPage() {
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const residents = useCollection<Resident>("residents").data ?? [];
  const rows = useCollection<ResidentMovement>("resident_movements").data ?? [];
  const save = useSave("resident_movements");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const resNames = buildNameMap(residents);
  const list = sortDesc(
    onlyOpen ? rows.filter((m) => m.movementType === "Sortie" && !m.isReturned) : rows,
    (m) => `${m.exitDate}${m.exitTime}`,
  );

  return (
    <>
      <PageHeader
        title={t.pages.movementsTitle}
        subtitle={t.pages.movementsSub}
        actions={
          <Button size="sm" onClick={() => open("movement")}>
            <Plus className="size-4" /> {t.pages.newMovement}
          </Button>
        }
      />
      <DataTable
        csvName="mouvements-residents"
        rows={list}
        onRowClick={(m) => open("movement", { ...m })}
        toolbar={
          <Button
            size="sm"
            variant={onlyOpen ? "default" : "outline"}
            onClick={() => setOnlyOpen(!onlyOpen)}
          >
            {t.pages.onlyOpenMoves}
          </Button>
        }
        columns={[
          {
            key: "residentName",
            label: t.pages.colResident,
            getBi: (m) => resNames.get(m.residentId) ?? m.residentName,
            className: "font-medium",
          },
          {
            key: "movementType",
            label: t.pages.colType,
            csv: (m) => tv(m.movementType),
            render: (m) => <StatusBadge label={m.movementType} />,
          },
          {
            key: "exit",
            label: t.pages.colExit,
            csv: (m) => `${m.exitDate} ${m.exitTime}`,
            render: (m) => (
              <span dir="ltr">
                {formatShort(m.exitDate, lang)} {m.exitTime}
              </span>
            ),
          },
          {
            key: "ret",
            label: t.pages.colReturn,
            csv: (m) => `${m.returnDate} ${m.returnTime}`,
            render: (m) => (
              <span dir="ltr">
                {formatShort(m.returnDate, lang)} {m.returnTime}
              </span>
            ),
          },
          { key: "destination", label: t.pages.colDestination, getBi: (m) => m.destination },
          { key: "companion", label: t.pages.colCompanion, getBi: (m) => m.companion },
          {
            key: "isReturned",
            label: t.pages.colState,
            csv: (m) => (m.isReturned ? tv("Rentré") : tv("En sortie")),
            render: (m) =>
              m.movementType !== "Sortie" ? (
                "—"
              ) : m.isReturned ? (
                <StatusBadge label="Rentré" />
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    save.mutate(
                      {
                        id: m.id,
                        data: { isReturned: true, returnDate: todayISO(), returnTime: nowTime() },
                      },
                      { onSuccess: () => toast.success(t.pages.returnSaved) },
                    );
                  }}
                >
                  <Check className="size-3.5" /> {t.dashboard.markReturned}
                </Button>
              ),
          },
        ]}
      />
    </>
  );
}

export function StaffPage() {
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const staff = useCollection<Staff>("staff").data ?? [];
  const records = useCollection<StaffRecord>("staff_records").data ?? [];
  const [type, setType] = useState("");
  const staffNames = buildNameMap(staff);

  return (
    <div className="space-y-6">
      <div>
        <PageHeader
          title={t.pages.staffTitle}
          subtitle={t.pages.staffSub(staff.filter((s) => s.status !== "Ancien employé").length)}
          actions={
            <>
              <Button size="sm" variant="secondary" onClick={() => open("record")}>
                <Plus className="size-4" /> {t.pages.newRecord}
              </Button>
              <Button size="sm" onClick={() => open("staff")}>
                <Plus className="size-4" /> {t.pages.newStaff}
              </Button>
            </>
          }
        />
        <DataTable
          csvName="personnel"
          rows={staff}
          onRowClick={(s) => open("staff", { ...s })}
          columns={[
            {
              key: "name",
              label: t.pages.colEmployee,
              getBi: (s) => joinBi(s.firstName, s.lastName),
              className: "font-medium",
            },
            { key: "role", label: t.pages.colRole, getBi: (s) => s.role },
            {
              key: "phone",
              label: t.pages.colPhone,
              render: (s) => <span dir="ltr">{s.phone || "—"}</span>,
            },
            {
              key: "address",
              label: t.pages.colAddress,
              getBi: (s) => s.address,
              className: "max-w-44",
            },
            {
              key: "hireDate",
              label: t.pages.colHireDate,
              csv: (s) => s.hireDate,
              render: (s) => formatShort(s.hireDate, lang),
            },
            {
              key: "status",
              label: t.pages.colStatus,
              csv: (s) => tv(s.status),
              render: (s) => <StatusBadge label={s.status} />,
            },
          ]}
        />
      </div>
      <div>
        <h2 className="mb-2 text-sm font-semibold">{t.pages.staffRecordsHeading}</h2>
        <DataTable
          csvName="presences-personnel"
          rows={sortDesc(
            type ? records.filter((r) => r.recordType === type) : records,
            (r) => r.startDate,
          )}
          onRowClick={(r) => open("record", { ...r })}
          toolbar={
            <div className="flex flex-wrap gap-1">
              {[
                { value: "", label: t.common.all },
                ...RECORD_TYPES.map((rt) => ({ value: rt.value, label: tv(rt.value) })),
              ].map((opt) => (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={type === opt.value ? "default" : "outline"}
                  onClick={() => setType(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          }
          columns={[
            {
              key: "staffName",
              label: t.pages.colEmployee,
              getBi: (r) => staffNames.get(r.staffId) ?? r.staffName,
              className: "font-medium",
            },
            {
              key: "recordType",
              label: t.pages.colType,
              csv: (r) => tv(r.recordType),
              render: (r) => <StatusBadge label={r.recordType} />,
            },
            {
              key: "period",
              label: t.pages.colPeriod,
              csv: (r) => `${r.startDate} → ${r.endDate}`,
              render: (r) =>
                r.startDate === r.endDate || !r.endDate
                  ? formatShort(r.startDate, lang)
                  : `${formatShort(r.startDate, lang)} → ${formatShort(r.endDate, lang)}`,
            },
            {
              key: "hours",
              label: t.pages.colHours,
              csv: (r) => `${r.arrivalTime} - ${r.departureTime}`,
              render: (r) =>
                r.recordType === "presence" ? (
                  <span dir="ltr">
                    {r.arrivalTime || "—"} → {r.departureTime || "—"}
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              key: "replacementName",
              label: t.pages.colReplacement,
              getBi: (r) => r.replacementName,
            },
            {
              key: "status",
              label: t.pages.colStatus,
              csv: (r) => tv(r.status),
              render: (r) => <StatusBadge label={r.status} />,
            },
            { key: "notes", label: t.pages.colNotes, getBi: (r) => r.notes, className: "max-w-48" },
          ]}
        />
      </div>
    </div>
  );
}

export function AppointmentsPage() {
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const residents = useCollection<Resident>("residents").data ?? [];
  const rows = useCollection<Appointment>("appointments").data ?? [];
  const [upcoming, setUpcoming] = useState(true);
  const resNames = buildNameMap(residents);
  const today = todayISO();
  const list = (upcoming ? rows.filter((a) => a.date >= today) : rows).sort((a, b) =>
    `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`),
  );

  return (
    <>
      <PageHeader
        title={t.pages.apptsTitle}
        subtitle={t.pages.apptsSub}
        actions={
          <Button size="sm" onClick={() => open("appointment")}>
            <Plus className="size-4" /> {t.pages.newAppt}
          </Button>
        }
      />
      <DataTable
        csvName="rendez-vous"
        rows={upcoming ? list : list.reverse()}
        onRowClick={(a) => open("appointment", { ...a })}
        toolbar={
          <Button size="sm" variant="outline" onClick={() => setUpcoming(!upcoming)}>
            {upcoming ? t.pages.upcoming : t.common.all}
          </Button>
        }
        columns={[
          {
            key: "when",
            label: t.pages.colDate,
            csv: (a) => `${a.date} ${a.time}`,
            render: (a) => (
              <span dir="ltr" className="tabular-nums">
                {formatShort(a.date, lang)} · {a.time || "—"}
              </span>
            ),
          },
          {
            key: "residentName",
            label: t.pages.colResident,
            getBi: (a) => resNames.get(a.residentId) ?? a.residentName,
            className: "font-medium",
          },
          {
            key: "category",
            label: t.pages.colCategory,
            csv: (a) => tv(a.category),
            render: (a) => <StatusBadge label={a.category} />,
          },
          { key: "location", label: t.pages.colLocation, getBi: (a) => a.location },
          { key: "companion", label: t.pages.colCompanion, getBi: (a) => a.companion },
          { key: "transport", label: t.pages.colTransport, getBi: (a) => a.transport },
          {
            key: "status",
            label: t.pages.colStatus,
            csv: (a) => tv(a.status),
            render: (a) => <StatusBadge label={a.status} />,
          },
        ]}
      />
    </>
  );
}

export function NotesPage() {
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const { date } = useSelectedDate();
  const rows = (useCollection<DailyNote>("daily_notes").data ?? []).filter((n) => n.date === date);
  return (
    <>
      <PageHeader
        title={t.pages.notesTitle}
        subtitle={formatLong(date, lang)}
        actions={
          <>
            <DateBar />
            <Button size="sm" onClick={() => open("note", { date })}>
              <Plus className="size-4" /> {t.pages.newNote}
            </Button>
          </>
        }
      />
      <DataTable
        csvName={`transmissions-${date}`}
        rows={rows}
        onRowClick={(n) => open("note", { ...n })}
        empty={t.pages.emptyNotes}
        columns={[
          {
            key: "category",
            label: t.pages.colCategory,
            csv: (n) => tv(n.category),
            render: (n) => <StatusBadge label={n.category} />,
          },
          {
            key: "content",
            label: t.pages.colNote,
            getBi: (n) => n.content,
            render: (n) => <BiLine value={n.content} className="whitespace-pre-wrap" />,
          },
          { key: "author", label: t.pages.colAuthor, getBi: (n) => n.author },
        ]}
      />
    </>
  );
}
