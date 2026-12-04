import { useState, type ReactNode } from "react";
import { Search, Download, Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { biSearchText, readBi, type BiText } from "@/lib/bi";
import { exportCSV } from "@/lib/csv";
import { useI18n } from "@/lib/i18n";
import { BiLine } from "./BiLine";

export type ColDef<T> = {
  key: string;
  label: string;
  /** Bilingual value accessor: renders BiLine, searches both languages, and exports FR/AR CSV columns. */
  getBi?: (r: T) => BiText | undefined;
  render?: (r: T) => ReactNode;
  csv?: (r: T) => unknown;
  /** Optional multi-column CSV expansion (used for compound values like contacts). */
  csvCols?: (r: T) => [string, unknown][];
  /** Extra search text override. */
  searchText?: (r: T) => string;
  className?: string;
};

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  onRowClick,
  csvName,
  empty,
  toolbar,
}: {
  rows: T[];
  columns: ColDef<T>[];
  onRowClick?: (r: T) => void;
  csvName: string;
  empty?: string;
  toolbar?: ReactNode;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState("");

  const rawVal = (r: T, c: ColDef<T>) => (c.csv ? c.csv(r) : (r as Record<string, unknown>)[c.key]);

  const rowSearchText = (r: T, c: ColDef<T>) => {
    if (c.searchText) return c.searchText(r);
    if (c.getBi) return biSearchText(c.getBi(r));
    return String(rawVal(r, c) ?? "");
  };

  const filtered = q
    ? rows.filter((r) =>
        columns.some((c) => rowSearchText(r, c).toLowerCase().includes(q.toLowerCase())),
      )
    : rows;

  const toCsvRows = () =>
    filtered.map((r) => {
      const entries: [string, unknown][] = [];
      for (const c of columns) {
        if (c.csvCols) {
          entries.push(...c.csvCols(r));
        } else if (c.getBi) {
          const { fr, ar } = readBi(c.getBi(r));
          entries.push(
            [`${c.label} (${t.common.frTag})`, fr],
            [`${c.label} (${t.common.arTag})`, ar],
          );
        } else {
          entries.push([c.label, rawVal(r, c)]);
        }
      }
      return Object.fromEntries(entries);
    });

  return (
    <div className="rounded-xl border bg-card shadow-soft">
      <div className="flex flex-wrap items-center gap-2 border-b p-2.5 print:hidden">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute start-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label={t.common.searchLabel}
            placeholder={t.common.search}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 ps-8"
          />
        </div>
        {toolbar}
        <div className="ms-auto flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => window.print()}>
            <Printer className="size-4" /> {t.common.print}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => exportCSV(`${csvName}.csv`, toCsvRows())}
          >
            <Download className="size-4" /> {t.common.csv}
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-start text-[11px] uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => (
                <th key={c.key} className={`px-3 py-2 font-medium ${c.className ?? ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                onClick={() => onRowClick?.(r)}
                className="cursor-pointer border-b last:border-0 hover:bg-muted/50"
              >
                {columns.map((c) => (
                  <td key={c.key} className={`px-3 py-2 align-middle ${c.className ?? ""}`}>
                    {c.render ? (
                      c.render(r)
                    ) : c.getBi ? (
                      <BiLine value={c.getBi(r)} />
                    ) : (
                      String(rawVal(r, c) ?? "") || "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-10 text-center text-muted-foreground"
                >
                  {empty ?? t.common.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
