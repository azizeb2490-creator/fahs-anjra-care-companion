import { createFileRoute } from "@tanstack/react-router";
import { MovementsPage } from "@/components/app/Pages";

export const Route = createFileRoute("/movements")({
  head: () => ({
    meta: [
      { title: "Entrées et sorties · Centre Fahs-Anjra" },
      { name: "description", content: "Journal des entrées et sorties des résidents." },
      { property: "og:title", content: "Entrées et sorties · Centre Fahs-Anjra" },
      { property: "og:description", content: "Journal des entrées et sorties des résidents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MovementsPage,
});
