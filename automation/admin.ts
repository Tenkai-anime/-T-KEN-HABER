import { applicationDefault, cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

export function admin() {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!emulator && !raw && !process.env.GOOGLE_APPLICATION_CREDENTIALS)
    throw new Error('Firebase erişimi yok: FIREBASE_SERVICE_ACCOUNT (servis hesabı JSON) tanımlanmalı.');
  const app = initializeApp(emulator ? { projectId: process.env.GCLOUD_PROJECT ?? 'demo-otuken' } : { credential: raw ? cert(JSON.parse(raw)) : applicationDefault() });
  return { db: getFirestore(app), auth: getAuth(app) };
}
export { FieldValue, Timestamp };
