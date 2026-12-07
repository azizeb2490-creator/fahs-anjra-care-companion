import { biText, joinBi } from "./bi";
import { bulkInsert, listAll, newId } from "./db";
import { addDays, todayISO } from "./dates";
import type { Attestation, Col, Resident } from "./types";
import {
  initialAttestationTemplates,
  nextAttestationReference,
  resolveAttestationBody,
} from "./attestations";
import { readBi } from "./bi";

export async function loadDemoData() {
  const t = todayISO();
  const r = [
    [
      biText("Fatima", "فاطمة"),
      biText("El Amrani", "العمراني"),
      "1945-03-12",
      "101",
      biText("Douar Anjra, Fahs-Anjra", "دوار أنجرة، فحص أنجرة"),
      biText("Diabétique, sans sucre", "مريضة بالسكري، بدون سكر"),
    ],
    [
      biText("Mohamed", "محمد"),
      biText("Benali", "بنعلي"),
      "1940-07-08",
      "102",
      biText("Ksar Sghir, Fahs-Anjra", "القصر الصغير، فحص أنجرة"),
      biText("Régime sans sel", "حمية بدون ملح"),
    ],
    [
      biText("Aïcha", "عائشة"),
      biText("Tazi", "التازي"),
      "1948-11-22",
      "103",
      biText("Quartier Beni Makada, Tanger", "حي بني مكادة، طنجة"),
      biText("Allergie aux arachides", "حساسية من الفول السوداني"),
    ],
    [
      biText("Ahmed", "أحمد"),
      biText("Ouazzani", "الوزاني"),
      "1938-01-30",
      "104",
      biText("Douar Melloussa, Fahs-Anjra", "دوار ملوسة، فحص أنجرة"),
      biText("", ""),
    ],
    [
      biText("Khadija", "خديجة"),
      biText("Bennani", "بناني"),
      "1950-05-17",
      "105",
      biText("Ksar El Majaz, Fahs-Anjra", "قصر المجاز، فحص أنجرة"),
      biText("Mixé le soir", "أكل مطحون في المساء"),
    ],
    [
      biText("Abdelkader", "عبد القادر"),
      biText("Chraibi", "الشرايبي"),
      "1942-09-03",
      "106",
      biText("Tanger Médina", "طنجة المدينة"),
      biText("Hypertension", "ارتفاع ضغط الدم"),
    ],
  ].map(([firstName, lastName, birthDate, room, address, dietaryNotes], i) => {
    const ln = lastName as { fr: string; ar: string };
    return {
      id: newId(),
      firstName,
      lastName,
      birthDate,
      room,
      address,
      dietaryNotes,
      admissionDate: addDays(t, -400 + i * 40),
      departureDate: "",
      status:
        i === 1 ? "En sortie quotidienne" : i === 3 ? "En séjour familial / voyage" : "Présent",
      contacts: [
        {
          name: biText(`Famille ${ln.fr}`, `عائلة ${ln.ar}`),
          relation: biText("Fils / Fille", "ابن / ابنة"),
          phone: `06 6${i} 12 34 5${i}`,
        },
      ],
    };
  });

  const s = [
    [
      biText("Samira", "سميرة"),
      biText("Idrissi", "الإدريسي"),
      biText("Aide aux personnes âgées", "مساعدة المسنين"),
      biText("Fahs-Anjra", "فحص أنجرة"),
    ],
    [
      biText("Rachid", "رشيد"),
      biText("Alaoui", "العلوي"),
      biText("Cuisine", "المطبخ"),
      biText("Ksar Sghir", "القصر الصغير"),
    ],
    [
      biText("Nadia", "نادية"),
      biText("Fassi", "الفاسي"),
      biText("Ménage", "النظافة"),
      biText("Anjra", "أنجرة"),
    ],
    [
      biText("Youssef", "يوسف"),
      biText("Berrada", "برادة"),
      biText("Aide aux personnes âgées", "مساعدة المسنين"),
      biText("Tanger", "طنجة"),
    ],
    [
      biText("Hanane", "حنان"),
      biText("Lahlou", "الحلو"),
      biText("Administration / Autre", "الإدارة / آخر"),
      biText("Tanger", "طنجة"),
    ],
    [
      biText("Karim", "كريم"),
      biText("Sebti", "السبتي"),
      biText("Ménage", "النظافة"),
      biText("Melloussa", "ملوسة"),
    ],
  ].map(([firstName, lastName, role, address], i) => ({
    id: newId(),
    firstName,
    lastName,
    role,
    address,
    phone: `06 7${i} 11 22 3${i}`,
    hireDate: addDays(t, -900 + i * 60),
    endDate: "",
    status: i === 2 ? "En congé" : i === 5 ? "En arrêt maladie" : "Actif",
    notes: biText("", ""),
  }));

  const residentAt = (i: number) => {
    const row = r[i];
    if (!row) throw new Error("Résident de démonstration introuvable.");
    return row;
  };
  const staffAt = (i: number) => {
    const row = s[i];
    if (!row) throw new Error("Employé de démonstration introuvable.");
    return row;
  };
  const rn = (i: number) => joinBi(residentAt(i).firstName, residentAt(i).lastName);
  const sn = (i: number) => joinBi(staffAt(i).firstName, staffAt(i).lastName);

  const mv = (i: number, o: Record<string, unknown>) => ({
    id: newId(),
    residentId: residentAt(i).id,
    residentName: rn(i),
    movementType: "Sortie",
    exitDate: t,
    exitTime: "",
    returnDate: "",
    returnTime: "",
    destination: biText("", ""),
    companion: biText("", ""),
    notes: biText("", ""),
    isReturned: false,
    ...o,
  });

  const moves = [
    mv(0, {
      exitTime: "09:30",
      destination: biText("Balade commune Fahs-Anjra", "نزهة بجماعة فحص أنجرة"),
      companion: sn(0),
      returnDate: t,
      returnTime: "11:00",
      isReturned: true,
    }),
    mv(1, {
      exitTime: "10:15",
      destination: biText("Médecin", "الطبيب"),
      companion: sn(3),
      returnDate: t,
      notes: biText("Contrôle tension", "مراقبة ضغط الدم"),
    }),
    mv(3, {
      exitDate: addDays(t, -2),
      exitTime: "08:00",
      destination: biText("Visite familiale", "زيارة عائلية"),
      companion: biText("Son fils", "ابنه"),
      returnDate: addDays(t, 3),
    }),
    mv(4, {
      exitDate: addDays(t, -1),
      exitTime: "15:00",
      destination: biText("Courses / démarche", "قضاء أغراض / مسطرة إدارية"),
      returnDate: addDays(t, -1),
      returnTime: "16:30",
      isReturned: true,
    }),
  ];

  const rec = (i: number, o: Record<string, unknown>) => ({
    id: newId(),
    staffId: staffAt(i).id,
    staffName: sn(i),
    recordType: "presence",
    startDate: t,
    endDate: t,
    arrivalTime: "",
    departureTime: "",
    replacementName: biText("", ""),
    status: "En cours",
    notes: biText("", ""),
    ...o,
  });

  const records = [
    rec(0, { arrivalTime: "07:55", departureTime: "16:00" }),
    rec(1, { arrivalTime: "06:30" }),
    rec(3, { arrivalTime: "08:10" }),
    rec(4, { arrivalTime: "09:00" }),
    rec(2, {
      recordType: "conge",
      startDate: addDays(t, -3),
      endDate: addDays(t, 4),
      replacementName: biText("Zineb (externe)", "زينب (خارجية)"),
      notes: biText("Congé annuel", "عطلة سنوية"),
    }),
    rec(5, {
      recordType: "maladie",
      startDate: addDays(t, -1),
      endDate: addDays(t, 2),
      replacementName: sn(3),
      notes: biText("Certificat reçu", "تم تسلم الشهادة الطبية"),
    }),
  ];

  const ap = (i: number, o: Record<string, unknown>) => ({
    id: newId(),
    residentId: residentAt(i).id,
    residentName: rn(i),
    category: "Médecin",
    date: t,
    time: "",
    location: biText("", ""),
    companion: biText("", ""),
    transport: biText("Taxi", "سيارة أجرة"),
    status: "Programmé",
    notes: biText("", ""),
    ...o,
  });

  const appts = [
    ap(1, {
      time: "10:30",
      location: biText("Cabinet Dr. Haddad, Ksar Sghir", "عيادة د. حداد، القصر الصغير"),
      companion: sn(3),
      status: "Confirmé",
    }),
    ap(5, {
      time: "14:00",
      category: "Hôpital",
      location: biText("Hôpital Mohammed V, Tanger", "مستشفى محمد الخامس، طنجة"),
      companion: sn(0),
      transport: biText("Ambulance", "سيارة إسعاف"),
    }),
    ap(2, {
      date: addDays(t, 1),
      time: "11:00",
      location: biText("Centre de santé Fahs-Anjra", "المركز الصحي فحص أنجرة"),
    }),
    ap(0, {
      date: addDays(t, 2),
      time: "09:00",
      category: "Démarche administrative / Autre",
      location: biText("Commune Fahs-Anjra", "جماعة فحص أنجرة"),
      notes: biText("CIN", "البطاقة الوطنية"),
    }),
  ];

  const notes = [
    {
      id: newId(),
      date: t,
      content: biText(
        "Repas sans sel pour M. Benali ce midi.",
        "وجبة بدون ملح للسيد بنعلي هذا الزوال.",
      ),
      category: "Cuisine",
      author: biText("Rachid", "رشيد"),
    },
    {
      id: newId(),
      date: t,
      content: biText(
        "La fille de Mme Tazi appellera vers 18h.",
        "ابنة السيدة التازي ستتصل حوالي الساعة السادسة مساءً.",
      ),
      category: "Familles",
      author: biText("Hanane", "حنان"),
    },
  ];

  const templateRows = initialAttestationTemplates.map((template) => ({
    ...template,
    id: newId(),
    updatedAt: new Date().toISOString(),
  }));
  const firstTemplate = templateRows[0];
  if (!firstTemplate) throw new Error("Modèle de démonstration introuvable.");
  const first = residentAt(0);
  const demoResident: Resident = {
    id: first.id,
    firstName: readBi(first.firstName),
    lastName: readBi(first.lastName),
    birthDate: String(first.birthDate ?? ""),
    room: String(first.room ?? ""),
    admissionDate: first.admissionDate,
    departureDate: "",
    status: first.status,
    dietaryNotes: readBi(first.dietaryNotes),
    contacts: first.contacts,
  };
  const reference = nextAttestationReference(await listAll<Attestation>("attestations"), t);
  const attestationRows = [
    {
      id: newId(),
      reference,
      templateId: firstTemplate.id,
      templateCode: firstTemplate.code,
      templateTitle: firstTemplate.title,
      subjectType: "resident" as const,
      residentId: first.id,
      residentSnapshot: {
        fullName: rn(0),
        birthDate: demoResident.birthDate,
        room: demoResident.room,
      },
      langMode: "bilingual",
      customValues: {},
      resolvedBody: resolveAttestationBody(
        firstTemplate,
        { type: "resident", resident: demoResident },
        t,
        reference,
        {},
      ),
      issuedDate: t,
      createdAt: new Date().toISOString(),
    },
  ];
  const sets: [Col, Record<string, unknown>[]][] = [
    ["residents", r],
    ["staff", s],
    ["resident_movements", moves],
    ["staff_records", records],
    ["appointments", appts],
    ["daily_notes", notes],
    ["attestation_templates", templateRows],
    ["attestations", attestationRows],
  ];
  for (const [c, rows] of sets)
    await bulkInsert(c, rows as (Record<string, unknown> & { id: string })[]);
}
