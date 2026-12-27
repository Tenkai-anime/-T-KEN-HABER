import { createHash } from 'node:crypto';
import { lower } from '../shared/text';

export const urlId = (url: string) => createHash('sha256').update(url).digest('hex').slice(0, 20);

const STOP = new Set(['ve', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'the', 'and', 'for', 'of', 'in', 'on', 'to', 'a', 'an', 'son', 'dakika']);
export const tokens = (title: string) => new Set(lower(title).replace(/['’]\p{L}+/gu, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.slice(0, 6)));

export function similarity(a: string, b: string): number {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Yüksek eşik: farklı olayları birleştirmek, aynı olayı iki kez göstermekten daha zararlıdır. */
export function isSameStory(a: string, b: string): boolean {
  const numbers = (s: string) => (s.match(/\d+/g) ?? []).sort().join(',');
  const na = numbers(a), nb = numbers(b);
  if (na && nb && na !== nb) return false;
  if (similarity(a, b) >= 0.55) return true;
  // Kısa başlık uzun başlığın neredeyse tamamen içindeyse de aynı haberdir.
  const [small, big] = [tokens(a), tokens(b)].sort((x, y) => x.size - y.size);
  return small.size >= 5 && [...small].filter((t) => big.has(t)).length / small.size >= 0.85;
}
