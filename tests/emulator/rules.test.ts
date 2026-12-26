import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-otuken', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'articles/pub'), { status: 'published' });
    await setDoc(doc(c.firestore(), 'articles/hidden'), { status: 'pending' });
    await setDoc(doc(c.firestore(), 'system/seen'), { ids: {} });
  });
});
afterAll(() => env?.cleanup());
const anon = () => env.unauthenticatedContext().firestore();
const user = () => env.authenticatedContext('u1', { email_verified: true }).firestore();
const boss = () => env.authenticatedContext('adm', { admin: true }).firestore();

describe('Firestore kuralları', () => {
  it('yayımlanmamış haber gizlidir', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'articles/pub')));
    await assertFails(getDoc(doc(user(), 'articles/hidden')));
    await assertSucceeds(getDocs(query(collection(anon(), 'articles'), where('status', '==', 'published'))));
    await assertSucceeds(getDoc(doc(boss(), 'articles/hidden')));
    await assertFails(getDoc(doc(anon(), 'system/seen')));
  });
  it('yalnızca admin onaylar', async () => {
    await assertFails(updateDoc(doc(user(), 'articles/hidden'), { status: 'published' }));
    await assertFails(setDoc(doc(user(), 'articles/yeni'), { status: 'published' }));
    await assertSucceeds(updateDoc(doc(boss(), 'articles/hidden'), { status: 'published' }));
  });
  it('kullanıcı rol alanı yazamaz ve başkasının profilini okuyamaz', async () => {
    await assertSucceeds(setDoc(doc(user(), 'users/u1'), { saved: [] }));
    await assertFails(setDoc(doc(user(), 'users/u1'), { admin: true }));
    await assertFails(getDoc(doc(user(), 'users/u2')));
  });
  it('yorum onaya düşer ve hız sınırlıdır', async () => {
    const send = (status = 'pending') => {
      const db = user(); const b = writeBatch(db);
      b.set(doc(collection(db, 'comments')), { articleId: 'pub', uid: 'u1', name: 'A', text: 'merhaba', status, createdAt: serverTimestamp() });
      b.set(doc(db, 'rate/u1'), { at: serverTimestamp() });
      return b.commit();
    };
    await assertFails(send('approved'));
    await assertSucceeds(send());
    await assertFails(send());
  });
});
