import { createFileRoute } from "@tanstack/react-router";
import { StaffPage } from "@/components/app/Pages";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "Personnel · Centre Fahs-Anjra" },
      { name: "description", content: "Personnel, présences, congés et remplacements." },
      { property: "og:title", content: "Personnel · Centre Fahs-Anjra" },
      { property: "og:description", content: "Personnel, présences, congés et remplacements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffPage,
});
