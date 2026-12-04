import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from "firebase/auth";
import { getFirebaseApp, isFirebaseConfigured } from "./firebase";

export type SessionUser = { email: string } | null;
const DEMO_KEY = "fahs-anjra:demo-session";

export function watchUser(cb: (u: SessionUser) => void) {
  if (!isFirebaseConfigured) {
    cb(localStorage.getItem(DEMO_KEY) ? { email: "demo@fahs-anjra.ma" } : null);
    return () => {};
  }
  return onAuthStateChanged(getAuth(getFirebaseApp()!), (u) =>
    cb(u ? { email: u.email ?? "" } : null),
  );
}
export async function signIn(email: string, password: string) {
  if (!isFirebaseConfigured) {
    localStorage.setItem(DEMO_KEY, "1");
    return;
  }
  await signInWithEmailAndPassword(getAuth(getFirebaseApp()!), email, password);
}
export async function signOut() {
  if (!isFirebaseConfigured) return localStorage.removeItem(DEMO_KEY);
  await fbSignOut(getAuth(getFirebaseApp()!));
}
