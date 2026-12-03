import { ArrowLeftRight, BriefcaseBusiness, CalendarClock, Check, LogIn, LogOut, NotebookPen, Plus, Printer, Users } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCollection, useSave } from "@/lib/data-hooks";
import type { Appointment, DailyNote, Resident, ResidentMovement, Staff, StaffRecord } from "@/lib/types";
import { recordLabel } from "@/lib/types";
import { activeStaff, appointmentsOfDay, movementsOfDay, recordsOfDay, residentsOnSite, residentsOut, staffAbsentIds, staffPresentIds } from "@/lib/day-logic";
import { formatLong, formatShort, nowTime, todayISO } from "@/lib/dates";
import { PageHeader, useSelectedDate } from "./AppShell";
import { DateBar } from "./DateBar";
import { StatusBadge } from "./StatusBadge";
import { useOpenForm } from "./forms";

function Kpi({ icon, label, value, sub }: { icon: ReactNode; label: string; value: ReactNode; sub: string }) {
  return (
    <div className="rounded-xl border bg-card p-3.5 shadow-soft">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}
function Panel({ title, icon, action, children }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card shadow-soft">
      <div className="flex items-center gap-2 border-b px-3.5 py-2.5">
        <span className="text-muted-foreground">{icon}</span>
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="ml-auto print:hidden">{action}</div>
      </div>
      <div className="divide-y">{children}</div>
    </section>
  );
}
const Empty = ({ t }: { t: string }) => <p className="px-3.5 py-6 text-center text-sm text-muted-foreground">{t}</p>;

export function Dashboard() {
  const { date } = useSelectedDate();
  const open = useOpenForm();
  const residents = useCollection<Resident>("residents").data ?? [];
  const moves = useCollection<ResidentMovement>("resident_movements").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const records = useCollection<StaffRecord>("staff_records").data ?? [];
  const appts = useCollection<Appointment>("appointments").data ?? [];
  const notes = (useCollection<DailyNote>("daily_notes").data ?? []).filter((n) => n.date === date);
  const saveMove = useSave("resident_movements");

  const site = residentsOnSite(residents, date);
  const out = residentsOut(residents, moves, date);
  const act = activeStaff(staff, date);
  const absent = staffAbsentIds(records, date);
  const present = staffPresentIds(records, date);
  const dayMoves = movementsOfDay(moves, date);
  const dayRecs = recordsOfDay(records, date);
  const dayAppts = appointmentsOfDay(appts, date);

  const markReturned = (m: ResidentMovement) => {
    const t = todayISO();
    saveMove.mutate({ id: m.id, data: { isReturned: true, returnDate: date > t ? date : t, returnTime: nowTime() } }, { onSuccess: () => toast.success(`${m.residentName} est rentré(e)`) });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Vue journalière du centre" subtitle={formatLong(date)}
        actions={<><DateBar /><Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="size-4" /> Imprimer la journée</Button></>} />

      <div className="flex flex-wrap gap-2 print:hidden">
        <Button size="sm" onClick={() => open("movement", { exitDate: date, returnDate: date })}><ArrowLeftRight className="size-4" /> Enregistrer une sortie/entrée résident</Button>
        <Button size="sm" variant="secondary" onClick={() => open("record", { startDate: date, endDate: date })}><BriefcaseBusiness className="size-4" /> Noter un mouvement personnel</Button>
        <Button size="sm" variant="secondary" onClick={() => open("appointment", { date })}><CalendarClock className="size-4" /> Ajouter un RDV</Button>
        <Button size="sm" variant="ghost" onClick={() => open("note", { date })}><NotebookPen className="size-4" /> Transmission</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Users className="size-3.5" />} label="Résidents présents" value={<>{site.length - out.length}<span className="text-base text-muted-foreground"> / {site.length}</span></>} sub="au centre ce jour" />
        <Kpi icon={<LogOut className="size-3.5" />} label="Résidents en sortie" value={out.length} sub={out.map((r) => r.firstName).join(", ") || "Aucun"} />
        <Kpi icon={<BriefcaseBusiness className="size-3.5" />} label="Personnel" value={<>{present.size}<span className="text-base text-muted-foreground"> présents</span></>} sub={`${absent.size} absent(s) / congé / maladie · ${act.length} actifs`} />
        <Kpi icon={<CalendarClock className="size-3.5" />} label="Rendez-vous" value={dayAppts.length} sub="programmés ce jour" />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Mouvements des résidents" icon={<ArrowLeftRight className="size-4" />}
          action={<Button size="icon" variant="ghost" className="size-7" aria-label="Ajouter un mouvement résident" onClick={() => open("movement", { exitDate: date, returnDate: date })}><Plus className="size-4" /></Button>}>
          {dayMoves.length ? dayMoves.map((m) => (
            <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-2.5 hover:bg-muted/40">
              <button className="min-w-0 text-left" onClick={() => open("movement", { ...m })}>
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{m.residentName}</span>
                  <StatusBadge label={m.movementType === "Sortie" ? (m.isReturned ? "Rentré" : "En sortie") : m.movementType} />
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {m.destination || "—"} · sortie {m.exitDate !== date ? formatShort(m.exitDate) + " " : ""}{m.exitTime || "—"}
                  {" → "}retour {m.returnDate && m.returnDate !== date ? formatShort(m.returnDate) + " " : ""}{m.returnTime || (m.isReturned ? "" : "prévu")}
                  {m.companion ? ` · avec ${m.companion}` : ""}
                </div>
              </button>
              {m.movementType === "Sortie" && !m.isReturned && (
                <Button size="sm" variant="outline" className="h-7 print:hidden" onClick={() => markReturned(m)}><Check className="size-3.5" /> Marquer comme rentré</Button>
              )}
            </div>
          )) : <Empty t="Aucun mouvement de résident ce jour." />}
        </Panel>

        <Panel title="Présences & mouvements du personnel" icon={<BriefcaseBusiness className="size-4" />}
          action={<Button size="icon" variant="ghost" className="size-7" aria-label="Ajouter un mouvement personnel" onClick={() => open("record", { startDate: date, endDate: date })}><Plus className="size-4" /></Button>}>
          {dayRecs.length ? dayRecs.map((r) => (
            <button key={r.id} onClick={() => open("record", { ...r })} className="block w-full px-3.5 py-2.5 text-left hover:bg-muted/40">
              <div className="flex items-center gap-2"><span className="truncate text-sm font-medium">{r.staffName}</span><StatusBadge label={recordLabel(r.recordType)} /></div>
              <div className="truncate text-xs text-muted-foreground">
                {r.recordType === "presence"
                  ? <><LogIn className="inline size-3" /> {r.arrivalTime || "—"} · <LogOut className="inline size-3" /> {r.departureTime || "en poste"}</>
                  : <>du {formatShort(r.startDate)} au {formatShort(r.endDate)}{r.replacementName ? ` · remplacé(e) par ${r.replacementName}` : " · pas de remplaçant"}</>}
                {r.notes ? ` · ${r.notes}` : ""}
              </div>
            </button>
          )) : <Empty t="Aucun pointage ni absence ce jour." />}
        </Panel>

        <Panel title="Rendez-vous du jour" icon={<CalendarClock className="size-4" />}>
          {dayAppts.length ? dayAppts.map((a) => (
            <button key={a.id} onClick={() => open("appointment", { ...a })} className="grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-2.5 text-left hover:bg-muted/40">
              <span className="text-sm font-semibold tabular-nums">{a.time || "—"}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.residentName}</span><span className="block truncate text-xs text-muted-foreground">{a.category} · {a.location || "—"}{a.companion ? ` · ${a.companion}` : ""}</span></span>
              <StatusBadge label={a.status} />
            </button>
          )) : <Empty t="Aucun rendez-vous ce jour." />}
        </Panel>

        <Panel title="Cahier de transmissions" icon={<NotebookPen className="size-4" />}
          action={<Button size="icon" variant="ghost" className="size-7" aria-label="Ajouter une transmission" onClick={() => open("note", { date })}><Plus className="size-4" /></Button>}>
          {notes.length ? notes.map((n) => (
            <button key={n.id} onClick={() => open("note", { ...n })} className="block w-full px-3.5 py-2.5 text-left hover:bg-muted/40">
              <div className="text-sm">{n.content}</div>
              <div className="text-xs text-muted-foreground">{n.category}{n.author ? ` · ${n.author}` : ""}</div>
            </button>
          )) : <Empty t="Aucune transmission ce jour." />}
        </Panel>
      </div>
    </div>
  );
}
