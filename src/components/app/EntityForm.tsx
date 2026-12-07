import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cleanBi, hasBiValue, pickBi, readBi, type BiValue, type Lang } from "@/lib/bi";
import { useI18n } from "@/lib/i18n";
import { insertAtCaret } from "@/lib/insert-fields";
import type { AttestationTokenGroup } from "@/lib/attestations";
import type { AttestationCustomField, Contact } from "@/lib/types";
import { InsertTokenPicker } from "./InsertTokenPicker";

export type Field = {
  name: string;
  label: string;
  type?:
    | "text"
    | "bilingual"
    | "bilingual-textarea"
    | "preview-textarea"
    | "date"
    | "time"
    | "select"
    | "textarea"
    | "checkbox"
    | "contacts"
    | "custom-fields"
    | "tel";
  options?: { value: string; label: string }[] | string[];
  suggestions?: (BiValue | string)[];
  half?: boolean;
  required?: boolean;
  placeholder?: string;
  insertTokens?: boolean;
};
export type Values = Record<string, unknown>;

function BilingualPair({
  id,
  value,
  onChange,
  multiline = false,
  frPlaceholder,
  arPlaceholder,
  frTag,
  arTag,
  error,
  tokenGroups,
}: {
  id: string;
  value: unknown;
  onChange: (next: BiValue) => void;
  multiline?: boolean;
  frPlaceholder: string;
  arPlaceholder: string;
  frTag: string;
  arTag: string;
  error?: string | undefined;
  tokenGroups?: AttestationTokenGroup[];
}) {
  const { lang } = useI18n();
  const { fr, ar } = readBi(value);
  const [insertSide, setInsertSide] = useState<Lang>(lang);
  const frRef = useRef<HTMLTextAreaElement>(null);
  const arRef = useRef<HTMLTextAreaElement>(null);
  const wrapClass = multiline ? "space-y-1.5" : "grid grid-cols-1 gap-1.5 sm:grid-cols-2";

  const insertValue = (key: string) => {
    const isAr = insertSide === "ar";
    const snippet = `{{${key}}}`;
    const current = isAr ? ar : fr;
    const element = isAr ? arRef.current : frRef.current;
    const start = element?.selectionStart ?? current.length;
    const end = element?.selectionEnd ?? start;
    const result = insertAtCaret(current, start, end, snippet);
    onChange(isAr ? { fr, ar: result.text } : { fr: result.text, ar });
    if (element) {
      window.setTimeout(() => {
        element.focus();
        element.setSelectionRange(result.caret, result.caret);
      }, 0);
    }
  };

  const renderControl = (side: "fr" | "ar", text: string, placeholder: string, tag: string) => {
    const dir = side === "ar" ? "rtl" : "ltr";
    const inputId = `${id}-${side}`;
    const handle = (nextVal: string) =>
      onChange(side === "fr" ? { fr: nextVal, ar } : { fr, ar: nextVal });
    return (
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 end-2 rounded bg-muted px-1 py-0.5 text-[10px] font-semibold text-muted-foreground"
        >
          {tag}
        </span>
        {multiline ? (
          <Textarea
            id={inputId}
            ref={side === "fr" ? frRef : arRef}
            dir={dir}
            rows={2}
            value={text}
            placeholder={placeholder}
            aria-invalid={!!error}
            className="pe-9"
            onFocus={() => setInsertSide(side)}
            onChange={(e) => handle(e.target.value)}
          />
        ) : (
          <Input
            id={inputId}
            dir={dir}
            value={text}
            placeholder={placeholder}
            aria-invalid={!!error}
            className="pe-9"
            onChange={(e) => handle(e.target.value)}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-1">
      {multiline && tokenGroups && tokenGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pb-0.5">
          <InsertTokenPicker groups={tokenGroups} target={insertSide} onInsert={insertValue} />
          <span className="text-[10px] text-muted-foreground">
            {lang === "ar" ? "يُدرج في آخر حقل نشط" : "Inséré dans la zone de texte active"}
          </span>
        </div>
      )}
      <div className={wrapClass}>
        {renderControl("fr", fr, frPlaceholder, frTag)}
        {renderControl("ar", ar, arPlaceholder, arTag)}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function PreviewTextarea({
  id,
  label,
  value,
  onChange,
  required,
  error,
  tokenGroups,
}: {
  id: string;
  label: string;
  value: unknown;
  onChange: (next: BiValue) => void;
  required?: boolean | undefined;
  error?: string | undefined;
  tokenGroups?: AttestationTokenGroup[];
}) {
  const { lang } = useI18n();
  const [manual, setManual] = useState(false);
  const { fr, ar } = readBi(value);

  return (
    <div className="col-span-2 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={`${id}-preview-fr`}>
          {label}
          {required && <span className="ms-1 text-destructive">*</span>}
        </Label>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            id={`${id}-manual`}
            type="checkbox"
            checked={manual}
            className="size-3.5 accent-primary"
            onChange={(e) => setManual(e.target.checked)}
          />
          {lang === "ar" ? "تعديل النص يدوياً" : "Ajuster le texte manuellement"}
        </label>
      </div>
      {manual ? (
        <BilingualPair
          id={id}
          value={value}
          multiline
          onChange={onChange}
          frPlaceholder=""
          arPlaceholder=""
          frTag="FR"
          arTag="AR"
          {...(error ? { error } : {})}
          {...(tokenGroups ? { tokenGroups } : {})}
        />
      ) : (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          <Textarea
            id={`${id}-preview-fr`}
            dir="ltr"
            rows={4}
            readOnly
            value={fr}
            placeholder={lang === "ar" ? "يُولَّد تلقائياً" : "Généré automatiquement"}
            className="bg-muted/40"
          />
          <Textarea
            id={`${id}-preview-ar`}
            dir="rtl"
            rows={4}
            readOnly
            value={ar}
            placeholder={lang === "ar" ? "يُولَّد تلقائياً" : "Généré automatiquement"}
            className="bg-muted/40"
          />
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function EntityForm({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  onSubmit,
  onDelete,
  extra,
  onValuesChange,
  insertTokenGroups,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  fields: Field[];
  initial: Values;
  onSubmit: (v: Values) => Promise<void> | void;
  onDelete?: () => void;
  extra?: ReactNode;
  onValuesChange?: (values: Values, changedKey: string) => Values;
  insertTokenGroups?: AttestationTokenGroup[];
}) {
  const { lang, dir, t } = useI18n();
  const [v, setV] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setV(initial);
      setErrors({});
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string, val: unknown) => {
    const next = { ...v, [k]: val };
    setV(onValuesChange ? onValuesChange(next, k) : next);
    setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const cleaned: Values = { ...v };

    for (const f of fields) {
      if (
        f.type === "bilingual" ||
        f.type === "bilingual-textarea" ||
        f.type === "preview-textarea"
      ) {
        if (f.required && !hasBiValue(v[f.name])) {
          nextErrors[f.name] = t.common.atLeastOneLang;
        } else {
          cleaned[f.name] = cleanBi(v[f.name]);
        }
      } else if (f.type === "contacts") {
        const list = (v[f.name] as Contact[] | undefined) ?? [];
        cleaned[f.name] = list.map((c) => ({
          name: cleanBi(c.name),
          relation: cleanBi(c.relation),
          phone: (c.phone ?? "").trim(),
        }));
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    try {
      await onSubmit(cleaned);
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : lang === "ar"
            ? "تعذر الحفظ"
            : "Impossible d’enregistrer.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={dir === "rtl" ? "left" : "right"}
        className="w-full sm:max-w-lg overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form className="grid grid-cols-2 gap-3 px-4 pb-6" onSubmit={handleSubmit}>
          {extra && <div className="col-span-2">{extra}</div>}
          {fields.map((f) => {
            const id = `f-${f.name}`;
            const val = v[f.name];
            const span = f.half ? "col-span-1" : "col-span-2";

            if (f.type === "custom-fields") {
              const list = (val as AttestationCustomField[] | undefined) ?? [];
              const update = (index: number, data: Partial<AttestationCustomField>) =>
                set(
                  f.name,
                  list.map((item, i) => (i === index ? { ...item, ...data } : item)),
                );
              return (
                <div key={f.name} className="col-span-2 space-y-3">
                  <Label>{f.label}</Label>
                  {list.map((item, i) => (
                    <div key={i} className="space-y-2 border-b pb-3">
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={lang === "ar" ? "مفتاح الحقل" : "Clé du champ"}
                          dir="ltr"
                          value={item.key}
                          placeholder="motif"
                          required
                          onChange={(e) => update(i, { key: e.target.value })}
                        />
                        <select
                          aria-label={lang === "ar" ? "نوع الحقل" : "Type du champ"}
                          className="h-9 rounded-md border bg-background px-2 text-sm"
                          value={item.type ?? "text"}
                          onChange={(e) =>
                            update(i, { type: e.target.value as "text" | "date" | "textarea" })
                          }
                        >
                          <option value="text">{lang === "ar" ? "نص" : "Texte"}</option>
                          <option value="date">{t.forms.date}</option>
                          <option value="textarea">
                            {lang === "ar" ? "نص طويل" : "Texte long"}
                          </option>
                        </select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={lang === "ar" ? "حذف الحقل" : "Retirer le champ"}
                          onClick={() =>
                            set(
                              f.name,
                              list.filter((_, j) => j !== i),
                            )
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      <BilingualPair
                        id={`${id}-${i}-label`}
                        value={item.label}
                        onChange={(label) => update(i, { label })}
                        frPlaceholder="Libellé français"
                        arPlaceholder="عنوان الحقل بالعربية"
                        frTag="FR"
                        arTag="AR"
                      />
                      <BilingualPair
                        id={`${id}-${i}-placeholder`}
                        value={item.placeholder}
                        onChange={(placeholder) => update(i, { placeholder })}
                        frPlaceholder="Indication de saisie"
                        arPlaceholder="نص توضيحي"
                        frTag="FR"
                        arTag="AR"
                      />
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={item.required ?? false}
                          onChange={(e) => update(i, { required: e.target.checked })}
                        />
                        {lang === "ar" ? "إلزامي" : "Obligatoire"}
                      </label>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      set(f.name, [
                        ...list,
                        { key: "", label: { fr: "", ar: "" }, type: "text", required: false },
                      ])
                    }
                  >
                    <Plus className="size-4" />
                    {lang === "ar" ? "إضافة حقل" : "Ajouter un champ"}
                  </Button>
                </div>
              );
            }

            if (f.type === "checkbox") {
              return (
                <label key={f.name} className={`${span} flex items-center gap-2 text-sm`}>
                  <input
                    type="checkbox"
                    checked={!!val}
                    onChange={(e) => set(f.name, e.target.checked)}
                    className="size-4 accent-primary"
                  />
                  {f.label}
                </label>
              );
            }

            if (f.type === "contacts") {
              const list = (val as Contact[] | undefined) ?? [];
              const upd = (i: number, k: keyof Contact, x: unknown) =>
                set(
                  f.name,
                  list.map((c, j) => (j === i ? { ...c, [k]: x } : c)),
                );
              return (
                <div key={f.name} className="col-span-2 space-y-2">
                  <Label>{f.label}</Label>
                  {list.map((c, i) => (
                    <div key={i} className="space-y-1.5 rounded-lg border bg-muted/20 p-2">
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          dir="ltr"
                          type="tel"
                          placeholder={t.forms.contactPhone}
                          value={c.phone}
                          onChange={(e) => upd(i, "phone", e.target.value)}
                          className="h-8"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-8 shrink-0"
                          aria-label={t.forms.removeContactAria}
                          onClick={() =>
                            set(
                              f.name,
                              list.filter((_, j) => j !== i),
                            )
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      <BilingualPair
                        id={`${id}-${i}-name`}
                        value={c.name}
                        onChange={(next) => upd(i, "name", next)}
                        frPlaceholder={`${t.forms.contactName} (${t.common.frTag})`}
                        arPlaceholder={`${t.forms.contactName} (${t.common.arTag})`}
                        frTag={t.common.frTag}
                        arTag={t.common.arTag}
                      />
                      <BilingualPair
                        id={`${id}-${i}-rel`}
                        value={c.relation}
                        onChange={(next) => upd(i, "relation", next)}
                        frPlaceholder={`${t.forms.contactRelation} (${t.common.frTag})`}
                        arPlaceholder={`${t.forms.contactRelation} (${t.common.arTag})`}
                        frTag={t.common.frTag}
                        arTag={t.common.arTag}
                      />
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      set(f.name, [
                        ...list,
                        { name: { fr: "", ar: "" }, relation: { fr: "", ar: "" }, phone: "" },
                      ])
                    }
                  >
                    <Plus className="size-3.5" /> {t.forms.addContact}
                  </Button>
                </div>
              );
            }

            if (f.type === "preview-textarea") {
              return (
                <PreviewTextarea
                  key={f.name}
                  id={id}
                  label={f.label}
                  value={val}
                  onChange={(next) => set(f.name, next)}
                  required={f.required}
                  error={errors[f.name]}
                  {...(f.insertTokens && insertTokenGroups
                    ? { tokenGroups: insertTokenGroups }
                    : {})}
                />
              );
            }

            if (f.type === "bilingual" || f.type === "bilingual-textarea") {
              return (
                <div key={f.name} className="col-span-2 space-y-1.5">
                  <Label htmlFor={`${id}-fr`}>
                    {f.label}
                    {f.required && <span className="ms-1 text-destructive">*</span>}
                  </Label>
                  <BilingualPair
                    id={id}
                    value={val}
                    multiline={f.type === "bilingual-textarea"}
                    onChange={(next) => set(f.name, next)}
                    frPlaceholder={t.common.frPlaceholder}
                    arPlaceholder={t.common.arPlaceholder}
                    frTag={t.common.frTag}
                    arTag={t.common.arTag}
                    error={errors[f.name]}
                    {...(f.insertTokens && insertTokenGroups
                      ? { tokenGroups: insertTokenGroups }
                      : {})}
                  />
                  {f.suggestions && f.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {f.suggestions.map((s, idx) => {
                        const obj: BiValue = typeof s === "string" ? { fr: s, ar: "" } : s;
                        const label = pickBi(obj, lang);
                        if (!label) return null;
                        return (
                          <button
                            type="button"
                            key={`${idx}-${label}`}
                            onClick={() => set(f.name, { fr: obj.fr ?? "", ar: obj.ar ?? "" })}
                            className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const common = {
              id,
              value: (val as string) ?? "",
              required: f.required,
              placeholder: f.placeholder,
            };
            const isLtrInput = f.type === "date" || f.type === "time" || f.type === "tel";
            return (
              <div key={f.name} className={`${span} space-y-1.5`}>
                <Label htmlFor={id}>{f.label}</Label>
                {f.type === "textarea" ? (
                  <Textarea {...common} rows={3} onChange={(e) => set(f.name, e.target.value)} />
                ) : f.type === "select" ? (
                  <select
                    {...common}
                    onChange={(e) => set(f.name, e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    <option value="">—</option>
                    {(f.options ?? []).map((o) => {
                      const op = typeof o === "string" ? { value: o, label: o } : o;
                      return (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <>
                    <Input
                      {...common}
                      dir={isLtrInput ? "ltr" : undefined}
                      type={f.type ?? "text"}
                      list={f.suggestions ? `${id}-l` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                    {f.suggestions && (
                      <>
                        <datalist id={`${id}-l`}>
                          {f.suggestions.map((s) => {
                            const txt = typeof s === "string" ? s : pickBi(s, lang);
                            return <option key={txt} value={txt} />;
                          })}
                        </datalist>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {f.suggestions.map((s) => {
                            const txt = typeof s === "string" ? s : pickBi(s, lang);
                            return (
                              <button
                                type="button"
                                key={txt}
                                onClick={() => set(f.name, txt)}
                                className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                              >
                                {txt}
                              </button>
                            );
                          })}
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
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  onDelete();
                  onOpenChange(false);
                }}
              >
                <Trash2 className="size-4" /> {t.common.delete}
              </Button>
            )}
            <div className="ms-auto flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? t.common.saving : t.common.save}
              </Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
