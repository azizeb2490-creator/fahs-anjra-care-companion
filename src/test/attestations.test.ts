import { describe, expect, it, vi, beforeEach } from "vitest";
import { CENTRE, attestationLanguages, initialAttestationTemplates, nextAttestationReference, resolveAttestationBody, validateAttestation, validateCustomFields } from "@/lib/attestations";
import { addRow, listAll, updateRow } from "@/lib/db";
import type { Attestation, AttestationTemplate, Resident } from "@/lib/types";

vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: false, getFirebaseApp: () => null }));

const resident: Resident = {
  id: "resident-1", firstName: { fr: "Fatima", ar: "فاطمة" }, lastName: { fr: "El Amrani", ar: "العمراني" },
  birthDate: "1945-03-12", room: "101", admissionDate: "2025-01-10", departureDate: "", status: "Présent", dietaryNotes: "", contacts: [],
};
const template: AttestationTemplate = {
  id: "template-1", code: "TEST", title: { fr: "Hébergement", ar: "الإيواء" },
  bodyTemplate: { fr: "{{resident.fullName}} | {{resident.birthDate}} | {{resident.room}} | {{date}} | {{reference}} | {{motif}}", ar: "{{resident.fullName}} | {{resident.birthDate}} | {{resident.room}} | {{date}} | {{reference}} | {{motif}}" },
  customFields: [{ key: "motif", label: { fr: "Motif", ar: "السبب" }, required: true }], active: true, updatedAt: "2026-12-05",
};

describe("Attestations", () => {
  it("uses the exact corrected centre email", () => {
    expect(CENTRE.email).toBe("cente.accueil.alkhayr@gmail.com");
  });
  it("keeps the supplied landline number including its initial zero", () => {
    expect(CENTRE.phone).toBe("0539300476");
  });
  it("keeps the supplied mobile number including its initial zero", () => {
    expect(CENTRE.gsm).toBe("0638762113");
  });
  beforeEach(() => localStorage.clear());
  it("places Arabic first and French second in bilingual attestations", () => {
    expect(attestationLanguages("bilingual")).toEqual(["ar", "fr"]);
  });
  it("keeps single-language attestations in their selected language", () => {
    expect(attestationLanguages("fr")).toEqual(["fr"]);
    expect(attestationLanguages("ar")).toEqual(["ar"]);
  });
  it("resolves resident and custom variables separately in each language without reversing dates or references", () => {
    const body = resolveAttestationBody(template, resident, "2026-12-05", "ATT-2026-0001", { motif: "Visite / زيارة" });
    expect(body.fr).toBe("Fatima El Amrani | 1945-03-12 | 101 | 2026-12-05 | ATT-2026-0001 | Visite / زيارة");
    expect(body.ar).toBe("فاطمة العمراني | 1945-03-12 | 101 | 2026-12-05 | ATT-2026-0001 | Visite / زيارة");
  });
  it("allows issuing an attestation without selecting a resident", () => {
    expect(resolveAttestationBody(template, undefined, "2026-12-05", "REF1", { motif: "Test" }).fr).toBe(" |  |  | 2026-12-05 | REF1 | Test");
  });
  it("requires the final text for every selected language and rejects unresolved variables", () => {
    expect(validateAttestation({ langMode: "bilingual", resolvedBody: { fr: "Texte", ar: "" } })).toBe(false);
    expect(validateAttestation({ langMode: "bilingual", resolvedBody: { fr: "Texte", ar: "نص" } })).toBe(true);
    expect(validateAttestation({ langMode: "fr", resolvedBody: "{{inconnu}}" })).toBe(false);
    expect(validateAttestation({ langMode: "fr", resolvedBody: "Texte" })).toBe(true);
  });
  it("generates references for the selected year", () => {
    const rows = [{ reference: "ATT-2026-0007" }, { reference: "ATT-2025-9999" }] as Attestation[];
    expect(nextAttestationReference(rows, "2026-12-05")).toBe("ATT-2026-0008");
    expect(nextAttestationReference(rows, "2027-01-01")).toBe("ATT-2027-0001");
  });
  it("rejects duplicate or reserved custom-field keys", () => {
    expect(validateCustomFields([{ key: "motif", label: "Motif" }, { key: "motif", label: "Autre" }])).toBe(false);
    expect(validateCustomFields([{ key: "date", label: "Date" }])).toBe(false);
    expect(validateCustomFields([{ key: "motif", label: "Motif" }])).toBe(true);
  });
  it("provides three initial editable templates", () => {
    expect(initialAttestationTemplates.map((x) => x.code)).toEqual(["HEBERGEMENT", "SORTIE", "PRESENCE"]);
  });
  it("persists structured attestation data and keeps issued content unchanged when a template changes", async () => {
    const templateId = await addRow("attestation_templates", { ...template });
    const body = resolveAttestationBody(template, resident, "2026-12-05", "ATT-2026-0001", { motif: "Visite" });
    const id = await addRow("attestations", { reference: "ATT-2026-0001", templateId, templateCode: template.code, templateTitle: template.title, residentId: resident.id, residentSnapshot: { fullName: { fr: "Fatima El Amrani", ar: "فاطمة العمراني" } }, langMode: "bilingual", customValues: { motif: "Visite" }, resolvedBody: body, issuedDate: "2026-12-05", createdAt: "2026-12-05T15:14:00Z" });
    await updateRow("attestation_templates", templateId, { bodyTemplate: { fr: "Modifié", ar: "تعديل" } });
    const archived = (await listAll<Attestation>("attestations")).find((x) => x.id === id);
    expect(archived?.resolvedBody).toEqual(body);
    expect(archived?.customValues).toEqual({ motif: "Visite" });
    expect(Object.keys(archived ?? {}).sort()).toEqual(["createdAt", "customValues", "id", "issuedDate", "langMode", "reference", "residentId", "residentSnapshot", "resolvedBody", "templateCode", "templateId", "templateTitle", "updatedAt"].sort());
    expect(JSON.parse(localStorage.getItem("fahs-anjra:attestations") ?? "[]")).toHaveLength(1);
  });
});