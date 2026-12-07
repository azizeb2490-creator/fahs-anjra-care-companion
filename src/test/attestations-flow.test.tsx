import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, cleanup, within } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { FormProvider } from "@/components/app/forms";
import { AttestationsPage } from "@/components/app/AttestationsPage";
import { addRow, listAll, removeRow, updateRow } from "@/lib/db";
import { initialAttestationTemplates } from "@/lib/attestations";
import type { Attestation, AttestationTemplate } from "@/lib/types";
import { printAttestation } from "@/components/app/AttestationDocument";

vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: false, getFirebaseApp: () => null }));
vi.mock("@/components/app/AttestationDocument", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/app/AttestationDocument")>()),
  printAttestation: vi.fn().mockResolvedValue(undefined),
}));

function mountHistory(initialResidentId = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const view = render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <FormProvider>
          <AttestationsPage initialResidentId={initialResidentId} />
        </FormProvider>
      </QueryClientProvider>
    </I18nProvider>,
  );
  return { client, ...view };
}

function changeControl(id: string, value: string) {
  const control = document.getElementById(id);
  if (!control) throw new Error(`Missing control ${id}`);
  fireEvent.change(control, { target: { value } });
}

const preview = (id: string) => document.getElementById(id) as HTMLTextAreaElement | null;

const openTokenPicker = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Insérer un champ du modèle" }));
  const list = await waitFor(
    () => {
      const found = document.querySelector("[cmdk-list]");
      if (!found) throw new Error("Token picker is not open");
      return found as HTMLElement;
    },
    { timeout: 3000 },
  );
  return list;
};

describe("Attestation issuance through the form", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });
  afterEach(() => cleanup());
  it("generates the attestation automatically and saves an optional manual edit", async () => {
    const model = initialAttestationTemplates[1];
    if (!model) throw new Error("Missing fixture");
    const templateId = await addRow("attestation_templates", { ...model });
    const residentId = await addRow("residents", {
      firstName: { fr: "Fatima", ar: "فاطمة" },
      lastName: { fr: "El Amrani", ar: "العمراني" },
      birthDate: "1945-03-12",
      room: "101",
      admissionDate: "2025-01-10",
      status: "Présent",
      departureDate: "",
      dietaryNotes: "",
      contacts: [],
    });
    const { client } = mountHistory();
    const newButton = screen.getByRole("button", { name: "Nouvelle attestation" });
    await waitFor(() => expect(newButton).toBeEnabled());
    fireEvent.click(newButton);
    await screen.findByRole("option", { name: "Fatima El Amrani · ch. 101" });
    changeControl("f-templateId", templateId);
    changeControl("f-residentId", residentId);
    changeControl("f-issuedDate", "2026-12-05");
    changeControl("f-reference", "ATT-2026-0012");
    changeControl("f-custom_sortie", "2026-12-06");
    changeControl("f-custom_retour", "2026-12-08");
    changeControl("f-custom_motif", "Visite familiale / زيارة عائلية");
    await waitFor(() => {
      expect(preview("f-resolvedBody-preview-fr")?.value).toContain("Fatima El Amrani");
      expect(preview("f-resolvedBody-preview-ar")?.value).toContain("فاطمة العمراني");
    });
    fireEvent.click(document.getElementById("f-resolvedBody-manual") as HTMLInputElement);
    fireEvent.change(document.getElementById("f-resolvedBody-fr") as HTMLTextAreaElement, {
      target: { value: "Texte français modifié manuellement." },
    });
    fireEvent.change(document.getElementById("f-resolvedBody-ar") as HTMLTextAreaElement, {
      target: { value: "نص عربي معدل يدوياً." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll<Attestation>("attestations")).toHaveLength(1));
    const saved = (await listAll<Attestation>("attestations"))[0];
    expect(saved?.reference).toBe("ATT-2026-0012");
    expect(saved?.subjectType).toBe("resident");
    expect(saved?.langMode).toBe("bilingual");
    expect(saved?.residentSnapshot?.fullName).toEqual({
      fr: "Fatima El Amrani",
      ar: "فاطمة العمراني",
    });
    expect(saved?.customValues).toEqual({
      sortie: "2026-12-06",
      retour: "2026-12-08",
      motif: "Visite familiale / زيارة عائلية",
    });
    expect(saved?.resolvedBody).toEqual({
      fr: "Texte français modifié manuellement.",
      ar: "نص عربي معدل يدوياً.",
    });
    client.clear();
  });

  it("inserts model tokens at the caret while writing a type, restricted to its subject", async () => {
    const { client } = mountHistory();
    const newType = screen.getByRole("button", { name: "Nouveau type" });
    await waitFor(() => expect(newType).toBeEnabled());
    fireEvent.click(newType);
    const textarea = document.getElementById("f-bodyTemplate-fr") as HTMLTextAreaElement;
    fireEvent.focus(textarea);
    fireEvent.change(textarea, { target: { value: "Fait pour" } });
    textarea.setSelectionRange(11, 11);
    const residentTokens = await openTokenPicker();
    fireEvent.click(within(residentTokens).getByText("Nom complet"));
    await waitFor(() => expect(textarea).toHaveValue("Fait pour {{resident.fullName}}"));
    changeControl("f-bodyTemplate-fr", "");
    textarea.setSelectionRange(0, 0);
    changeControl("f-subjectType", "staff");
    const staffTokens = await openTokenPicker();
    expect(within(staffTokens).getByText("Fonction")).toBeInTheDocument();
    expect(within(staffTokens).queryByText("Chambre")).toBeNull();
    fireEvent.click(within(staffTokens).getByText("Nom complet"));
    await waitFor(() => expect(textarea).toHaveValue("{{staff.fullName}}"));
    changeControl("f-code", "MODELE_JETONS");
    changeControl("f-title-fr", "Modèle avec jetons");
    changeControl("f-bodyTemplate-ar", "وثيقة لـ {{staff.fullName}}.");
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll("attestation_templates")).toHaveLength(1));
    const stored = (await listAll<AttestationTemplate>("attestation_templates"))[0];
    expect(stored?.subjectType).toBe("staff");
    expect(stored?.bodyTemplate).toEqual({
      fr: "{{staff.fullName}}",
      ar: "وثيقة لـ {{staff.fullName}}.",
    });
    client.clear();
  }, 30000);

  it("creates a type during issuance and resolves it for the existing resident", async () => {
    const residentId = await addRow("residents", {
      firstName: { fr: "Fatima", ar: "فاطمة" },
      lastName: { fr: "El Amrani", ar: "العمراني" },
      room: "101",
      birthDate: "1945-03-12",
      admissionDate: "2025-01-10",
    });
    const { client } = mountHistory(residentId);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Nouvelle attestation" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Nouvelle attestation" }));
    await screen.findByRole("option", { name: "Fatima El Amrani · ch. 101" });
    changeControl("f-reference", "ATT-2026-0031");
    changeControl("f-issuedDate", "2026-12-03");
    fireEvent.click(screen.getAllByRole("button", { name: "Nouveau type" }).at(-1) as HTMLElement);
    changeControl("f-code", "PERSONNALISE");
    changeControl("f-title-fr", "Attestation personnalisée");
    changeControl("f-title-ar", "شهادة مخصصة");
    changeControl("f-bodyTemplate-fr", "Document pour {{resident.fullName}} le {{date}}.");
    changeControl("f-bodyTemplate-ar", "وثيقة للمقيم {{resident.fullName}} بتاريخ {{date}}.");
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await screen.findByLabelText("Date d’émission");
    expect(screen.getByLabelText("Résident")).toHaveValue(residentId);
    expect(screen.getByLabelText("Référence")).toHaveValue("ATT-2026-0031");
    expect(screen.getByLabelText("Date d’émission")).toHaveValue("2026-12-03");
    const template = (await listAll<AttestationTemplate>("attestation_templates"))[0];
    expect(template?.code).toBe("PERSONNALISE");
    expect(screen.getByLabelText("Type d’attestation")).toHaveValue(template?.id);
    await waitFor(() =>
      expect(preview("f-resolvedBody-preview-fr")?.value).toBe(
        "Document pour Fatima El Amrani le 2026-12-03.",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll<Attestation>("attestations")).toHaveLength(1));
    const issued = (await listAll<Attestation>("attestations"))[0];
    expect(issued?.subjectType).toBe("resident");
    expect(issued?.resolvedBody).toEqual({
      fr: "Document pour Fatima El Amrani le 2026-12-03.",
      ar: "وثيقة للمقيم فاطمة العمراني بتاريخ 2026-12-03.",
    });
    client.clear();
  }, 30000);

  it("issues staff and free-form subject attestations from their declared type", async () => {
    const staffTemplateId = await addRow("attestation_templates", {
      code: "PERSONNEL",
      subjectType: "staff",
      title: { fr: "Attestation de travail", ar: "شهادة عمل" },
      bodyTemplate: {
        fr: "{{staff.fullName}} — {{staff.role}}",
        ar: "{{staff.fullName}} — {{staff.role}}",
      },
      customFields: [],
      active: true,
      updatedAt: "2026-12-05",
    });
    await addRow("attestation_templates", {
      code: "AUTRE",
      subjectType: "other",
      title: { fr: "Attestation nominative", ar: "شهادة اسمية" },
      bodyTemplate: { fr: "{{subject.fullName}}", ar: "{{subject.fullName}}" },
      customFields: [],
      active: true,
      updatedAt: "2026-12-05",
    });
    const staffId = await addRow("staff", {
      firstName: { fr: "Rachid", ar: "رشيد" },
      lastName: { fr: "Alaoui", ar: "العلوي" },
      role: { fr: "Cuisine", ar: "المطبخ" },
      phone: "0612345678",
      hireDate: "2020-02-01",
      endDate: "",
      status: "Actif",
      notes: "",
    });
    const { client } = mountHistory();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Nouvelle attestation" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Nouvelle attestation" }));
    await screen.findByRole("option", { name: "Attestation de travail" });
    changeControl("f-templateId", staffTemplateId);
    await screen.findByRole("option", { name: "Rachid Alaoui · Cuisine" });
    changeControl("f-staffId", staffId);
    changeControl("f-reference", "ATT-2026-0101");
    await waitFor(() =>
      expect(preview("f-resolvedBody-preview-fr")?.value).toBe("Rachid Alaoui — Cuisine"),
    );
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll<Attestation>("attestations")).toHaveLength(1));
    const staffAttestation = (await listAll<Attestation>("attestations"))[0];
    expect(staffAttestation?.subjectType).toBe("staff");
    expect(staffAttestation?.staffId).toBe(staffId);
    expect(staffAttestation?.staffSnapshot?.fullName).toEqual({
      fr: "Rachid Alaoui",
      ar: "رشيد العلوي",
    });
    expect(staffAttestation?.residentId).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Nouvelle attestation" }));
    await screen.findByRole("option", { name: "Attestation nominative" });
    changeControl(
      "f-templateId",
      (await listAll<AttestationTemplate>("attestation_templates")).find((t) => t.code === "AUTRE")
        ?.id ?? "",
    );
    changeControl("f-subjectName-fr", "M. Dupont");
    changeControl("f-subjectName-ar", "السيد دوبون");
    changeControl("f-reference", "ATT-2026-0102");
    await waitFor(() => expect(preview("f-resolvedBody-preview-fr")?.value).toBe("M. Dupont"));
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll<Attestation>("attestations")).toHaveLength(2));
    const rows = await listAll<Attestation>("attestations");
    const other = rows.find((row) => row.reference === "ATT-2026-0102");
    expect(other?.subjectType).toBe("other");
    expect(other?.subjectName).toEqual({ fr: "M. Dupont", ar: "السيد دوبون" });
    client.clear();
  }, 30000);

  it("reads resident history after reload and prints archived content even when its template and resident were deleted", async () => {
    const model = initialAttestationTemplates[0];
    if (!model) throw new Error("Missing template");
    const templateId = await addRow("attestation_templates", { ...model });
    const residentId = await addRow("residents", {
      firstName: { fr: "Fatima", ar: "فاطمة" },
      lastName: { fr: "El Amrani", ar: "العمراني" },
    });
    const archive = {
      reference: "ATT-2026-0051",
      templateId,
      templateCode: "HEBERGEMENT",
      templateTitle: { fr: "Titre à l’émission", ar: "عنوان الإصدار" },
      residentId,
      residentSnapshot: { fullName: { fr: "Fatima El Amrani", ar: "فاطمة العمراني" } },
      langMode: "bilingual",
      customValues: {},
      resolvedBody: { fr: "Contenu original enregistré.", ar: "المحتوى الأصلي المحفوظ." },
      issuedDate: "2026-12-01",
      createdAt: "2026-12-01T10:00:00Z",
    };
    await addRow("attestations", archive);
    await addRow("attestations", {
      ...archive,
      reference: "ATT-2026-0052",
      residentId: "other",
      residentSnapshot: { fullName: { fr: "Autre résident", ar: "مقيم آخر" } },
    });
    await updateRow("attestation_templates", templateId, {
      bodyTemplate: { fr: "Nouveau contenu", ar: "نص جديد" },
    });
    await removeRow("attestation_templates", templateId);
    await removeRow("residents", residentId);
    const { client, unmount } = mountHistory(residentId);
    await screen.findByRole("button", { name: "ATT-2026-0051" });
    expect(screen.queryByRole("button", { name: "ATT-2026-0052" })).not.toBeInTheDocument();
    unmount();
    client.clear();
    const reloaded = mountHistory(residentId);
    fireEvent.click(await screen.findByRole("button", { name: "Imprimer / PDF ATT-2026-0051" }));
    await waitFor(() =>
      expect(printAttestation).toHaveBeenCalledWith(
        expect.objectContaining({
          reference: "ATT-2026-0051",
          residentId,
          issuedDate: "2026-12-01",
          templateTitle: archive.templateTitle,
          resolvedBody: archive.resolvedBody,
        }),
      ),
    );
    fireEvent.change(screen.getByLabelText("Filtrer par résident"), { target: { value: "other" } });
    expect(screen.queryByRole("button", { name: "ATT-2026-0051" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ATT-2026-0052" })).toBeInTheDocument();
    reloaded.client.clear();
  });

  it("keeps the manually edited attestation draft when creating a type is cancelled", async () => {
    const { client } = mountHistory();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Nouvelle attestation" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Nouvelle attestation" }));
    changeControl("f-reference", "BROUILLON-41");
    fireEvent.click(document.getElementById("f-resolvedBody-manual") as HTMLInputElement);
    changeControl("f-resolvedBody-fr", "Mon texte manuel.");
    const newType = screen.getAllByRole("button", { name: "Nouveau type" }).at(-1);
    if (!newType) throw new Error("Missing new type button");
    fireEvent.click(newType);
    changeControl("f-code", "NON_ENREGISTRE");
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    await screen.findByLabelText("Date d’émission");
    expect(screen.getByLabelText("Référence")).toHaveValue("BROUILLON-41");
    expect(preview("f-resolvedBody-preview-fr")).toHaveValue("Mon texte manuel.");
    expect(await listAll("attestation_templates")).toHaveLength(0);
    client.clear();
  });
});
