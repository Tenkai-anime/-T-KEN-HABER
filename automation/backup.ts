import { mkdirSync, writeFileSync } from 'node:fs';
import { admin } from './admin';
// Yalnızca YAYIMLANMIŞ içerik: onay bekleyenler ve kullanıcı verileri GitHub'a çıkarılmaz.
const { db } = admin();
const q = await db.collection('articles').where('status', '==', 'published').orderBy('publishedAt', 'desc').limit(2000).get();
mkdirSync('backup', { recursive: true });
writeFileSync('backup/articles.json', JSON.stringify(q.docs.map((d) => { const { reasons, ...a } = d.data(); return a; })));
console.log(`${q.size} haber yedeklendi.`);
