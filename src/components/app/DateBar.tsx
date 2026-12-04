import { CalendarDays } from "lucide-react";
import { arMA, fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, formatLong, fromISO, toISO, todayISO } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { useSelectedDate } from "./AppShell";
import { cn } from "@/lib/utils";

export function DateBar() {
  const { date, setDate } = useSelectedDate();
  const { lang, t } = useI18n();
  const today = todayISO();
  const quick = [
    [t.date.yesterday, addDays(today, -1)],
    [t.date.today, today],
    [t.date.tomorrow, addDays(today, 1)],
  ] as const;
  return (
    <div className="flex flex-wrap items-center gap-1.5 print:hidden">
      <div className="flex rounded-lg border bg-card p-0.5">
        {quick.map(([l, d]) => (
          <button
            key={d}
            onClick={() => setDate(d)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              date === d
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm">
            <CalendarDays className="size-4" />{" "}
            <span className="capitalize">{formatLong(date, lang)}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            locale={lang === "ar" ? arMA : fr}
            dir={lang === "ar" ? "rtl" : "ltr"}
            selected={fromISO(date)}
            onSelect={(d) => d && setDate(toISO(d))}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
