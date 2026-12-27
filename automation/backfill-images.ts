/** Görseli olmayan haberlere temsili görsel ekler. */
import { admin } from './admin';
import { commonsImage } from './images';

const db = admin().db;
const q = await db.collection('articles').where('image', '==', null).limit(80).get();
let n = 0;
for (const d of q.docs) {
  const a = d.data();
  const image = await commonsImage(a.sources?.[0]?.title ?? '', a.regions ?? [], a.category);
  if (image) { await d.ref.update({ image }); n++; }
}
console.log(`Görsel eklendi: ${n}/${q.size}`);
