import { cn } from "@/lib/utils";

const tone: Record<string, string> = {
  success: "bg-success/12 text-success ring-success/25",
  warning: "bg-warning/15 text-warning ring-warning/30",
  info: "bg-info/12 text-info ring-info/25",
  danger: "bg-destructive/12 text-destructive ring-destructive/25",
  muted: "bg-muted text-muted-foreground ring-border",
  accent: "bg-primary/12 text-primary ring-primary/25",
};
const map: Record<string, keyof typeof tone> = {
  Présent: "success", Actif: "success", Rentré: "success", Effectué: "success", Confirmé: "success", Présence: "success", Terminé: "muted",
  "En sortie quotidienne": "warning", "En sortie": "warning", Sortie: "warning", "En congé": "info", Congé: "info", Prévu: "info", Programmé: "info",
  "En séjour familial / voyage": "accent", Médecin: "accent", Hôpital: "danger", Hospitalisé: "danger", "En arrêt maladie": "danger",
  "Arrêt maladie": "danger", Absent: "danger", Absence: "danger", Annulé: "danger", Reporté: "warning", "En cours": "warning",
  Parti: "muted", "Ancien employé": "muted", Admission: "success", "Départ définitif": "muted", "Retour / Entrée": "success",
};

export function StatusBadge({ label, className }: { label: string; className?: string }) {
  const t = tone[map[label] ?? "muted"];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap", t, className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
