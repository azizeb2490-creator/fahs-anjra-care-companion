import { biText, joinBi, pickBi, readBi, type Lang } from "./bi";
import type { Attestation, AttestationTemplate, Resident } from "./types";

export const CENTRE = {
  name: biText("Centre d’accueil des personnes âgées AL Bahraouiyine", "مركز استقبال الأشخاص المسنين البحراويين"),
  address: biText("Al Bahrouiyine, Fahs Lanjra", "البحراويين، فحص أنجرة"),
  phone: "0539300476",
  gsm: "0638762113",
  email: "cente.accueil.alkhayr@gmail.com",
  logoUrl: "",
};

export function attestationLanguages(mode: Attestation["langMode"]): Lang[] {
  return mode === "bilingual" ? ["ar", "fr"] : [mode];
}

export function nextAttestationReference(rows: Attestation[], date: string): string {
  const year = date.slice(0, 4);
  const prefix = `ATT-${year}-`;
  const max = rows.reduce((n, r) => {
    const suffix = r.reference.startsWith(prefix) ? r.reference.slice(prefix.length) : "";
    return /^\d+$/.test(suffix) ? Math.max(n, Number(suffix)) : n;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export function resolveAttestationBody(
  template: AttestationTemplate,
  resident: Resident | undefined,
  date: string,
  reference: string,
  customValues: Record<string, string>,
) {
  const source = readBi(template.bodyTemplate);
  const resolve = (lang: Lang) => {
    const values: Record<string, string> = {
      ...customValues,
      "resident.fullName": resident ? pickBi(joinBi(resident.firstName, resident.lastName), lang) : "",
      "resident.firstName": resident ? pickBi(resident.firstName, lang) : "",
      "resident.lastName": resident ? pickBi(resident.lastName, lang) : "",
      "resident.birthDate": resident?.birthDate ?? "",
      "resident.room": resident?.room ?? "",
      "resident.admissionDate": resident?.admissionDate ?? "",
      date,
      reference,
    };
    return source[lang].replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match: string, key: string) =>
      Object.hasOwn(values, key) ? values[key] ?? "" : match,
    );
  };
  return biText(resolve("fr"), resolve("ar"));
}

export function validateAttestation(data: Pick<Attestation, "langMode" | "resolvedBody">): boolean {
  const body = readBi(data.resolvedBody);
  return attestationLanguages(data.langMode).every((lang) =>
    Boolean(body[lang].trim()) && !/\{\{[^}]+\}\}/.test(body[lang]),
  );
}

export function validateCustomFields(fields: AttestationTemplate["customFields"]): boolean {
  const keys = fields.map((f) => f.key.trim());
  return new Set(keys).size === keys.length && fields.every((f) =>
    /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(f.key) &&
    !["date", "reference", "__proto__", "constructor", "prototype"].includes(f.key) &&
    Boolean(pickBi(f.label, "fr").trim()),
  );
}

export const initialAttestationTemplates: Omit<AttestationTemplate, "id" | "updatedAt">[] = [
  {
    code: "HEBERGEMENT",
    title: biText("Attestation d’hébergement", "شهادة الإيواء"),
    description: biText("Confirmation d’accueil au centre", "إثبات الإيواء بالمركز"),
    category: "Hébergement",
    bodyTemplate: biText(
      "La direction du Centre d’accueil des personnes âgées AL Bahraouiyine atteste que {{resident.fullName}}, né(e) le {{resident.birthDate}}, est accueilli(e) au centre depuis le {{resident.admissionDate}}, chambre {{resident.room}}.\n\nCette attestation est délivrée à la demande de l’intéressé(e) pour servir et valoir ce que de droit.\n\nFait à Fahs-Anjra, le {{date}}.",
      "تشهد إدارة مركز استقبال الأشخاص المسنين البحراويين أن {{resident.fullName}}، المزداد(ة) بتاريخ {{resident.birthDate}}، يقيم(تقيم) بالمركز منذ {{resident.admissionDate}}، بالغرفة رقم {{resident.room}}.\n\nسلمت هذه الشهادة بطلب من المعني(ة) بالأمر للإدلاء بها عند الحاجة.\n\nحرر بفحص أنجرة بتاريخ {{date}}.",
    ),
    customFields: [],
    active: true,
  },
  {
    code: "SORTIE",
    title: biText("Attestation de sortie temporaire", "شهادة خروج مؤقت"),
    category: "Sorties",
    bodyTemplate: biText(
      "La direction du Centre d’accueil des personnes âgées AL Bahraouiyine atteste la sortie temporaire de {{resident.fullName}} du {{sortie}} au {{retour}}, pour le motif suivant : {{motif}}.\n\nFait à Fahs-Anjra, le {{date}}.",
      "تشهد إدارة مركز استقبال الأشخاص المسنين البحراويين بالخروج المؤقت للمقيم(ة) {{resident.fullName}} من {{sortie}} إلى {{retour}}، للسبب التالي: {{motif}}.\n\nحرر بفحص أنجرة بتاريخ {{date}}.",
    ),
    customFields: [
      { key: "sortie", label: biText("Date de sortie", "تاريخ الخروج"), type: "date", required: true },
      { key: "retour", label: biText("Date de retour", "تاريخ العودة"), type: "date", required: true },
      { key: "motif", label: biText("Motif", "السبب"), type: "textarea", required: true },
    ],
    active: true,
  },
  {
    code: "PRESENCE",
    title: biText("Attestation de présence", "شهادة الحضور"),
    category: "Présence",
    bodyTemplate: biText(
      "La direction du Centre d’accueil des personnes âgées AL Bahraouiyine certifie que {{resident.fullName}} est présent(e) au centre à la date du {{date}}.\n\nCette attestation est délivrée pour servir et valoir ce que de droit.",
      "تشهد إدارة مركز استقبال الأشخاص المسنين البحراويين أن {{resident.fullName}} حاضر(ة) بالمركز بتاريخ {{date}}.\n\nسلمت هذه الشهادة للإدلاء بها عند الحاجة.",
    ),
    customFields: [],
    active: true,
  },
];