/** Tur başına kişi başı en fazla bir bildirim; yalnızca takip edilen ülke/kategori veya son dakika. */
import type { Firestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import type { Article } from '../shared/types';

export interface Follower { regions?: string[]; categories?: string[]; pushTokens?: string[] }
export const pickFor = (u: Follower, list: Article[]) => list.find((a) => a.breaking || a.regions.some((r) => u.regions?.includes(r)) || u.categories?.includes(a.category));

export async function sendPush(db: Firestore, list: Article[]): Promise<number> {
  if (!list.length) return 0;
  const users = await db.collection('users').where('notify', '==', true).limit(1000).get();
  let sent = 0;
  for (const u of users.docs) {
    const data = u.data() as Follower;
    const a = pickFor(data, list);
    if (!a) continue;
    const tokens = data.pushTokens ?? [], dead: string[] = [];
    for (const token of tokens) {
      try { await getMessaging().send({ token, data: { title: 'ÖTÜKEN', body: a.title.tr ?? '', url: `/haber/${a.slug}` } }); sent++; }
      catch (e) { if (/not-registered|invalid-registration|invalid-argument/.test((e as { code?: string }).code ?? '')) dead.push(token); }
    }
    if (dead.length) await u.ref.update({ pushTokens: tokens.filter((t) => !dead.includes(t)) });
  }
  return sent;
}
