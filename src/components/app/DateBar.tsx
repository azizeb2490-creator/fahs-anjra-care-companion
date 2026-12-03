import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, formatLong, fromISO, toISO, todayISO } from "@/lib/dates";
import { useSelectedDate } from "./AppShell";
import { cn } from "@/lib/utils";

export function DateBar() {
  const { date, setDate } = useSelectedDate();
  const t = todayISO();
  const quick = [["Hier", addDays(t, -1)], ["Aujourd'hui", t], ["Demain", addDays(t, 1)]] as const;
  return (
    <div className="flex flex-wrap items-center gap-1.5 print:hidden">
      <div className="flex rounded-lg border bg-card p-0.5">
        {quick.map(([l, d]) => (
          <button key={l} onClick={() => setDate(d)}
            className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition-colors", date === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {l}
          </button>
        ))}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm"><CalendarDays className="size-4" /> <span className="capitalize">{formatLong(date)}</span></Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar mode="single" selected={fromISO(date)} onSelect={(d) => d && setDate(toISO(d))} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
