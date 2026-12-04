import type { Lang } from "./bi";

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayISO = () => toISO(new Date());
export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return toISO(new Date(y ?? 2000, (m ?? 1) - 1, (d ?? 1) + n));
};
export const fromISO = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1);
};
export const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// Use Western digits (nu-latn) in Arabic mode to match Moroccan administrative conventions.
const localeOf = (lang: Lang) => (lang === "ar" ? "ar-MA-u-nu-latn" : "fr-FR");

export const formatLong = (iso: string, lang: Lang = "fr") =>
  fromISO(iso).toLocaleDateString(localeOf(lang), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const formatShort = (iso: string, lang: Lang = "fr") =>
  iso ? fromISO(iso).toLocaleDateString(localeOf(lang), { day: "2-digit", month: "short" }) : "—";

export const ageFrom = (iso: string) => {
  if (!iso) return null;
  const b = fromISO(iso);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate()))
    a--;
  return a;
};
