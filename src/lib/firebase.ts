import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};
export const configured = Boolean(cfg.apiKey && cfg.projectId);
const app = configured ? initializeApp(cfg) : null;
export const db = app ? getFirestore(app) : null;
export const auth = app ? getAuth(app) : null;
if (app && import.meta.env.VITE_USE_EMULATORS === 'true') {
  connectFirestoreEmulator(db!, '127.0.0.1', 8080);
  connectAuthEmulator(auth!, 'http://127.0.0.1:9099');
}

/** Kapalıyken bildirim için cihaz anahtarı. VAPID anahtarı yoksa null döner. */
export async function pushToken(): Promise<string | null> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!app || !vapidKey || !('serviceWorker' in navigator)) return null;
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
  if (!(await isSupported())) return null;
  const serviceWorkerRegistration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  return getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration });
}
