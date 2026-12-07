import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  Database,
  NotebookPen,
  Route,
  Sparkles,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { biSearchText, pickBi, type BiValue, type Lang } from "@/lib/bi";
import {
  hasInsertValue,
  type InsertRecordOption,
  type InsertTableOption,
} from "@/lib/insert-fields";
import { useI18n } from "@/lib/i18n";

const ICONS: Record<string, LucideIcon> = {
  residents: UserRound,
  staff: Users,
  resident_movements: Route,
  staff_records: ClipboardList,
  appointments: CalendarClock,
  daily_notes: NotebookPen,
};

const orderRecords = (option: InsertTableOption, lang: Lang, preferredResidentId?: string) => {
  const rows = [...option.records].sort((a, b) =>
    pickBi(a.label, lang).localeCompare(pickBi(b.label, lang), undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
  if (option.col === "residents" && preferredResidentId) {
    rows.sort((a, b) => (a.id === preferredResidentId ? -1 : b.id === preferredResidentId ? 1 : 0));
  }
  return rows;
};

export function InsertFieldPicker({
  tables,
  target,
  preferredResidentId,
  onInsert,
}: {
  tables: InsertTableOption[];
  target: Lang;
  preferredResidentId?: string;
  onInsert: (value: BiValue) => void;
}) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [open, setOpen] = useState(false);
  const [table, setTable] = useState<InsertTableOption | null>(null);
  const [record, setRecord] = useState<InsertRecordOption | null>(null);

  const records = useMemo(
    () => (table ? orderRecords(table, lang, preferredResidentId) : []),
    [table, lang, preferredResidentId],
  );
  const fields = useMemo(
    () => (record ? record.fields.filter((option) => hasInsertValue(option.value)) : []),
    [record],
  );

  const step = record ? "field" : table ? "record" : "table";

  const reset = () => {
    setTable(null);
    setRecord(null);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) reset();
  };

  const pickTable = (option: InsertTableOption) => {
    setTable(option);
    const rows = orderRecords(option, lang, preferredResidentId);
    setRecord(rows.length === 1 ? (rows[0] ?? null) : null);
  };

  const back = () => {
    if (record) setRecord(null);
    else setTable(null);
  };

  const choose = (value: BiValue) => {
    onInsert(value);
    setOpen(false);
    reset();
  };

  const placeholder =
    step === "table"
      ? ar
        ? "اختر جدولاً…"
        : "Choisir une table…"
      : step === "record"
        ? ar
          ? "اختر سجلاً…"
          : "Choisir un enregistrement…"
        : ar
          ? "اختر حقلاً…"
          : "Choisir un champ…";

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 rounded-full border-dashed px-2.5 text-[11px] font-medium"
          aria-label={ar ? "إدراج معلومة من الجداول" : "Insérer une donnée depuis les tables"}
        >
          <Sparkles className="size-3.5" />
          {ar ? "إدراج معلومة" : "Insérer une donnée"}
          <span className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] text-muted-foreground">
            {target === "ar" ? "AR" : "FR"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        className="w-[21rem] max-w-[calc(100vw-2rem)] p-0"
      >
        <Command key={step} shouldFilter loop className="rounded-lg">
          <div className="flex items-center gap-1.5 border-b bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
            {step !== "table" && (
              <button
                type="button"
                onClick={back}
                className="flex size-6 items-center justify-center rounded-md hover:bg-accent hover:text-foreground"
                aria-label={ar ? "رجوع" : "Retour"}
              >
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
              </button>
            )}
            <Database className="size-3.5" />
            <span className="truncate">
              {step === "table" && (ar ? "الجداول" : "Tables")}
              {step === "record" && table && pickBi(table.label, lang)}
              {step === "field" && table && record && (
                <>
                  <span>{pickBi(table.label, lang)}</span>
                  <span className="mx-1 opacity-50">›</span>
                  <span className="font-medium text-foreground">{pickBi(record.label, lang)}</span>
                </>
              )}
            </span>
          </div>
          <CommandInput placeholder={placeholder} className="h-9" />
          <CommandList className="max-h-72">
            <CommandEmpty className="px-3 py-6 text-xs">
              {step === "record" && table && !table.records.length
                ? ar
                  ? "لا توجد بيانات في هذا الجدول بعد."
                  : "Aucune donnée dans cette table pour l’instant."
                : ar
                  ? "لا نتائج."
                  : "Aucun résultat."}
            </CommandEmpty>

            {step === "table" && (
              <CommandGroup heading={ar ? "الجداول" : "Tables"}>
                {tables.map((option) => {
                  const Icon = ICONS[option.col] ?? Database;
                  return (
                    <CommandItem
                      key={option.col}
                      value={`${option.col} ${biSearchText(option.label)}`}
                      onSelect={() => pickTable(option)}
                      className="gap-2"
                    >
                      <Icon className="size-4 text-muted-foreground" />
                      <span className="flex-1 truncate">{pickBi(option.label, lang)}</span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {option.records.length}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}

            {step === "record" && table && (
              <CommandGroup heading={ar ? "السجلات" : "Enregistrements"}>
                {records.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={`${option.id} ${biSearchText(option.label)} ${biSearchText(option.meta)}`}
                    onSelect={() => setRecord(option)}
                    className="items-start gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate">{pickBi(option.label, lang) || option.id}</span>
                        {table.col === "residents" && option.id === preferredResidentId && (
                          <span className="rounded bg-primary/10 px-1 py-0.5 text-[9px] font-medium text-primary">
                            {ar ? "الحالي" : "actuel"}
                          </span>
                        )}
                      </div>
                      {option.meta && (
                        <div className="truncate text-[11px] text-muted-foreground">
                          {pickBi(option.meta, lang)}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {step === "field" && record && (
              <CommandGroup heading={ar ? "الحقول" : "Champs"}>
                {fields.map((option) => (
                  <CommandItem
                    key={option.key}
                    value={`${option.key} ${biSearchText(option.label)} ${biSearchText(option.value)}`}
                    onSelect={() => choose(option.value)}
                    className="items-center gap-2"
                  >
                    <span className="w-40 shrink-0 truncate text-xs text-muted-foreground">
                      {pickBi(option.label, lang)}
                    </span>
                    <span className="min-w-0 flex-1 truncate" dir="auto">
                      {pickBi(option.value, lang)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
          <div className="flex items-center justify-between border-t px-3 py-1.5 text-[10px] text-muted-foreground">
            <span>{ar ? "أدرج القيمة في موضع المؤشر" : "Inséré à la position du curseur"}</span>
            <span className="font-mono">↵ / Esc</span>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
