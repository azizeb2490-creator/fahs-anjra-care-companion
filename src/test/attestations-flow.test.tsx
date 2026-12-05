import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { FormProvider } from "@/components/app/forms";
import { AttestationsPage } from "@/components/app/AttestationsPage";
import { addRow, listAll } from "@/lib/db";
import { initialAttestationTemplates } from "@/lib/attestations";
import type { Attestation } from "@/lib/types";

vi.mock("@/lib/firebase", () => ({ isFirebaseConfigured: false, getFirebaseApp: () => null }));

describe("Attestation issuance through the form", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());
  it("saves a manually edited bilingual attestation and reads back its structured archive", async () => {
    const model = initialAttestationTemplates[1];
    if (!model) throw new Error("Missing fixture");
    const templateId = await addRow("attestation_templates", { ...model });
    const residentId = await addRow("residents", { firstName: { fr: "Fatima", ar: "فاطمة" }, lastName: { fr: "El Amrani", ar: "العمراني" }, birthDate: "1945-03-12", room: "101", admissionDate: "2025-01-10", status: "Présent", departureDate: "", dietaryNotes: "", contacts: [] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(<I18nProvider><QueryClientProvider client={client}><FormProvider><AttestationsPage /></FormProvider></QueryClientProvider></I18nProvider>);
    const newButton = screen.getByRole("button", { name: "Nouvelle attestation" });
    await waitFor(() => expect(newButton).toBeEnabled());
    fireEvent.click(newButton);
    await screen.findByRole("option", { name: "Fatima El Amrani · ch. 101" });
    fireEvent.change(screen.getByLabelText("Type d’attestation"), { target: { value: templateId } });
    fireEvent.change(screen.getByLabelText("Résident"), { target: { value: residentId } });
    fireEvent.change(screen.getByLabelText("Date d’émission"), { target: { value: "2026-12-05" } });
    fireEvent.change(screen.getByLabelText("Référence"), { target: { value: "ATT-2026-0012" } });
    fireEvent.change(screen.getByLabelText("Date de sortie"), { target: { value: "2026-12-06" } });
    fireEvent.change(screen.getByLabelText("Date de retour"), { target: { value: "2026-12-08" } });
    fireEvent.change(screen.getByLabelText("Motif"), { target: { value: "Visite familiale / زيارة عائلية" } });
    fireEvent.change(document.getElementById("f-resolvedBody-fr") as HTMLTextAreaElement, { target: { value: "Texte français modifié manuellement." } });
    fireEvent.change(document.getElementById("f-resolvedBody-ar") as HTMLTextAreaElement, { target: { value: "نص عربي معدل يدوياً." } });
    fireEvent.click(screen.getByRole("button", { name: /^Enregistrer$/ }));
    await waitFor(async () => expect(await listAll<Attestation>("attestations")).toHaveLength(1));
    const saved = (await listAll<Attestation>("attestations"))[0];
    expect(saved?.reference).toBe("ATT-2026-0012");
    expect(saved?.langMode).toBe("bilingual");
    expect(saved?.residentSnapshot?.fullName).toEqual({ fr: "Fatima El Amrani", ar: "فاطمة العمراني" });
    expect(saved?.customValues).toEqual({ sortie: "2026-12-06", retour: "2026-12-08", motif: "Visite familiale / زيارة عائلية" });
    expect(saved?.resolvedBody).toEqual({ fr: "Texte français modifié manuellement.", ar: "نص عربي معدل يدوياً." });
    client.clear();
  });
});