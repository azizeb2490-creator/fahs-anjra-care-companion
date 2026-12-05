import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getFirestore,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseApp, isFirebaseConfigured } from "./firebase";
import type { Col } from "./types";

type Row = Record<string, unknown> & { id: string };
const LS = (c: Col) => `fahs-anjra:${c}`;
const readLocal = (c: Col): Row[] => JSON.parse(localStorage.getItem(LS(c)) ?? "[]") as Row[];
const writeLocal = (c: Col, rows: Row[]) => localStorage.setItem(LS(c), JSON.stringify(rows));
const fs = () => {
  const app = getFirebaseApp();
  if (!app) throw new Error("Firebase n'est pas configuré.");
  return getFirestore(app);
};
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/** One read per collection; results are cached by React Query to stay far below Spark quotas. */
export async function listAll<T>(c: Col): Promise<T[]> {
  if (!isFirebaseConfigured) return readLocal(c) as unknown as T[];
  const snap = await getDocs(collection(fs(), c));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
}
export async function addRow(c: Col, data: Record<string, unknown>) {
  const clean: Record<string, unknown> = { ...data, updatedAt: new Date().toISOString() };
  delete clean["id"];
  if (!isFirebaseConfigured) {
    const id = uid();
    writeLocal(c, [...readLocal(c), { ...clean, id }]);
    return id;
  }
  return (await addDoc(collection(fs(), c), clean)).id;
}
export async function updateRow(c: Col, id: string, data: Record<string, unknown>) {
  const clean: Record<string, unknown> = { ...data, updatedAt: new Date().toISOString() };
  delete clean["id"];
  if (!isFirebaseConfigured) {
    writeLocal(
      c,
      readLocal(c).map((r) => (r.id === id ? { ...r, ...clean } : r)),
    );
    return;
  }
  await updateDoc(doc(fs(), c, id), clean);
}
export async function removeRow(c: Col, id: string) {
  if (!isFirebaseConfigured)
    return writeLocal(
      c,
      readLocal(c).filter((r) => r.id !== id),
    );
  await deleteDoc(doc(fs(), c, id));
}
/** Bulk insert with pre-chosen ids (demo data needs cross-references). */
export async function bulkInsert(c: Col, rows: Row[]) {
  if (!isFirebaseConfigured) return writeLocal(c, [...readLocal(c), ...rows]);
  const batch = writeBatch(fs());
  for (const { id, ...rest } of rows)
    batch.set(doc(fs(), c, id), { ...rest, updatedAt: new Date().toISOString() });
  await batch.commit();
}
export const newId = () => (isFirebaseConfigured ? doc(collection(fs(), "_")).id : uid());
