import { XMLParser } from 'fast-xml-parser';
import { safeUrl } from '../shared/text';

export interface FeedItem { title: string; link: string; excerpt: string; publishedAt: number | null; image: string }

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', processEntities: true, htmlEntities: true });
const arr = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const str = (x: unknown): string => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : x && typeof x === 'object' && '#text' in x ? str((x as any)['#text']) : '');

export const stripHtml = (s: string) => s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export function canonicalUrl(u: string): string {
  try {
    const url = new URL(u);
    for (const k of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid|at_medium|at_campaign)/i.test(k)) url.searchParams.delete(k);
    url.hash = '';
    return url.toString();
  } catch { return u; }
}

export function parseFeed(xml: string): FeedItem[] {
  const doc = parser.parse(xml);
  const rss = doc?.rss?.channel ?? doc?.['rdf:RDF'];
  const atom = doc?.feed;
  if (!rss && !atom) throw new Error('RSS/Atom biçimi tanınmadı');
  const raw: any[] = rss ? arr(rss.item ?? doc?.['rdf:RDF']?.item) : arr(atom.entry);
  return raw.map((it) => {
    const linkNode = arr<any>(it.link).find((l) => typeof l === 'string' || !l?.['@_rel'] || l['@_rel'] === 'alternate');
    const link = safeUrl(typeof linkNode === 'string' ? linkNode : linkNode?.['@_href']);
    const date = Date.parse(str(it.pubDate ?? it.published ?? it['dc:date'] ?? it.updated));
    const media = arr<any>(it['media:content'])[0] ?? arr<any>(it['media:thumbnail'])[0] ?? arr<any>(it.enclosure).find((e) => /^image\//.test(e?.['@_type'] ?? ''));
    return {
      title: stripHtml(str(it.title)),
      link: link ? canonicalUrl(link) : '',
      excerpt: stripHtml(str(it.description ?? it.summary ?? '')).slice(0, 600),
      publishedAt: Number.isFinite(date) ? date : null,
      image: safeUrl(media?.['@_url']),
    };
  }).filter((i) => i.title && i.link);
}

export async function fetchFeed(url: string, timeoutMs = 15000): Promise<FeedItem[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'OtukenNewsBot/1.0 (+RSS reader)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  if (xml.length > 5_000_000) throw new Error('Akış çok büyük');
  return parseFeed(xml);
}
