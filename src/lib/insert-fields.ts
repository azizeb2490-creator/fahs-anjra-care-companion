import { joinBi, pickBi, readBi, type BiValue, type Lang } from "./bi";
import { translateValue } from "./i18n";
import type {
  Appointment,
  Col,
  Contact,
  DailyNote,
  Resident,
  ResidentMovement,
  Staff,
  StaffRecord,
} from "./types";

export interface InsertFieldOption {
  key: string;
  label: BiValue;
  value: BiValue;
}

export interface InsertRecordOption {
  id: string;
  label: BiValue;
  meta?: BiValue;
  fields: InsertFieldOption[];
}

export interface InsertTableOption {
  col: Col;
  label: BiValue;
  records: InsertRecordOption[];
}

/** True when the value carries actual text on at least one language. */
export function hasInsertValue(value: BiValue): boolean {
  return Boolean((value.fr ?? "").trim() || (value.ar ?? "").trim());
}

const bi = (value: unknown): BiValue => readBi(value);

const same = (value: unknown): BiValue => {
  const text = value == null ? "" : String(value);
  return { fr: text, ar: text };
};

const canonical = (value: string): BiValue => ({
  fr: translateValue(value, "fr"),
  ar: translateValue(value, "ar"),
});

const yesNo = (value: boolean): BiValue =>
  value ? { fr: "Oui", ar: "نعم" } : { fr: "Non", ar: "لا" };

const biJoin = (parts: BiValue[], separator = " · "): BiValue => ({
  fr: parts
    .map((part) => (part.fr ?? "").trim())
    .filter(Boolean)
    .join(separator),
  ar: parts
    .map((part) => (part.ar ?? "").trim())
    .filter(Boolean)
    .join(separator),
});

const field = (key: string, fr: string, ar: string, value: BiValue): InsertFieldOption => ({
  key,
  label: { fr, ar },
  value,
});

const parseISODate = (iso: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Day/month/year with Western digits, matching Moroccan administrative usage. */
export function formatTypedDate(iso: string, lang: Lang): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  return date
    .toLocaleDateString(lang === "ar" ? "ar-MA-u-nu-latn" : "fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    .replace(/[\u200e\u200f\u061c]/g, "");
}

const dateValue = (iso: string): BiValue => ({
  fr: formatTypedDate(iso, "fr"),
  ar: formatTypedDate(iso, "ar"),
});

const contactsText = (contacts: Contact[] | undefined): BiValue => {
  const render = (lang: Lang) =>
    (contacts ?? [])
      .map((contact) => {
        const name = pickBi(contact.name, lang).trim();
        const relation = pickBi(contact.relation, lang).trim();
        const phone = (contact.phone ?? "").trim();
        const head = [name, relation ? `(${relation})` : ""].filter(Boolean).join(" ");
        return [head, phone].filter(Boolean).join(" · ");
      })
      .filter(Boolean)
      .join(" ; ");
  return { fr: render("fr"), ar: render("ar") };
};

export function buildInsertTables(input: {
  residents: Resident[];
  staff: Staff[];
  movements: ResidentMovement[];
  records: StaffRecord[];
  appointments: Appointment[];
  notes: DailyNote[];
}): InsertTableOption[] {
  const residentById = new Map(input.residents.map((resident) => [resident.id, resident]));
  const staffById = new Map(input.staff.map((member) => [member.id, member]));

  const residentName = (id: string | undefined, fallback: unknown): BiValue => {
    const resident = id ? residentById.get(id) : undefined;
    if (resident) return joinBi(resident.firstName, resident.lastName);
    return bi(fallback);
  };

  const staffName = (id: string | undefined, fallback: unknown): BiValue => {
    const member = id ? staffById.get(id) : undefined;
    if (member) return joinBi(member.firstName, member.lastName);
    return bi(fallback);
  };

  const residents: InsertRecordOption[] = input.residents.map((resident) => {
    const fullName = joinBi(resident.firstName, resident.lastName);
    return {
      id: resident.id,
      label: fullName,
      meta: biJoin([
        resident.room ? same(resident.room) : { fr: "", ar: "" },
        canonical(resident.status),
      ]),
      fields: [
        field("fullName", "Nom complet", "الاسم الكامل", fullName),
        field("firstName", "Prénom", "الاسم الشخصي", bi(resident.firstName)),
        field("lastName", "Nom", "الاسم العائلي", bi(resident.lastName)),
        field("birthDate", "Date de naissance", "تاريخ الازدياد", dateValue(resident.birthDate)),
        field(
          "admissionDate",
          "Date d’admission",
          "تاريخ الإيواء",
          dateValue(resident.admissionDate),
        ),
        field(
          "departureDate",
          "Départ définitif",
          "المغادرة النهائية",
          dateValue(resident.departureDate),
        ),
        field("room", "Chambre", "الغرفة", same(resident.room)),
        field("status", "Statut", "الحالة", canonical(resident.status)),
        field("address", "Adresse", "العنوان", bi(resident.address)),
        field("dietaryNotes", "Régime / notes", "الحمية / ملاحظات", bi(resident.dietaryNotes)),
        field(
          "contacts",
          "Contacts famille",
          "جهات اتصال العائلة",
          contactsText(resident.contacts),
        ),
      ],
    };
  });

  const staff: InsertRecordOption[] = input.staff.map((member) => {
    const fullName = joinBi(member.firstName, member.lastName);
    return {
      id: member.id,
      label: fullName,
      meta: biJoin([bi(member.role), canonical(member.status)]),
      fields: [
        field("fullName", "Nom complet", "الاسم الكامل", fullName),
        field("firstName", "Prénom", "الاسم الشخصي", bi(member.firstName)),
        field("lastName", "Nom", "الاسم العائلي", bi(member.lastName)),
        field("role", "Poste", "المهمة", bi(member.role)),
        field("phone", "Téléphone", "الهاتف", same(member.phone)),
        field("address", "Adresse", "العنوان", bi(member.address)),
        field("hireDate", "Date d’embauche", "تاريخ التوظيف", dateValue(member.hireDate)),
        field("endDate", "Date de départ", "تاريخ المغادرة", dateValue(member.endDate)),
        field("status", "Statut", "الحالة", canonical(member.status)),
        field("notes", "Notes", "ملاحظات", bi(member.notes)),
      ],
    };
  });

  const movements: InsertRecordOption[] = input.movements.map((movement) => {
    const name = residentName(movement.residentId, movement.residentName);
    return {
      id: movement.id,
      label: biJoin([name, canonical(movement.movementType)]),
      meta: biJoin([dateValue(movement.exitDate), bi(movement.destination)]),
      fields: [
        field("residentName", "Résident", "المقيم", name),
        field("movementType", "Type de mouvement", "نوع الحركة", canonical(movement.movementType)),
        field("exitDate", "Date de sortie", "تاريخ الخروج", dateValue(movement.exitDate)),
        field("exitTime", "Heure de sortie", "ساعة الخروج", same(movement.exitTime)),
        field("returnDate", "Date de retour", "تاريخ العودة", dateValue(movement.returnDate)),
        field("returnTime", "Heure de retour", "ساعة العودة", same(movement.returnTime)),
        field("destination", "Destination", "الوجهة", bi(movement.destination)),
        field("companion", "Accompagnant", "المرافق", bi(movement.companion)),
        field("isReturned", "Retour effectué", "تمت العودة", yesNo(movement.isReturned)),
        field("notes", "Observations", "ملاحظات", bi(movement.notes)),
      ],
    };
  });

  const records: InsertRecordOption[] = input.records.map((record) => {
    const name = staffName(record.staffId, record.staffName);
    return {
      id: record.id,
      label: biJoin([name, canonical(record.recordType)]),
      meta: biJoin([dateValue(record.startDate), canonical(record.status)]),
      fields: [
        field("staffName", "Employé", "الموظف", name),
        field("recordType", "Type", "النوع", canonical(record.recordType)),
        field("startDate", "Date (début)", "تاريخ البداية", dateValue(record.startDate)),
        field("endDate", "Date de fin", "تاريخ النهاية", dateValue(record.endDate)),
        field("arrivalTime", "Heure d’arrivée", "ساعة الحضور", same(record.arrivalTime)),
        field("departureTime", "Heure de départ", "ساعة الانصراف", same(record.departureTime)),
        field("replacementName", "Remplaçant", "البديل", bi(record.replacementName)),
        field("status", "Statut", "الحالة", canonical(record.status)),
        field("notes", "Motif / notes", "السبب / ملاحظات", bi(record.notes)),
      ],
    };
  });

  const appointments: InsertRecordOption[] = input.appointments.map((appointment) => {
    const name = residentName(appointment.residentId, appointment.residentName);
    return {
      id: appointment.id,
      label: biJoin([name, canonical(appointment.category)]),
      meta: biJoin([dateValue(appointment.date), same(appointment.time)]),
      fields: [
        field("residentName", "Résident", "المقيم", name),
        field("category", "Catégorie", "الفئة", canonical(appointment.category)),
        field("date", "Date", "التاريخ", dateValue(appointment.date)),
        field("time", "Heure", "الساعة", same(appointment.time)),
        field("location", "Lieu", "المكان", bi(appointment.location)),
        field("companion", "Accompagnant prévu", "المرافق المبرمج", bi(appointment.companion)),
        field("transport", "Transport", "النقل", bi(appointment.transport)),
        field("status", "Statut", "الحالة", canonical(appointment.status)),
        field("notes", "Notes / compte-rendu", "ملاحظات / التقرير", bi(appointment.notes)),
      ],
    };
  });

  const notes: InsertRecordOption[] = input.notes.map((note) => ({
    id: note.id,
    label: biJoin([dateValue(note.date), canonical(note.category)]),
    meta: bi(note.author),
    fields: [
      field("date", "Date", "التاريخ", dateValue(note.date)),
      field("category", "Catégorie", "الفئة", canonical(note.category)),
      field("author", "Auteur", "الكاتب", bi(note.author)),
      field("content", "Contenu de la note", "محتوى الملاحظة", bi(note.content)),
    ],
  }));

  return [
    { col: "residents", label: { fr: "Résidents", ar: "المقيمون" }, records: residents },
    { col: "staff", label: { fr: "Personnel", ar: "الموظفون" }, records: staff },
    {
      col: "resident_movements",
      label: { fr: "Entrées / sorties", ar: "الدخول والخروج" },
      records: movements,
    },
    {
      col: "staff_records",
      label: { fr: "Pointages & absences", ar: "حضور وغياب الموظفين" },
      records,
    },
    { col: "appointments", label: { fr: "Rendez-vous", ar: "المواعيد" }, records: appointments },
    { col: "daily_notes", label: { fr: "Transmissions", ar: "الملاحظات اليومية" }, records: notes },
  ];
}

/**
 * Inserts a snippet at the caret while keeping natural spacing: a missing
 * leading/trailing space is added only when the surrounding text needs it.
 */
export function insertAtCaret(
  text: string,
  start: number,
  end: number,
  rawSnippet: string,
): { text: string; caret: number } {
  const snippet = rawSnippet.trim();
  if (!snippet) return { text, caret: end };
  const safeStart = Math.max(0, Math.min(start, text.length));
  const safeEnd = Math.max(safeStart, Math.min(end, text.length));
  const before = text.slice(0, safeStart);
  const after = text.slice(safeEnd);
  const lastBefore = before.slice(-1);
  const firstAfter = after.slice(0, 1);
  let value = snippet;
  if (
    before &&
    !/\s/.test(lastBefore) &&
    !/[([{«"'’]/.test(lastBefore) &&
    !/^[\s.,;:!?،؛؟)\]}»"']/.test(value)
  ) {
    value = ` ${value}`;
  }
  if (
    after &&
    !/\s/.test(firstAfter) &&
    !/[.,;:!?،؛؟)\]}>»"']/.test(firstAfter) &&
    !/[([{«"'’]$/.test(value)
  ) {
    value = `${value} `;
  }
  return { text: `${before}${value}${after}`, caret: before.length + value.length };
}
