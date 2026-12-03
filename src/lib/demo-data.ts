import { bulkInsert, newId } from "./db";
import { addDays, todayISO } from "./dates";
import type { Col } from "./types";

export async function loadDemoData() {
  const t = todayISO();
  const r = [
    ["Fatima", "El Amrani", "1945-03-12", "101", "Diabétique, sans sucre"],
    ["Mohamed", "Benali", "1940-07-08", "102", "Régime sans sel"],
    ["Aïcha", "Tazi", "1948-11-22", "103", "Allergie aux arachides"],
    ["Ahmed", "Ouazzani", "1938-01-30", "104", ""],
    ["Khadija", "Bennani", "1950-05-17", "105", "Mixé le soir"],
    ["Abdelkader", "Chraibi", "1942-09-03", "106", "Hypertension"],
  ].map(([firstName, lastName, birthDate, room, dietaryNotes], i) => ({
    id: newId(), firstName, lastName, birthDate, room, dietaryNotes,
    admissionDate: addDays(t, -400 + i * 40), departureDate: "",
    status: i === 1 ? "En sortie quotidienne" : i === 3 ? "En séjour familial / voyage" : "Présent",
    contacts: [{ name: `Famille ${lastName}`, relation: "Fils / Fille", phone: `06 6${i}1 23 45 6${i}` }],
  }));
  const s = [
    ["Samira", "Idrissi", "Aide aux personnes âgées"],
    ["Rachid", "Alaoui", "Cuisine"],
    ["Nadia", "Fassi", "Ménage"],
    ["Youssef", "Berrada", "Aide aux personnes âgées"],
    ["Hanane", "Lahlou", "Administration / Autre"],
    ["Karim", "Sebti", "Ménage"],
  ].map(([firstName, lastName, role], i) => ({
    id: newId(), firstName, lastName, role, phone: `06 7${i} 11 22 3${i}`,
    hireDate: addDays(t, -900 + i * 60), endDate: "", status: i === 2 ? "En congé" : i === 5 ? "En arrêt maladie" : "Actif", notes: "",
  }));
  const rn = (i: number) => `${r[i]!.firstName} ${r[i]!.lastName}`;
  const sn = (i: number) => `${s[i]!.firstName} ${s[i]!.lastName}`;
  const mv = (i: number, o: Record<string, unknown>) => ({
    id: newId(), residentId: r[i]!.id, residentName: rn(i), movementType: "Sortie", exitDate: t, exitTime: "",
    returnDate: "", returnTime: "", destination: "", companion: "", notes: "", isReturned: false, ...o,
  });
  const moves = [
    mv(0, { exitTime: "09:30", destination: "Balade commune Fahs-Anjra", companion: "Samira Idrissi", returnDate: t, returnTime: "11:00", isReturned: true }),
    mv(1, { exitTime: "10:15", destination: "Médecin", companion: "Youssef Berrada", returnDate: t, notes: "Contrôle tension" }),
    mv(3, { exitDate: addDays(t, -2), exitTime: "08:00", destination: "Visite familiale", companion: "Son fils", returnDate: addDays(t, 3) }),
    mv(4, { exitDate: addDays(t, -1), exitTime: "15:00", destination: "Courses / démarche", returnDate: addDays(t, -1), returnTime: "16:30", isReturned: true }),
  ];
  const rec = (i: number, o: Record<string, unknown>) => ({
    id: newId(), staffId: s[i]!.id, staffName: sn(i), recordType: "presence", startDate: t, endDate: t,
    arrivalTime: "", departureTime: "", replacementName: "", status: "En cours", notes: "", ...o,
  });
  const records = [
    rec(0, { arrivalTime: "07:55", departureTime: "16:00" }),
    rec(1, { arrivalTime: "06:30" }),
    rec(3, { arrivalTime: "08:10" }),
    rec(4, { arrivalTime: "09:00" }),
    rec(2, { recordType: "conge", startDate: addDays(t, -3), endDate: addDays(t, 4), replacementName: "Zineb (externe)", notes: "Congé annuel" }),
    rec(5, { recordType: "maladie", startDate: addDays(t, -1), endDate: addDays(t, 2), replacementName: sn(3), notes: "Certificat reçu" }),
  ];
  const ap = (i: number, o: Record<string, unknown>) => ({
    id: newId(), residentId: r[i]!.id, residentName: rn(i), category: "Médecin", date: t, time: "",
    location: "", companion: "", transport: "Taxi", status: "Programmé", notes: "", ...o,
  });
  const appts = [
    ap(1, { time: "10:30", location: "Cabinet Dr. Haddad, Ksar Sghir", companion: "Youssef Berrada", status: "Confirmé" }),
    ap(5, { time: "14:00", category: "Hôpital", location: "Hôpital Mohammed V, Tanger", companion: "Samira Idrissi", transport: "Ambulance" }),
    ap(2, { date: addDays(t, 1), time: "11:00", location: "Centre de santé Fahs-Anjra" }),
    ap(0, { date: addDays(t, 2), time: "09:00", category: "Démarche administrative / Autre", location: "Commune Fahs-Anjra", notes: "CIN" }),
  ];
  const notes = [
    { id: newId(), date: t, content: "Repas sans sel pour M. Benali ce midi.", category: "Cuisine", author: "Rachid" },
    { id: newId(), date: t, content: "La fille de Mme Tazi appellera vers 18h.", category: "Familles", author: "Hanane" },
  ];
  const sets: [Col, Record<string, unknown>[]][] = [
    ["residents", r], ["staff", s], ["resident_movements", moves], ["staff_records", records], ["appointments", appts], ["daily_notes", notes],
  ];
  for (const [c, rows] of sets) await bulkInsert(c, rows as (Record<string, unknown> & { id: string })[]);
}
