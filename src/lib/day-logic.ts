import type { ResidentMovement, Resident, StaffRecord, Staff, Appointment } from "./types";

/** A "Sortie" covers day D when it left on/before D and has not come back before D. */
export function sortieCoversDay(m: ResidentMovement, d: string) {
  if (m.movementType !== "Sortie" || !m.exitDate || m.exitDate > d) return false;
  if (m.isReturned) return !!m.returnDate && m.returnDate >= d;
  return true;
}
/** Movements to list for day D: exits/returns that day, plus outings still in progress that day. */
export function movementsOfDay(list: ResidentMovement[], d: string) {
  return list
    .filter((m) => m.exitDate === d || m.returnDate === d || sortieCoversDay(m, d))
    .sort((a, b) => (a.exitTime || "").localeCompare(b.exitTime || ""));
}
export function residentsOnSite(residents: Resident[], d: string) {
  return residents.filter(
    (r) =>
      (!r.admissionDate || r.admissionDate <= d) &&
      (!r.departureDate || r.departureDate >= d) &&
      r.status !== "Parti",
  );
}
/** Residents counted "out" on D: an outing not yet returned at the end of D. */
export function residentsOut(residents: Resident[], moves: ResidentMovement[], d: string) {
  const site = residentsOnSite(residents, d);
  const outIds = new Set(
    moves
      .filter(
        (m) =>
          m.movementType === "Sortie" &&
          m.exitDate &&
          m.exitDate <= d &&
          (!m.isReturned || (m.returnDate ?? "") > d),
      )
      .map((m) => m.residentId),
  );
  return site.filter((r) => outIds.has(r.id) || r.status === "Hospitalisé");
}
export function recordsOfDay(list: StaffRecord[], d: string) {
  return list.filter((r) => r.startDate && r.startDate <= d && (r.endDate || r.startDate) >= d);
}
export function activeStaff(staff: Staff[], d: string) {
  return staff.filter(
    (s) =>
      s.status !== "Ancien employé" &&
      (!s.hireDate || s.hireDate <= d) &&
      (!s.endDate || s.endDate >= d),
  );
}
export function staffAbsentIds(records: StaffRecord[], d: string) {
  return new Set(
    recordsOfDay(records, d)
      .filter((r) => r.recordType !== "presence")
      .map((r) => r.staffId),
  );
}
export function staffPresentIds(records: StaffRecord[], d: string) {
  return new Set(
    recordsOfDay(records, d)
      .filter((r) => r.recordType === "presence")
      .map((r) => r.staffId),
  );
}
export function appointmentsOfDay(list: Appointment[], d: string) {
  return list
    .filter((a) => a.date === d)
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
}
