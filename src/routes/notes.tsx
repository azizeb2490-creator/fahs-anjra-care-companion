import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "@/components/app/Pages";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Transmissions · Centre Fahs-Anjra" },
      { name: "description", content: "Cahier de transmissions quotidien." },
      { property: "og:title", content: "Transmissions · Centre Fahs-Anjra" },
      { property: "og:description", content: "Cahier de transmissions quotidien." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotesPage,
});
