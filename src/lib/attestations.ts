import { biText, joinBi, pickBi, readBi, type BiText, type Lang } from "./bi";
import { translateValue } from "./i18n";
import type {
  Attestation,
  AttestationCustomField,
  AttestationSubjectType,
  AttestationTemplate,
  Resident,
  Staff,
} from "./types";

export const CENTRE = {
  name: biText(
    "Centre d’accueil des personnes âgées AL Bahraouiyine",
    "مركز استقبال الأشخاص المسنين البحراويين",
  ),
  address: biText("Al Bahrouiyine, Fahs Lanjra", "البحراويين، فحص أنجرة"),
  phone: "0539300476",
  gsm: "0638762113",
  email: "cente.accueil.alkhayr@gmail.com",
  logoUrl: "/logo-capa.png",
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

export function templateSubjectType(
  template: { subjectType?: AttestationSubjectType | undefined } | undefined,
): AttestationSubjectType {
  return template?.subjectType ?? "resident";
}

export type AttestationSubject =
  | { type: "resident"; resident?: Resident | undefined }
  | { type: "staff"; staff?: Staff | undefined }
  | { type: "other"; name: BiText };

export interface AttestationTokenOption {
  key: string;
  label: BiText;
}

export interface AttestationTokenGroup {
  id: string;
  label: BiText;
  options: AttestationTokenOption[];
}

const token = (key: string, fr: string, ar: string): AttestationTokenOption => ({
  key,
  label: { fr, ar },
});

const COMMON_TOKENS: AttestationTokenOption[] = [
  token("date", "Date d’émission", "تاريخ الإصدار"),
  token("reference", "Référence", "المرجع"),
  token("centre.name", "Nom du centre", "اسم المركز"),
  token("centre.address", "Adresse du centre", "عنوان المركز"),
  token("centre.phone", "Téléphone", "الهاتف الثابت"),
  token("centre.gsm", "GSM", "الهاتف المحمول"),
  token("centre.email", "E-mail", "البريد الإلكتروني"),
];

const SUBJECT_TOKENS: Record<AttestationSubjectType, AttestationTokenOption[]> = {
  resident: [
    token("resident.fullName", "Nom complet", "الاسم الكامل"),
    token("resident.firstName", "Prénom", "الاسم الشخصي"),
    token("resident.lastName", "Nom", "الاسم العائلي"),
    token("resident.birthDate", "Date de naissance", "تاريخ الازدياد"),
    token("resident.room", "Chambre", "الغرفة"),
    token("resident.address", "Adresse", "العنوان"),
    token("resident.admissionDate", "Date d’admission", "تاريخ الإيواء"),
    token("resident.departureDate", "Date de sortie", "تاريخ الخروج"),
    token("resident.status", "Statut", "الحالة"),
  ],
  staff: [
    token("staff.fullName", "Nom complet", "الاسم الكامل"),
    token("staff.firstName", "Prénom", "الاسم الشخصي"),
    token("staff.lastName", "Nom", "الاسم العائلي"),
    token("staff.role", "Fonction", "الوظيفة"),
    token("staff.phone", "Téléphone", "الهاتف"),
    token("staff.address", "Adresse", "العنوان"),
    token("staff.hireDate", "Date d’embauche", "تاريخ التوظيف"),
    token("staff.endDate", "Date de fin", "تاريخ نهاية العلاقة"),
    token("staff.status", "Statut", "الحالة"),
  ],
  other: [token("subject.fullName", "Nom complet de la personne", "الاسم الكامل للشخص")],
};

const SUBJECT_GROUP_LABEL: Record<AttestationSubjectType, BiText> = {
  resident: { fr: "Résident", ar: "المقيم" },
  staff: { fr: "Personnel", ar: "الطاقم" },
  other: { fr: "Personne", ar: "الشخص" },
};

export function attestationTokenGroups(
  subjectType: AttestationSubjectType,
  customFields: AttestationCustomField[] = [],
): AttestationTokenGroup[] {
  const groups: AttestationTokenGroup[] = [
    {
      id: "general",
      label: { fr: "Informations générales", ar: "معلومات عامة" },
      options: COMMON_TOKENS,
    },
    {
      id: subjectType,
      label: SUBJECT_GROUP_LABEL[subjectType],
      options: SUBJECT_TOKENS[subjectType],
    },
  ];
  const custom = customFields.filter((field) => {
    const key = field.key.trim();
    return key.length > 0 && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key);
  });
  if (custom.length > 0) {
    groups.push({
      id: "custom",
      label: { fr: "Champs personnalisés", ar: "حقول مخصصة" },
      options: custom.map((field) => ({ key: field.key.trim(), label: readBi(field.label) })),
    });
  }
  return groups;
}

export function extractTemplateTokens(body: unknown): string[] {
  const text = readBi(body);
  const keys = new Set<string>();
  for (const lang of ["fr", "ar"] as const) {
    for (const match of text[lang].matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)) {
      if (match[1]) keys.add(match[1]);
    }
  }
  return [...keys];
}

export function unknownTemplateTokens(
  body: unknown,
  subjectType: AttestationSubjectType,
  customFields: AttestationCustomField[] = [],
): string[] {
  const allowed = new Set(
    attestationTokenGroups(subjectType, customFields).flatMap((group) =>
      group.options.map((option) => option.key),
    ),
  );
  return extractTemplateTokens(body).filter((key) => !allowed.has(key));
}

function commonValues(lang: Lang, date: string, reference: string): Record<string, string> {
  return {
    date,
    reference,
    "centre.name": pickBi(CENTRE.name, lang),
    "centre.address": pickBi(CENTRE.address, lang),
    "centre.phone": CENTRE.phone,
    "centre.gsm": CENTRE.gsm,
    "centre.email": CENTRE.email,
  };
}

function subjectValues(subject: AttestationSubject, lang: Lang): Record<string, string> {
  if (subject.type === "staff") {
    const s = subject.staff;
    return {
      "staff.firstName": s ? pickBi(s.firstName, lang) : "",
      "staff.lastName": s ? pickBi(s.lastName, lang) : "",
      "staff.fullName": s ? pickBi(joinBi(s.firstName, s.lastName), lang) : "",
      "staff.role": s?.role ? pickBi(s.role, lang) : "",
      "staff.phone": s?.phone ?? "",
      "staff.address": s?.address ? pickBi(s.address, lang) : "",
      "staff.hireDate": s?.hireDate ?? "",
      "staff.endDate": s?.endDate ?? "",
      "staff.status": s?.status ? translateValue(s.status, lang) : "",
    };
  }
  if (subject.type === "other") {
    return { "subject.fullName": pickBi(subject.name, lang) };
  }
  const r = subject.resident;
  return {
    "resident.fullName": r ? pickBi(joinBi(r.firstName, r.lastName), lang) : "",
    "resident.firstName": r ? pickBi(r.firstName, lang) : "",
    "resident.lastName": r ? pickBi(r.lastName, lang) : "",
    "resident.birthDate": r?.birthDate ?? "",
    "resident.room": r?.room ?? "",
    "resident.address": r?.address ? pickBi(r.address, lang) : "",
    "resident.admissionDate": r?.admissionDate ?? "",
    "resident.departureDate": r?.departureDate ?? "",
    "resident.status": r?.status ? translateValue(r.status, lang) : "",
  };
}

export function resolveAttestationBody(
  template: AttestationTemplate,
  subject: AttestationSubject,
  date: string,
  reference: string,
  customValues: Record<string, string>,
) {
  const source = readBi(template.bodyTemplate);
  const resolve = (lang: Lang) => {
    const values: Record<string, string> = {
      ...customValues,
      ...commonValues(lang, date, reference),
      ...subjectValues(subject, lang),
    };
    return source[lang].replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match: string, key: string) =>
      Object.hasOwn(values, key) ? (values[key] ?? "") : match,
    );
  };
  return biText(resolve("fr"), resolve("ar"));
}

export function attestationSubjectName(attestation: Attestation): BiText {
  const empty = biText("", "");
  switch (attestation.subjectType) {
    case "staff":
      return (
        attestation.staffSnapshot?.fullName ??
        attestation.subjectName ??
        attestation.residentSnapshot?.fullName ??
        empty
      );
    case "other":
      return (
        attestation.subjectName ??
        attestation.staffSnapshot?.fullName ??
        attestation.residentSnapshot?.fullName ??
        empty
      );
    default:
      return (
        attestation.residentSnapshot?.fullName ??
        attestation.subjectName ??
        attestation.staffSnapshot?.fullName ??
        empty
      );
  }
}

export function validateAttestation(data: Pick<Attestation, "langMode" | "resolvedBody">): boolean {
  const body = readBi(data.resolvedBody);
  return attestationLanguages(data.langMode).every(
    (lang) => Boolean(body[lang].trim()) && !/\{\{[^}]+\}\}/.test(body[lang]),
  );
}

export function validateCustomFields(fields: AttestationTemplate["customFields"]): boolean {
  const keys = fields.map((f) => f.key.trim());
  return (
    new Set(keys).size === keys.length &&
    fields.every(
      (f) =>
        /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(f.key) &&
        !["date", "reference", "__proto__", "constructor", "prototype"].includes(f.key) &&
        Boolean(pickBi(f.label, "fr").trim()),
    )
  );
}

export const initialAttestationTemplates: Omit<AttestationTemplate, "id" | "updatedAt">[] = [
  {
    code: "HEBERGEMENT",
    subjectType: "resident",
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
    subjectType: "resident",
    title: biText("Attestation de sortie temporaire", "شهادة خروج مؤقت"),
    category: "Sorties",
    bodyTemplate: biText(
      "La direction du Centre d’accueil des personnes âgées AL Bahraouiyine atteste la sortie temporaire de {{resident.fullName}} du {{sortie}} au {{retour}}, pour le motif suivant : {{motif}}.\n\nFait à Fahs-Anjra, le {{date}}.",
      "تشهد إدارة مركز استقبال الأشخاص المسنين البحراويين بالخروج المؤقت للمقيم(ة) {{resident.fullName}} من {{sortie}} إلى {{retour}}، للسبب التالي: {{motif}}.\n\nحرر بفحص أنجرة بتاريخ {{date}}.",
    ),
    customFields: [
      {
        key: "sortie",
        label: biText("Date de sortie", "تاريخ الخروج"),
        type: "date",
        required: true,
      },
      {
        key: "retour",
        label: biText("Date de retour", "تاريخ العودة"),
        type: "date",
        required: true,
      },
      { key: "motif", label: biText("Motif", "السبب"), type: "textarea", required: true },
    ],
    active: true,
  },
  {
    code: "PRESENCE",
    subjectType: "resident",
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
