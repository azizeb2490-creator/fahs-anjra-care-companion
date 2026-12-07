import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { EntityForm, type Field, type Values } from "./EntityForm";
import { useCollection, useSave, useRemove } from "@/lib/data-hooks";
import { hasBiValue, joinBi, pickBi, readBi } from "@/lib/bi";
import {
  attestationTokenGroups,
  nextAttestationReference,
  resolveAttestationBody,
  templateSubjectType,
  unknownTemplateTokens,
  validateAttestation,
  validateCustomFields,
  type AttestationSubject,
} from "@/lib/attestations";
import { useI18n } from "@/lib/i18n";
import {
  APPT_CATEGORIES,
  APPT_LOCATIONS,
  APPT_STATUS,
  DESTINATIONS,
  MOVEMENT_TYPES,
  NOTE_CATEGORIES,
  RECORD_STATUS,
  RECORD_TYPES,
  RESIDENT_STATUS,
  STAFF_ROLES,
  STAFF_STATUS,
  TRANSPORT_OPTIONS,
  type Col,
  type Resident,
  type Staff,
  type Attestation,
  type AttestationCustomField,
  type AttestationSubjectType,
  type AttestationTemplate,
} from "@/lib/types";
import { todayISO, nowTime } from "@/lib/dates";

type Kind =
  | "resident"
  | "movement"
  | "staff"
  | "record"
  | "appointment"
  | "note"
  | "attestation"
  | "template";
const COL: Record<Kind, Col> = {
  resident: "residents",
  movement: "resident_movements",
  staff: "staff",
  record: "staff_records",
  appointment: "appointments",
  note: "daily_notes",
  attestation: "attestations",
  template: "attestation_templates",
};

type OpenFn = (kind: Kind, initial?: Values) => void;
const Ctx = createContext<OpenFn>(() => {});
export const useOpenForm = () => useContext(Ctx);

function FormHost({
  kind,
  initial,
  onClose,
  onNewTemplate,
  onSaved,
}: {
  kind: Kind;
  initial: Values;
  onClose: () => void;
  onNewTemplate: (draft: Values) => void;
  onSaved: (id: string, data: Values) => void;
}) {
  const { lang, t, tv } = useI18n();
  const residents = useCollection<Resident>("residents").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const templates = useCollection<AttestationTemplate>("attestation_templates").data ?? [];
  const attestations = useCollection<Attestation>("attestations").data ?? [];
  const [draft, setDraft] = useState(initial);
  const selectedTemplate = templates.find((x) => x.id === draft["templateId"]);
  const save = useSave(COL[kind]);
  const remove = useRemove(COL[kind]);

  const titleMap: Record<Kind, string> = {
    resident: t.forms.residentTitle,
    movement: t.forms.movementTitle,
    staff: t.forms.staffTitle,
    record: t.forms.recordTitle,
    appointment: t.forms.appointmentTitle,
    note: t.forms.noteTitle,
    attestation: lang === "ar" ? "شهادة" : "Attestation",
    template: lang === "ar" ? "نوع الشهادة" : "Type d’attestation",
  };

  const opt = (list: string[]) => list.map((value) => ({ value, label: tv(value) }));
  const resOpts = residents.map((r) => ({
    value: r.id,
    label: `${pickBi(joinBi(r.firstName, r.lastName), lang)}${r.room ? ` · ${t.common.roomPrefix} ${r.room}` : ""}`,
  }));
  const staffOpts = staff.map((s) => ({
    value: s.id,
    label: `${pickBi(joinBi(s.firstName, s.lastName), lang)}${s.role ? ` · ${pickBi(s.role, lang)}` : ""}`,
  }));
  const staffNamesBi = staff.map((s) => joinBi(s.firstName, s.lastName));

  const subjectFromValues = (
    values: Values,
    template?: AttestationTemplate,
  ): AttestationSubject => {
    const type = templateSubjectType(template);
    if (type === "staff")
      return { type: "staff", staff: staff.find((x) => x.id === values["staffId"]) };
    if (type === "other") return { type: "other", name: readBi(values["subjectName"]) };
    return { type: "resident", resident: residents.find((x) => x.id === values["residentId"]) };
  };

  const selectedSubjectType = templateSubjectType(selectedTemplate);
  const subjectFields: Field[] =
    selectedSubjectType === "staff"
      ? [
          {
            name: "staffId",
            label: lang === "ar" ? "الموظف" : "Membre du personnel",
            type: "select",
            options: staffOpts,
            required: true,
          },
        ]
      : selectedSubjectType === "other"
        ? [
            {
              name: "subjectName",
              label: lang === "ar" ? "اسم الشخص" : "Nom de la personne",
              type: "bilingual",
              required: true,
            },
          ]
        : [{ name: "residentId", label: t.forms.resident, type: "select", options: resOpts }];

  const templateDraftSubject = templateSubjectType({
    subjectType: draft["subjectType"] as AttestationSubjectType | undefined,
  });
  const tokenGroups = attestationTokenGroups(
    kind === "template" ? templateDraftSubject : selectedSubjectType,
    kind === "template"
      ? ((draft["customFields"] as AttestationCustomField[] | undefined) ?? [])
      : (selectedTemplate?.customFields ?? []),
  );

  const fields: Record<Kind, Field[]> = {
    template: [
      { name: "code", label: lang === "ar" ? "الرمز" : "Code", required: true },
      {
        name: "title",
        label: lang === "ar" ? "العنوان" : "Titre",
        type: "bilingual",
        required: true,
      },
      {
        name: "description",
        label: lang === "ar" ? "الوصف" : "Description",
        type: "bilingual-textarea",
      },
      { name: "category", label: t.forms.category },
      {
        name: "subjectType",
        label: lang === "ar" ? "الشخص المعني" : "Personne concernée",
        type: "select",
        required: true,
        options: [
          { value: "resident", label: lang === "ar" ? "مقيم" : "Résident" },
          { value: "staff", label: lang === "ar" ? "موظف" : "Personnel" },
          { value: "other", label: lang === "ar" ? "شخص آخر" : "Autre personne" },
        ],
      },
      {
        name: "bodyTemplate",
        label: lang === "ar" ? "نص النموذج" : "Texte du modèle",
        type: "bilingual-textarea",
        required: true,
        insertTokens: true,
      },
      {
        name: "customFields",
        label: lang === "ar" ? "حقول مخصصة" : "Champs personnalisés",
        type: "custom-fields",
      },
      { name: "active", label: lang === "ar" ? "نموذج نشط" : "Modèle actif", type: "checkbox" },
    ],
    attestation: [
      {
        name: "templateId",
        label: lang === "ar" ? "نوع الشهادة" : "Type d’attestation",
        type: "select",
        required: true,
        options: templates
          .filter((x) => x.active || x.id === initial["templateId"])
          .map((x) => ({ value: x.id, label: pickBi(x.title, lang) })),
      },
      ...subjectFields,
      {
        name: "langMode",
        label: lang === "ar" ? "لغة الشهادة" : "Langue de l’attestation",
        type: "select",
        required: true,
        options: [
          {
            value: "bilingual",
            label: lang === "ar" ? "العربية ثم الفرنسية" : "Bilingue · arabe puis français",
          },
          { value: "ar", label: "العربية" },
          { value: "fr", label: "Français" },
        ],
      },
      { name: "reference", label: lang === "ar" ? "المرجع" : "Référence", required: true },
      {
        name: "issuedDate",
        label: lang === "ar" ? "تاريخ الإصدار" : "Date d’émission",
        type: "date",
        required: true,
      },
      ...(selectedTemplate?.customFields ?? []).map((f): Field => ({
        name: `custom_${f.key}`,
        label: pickBi(f.label, lang),
        type: f.type ?? "text",
        required: f.required ?? false,
        placeholder: pickBi(f.placeholder, lang),
      })),
      {
        name: "resolvedBody",
        label: lang === "ar" ? "النص النهائي" : "Texte final",
        type: "preview-textarea",
        required: true,
        insertTokens: true,
      },
    ],
    resident: [
      { name: "firstName", label: t.forms.firstName, type: "bilingual", required: true },
      { name: "lastName", label: t.forms.lastName, type: "bilingual", required: true },
      { name: "birthDate", label: t.forms.birthDate, type: "date", half: true },
      { name: "room", label: t.forms.room, half: true },
      { name: "address", label: t.forms.address, type: "bilingual" },
      { name: "admissionDate", label: t.forms.admissionDate, type: "date", half: true },
      { name: "departureDate", label: t.forms.departureDate, type: "date", half: true },
      {
        name: "status",
        label: t.forms.currentStatus,
        type: "select",
        options: opt(RESIDENT_STATUS),
      },
      { name: "dietaryNotes", label: t.forms.dietaryNotes, type: "bilingual-textarea" },
      { name: "contacts", label: t.forms.contacts, type: "contacts" },
    ],
    movement: [
      {
        name: "residentId",
        label: t.forms.resident,
        type: "select",
        options: resOpts,
        required: true,
      },
      {
        name: "movementType",
        label: t.forms.movementType,
        type: "select",
        options: opt(MOVEMENT_TYPES),
        required: true,
      },
      { name: "exitDate", label: t.forms.exitDate, type: "date", half: true },
      { name: "exitTime", label: t.forms.exitTime, type: "time", half: true },
      { name: "returnDate", label: t.forms.returnDate, type: "date", half: true },
      { name: "returnTime", label: t.forms.returnTime, type: "time", half: true },
      { name: "isReturned", label: t.forms.isReturned, type: "checkbox" },
      {
        name: "destination",
        label: t.forms.destination,
        type: "bilingual",
        suggestions: DESTINATIONS,
      },
      {
        name: "companion",
        label: t.forms.companion,
        type: "bilingual",
        suggestions: staffNamesBi.slice(0, 4),
      },
      { name: "notes", label: t.forms.observations, type: "bilingual-textarea" },
    ],
    staff: [
      { name: "firstName", label: t.forms.firstName, type: "bilingual", required: true },
      { name: "lastName", label: t.forms.lastName, type: "bilingual", required: true },
      { name: "role", label: t.forms.role, type: "bilingual", suggestions: STAFF_ROLES },
      { name: "phone", label: t.forms.phone, type: "tel", half: true },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(STAFF_STATUS),
        half: true,
      },
      { name: "address", label: t.forms.address, type: "bilingual" },
      { name: "hireDate", label: t.forms.hireDate, type: "date", half: true },
      { name: "endDate", label: t.forms.endDate, type: "date", half: true },
      { name: "notes", label: t.forms.notes, type: "bilingual-textarea" },
    ],
    record: [
      {
        name: "staffId",
        label: t.forms.employee,
        type: "select",
        options: staffOpts,
        required: true,
      },
      {
        name: "recordType",
        label: t.forms.type,
        type: "select",
        options: RECORD_TYPES.map((r) => ({ value: r.value, label: tv(r.value) })),
        half: true,
        required: true,
      },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(RECORD_STATUS),
        half: true,
      },
      { name: "startDate", label: t.forms.startDate, type: "date", half: true, required: true },
      { name: "endDate", label: t.forms.recordEndDate, type: "date", half: true },
      { name: "arrivalTime", label: t.forms.arrivalTime, type: "time", half: true },
      { name: "departureTime", label: t.forms.departureTime, type: "time", half: true },
      {
        name: "replacementName",
        label: t.forms.replacement,
        type: "bilingual",
        suggestions: staffNamesBi,
      },
      { name: "notes", label: t.forms.reasonNotes, type: "bilingual-textarea" },
    ],
    appointment: [
      {
        name: "residentId",
        label: t.forms.resident,
        type: "select",
        options: resOpts,
        required: true,
      },
      {
        name: "category",
        label: t.forms.category,
        type: "select",
        options: opt(APPT_CATEGORIES),
        half: true,
      },
      {
        name: "status",
        label: t.forms.status,
        type: "select",
        options: opt(APPT_STATUS),
        half: true,
      },
      { name: "date", label: t.forms.date, type: "date", half: true, required: true },
      { name: "time", label: t.forms.time, type: "time", half: true },
      { name: "location", label: t.forms.location, type: "bilingual", suggestions: APPT_LOCATIONS },
      {
        name: "companion",
        label: t.forms.plannedCompanion,
        type: "bilingual",
        suggestions: staffNamesBi.slice(0, 3),
      },
      {
        name: "transport",
        label: t.forms.transport,
        type: "bilingual",
        suggestions: TRANSPORT_OPTIONS,
      },
      { name: "notes", label: t.forms.apptNotes, type: "bilingual-textarea" },
    ],
    note: [
      { name: "date", label: t.forms.date, type: "date", half: true, required: true },
      {
        name: "category",
        label: t.forms.category,
        type: "select",
        options: opt(NOTE_CATEGORIES),
        half: true,
      },
      { name: "author", label: t.forms.author, type: "bilingual" },
      { name: "content", label: t.forms.noteContent, type: "bilingual-textarea", required: true },
    ],
  };

  const submit = async (v: Values) => {
    let data = { ...v };
    if (kind === "template") {
      const customFields =
        (v["customFields"] as AttestationTemplate["customFields"] | undefined) ?? [];
      if (!validateCustomFields(customFields))
        throw new Error(
          lang === "ar"
            ? "مفاتيح الحقول فريدة وصحيحة وعناوينها إلزامية."
            : "Chaque champ doit avoir une clé unique valide et un libellé.",
        );
      const unknown = unknownTemplateTokens(
        v["bodyTemplate"],
        (v["subjectType"] as AttestationSubjectType | undefined) ?? "resident",
        customFields,
      );
      if (unknown.length > 0)
        throw new Error(
          lang === "ar"
            ? `حقول غير معروفة في النص: ${unknown.join(", ")}`
            : `Champs inconnus dans le texte : ${unknown.join(", ")}`,
        );
      if (
        templates.some(
          (x) =>
            x.id !== initial["id"] &&
            x.code.toLowerCase() === String(v["code"]).trim().toLowerCase(),
        )
      )
        throw new Error(lang === "ar" ? "الرمز موجود مسبقاً." : "Ce code existe déjà.");
      data["code"] = String(v["code"]).trim();
    }
    if (kind === "attestation") {
      const template = templates.find((x) => x.id === v["templateId"]);
      const mode = v["langMode"] as Attestation["langMode"];
      if (!template)
        throw new Error(
          lang === "ar" ? "اختر نموذجاً متاحاً." : "Sélectionnez un modèle disponible.",
        );
      const subjectType = templateSubjectType(template);
      const r = residents.find((x) => x.id === v["residentId"]);
      const s = staff.find((x) => x.id === v["staffId"]);
      if (subjectType === "staff" && !s)
        throw new Error(lang === "ar" ? "اختر موظفاً." : "Sélectionnez un membre du personnel.");
      if (subjectType === "other" && !hasBiValue(v["subjectName"]))
        throw new Error(lang === "ar" ? "أدخل اسم الشخص." : "Saisissez le nom de la personne.");
      if (
        !validateAttestation({
          langMode: mode,
          resolvedBody: v["resolvedBody"] as Attestation["resolvedBody"],
        })
      )
        throw new Error(
          lang === "ar"
            ? "أكمل نص كل لغة واحذف المتغيرات غير المحسومة."
            : "Complétez le texte de chaque langue choisie et les variables non résolues.",
        );
      if (
        attestations.some(
          (x) => x.id !== initial["id"] && x.reference === String(v["reference"]).trim(),
        )
      )
        throw new Error(lang === "ar" ? "المرجع موجود مسبقاً." : "Cette référence existe déjà.");
      const customValues = Object.fromEntries(
        template.customFields.map((f) => [f.key, String(v[`custom_${f.key}`] ?? "")]),
      );
      const residentSnapshot = r
        ? { fullName: joinBi(r.firstName, r.lastName), birthDate: r.birthDate, room: r.room }
        : initial["residentSnapshot"];
      const staffSnapshot = s
        ? { fullName: joinBi(s.firstName, s.lastName), role: readBi(s.role), hireDate: s.hireDate }
        : initial["staffSnapshot"];
      data = {
        reference: String(v["reference"]).trim(),
        templateId: template.id,
        templateCode: template.code,
        templateTitle: template.title,
        subjectType,
        langMode: mode,
        customValues,
        resolvedBody: v["resolvedBody"],
        issuedDate: v["issuedDate"],
        createdAt: initial["createdAt"] ?? new Date().toISOString(),
        ...(subjectType === "resident" && v["residentId"] ? { residentId: v["residentId"] } : {}),
        ...(subjectType === "resident" && residentSnapshot ? { residentSnapshot } : {}),
        ...(subjectType === "staff" && s ? { staffId: s.id, staffSnapshot } : {}),
        ...(subjectType === "other" ? { subjectName: readBi(v["subjectName"]) } : {}),
      };
    }
    if (kind !== "attestation" && "residentId" in data) {
      const r = residents.find((x) => x.id === data["residentId"]);
      if (r) data["residentName"] = joinBi(r.firstName, r.lastName);
    }
    if ("staffId" in data) {
      const s = staff.find((x) => x.id === data["staffId"]);
      if (s) data["staffName"] = joinBi(s.firstName, s.lastName);
    }
    const id = initial["id"] as string | undefined;
    const savedId = await save.mutateAsync(id ? { id, data } : { data });
    onSaved(savedId, data);
    toast.success(t.common.saved);
  };

  const id = initial["id"] as string | undefined;
  return (
    <EntityForm
      open
      onOpenChange={(o) => !o && onClose()}
      title={(id ? t.common.editPrefix : t.common.newPrefix) + titleMap[kind]}
      fields={fields[kind]}
      initial={initial}
      {...(kind === "attestation"
        ? {
            extra: (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNewTemplate(draft)}
              >
                <Plus className="size-4" />
                {lang === "ar" ? "نوع جديد" : "Nouveau type"}
              </Button>
            ),
          }
        : {})}
      {...(kind === "resident" && id
        ? {
            extra: (
              <Button asChild variant="outline" size="sm">
                <Link to="/attestations" search={{ residentId: id }} onClick={onClose}>
                  {lang === "ar" ? "سجل الشهادات" : "Historique des attestations"}
                </Link>
              </Button>
            ),
          }
        : {})}
      {...(kind === "attestation"
        ? {
            onValuesChange: (values: Values, key: string) => {
              let next = values;
              if (
                ["templateId", "residentId", "staffId", "subjectName", "issuedDate"].includes(
                  key,
                ) ||
                key.startsWith("custom_")
              ) {
                const template = templates.find((x) => x.id === values["templateId"]);
                if (template) {
                  const custom = Object.fromEntries(
                    template.customFields.map((f) => [
                      f.key,
                      String(values[`custom_${f.key}`] ?? ""),
                    ]),
                  );
                  const reference =
                    String(values["reference"] ?? "").trim() ||
                    nextAttestationReference(attestations, String(values["issuedDate"]));
                  next = {
                    ...values,
                    reference,
                    resolvedBody: resolveAttestationBody(
                      template,
                      subjectFromValues(values, template),
                      String(values["issuedDate"]),
                      reference,
                      custom,
                    ),
                  };
                }
              }
              setDraft(next);
              return next;
            },
          }
        : {})}
      onSubmit={submit}
      insertTokenGroups={tokenGroups}
      {...(kind === "template"
        ? {
            onValuesChange: (values: Values) => {
              setDraft(values);
              return values;
            },
          }
        : {})}
      {...(id
        ? {
            onDelete: () => remove.mutate(id, { onSuccess: () => toast.success(t.common.deleted) }),
          }
        : {})}
    />
  );
}

const DEFAULTS: Record<Kind, () => Values> = {
  resident: () => ({ status: "Présent", admissionDate: todayISO(), contacts: [] }),
  movement: () => ({
    movementType: "Sortie",
    exitDate: todayISO(),
    exitTime: nowTime(),
    returnDate: todayISO(),
    isReturned: false,
  }),
  staff: () => ({ status: "Actif", hireDate: todayISO() }),
  record: () => ({
    recordType: "presence",
    status: "En cours",
    startDate: todayISO(),
    endDate: todayISO(),
    arrivalTime: nowTime(),
  }),
  appointment: () => ({ category: "Médecin", status: "Programmé", date: todayISO() }),
  note: () => ({ date: todayISO(), category: "Général" }),
  template: () => ({
    active: true,
    subjectType: "resident",
    customFields: [],
    title: { fr: "", ar: "" },
    bodyTemplate: { fr: "", ar: "" },
  }),
  attestation: () => ({
    langMode: "bilingual",
    issuedDate: todayISO(),
    customValues: {},
    resolvedBody: { fr: "", ar: "" },
  }),
};

export function FormProvider({ children }: { children: ReactNode }) {
  const residents = useCollection<Resident>("residents").data ?? [];
  const staff = useCollection<Staff>("staff").data ?? [];
  const attestations = useCollection<Attestation>("attestations").data ?? [];
  const [stack, setStack] = useState<{ kind: Kind; initial: Values; key: number }[]>([]);
  const state = stack.at(-1);
  const open: OpenFn = (kind, initial) =>
    setStack([{ kind, initial: { ...DEFAULTS[kind](), ...initial }, key: Date.now() }]);
  return (
    <Ctx.Provider value={open}>
      {children}
      {state && (
        <FormHost
          key={state.key}
          kind={state.kind}
          initial={state.initial}
          onClose={() => setStack((current) => current.slice(0, -1))}
          onNewTemplate={(draft) =>
            setStack((current) => [
              ...current.slice(0, -1),
              { ...state, initial: draft },
              { kind: "template", initial: DEFAULTS.template(), key: Date.now() },
            ])
          }
          onSaved={(id, data) => {
            if (state.kind !== "template" || stack.length < 2) return;
            const template = { ...data, id } as unknown as AttestationTemplate;
            setStack((current) =>
              current.map((item, index) => {
                if (index !== current.length - 2 || item.kind !== "attestation") return item;
                const values = item.initial;
                const type = templateSubjectType(template);
                const subject: AttestationSubject =
                  type === "staff"
                    ? { type: "staff", staff: staff.find((row) => row.id === values["staffId"]) }
                    : type === "other"
                      ? { type: "other", name: readBi(values["subjectName"]) }
                      : {
                          type: "resident",
                          resident: residents.find((row) => row.id === values["residentId"]),
                        };
                const reference =
                  String(values["reference"] ?? "").trim() ||
                  nextAttestationReference(attestations, String(values["issuedDate"]));
                return {
                  ...item,
                  initial: {
                    ...values,
                    templateId: id,
                    reference,
                    resolvedBody: resolveAttestationBody(
                      template,
                      subject,
                      String(values["issuedDate"]),
                      reference,
                      {},
                    ),
                  },
                };
              }),
            );
          }}
        />
      )}
    </Ctx.Provider>
  );
}
