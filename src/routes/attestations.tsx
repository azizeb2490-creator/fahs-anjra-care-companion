import { createFileRoute } from "@tanstack/react-router";
import { AttestationsPage } from "@/components/app/AttestationsPage";

export const Route = createFileRoute("/attestations")({
  validateSearch: (search: Record<string, unknown>): { residentId?: string } =>
    typeof search["residentId"] === "string" ? { residentId: search["residentId"] } : {},
  head: () => ({ meta: [
    { title: "Attestations · CAPA Al Bahraouiyine" },
    { name: "description", content: "Édition, archives et impression des attestations françaises, arabes et bilingues du centre." },
    { property: "og:title", content: "Attestations · CAPA Al Bahraouiyine" },
    { property: "og:description", content: "Modèles et attestations du CAPA Al Bahraouiyine, Fahs-Anjra." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AttestationsRoute,
});

function AttestationsRoute() {
  const { residentId } = Route.useSearch();
  return <AttestationsPage key={residentId ?? "all"} initialResidentId={residentId ?? ""} />;
}