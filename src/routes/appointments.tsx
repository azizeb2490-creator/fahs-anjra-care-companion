import { createFileRoute } from "@tanstack/react-router";
import { AppointmentsPage } from "@/components/app/Pages";

export const Route = createFileRoute("/appointments")({
  head: () => ({
    meta: [
      { title: "Rendez-vous · Centre Fahs-Anjra" },
      { name: "description", content: "Rendez-vous programmés des résidents." },
      { property: "og:title", content: "Rendez-vous · Centre Fahs-Anjra" },
      { property: "og:description", content: "Rendez-vous programmés des résidents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppointmentsPage,
});
