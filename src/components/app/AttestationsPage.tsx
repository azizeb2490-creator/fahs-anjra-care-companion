import { useState } from "react";
import { FileText, Plus, Printer, Pencil, Loader2, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCollection, useRemove, useSave } from "@/lib/data-hooks";
import { biSearchText, joinBi, pickBi, type BiText } from "@/lib/bi";
import { attestationSubjectName, nextAttestationReference } from "@/lib/attestations";
import { formatShort, todayISO } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import type { Attestation, AttestationTemplate, Resident } from "@/lib/types";
import { PageHeader } from "./AppShell";
import { BiLine } from "./BiLine";
import { useOpenForm } from "./forms";
import { AttestationDocument, printAttestation } from "./AttestationDocument";

export function AttestationsPage({ initialResidentId = "" }: { initialResidentId?: string }) {
  const { lang, t } = useI18n();
  const ar = lang === "ar";
  const templatesQuery = useCollection<AttestationTemplate>("attestation_templates");
  const archiveQuery = useCollection<Attestation>("attestations");
  const residentsQuery = useCollection<Resident>("residents");
  const templates = templatesQuery.data ?? [];
  const archive = archiveQuery.data ?? [];
  const open = useOpenForm();
  const saveTemplate = useSave("attestation_templates");
  const removeTemplate = useRemove("attestation_templates");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");
  const [type, setType] = useState("");
  const [residentId, setResidentId] = useState(initialResidentId);
  const [selected, setSelected] = useState<Attestation | null>(null);
  const [printing, setPrinting] = useState(false);
  const [tab, setTab] = useState("archives");
  const [deleting, setDeleting] = useState<AttestationTemplate | null>(null);
  const residentOptions = new Map<string, BiText>(
    (residentsQuery.data ?? []).map((resident) => [
      resident.id,
      joinBi(resident.firstName, resident.lastName),
    ]),
  );
  for (const attestation of archive) {
    if (attestation.residentId && !residentOptions.has(attestation.residentId))
      residentOptions.set(
        attestation.residentId,
        attestation.residentSnapshot?.fullName ?? { fr: attestation.residentId, ar: "" },
      );
  }
  const newAttestation = () =>
    open("attestation", {
      reference: nextAttestationReference(archive, todayISO()),
      ...(residentId ? { residentId } : {}),
    });
  const filtered = archive
    .filter(
      (a) =>
        (!residentId || a.residentId === residentId) &&
        (!mode || a.langMode === mode) &&
        (!type || a.templateCode === type) &&
        `${a.reference} ${biSearchText(a.templateTitle)} ${biSearchText(attestationSubjectName(a))}`
          .toLocaleLowerCase()
          .includes(search.toLocaleLowerCase()),
    )
    .sort((a, b) => `${b.issuedDate}${b.createdAt}`.localeCompare(`${a.issuedDate}${a.createdAt}`));
  const queryError = templatesQuery.error || archiveQuery.error;
  const print = async (attestation: Attestation | null = selected) => {
    if (!attestation) return;
    setPrinting(true);
    try {
      await printAttestation(attestation);
    } catch {
      toast.error(ar ? "تعذرت الطباعة" : "Impossible d’ouvrir l’impression.");
    } finally {
      setPrinting(false);
    }
  };
  return (
    <div>
      <PageHeader
        title={ar ? "الشهادات" : "Attestations"}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => open("template")}
              disabled={templatesQuery.isPending}
            >
              <Plus className="size-4" />
              {ar ? "نوع جديد" : "Nouveau type"}
            </Button>
            <Button
              onClick={newAttestation}
              disabled={templatesQuery.isPending || archiveQuery.isPending}
            >
              <Plus className="size-4" />
              {ar ? "شهادة جديدة" : "Nouvelle attestation"}
            </Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5">
          <TabsTrigger value="archives">
            {ar ? "الأرشيف" : "Archives"} · {archive.length}
          </TabsTrigger>
          <TabsTrigger value="models">
            {ar ? "أنواع الشهادات" : "Types d’attestations"} · {templates.length}
          </TabsTrigger>
        </TabsList>
        {queryError && (
          <div role="alert" className="mb-4 flex items-center gap-3 text-sm text-destructive">
            {ar ? "تعذر تحميل الشهادات" : "Impossible de charger les attestations."}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void archiveQuery.refetch();
                void templatesQuery.refetch();
              }}
            >
              {t.errors.retry}
            </Button>
          </div>
        )}
        {(templatesQuery.isPending || archiveQuery.isPending) && (
          <Loader2 aria-label={ar ? "تحميل" : "Chargement"} className="my-6 size-5 animate-spin" />
        )}
        <TabsContent value="archives">
          <div className="mb-4 flex flex-wrap gap-2">
            <select
              aria-label={ar ? "تصفية المقيم" : "Filtrer par résident"}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm sm:w-auto sm:max-w-xs"
              value={residentId}
              onChange={(e) => setResidentId(e.target.value)}
            >
              <option value="">{ar ? "كل المقيمين" : "Tous les résidents"}</option>
              {Array.from(residentOptions)
                .sort((a, b) => pickBi(a[1], lang).localeCompare(pickBi(b[1], lang)))
                .map(([id, name]) => (
                  <option key={id} value={id}>
                    {pickBi(name, lang)}
                  </option>
                ))}
            </select>
            <Input
              className="w-full sm:max-w-xs"
              aria-label={t.common.searchLabel}
              placeholder={ar ? "المرجع، المقيم، النوع…" : "Référence, résident, type…"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label={ar ? "تصفية اللغة" : "Filtrer par langue"}
              className="h-9 max-w-full rounded-md border bg-background px-2 text-sm"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="">{ar ? "كل اللغات" : "Toutes les langues"}</option>
              <option value="bilingual">{ar ? "ثنائي اللغة" : "Bilingue"}</option>
              <option value="ar">العربية</option>
              <option value="fr">Français</option>
            </select>
            <select
              aria-label={ar ? "تصفية النوع" : "Filtrer par type"}
              className="h-9 max-w-full rounded-md border bg-background px-2 text-sm"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">{ar ? "كل الأنواع" : "Tous les types"}</option>
              {Array.from(new Map(archive.map((a) => [a.templateCode, a.templateTitle]))).map(
                ([code, title]) => (
                  <option key={code} value={code}>
                    {pickBi(title, lang)}
                  </option>
                ),
              )}
            </select>
          </div>
          <p className="mb-3 text-sm text-muted-foreground">
            {residentId
              ? ar
                ? "سجل المقيم"
                : "Historique du résident"
              : ar
                ? "كل الشهادات"
                : "Toutes les attestations"}{" "}
            · {filtered.length}
          </p>
          {filtered.length > 0 ? (
            <div className="overflow-x-auto border-y">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    {[
                      ar ? "المرجع" : "Référence",
                      ar ? "الشخص" : "Personne",
                      ar ? "النوع" : "Type",
                      ar ? "تاريخ الإصدار" : "Date d’émission",
                      ar ? "اللغة" : "Langue",
                      "",
                    ].map((label, i) => (
                      <th key={i} className="px-3 py-3 text-start font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-t hover:bg-muted/40">
                      <td className="px-3 py-3">
                        <Button
                          variant="link"
                          className="h-auto p-0"
                          onClick={() => setSelected(a)}
                        >
                          <bdi dir="ltr">{a.reference}</bdi>
                        </Button>
                      </td>
                      <td className="min-w-36 px-3 py-3">
                        <BiLine value={attestationSubjectName(a)} />
                      </td>
                      <td className="min-w-44 px-3 py-3">
                        <BiLine value={a.templateTitle} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3" dir="ltr">
                        {formatShort(a.issuedDate, lang)}
                      </td>
                      <td className="px-3 py-3">
                        {a.langMode === "bilingual"
                          ? ar
                            ? "ثنائي اللغة"
                            : "Bilingue"
                          : a.langMode === "ar"
                            ? "العربية"
                            : "Français"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={ar ? "فتح الشهادة" : "Ouvrir l’attestation"}
                            title={ar ? "فتح الشهادة" : "Ouvrir l’attestation"}
                            onClick={() => setSelected(a)}
                          >
                            <FileText className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={printing}
                            aria-label={
                              ar ? `طباعة ${a.reference}` : `Imprimer / PDF ${a.reference}`
                            }
                            title={ar ? "طباعة / PDF" : "Imprimer / PDF"}
                            onClick={() => void print(a)}
                          >
                            <Printer className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            !archiveQuery.isPending && (
              <div className="py-14 text-center text-muted-foreground">
                <FileText className="mx-auto mb-3 size-8" />
                <p>
                  {residentId
                    ? ar
                      ? "لا توجد شهادة لهذا المقيم"
                      : "Aucune attestation pour ce résident."
                    : ar
                      ? "لا توجد شهادة"
                      : "Aucune attestation."}
                </p>
              </div>
            )
          )}
        </TabsContent>
        <TabsContent value="models">
          <div className="divide-y border-y">
            {templates.map((model) => (
              <div key={model.id} className="flex flex-wrap items-center gap-3 py-4">
                <FileText className="size-5 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <BiLine value={model.title} className="font-medium" />
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <bdi dir="ltr">{model.code}</bdi>
                    <span>
                      {model.customFields.length} {ar ? "حقول" : "champ(s)"}
                    </span>
                    <span>
                      {model.active ? (ar ? "نشط" : "Actif") : ar ? "غير نشط" : "Inactif"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title={ar ? "تعديل النموذج" : "Modifier le modèle"}
                    aria-label={ar ? "تعديل النموذج" : "Modifier le modèle"}
                    onClick={() => open("template", { ...model })}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={model.active ? (ar ? "تعطيل" : "Désactiver") : ar ? "تفعيل" : "Activer"}
                    aria-label={
                      model.active ? (ar ? "تعطيل" : "Désactiver") : ar ? "تفعيل" : "Activer"
                    }
                    disabled={saveTemplate.isPending}
                    onClick={() =>
                      saveTemplate.mutate(
                        { id: model.id, data: { active: !model.active } },
                        {
                          onError: () =>
                            toast.error(ar ? "تعذر الحفظ" : "Impossible de modifier le modèle."),
                        },
                      )
                    }
                  >
                    <Power className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={t.common.delete}
                    aria-label={t.common.delete}
                    onClick={() => setDeleting(model)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {!templates.length && !templatesQuery.isPending && (
            <p className="py-12 text-center text-muted-foreground">
              {ar ? "لا يوجد نموذج" : "Aucun type d’attestation."}
            </p>
          )}
        </TabsContent>
      </Tabs>
      <Dialog open={Boolean(selected)} onOpenChange={(value) => !value && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-3 sm:max-w-4xl sm:p-6">
          <DialogHeader>
            <DialogTitle>
              <bdi dir="ltr">{selected?.reference}</bdi>
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void print()} disabled={printing}>
                  <Printer className="size-4" />
                  {ar ? "طباعة / PDF" : "Imprimer / PDF"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const a = selected;
                    setSelected(null);
                    open("attestation", {
                      ...a,
                      ...Object.fromEntries(
                        Object.entries(a.customValues).map(([key, value]) => [
                          `custom_${key}`,
                          value,
                        ]),
                      ),
                    });
                  }}
                >
                  <Pencil className="size-4" />
                  {ar ? "تعديل" : "Modifier"}
                </Button>
              </div>
              <AttestationDocument attestation={selected} />
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(deleting)} onOpenChange={(value) => !value && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ar ? "حذف هذا النوع؟" : "Supprimer ce type ?"}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {ar
              ? "الشهادات المؤرشفة تبقى محفوظة."
              : "Les attestations déjà archivées restent conservées."}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              disabled={removeTemplate.isPending}
              onClick={() => {
                if (deleting)
                  removeTemplate.mutate(deleting.id, {
                    onSuccess: () => setDeleting(null),
                    onError: () =>
                      toast.error(ar ? "تعذر الحذف" : "Impossible de supprimer le modèle."),
                  });
              }}
            >
              {t.common.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
