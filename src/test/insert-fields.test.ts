import { describe, expect, it } from "vitest";
import { buildInsertTables, formatTypedDate, insertAtCaret } from "@/lib/insert-fields";
import type {
  Appointment,
  DailyNote,
  Resident,
  ResidentMovement,
  Staff,
  StaffRecord,
} from "@/lib/types";

const resident: Resident = {
  id: "resident-1",
  firstName: { fr: "Fatima", ar: "فاطمة" },
  lastName: { fr: "El Amrani", ar: "العمراني" },
  birthDate: "1945-03-12",
  room: "101",
  admissionDate: "2025-01-10",
  departureDate: "",
  status: "Présent",
  dietaryNotes: { fr: "Sans sel", ar: "بدون ملح" },
  contacts: [
    {
      name: { fr: "Youssef", ar: "يوسف" },
      relation: { fr: "Fils", ar: "ابن" },
      phone: "0612345678",
    },
  ],
};

const staff: Staff = {
  id: "staff-1",
  firstName: { fr: "Hassan", ar: "حسن" },
  lastName: { fr: "Bennani", ar: "بناني" },
  role: { fr: "Cuisine", ar: "المطبخ" },
  phone: "0698765432",
  hireDate: "2020-02-01",
  endDate: "",
  status: "Actif",
  notes: { fr: "", ar: "" },
};

const movement: ResidentMovement = {
  id: "movement-1",
  residentId: resident.id,
  residentName: { fr: "Ancien nom", ar: "اسم قديم" },
  movementType: "Sortie",
  exitDate: "2026-12-06",
  exitTime: "09:00",
  returnDate: "2026-12-06",
  returnTime: "17:30",
  destination: { fr: "Hôpital Tanger", ar: "مستشفى طنجة" },
  companion: { fr: "", ar: "" },
  notes: { fr: "", ar: "" },
  isReturned: true,
};

const record: StaffRecord = {
  id: "record-1",
  staffId: staff.id,
  staffName: { fr: "Ancien employé", ar: "موظف قديم" },
  recordType: "conge",
  startDate: "2026-12-01",
  endDate: "2026-12-03",
  arrivalTime: "",
  departureTime: "",
  replacementName: { fr: "", ar: "" },
  status: "Terminé",
  notes: { fr: "", ar: "" },
};

const appointment: Appointment = {
  id: "appointment-1",
  residentId: resident.id,
  residentName: { fr: "Ancien nom", ar: "اسم قديم" },
  category: "Médecin",
  date: "2026-12-09",
  time: "10:30",
  location: { fr: "Hôpital Mohammed V, Tanger", ar: "مستشفى محمد الخامس، طنجة" },
  companion: { fr: "", ar: "" },
  transport: { fr: "Taxi", ar: "سيارة أجرة" },
  status: "Programmé",
  notes: { fr: "", ar: "" },
};

const note: DailyNote = {
  id: "note-1",
  date: "2026-12-05",
  category: "Général",
  author: { fr: "Salma", ar: "سلمى" },
  content: { fr: "Repas bien pris.", ar: "تناولت الوجبة جيداً." },
};

const tables = buildInsertTables({
  residents: [resident],
  staff: [staff],
  movements: [movement],
  records: [record],
  appointments: [appointment],
  notes: [note],
});

const findField = (tableCol: string, recordId: string, key: string) => {
  const table = tables.find((option) => option.col === tableCol);
  const row = table?.records.find((option) => option.id === recordId);
  const value = row?.fields.find((option) => option.key === key);
  if (!value) throw new Error(`Missing ${tableCol}.${recordId}.${key}`);
  return value.value;
};

describe("insertAtCaret", () => {
  it("adds a leading space when the caret follows a word", () => {
    expect(insertAtCaret("Fait pour", 9, 9, "Fatima El Amrani")).toEqual({
      text: "Fait pour Fatima El Amrani",
      caret: 26,
    });
  });
  it("keeps punctuation tight when inserting before a period", () => {
    expect(insertAtCaret("Madame.", 6, 6, "Durand").text).toBe("Madame Durand.");
  });
  it("does not duplicate surrounding spaces", () => {
    expect(insertAtCaret("Bonjour  monde", 8, 8, "tout").text).toBe("Bonjour tout monde");
  });
  it("replaces the current selection and preserves internal spaces", () => {
    expect(insertAtCaret("Réf : XXX.", 6, 9, "2026 001").text).toBe("Réf : 2026 001.");
  });
  it("leaves the text untouched for an empty snippet", () => {
    expect(insertAtCaret("Texte", 2, 2, "   ")).toEqual({ text: "Texte", caret: 2 });
  });
  it("manages Arabic text and punctuation", () => {
    expect(insertAtCaret("الاسم:", 6, 6, "فاطمة").text).toBe("الاسم: فاطمة");
  });
});

describe("insert data catalog", () => {
  it("lists every operational Firestore table", () => {
    expect(tables.map((table) => table.col)).toEqual([
      "residents",
      "staff",
      "resident_movements",
      "staff_records",
      "appointments",
      "daily_notes",
    ]);
  });
  it("exposes bilingual resident values and a formatted birth date", () => {
    expect(findField("residents", resident.id, "fullName")).toEqual({
      fr: "Fatima El Amrani",
      ar: "فاطمة العمراني",
    });
    expect(findField("residents", resident.id, "birthDate")).toEqual({
      fr: "12/03/1945",
      ar: "12/03/1945",
    });
    expect(findField("residents", resident.id, "status")).toEqual({ fr: "Présent", ar: "حاضر" });
    expect(findField("residents", resident.id, "contacts").fr).toBe("Youssef (Fils) · 0612345678");
  });
  it("keeps related names in sync with the current resident record", () => {
    expect(findField("resident_movements", movement.id, "residentName")).toEqual({
      fr: "Fatima El Amrani",
      ar: "فاطمة العمراني",
    });
    expect(findField("appointments", appointment.id, "residentName").fr).toBe("Fatima El Amrani");
    expect(findField("staff_records", record.id, "staffName").fr).toBe("Hassan Bennani");
  });
  it("translates canonical statuses and types for Arabic insertion", () => {
    expect(findField("staff_records", record.id, "recordType")).toEqual({
      fr: "Congé",
      ar: "عطلة",
    });
    expect(findField("staff_records", record.id, "status")).toEqual({ fr: "Terminé", ar: "منتهٍ" });
    expect(findField("resident_movements", movement.id, "isReturned")).toEqual({
      fr: "Oui",
      ar: "نعم",
    });
  });
  it("formats typed dates without shifting the day", () => {
    expect(formatTypedDate("1945-03-12", "fr")).toBe("12/03/1945");
    expect(formatTypedDate("1945-03-12", "ar")).toBe("12/03/1945");
    expect(formatTypedDate("", "fr")).toBe("");
    expect(formatTypedDate("not-a-date", "fr")).toBe("not-a-date");
  });
});
