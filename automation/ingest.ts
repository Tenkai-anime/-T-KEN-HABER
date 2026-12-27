import type { Article } from '../shared/types';
import { sendPush } from './push';
import { SOURCES } from './sources';
import { fetchFeed } from './rss';
import { geminiSummarizer } from './ai';
import { commonsImage } from './images';
import { runPipeline } from './pipeline';
import { MemoryStore } from './store';
import { admin } from './admin';
import { FirestoreStore } from './firestore-store';

const dry = process.argv.includes('--dry-run');
const critical = process.argv.includes('--critical');
const db = dry ? null : admin().db;
const store = db ? new FirestoreStore(db) : new MemoryStore();
const key = process.env.GEMINI_API_KEY;

const previousRun = db ? (await store.status()).lastRunAt ?? Date.now() : Date.now();
const { status, errors, fresh } = await runPipeline({
  sources: critical ? SOURCES.filter((s) => s.critical) : SOURCES,
  store, fetchFeed, findImage: commonsImage, partial: critical,
  summarizer: key ? geminiSummarizer(key, process.env.GEMINI_MODEL || undefined) : undefined,
  autoSingleTrusted: process.env.AUTO_PUBLISH_TRUSTED_SINGLE !== 'false',
});
// Editörün ileri tarihe planladığı yayınlar.
if (db) {
  const due = await db.collection('articles').where('scheduledAt', '>', 0).where('scheduledAt', '<=', Date.now()).get();
  for (const d of due.docs) if (d.data().status === 'pending') await d.ref.update({ status: 'published', scheduledAt: 0, approvedAt: Date.now(), publishedAt: Date.now(), updatedAt: Date.now() });
}

if (db) {
  const approved = await db.collection('articles').where('approvedAt', '>', previousRun).limit(20).get();
  const list = [...fresh, ...approved.docs.map((d) => d.data() as Article).filter((a) => a.status === 'published')];
  console.log(`Bildirim: ${await sendPush(db, list)}`);
}

// Herkese açık depoda günlükler de herkese açıktır: haber başlığı yazdırılmaz.
console.log(JSON.stringify(status));
// Yalnızca deneme modunda: sınıflandırmayı gözden geçirmek için başlıklar (kamuya açık RSS verisi).
if (store instanceof MemoryStore) for (const a of store.articles.values()) console.log(`${a.status === 'published' ? 'YAYIN' : 'ONAY '} | ${a.regions.join(',')} | ${a.category} | ${a.sources[0].id} | ${a.sources[0].title}`);
for (const e of errors) console.warn(`HATA ${e.source}: ${e.message}`);
if (status.lastRunAt !== status.lastSuccessAt) { console.error('Hiçbir kaynak okunamadı.'); process.exitCode = 1; }
