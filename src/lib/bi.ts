export type Lang = "fr" | "ar";

export interface BiValue {
  fr?: string;
  ar?: string;
}

/**
 * Backward-compatible bilingual text: legacy records hold a plain French string,
 * while bilingual records hold `{ fr, ar }` where either side may be empty.
 */
export type BiText = string | BiValue;

export const biText = (fr: string, ar = ""): BiValue => ({ fr, ar });

/** Normalizes any string or `{ fr, ar }` value into `{ fr, ar }`. */
export function readBi(val: unknown): { fr: string; ar: string } {
  if (typeof val === "string") return { fr: val, ar: "" };
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    return {
      fr: typeof obj["fr"] === "string" ? obj["fr"] : "",
      ar: typeof obj["ar"] === "string" ? obj["ar"] : "",
    };
  }
  return { fr: "", ar: "" };
}

/** Trims both sides for clean persistence while allowing single-language entries. */
export function cleanBi(val: unknown): BiValue {
  const { fr, ar } = readBi(val);
  return { fr: fr.trim(), ar: ar.trim() };
}

/** True when at least one language has non-whitespace content. */
export function hasBiValue(val: unknown): boolean {
  const { fr, ar } = readBi(val);
  return Boolean(fr.trim() || ar.trim());
}

/**
 * Resolves primary display text for the active language (falling back to the other
 * language when the active side is empty) plus an optional distinct subtitle.
 */
export function splitBi(
  val: unknown,
  lang: Lang,
): { main: string; sub: string; mainLang: Lang; subLang: Lang } {
  const { fr, ar } = readBi(val);
  const f = fr.trim();
  const a = ar.trim();
  const primary = lang === "ar" ? a : f;
  const secondary = lang === "ar" ? f : a;
  const otherLang: Lang = lang === "ar" ? "fr" : "ar";

  if (primary) {
    return {
      main: primary,
      sub: secondary && secondary !== primary ? secondary : "",
      mainLang: lang,
      subLang: otherLang,
    };
  }
  return { main: secondary, sub: "", mainLang: otherLang, subLang: lang };
}

export function pickBi(val: unknown, lang: Lang): string {
  return splitBi(val, lang).main;
}

/** Concatenates two bilingual values side-by-side per language (e.g. firstName + lastName). */
export function joinBi(a: unknown, b: unknown, sep = " "): BiValue {
  const ra = readBi(a);
  const rb = readBi(b);
  return {
    fr: [ra.fr.trim(), rb.fr.trim()].filter(Boolean).join(sep),
    ar: [ra.ar.trim(), rb.ar.trim()].filter(Boolean).join(sep),
  };
}

/** Combines both languages into a single searchable string. */
export function biSearchText(val: unknown): string {
  const { fr, ar } = readBi(val);
  return `${fr} ${ar}`.trim();
}

/** Indexes full bilingual names by record id so related views reflect live edits. */
export function buildNameMap<T extends { id: string; firstName: BiText; lastName: BiText }>(
  rows: T[],
): Map<string, BiValue> {
  return new Map(rows.map((r) => [r.id, joinBi(r.firstName, r.lastName)]));
}
