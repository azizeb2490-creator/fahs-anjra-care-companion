import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/app/Dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vue journalière · Centre Fahs-Anjra" },
      {
        name: "description",
        content: "Vue journalière du centre d'accueil des personnes âgées de Fahs-Anjra.",
      },
      { property: "og:title", content: "Vue journalière · Centre Fahs-Anjra" },
      {
        property: "og:description",
        content: "Vue journalière du centre d'accueil des personnes âgées de Fahs-Anjra.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});
