import {
  ArrowLeftRight,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  LogIn,
  LogOut,
  NotebookPen,
  Plus,
  Printer,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildNameMap, pickBi } from "@/lib/bi";
import { useCollection, useSave } from "@/lib/data-hooks";
import type {
  Appointment,
  DailyNote,
  Resident,
  ResidentMovement,
  Staff,
  StaffRecord,
} from "@/lib/types";
import {
  activeStaff,
  appointmentsOfDay,
  movementsOfDay,
  recordsOfDay,
  residentsOnSite,
  residentsOut,
  staffAbsentIds,
  staffPresentIds,
} from "@/lib/day-logic";
import { formatLong, formatShort, nowTime, todayISO } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { PageHeader, useSelectedDate } from "./AppShell";
import { BiLine } from "./BiLine";
import { DateBar } from "./DateBar";
import { StatusBadge } from "./StatusBadge";
import { useOpenForm } from "./forms";

function Kpi({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-3.5 shadow-soft">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}
function Panel({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card shadow-soft">
      <div className="flex items-center gap-2 border-b px-3.5 py-2.5">
        <span className="text-muted-foreground">{icon}</span>
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="ms-auto print:hidden">{action}</div>
      </div>
      <div className="divide-y">{children}</div>
    </section>
  );
}
const Empty = ({ t }: { t: string }) => (
  <p className="px-3.5 py-6 text-center text-sm text-muted-foreground">{t}</p>
);

export function Dashboard() {
  const { date } = useSelectedDate();
  const { lang, t, tv } = useI18n();
  const open = useOpenForm();
  const residents = useCollection<Resident>("residents").data ?? [];
  const moves = useCollection<ResidentMovement>("resident_movements").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const records = useCollection<StaffRecord>("staff_records").data ?? [];
  const appts = useCollection<Appointment>("appointments").data ?? [];
  const notes = (useCollection<DailyNote>("daily_notes").data ?? []).filter((n) => n.date === date);
  const saveMove = useSave("resident_movements");

  const resNames = buildNameMap(residents);
  const staffNames = buildNameMap(staff);
  const resNameOf = (id: string, fallback: unknown) => resNames.get(id) ?? fallback;
  const staffNameOf = (id: string, fallback: unknown) => staffNames.get(id) ?? fallback;

  const site = residentsOnSite(residents, date);
  const out = residentsOut(residents, moves, date);
  const act = activeStaff(staff, date);
  const absent = staffAbsentIds(records, date);
  const present = staffPresentIds(records, date);
  const dayMoves = movementsOfDay(moves, date);
  const dayRecs = recordsOfDay(records, date);
  const dayAppts = appointmentsOfDay(appts, date);

  const markReturned = (m: ResidentMovement) => {
    const today = todayISO();
    const displayName = pickBi(resNameOf(m.residentId, m.residentName), lang);
    saveMove.mutate(
      {
        id: m.id,
        data: { isReturned: true, returnDate: date > today ? date : today, returnTime: nowTime() },
      },
      { onSuccess: () => toast.success(t.dashboard.returnedToast(displayName)) },
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t.dashboard.title}
        subtitle={formatLong(date, lang)}
        actions={
          <>
            <DateBar />
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" /> {t.dashboard.printDay}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 print:hidden">
        <Button size="sm" onClick={() => open("movement", { exitDate: date, returnDate: date })}>
          <ArrowLeftRight className="size-4" /> {t.dashboard.quickMove}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => open("record", { startDate: date, endDate: date })}
        >
          <BriefcaseBusiness className="size-4" /> {t.dashboard.quickRecord}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => open("appointment", { date })}>
          <CalendarClock className="size-4" /> {t.dashboard.quickAppt}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => open("note", { date })}>
          <NotebookPen className="size-4" /> {t.dashboard.quickNote}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={<Users className="size-3.5" />}
          label={t.dashboard.kpiPresent}
          value={
            <>
              {site.length - out.length}
              <span className="text-base text-muted-foreground"> / {site.length}</span>
            </>
          }
          sub={t.dashboard.kpiPresentSub}
        />
        <Kpi
          icon={<LogOut className="size-3.5" />}
          label={t.dashboard.kpiOut}
          value={out.length}
          sub={
            out
              .map((r) => pickBi(r.firstName, lang))
              .filter(Boolean)
              .join(", ") || t.common.none
          }
        />
        <Kpi
          icon={<BriefcaseBusiness className="size-3.5" />}
          label={t.dashboard.kpiStaff}
          value={
            <>
              {present.size}
              <span className="text-base text-muted-foreground"> {t.dashboard.kpiStaffUnit}</span>
            </>
          }
          sub={t.dashboard.kpiStaffSub(absent.size, act.length)}
        />
        <Kpi
          icon={<CalendarClock className="size-3.5" />}
          label={t.dashboard.kpiAppts}
          value={dayAppts.length}
          sub={t.dashboard.kpiApptsSub}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel
          title={t.dashboard.panelMoves}
          icon={<ArrowLeftRight className="size-4" />}
          action={
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={t.dashboard.addMoveAria}
              onClick={() => open("movement", { exitDate: date, returnDate: date })}
            >
              <Plus className="size-4" />
            </Button>
          }
        >
          {dayMoves.length ? (
            dayMoves.map((m) => (
              <div
                key={m.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-2.5 hover:bg-muted/40"
              >
                <button className="min-w-0 text-start" onClick={() => open("movement", { ...m })}>
                  <div className="flex flex-wrap items-center gap-2">
                    <BiLine
                      inline
                      value={resNameOf(m.residentId, m.residentName)}
                      className="text-sm font-medium"
                    />
                    <StatusBadge
                      label={
                        m.movementType === "Sortie"
                          ? m.isReturned
                            ? "Rentré"
                            : "En sortie"
                          : m.movementType
                      }
                    />
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {pickBi(m.destination, lang) || "—"} · {t.dashboard.exitWord}{" "}
                    <span dir="ltr">
                      {m.exitDate !== date ? formatShort(m.exitDate, lang) + " " : ""}
                      {m.exitTime || "—"}
                    </span>
                    {" → "}
                    {t.dashboard.returnWord}{" "}
                    <span dir="ltr">
                      {m.returnDate && m.returnDate !== date
                        ? formatShort(m.returnDate, lang) + " "
                        : ""}
                      {m.returnTime || (m.isReturned ? "" : t.dashboard.expectedWord)}
                    </span>
                    {pickBi(m.companion, lang)
                      ? ` · ${t.dashboard.withWord} ${pickBi(m.companion, lang)}`
                      : ""}
                  </div>
                </button>
                {m.movementType === "Sortie" && !m.isReturned && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 print:hidden"
                    onClick={() => markReturned(m)}
                  >
                    <Check className="size-3.5" /> {t.dashboard.markReturned}
                  </Button>
                )}
              </div>
            ))
          ) : (
            <Empty t={t.dashboard.emptyMoves} />
          )}
        </Panel>

        <Panel
          title={t.dashboard.panelStaff}
          icon={<BriefcaseBusiness className="size-4" />}
          action={
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={t.dashboard.addRecordAria}
              onClick={() => open("record", { startDate: date, endDate: date })}
            >
              <Plus className="size-4" />
            </Button>
          }
        >
          {dayRecs.length ? (
            dayRecs.map((r) => {
              const rep = pickBi(r.replacementName, lang);
              const noteTxt = pickBi(r.notes, lang);
              return (
                <button
                  key={r.id}
                  onClick={() => open("record", { ...r })}
                  className="block w-full px-3.5 py-2.5 text-start hover:bg-muted/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <BiLine
                      inline
                      value={staffNameOf(r.staffId, r.staffName)}
                      className="text-sm font-medium"
                    />
                    <StatusBadge label={r.recordType} />
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {r.recordType === "presence" ? (
                      <>
                        <LogIn className="inline size-3" />{" "}
                        <span dir="ltr">{r.arrivalTime || "—"}</span> ·{" "}
                        <LogOut className="inline size-3" />{" "}
                        {r.departureTime ? (
                          <span dir="ltr">{r.departureTime}</span>
                        ) : (
                          t.dashboard.onDuty
                        )}
                      </>
                    ) : (
                      <>
                        {t.dashboard.fromWord} {formatShort(r.startDate, lang)} {t.dashboard.toWord}{" "}
                        {formatShort(r.endDate, lang)}
                        {rep
                          ? ` · ${t.dashboard.replacedBy} ${rep}`
                          : ` · ${t.dashboard.noReplacement}`}
                      </>
                    )}
                    {noteTxt ? ` · ${noteTxt}` : ""}
                  </div>
                </button>
              );
            })
          ) : (
            <Empty t={t.dashboard.emptyStaff} />
          )}
        </Panel>

        <Panel title={t.dashboard.panelAppts} icon={<CalendarClock className="size-4" />}>
          {dayAppts.length ? (
            dayAppts.map((a) => {
              const loc = pickBi(a.location, lang);
              const comp = pickBi(a.companion, lang);
              return (
                <button
                  key={a.id}
                  onClick={() => open("appointment", { ...a })}
                  className="grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-2.5 text-start hover:bg-muted/40"
                >
                  <span dir="ltr" className="text-sm font-semibold tabular-nums">
                    {a.time || "—"}
                  </span>
                  <span className="min-w-0">
                    <BiLine
                      inline
                      value={resNameOf(a.residentId, a.residentName)}
                      className="text-sm font-medium"
                    />
                    <span className="block truncate text-xs text-muted-foreground">
                      {tv(a.category)} · {loc || "—"}
                      {comp ? ` · ${comp}` : ""}
                    </span>
                  </span>
                  <StatusBadge label={a.status} />
                </button>
              );
            })
          ) : (
            <Empty t={t.dashboard.emptyAppts} />
          )}
        </Panel>

        <Panel
          title={t.dashboard.panelNotes}
          icon={<NotebookPen className="size-4" />}
          action={
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={t.dashboard.addNoteAria}
              onClick={() => open("note", { date })}
            >
              <Plus className="size-4" />
            </Button>
          }
        >
          {notes.length ? (
            notes.map((n) => {
              const author = pickBi(n.author, lang);
              return (
                <button
                  key={n.id}
                  onClick={() => open("note", { ...n })}
                  className="block w-full px-3.5 py-2.5 text-start hover:bg-muted/40"
                >
                  <BiLine value={n.content} className="text-sm" />
                  <div className="text-xs text-muted-foreground">
                    {tv(n.category)}
                    {author ? ` · ${author}` : ""}
                  </div>
                </button>
              );
            })
          ) : (
            <Empty t={t.dashboard.emptyNotes} />
          )}
        </Panel>
      </div>
    </div>
  );
}
