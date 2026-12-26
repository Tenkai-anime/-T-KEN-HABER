/** Haftalık kaynak kalitesi: son 7 günde kaynak başına yayımlanan / reddedilen / bekleyen. */
import { admin } from './admin';
const { db } = admin();
const q = await db.collection('articles').where('fetchedAt', '>=', Date.now() - 7 * 86400_000).limit(2000).get();
const rows: Record<string, { published: number; pending: number; rejected: number }> = {};
for (const d of q.docs) for (const s of d.data().sources) (rows[s.id] ??= { published: 0, pending: 0, rejected: 0 })[d.data().status as 'published']++;
await db.doc('system/quality').set({ at: Date.now(), rows });
console.table(rows);
