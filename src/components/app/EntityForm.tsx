import { useEffect, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import type { Contact } from "@/lib/types";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "date" | "time" | "select" | "textarea" | "checkbox" | "contacts" | "tel";
  options?: { value: string; label: string }[] | string[];
  suggestions?: string[];
  half?: boolean;
  required?: boolean;
};
export type Values = Record<string, unknown>;

export function EntityForm({
  open, onOpenChange, title, description, fields, initial, onSubmit, onDelete, extra,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string;
  fields: Field[]; initial: Values; onSubmit: (v: Values) => Promise<void> | void; onDelete?: () => void; extra?: ReactNode;
}) {
  const [v, setV] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setV(initial); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: string, val: unknown) => setV((p) => ({ ...p, [k]: val }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          className="grid grid-cols-2 gap-3 px-4 pb-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try { await onSubmit(v); onOpenChange(false); } finally { setBusy(false); }
          }}
        >
          {extra && <div className="col-span-2">{extra}</div>}
          {fields.map((f) => {
            const id = `f-${f.name}`;
            const val = v[f.name];
            const span = f.half ? "col-span-1" : "col-span-2";
            if (f.type === "checkbox")
              return (
                <label key={f.name} className={`${span} flex items-center gap-2 text-sm`}>
                  <input type="checkbox" checked={!!val} onChange={(e) => set(f.name, e.target.checked)} className="size-4 accent-primary" />
                  {f.label}
                </label>
              );
            if (f.type === "contacts") {
              const list = (val as Contact[] | undefined) ?? [];
              const upd = (i: number, k: keyof Contact, x: string) => set(f.name, list.map((c, j) => (j === i ? { ...c, [k]: x } : c)));
              return (
                <div key={f.name} className="col-span-2 space-y-2">
                  <Label>{f.label}</Label>
                  {list.map((c, i) => (
                    <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5">
                      <Input placeholder="Nom" value={c.name} onChange={(e) => upd(i, "name", e.target.value)} />
                      <Input placeholder="Lien" value={c.relation} onChange={(e) => upd(i, "relation", e.target.value)} />
                      <Input placeholder="Téléphone" value={c.phone} onChange={(e) => upd(i, "phone", e.target.value)} />
                      <Button type="button" size="icon" variant="ghost" aria-label="Retirer le contact" onClick={() => set(f.name, list.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
                    </div>
                  ))}
                  <Button type="button" size="sm" variant="outline" onClick={() => set(f.name, [...list, { name: "", relation: "", phone: "" }])}>
                    <Plus className="size-3.5" /> Ajouter un contact
                  </Button>
                </div>
              );
            }
            const common = { id, value: (val as string) ?? "", required: f.required };
            return (
              <div key={f.name} className={`${span} space-y-1.5`}>
                <Label htmlFor={id}>{f.label}</Label>
                {f.type === "textarea" ? (
                  <Textarea {...common} rows={3} onChange={(e) => set(f.name, e.target.value)} />
                ) : f.type === "select" ? (
                  <select {...common} onChange={(e) => set(f.name, e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40">
                    <option value="">—</option>
                    {(f.options ?? []).map((o) => {
                      const op = typeof o === "string" ? { value: o, label: o } : o;
                      return <option key={op.value} value={op.value}>{op.label}</option>;
                    })}
                  </select>
                ) : (
                  <>
                    <Input {...common} type={f.type ?? "text"} list={f.suggestions ? `${id}-l` : undefined} onChange={(e) => set(f.name, e.target.value)} />
                    {f.suggestions && (
                      <>
                        <datalist id={`${id}-l`}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {f.suggestions.map((s) => (
                            <button type="button" key={s} onClick={() => set(f.name, s)}
                              className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground">{s}</button>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
          <div className="col-span-2 mt-2 flex items-center gap-2">
            {onDelete && (
              <Button type="button" variant="ghost" className="text-destructive" onClick={() => { onDelete(); onOpenChange(false); }}>
                <Trash2 className="size-4" /> Supprimer
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
              <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
