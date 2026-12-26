import { SOURCES } from './sources';
import { fetchFeed } from './rss';
import { admin } from './admin';

const dry = process.argv.includes('--dry-run');
const report: Record<string, { ok: boolean; items: number; newestHoursAgo: number | null; error: string }> = {};
await Promise.all(SOURCES.map(async (s) => {
  try {
    const items = await fetchFeed(s.url);
    const newest = Math.max(0, ...items.map((i) => i.publishedAt ?? 0));
    report[s.id] = { ok: items.length > 0, items: items.length, newestHoursAgo: newest ? Math.round((Date.now() - newest) / 3600_000) : null, error: items.length ? '' : 'boş akış' };
  } catch (e) { report[s.id] = { ok: false, items: 0, newestHoursAgo: null, error: (e as Error).message }; }
}));
console.table(report);
const weak = Object.entries(report).filter(([, r]) => !r.ok || (r.newestHoursAgo ?? 9999) > 168).map(([id]) => id);

if (!dry) {
  const { db } = admin();
  await db.doc('system/health').set({ at: Date.now(), report, weak });
  const videos = await db.collection('videos').get();
  for (const v of videos.docs) {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.data().youtubeId}`)}`).catch(() => null);
    await v.ref.update({ available: !!res?.ok, checkedAt: Date.now() });
  }
  // Kaynağı silinen (404/410) haber yayında bırakılmaz.
  const recent = await db.collection('articles').where('status', '==', 'published').orderBy('publishedAt', 'desc').limit(100).get();
  for (const d of recent.docs) {
    const a = d.data();
    if (!a.sources.length || Date.now() - a.publishedAt > 7 * 86400_000) continue;
    const codes = await Promise.all(a.sources.map((s: { url: string }) => fetch(s.url, { method: 'HEAD', signal: AbortSignal.timeout(10000) }).then((r) => r.status, () => 0)));
    if (codes.every((c) => c === 404 || c === 410)) await d.ref.update({ status: 'pending', verification: 'needs_review', updatedAt: Date.now(), reasons: [...a.reasons, 'kaynak sayfası kaldırılmış'], history: [...a.history, { at: Date.now(), by: 'otomasyon', note: 'Kaynak sayfası kaldırıldığı için yayından alındı' }] });
  }
  const last = (await db.doc('system/status').get()).data()?.lastSuccessAt ?? 0;
  if (Date.now() - last > 2 * 3600_000) { console.error('UYARI: Son 2 saatte başarılı tarama yok.'); process.exitCode = 1; }
}
if (weak.length) console.warn(`Zayıf/başarısız kaynaklar: ${weak.join(', ')}`);
if (weak.length === SOURCES.length) process.exitCode = 1;
