/** Kuralları ve indeksleri doğrudan Firebase API'leriyle yükler (CLI'nin istediği Service Usage rolü gerekmez). */
import { readFileSync } from 'node:fs';
import { getApp } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';
import { admin } from './admin';

admin();
const app = getApp();
const project = process.env.VITE_FIREBASE_PROJECT_ID ?? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT!).project_id;
let failed = false;

try {
  await getSecurityRules(app).releaseFirestoreRulesetFromSource(readFileSync('firestore.rules', 'utf8'));
  console.log('Kurallar yayınlandı.');
} catch (e) { failed = true; console.error(`Kurallar yüklenemedi: ${(e as Error).message}`); }

const { access_token } = await app.options.credential!.getAccessToken();
for (const { collectionGroup, queryScope, fields } of JSON.parse(readFileSync('firestore.indexes.json', 'utf8')).indexes) {
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/collectionGroups/${collectionGroup}/indexes`, {
    method: 'POST', headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ queryScope, fields }),
  });
  const name = fields.map((f: any) => f.fieldPath).join('+');
  if (res.ok) console.log(`İndeks oluşturuluyor: ${name}`);
  else if (res.status === 409) console.log(`İndeks zaten var: ${name}`);
  // Servis hesabının indeks yetkisi yoksa site yine yayınlanır; indeks konsoldan bir kez elle oluşturulur.
  else if (res.status === 403) console.log(`::warning::İndeks yetkisi yok, konsoldan elle oluşturulmalı: ${name}`);
  else { failed = true; console.error(`İndeks oluşturulamadı (${res.status}): ${name}`); }
}
if (failed) process.exitCode = 1;
