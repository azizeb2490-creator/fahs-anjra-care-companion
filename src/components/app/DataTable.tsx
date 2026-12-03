import { useState, type ReactNode } from "react";
import { Search, Download, Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { exportCSV } from "@/lib/csv";

export type ColDef<T> = { key: string; label: string; render?: (r: T) => ReactNode; csv?: (r: T) => unknown; className?: string };

export function DataTable<T extends { id: string }>({
  rows, columns, onRowClick, csvName, empty = "Aucun élément.", toolbar,
}: { rows: T[]; columns: ColDef<T>[]; onRowClick?: (r: T) => void; csvName: string; empty?: string; toolbar?: ReactNode }) {
  const [q, setQ] = useState("");
  const val = (r: T, c: ColDef<T>) => (c.csv ? c.csv(r) : (r as Record<string, unknown>)[c.key]);
  const filtered = q ? rows.filter((r) => columns.some((c) => String(val(r, c) ?? "").toLowerCase().includes(q.toLowerCase()))) : rows;
  return (
    <div className="rounded-xl border bg-card shadow-soft">
      <div className="flex flex-wrap items-center gap-2 border-b p-2.5 print:hidden">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Rechercher" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 pl-8" />
        </div>
        {toolbar}
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => window.print()}><Printer className="size-4" /> Imprimer</Button>
          <Button size="sm" variant="ghost" onClick={() => exportCSV(`${csvName}.csv`, filtered.map((r) => Object.fromEntries(columns.map((c) => [c.label, val(r, c)]))))}>
            <Download className="size-4" /> CSV
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => <th key={c.key} className={`px-3 py-2 font-medium ${c.className ?? ""}`}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} onClick={() => onRowClick?.(r)} className="cursor-pointer border-b last:border-0 hover:bg-muted/50">
                {columns.map((c) => <td key={c.key} className={`px-3 py-2 align-middle ${c.className ?? ""}`}>{c.render ? c.render(r) : String(val(r, c) ?? "") || "—"}</td>)}
              </tr>
            ))}
            {!filtered.length && <tr><td colSpan={columns.length} className="px-3 py-10 text-center text-muted-foreground">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
