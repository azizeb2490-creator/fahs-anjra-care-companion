import { createFileRoute } from "@tanstack/react-router";
import { ResidentsPage } from "@/components/app/Pages";

export const Route = createFileRoute("/residents")({
  head: () => ({
    meta: [
      { title: "Résidents · Centre Fahs-Anjra" },
      { name: "description", content: "Fiches des résidents du centre." },
      { property: "og:title", content: "Résidents · Centre Fahs-Anjra" },
      { property: "og:description", content: "Fiches des résidents du centre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResidentsPage,
});
