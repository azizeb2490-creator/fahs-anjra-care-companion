import { initializeApp, getApps, type FirebaseApp } from "firebase/app";

const env = import.meta.env;
const config = {
  apiKey: (env["VITE_FIREBASE_API_KEY"] as string | undefined) ?? "",
  authDomain: (env["VITE_FIREBASE_AUTH_DOMAIN"] as string | undefined) ?? "",
  projectId: (env["VITE_FIREBASE_PROJECT_ID"] as string | undefined) ?? "",
  storageBucket: (env["VITE_FIREBASE_STORAGE_BUCKET"] as string | undefined) ?? "",
  messagingSenderId: (env["VITE_FIREBASE_MESSAGING_SENDER_ID"] as string | undefined) ?? "",
  appId: (env["VITE_FIREBASE_APP_ID"] as string | undefined) ?? "",
};

/** Without Firebase keys the app runs in a local demo mode (data kept in this browser). */
export const isFirebaseConfigured = !!(config.apiKey && config.projectId);

let app: FirebaseApp | null = null;
export function getFirebaseApp() {
  if (!isFirebaseConfigured) return null;
  if (!app) app = getApps()[0] ?? initializeApp(config);
  return app;
}
