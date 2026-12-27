/** Wikimedia Commons'tan özgür lisanslı görsel. Olayın fotoğrafı değildir; her zaman "temsili" olarak etiketlenir. */
import type { NewsImage } from '../shared/types';
import { hasWord, safeUrl } from '../shared/text';
import { stripHtml } from './rss';

// [anahtar sözcükler, Commons araması, etiket]
const PLACES: [string[], string, string][] = [
  [['ankara'], 'Ankara skyline', 'Ankara'], [['istanbul'], 'Istanbul Bosphorus view', 'İstanbul'],
  [['bakü', 'baku'], 'Baku skyline', 'Bakü'], [['şuşa', 'shusha'], 'Shusha city', 'Şuşa'],
  [['astana'], 'Astana skyline', 'Astana'], [['almatı', 'almaty'], 'Almaty view', 'Almatı'],
  [['bişkek', 'bishkek'], 'Bishkek city', 'Bişkek'], [['taşkent', 'tashkent'], 'Tashkent city', 'Taşkent'],
  [['semerkant', 'samarkand'], 'Samarkand Registan', 'Semerkant'], [['aşkabat', 'ashgabat'], 'Ashgabat city', 'Aşkabat'],
  [['urumçi', 'urumqi'], 'Urumqi skyline', 'Urumçi'], [['kaşgar', 'kashgar'], 'Kashgar old city', 'Kaşgar'],
  [['kazan'], 'Kazan Kremlin', 'Kazan'], [['lefkoşa', 'nicosia'], 'North Nicosia', 'Lefkoşa'],
  [['komrat', 'comrat'], 'Comrat city', 'Komrat'],
];

// Başlıkta bilinen bir yer yoksa haberin bölgesine, o da yoksa konusuna göre seçilir.
const REGION: Record<string, [string, string][]> = {
  turkiye: [['Ankara skyline', 'Ankara'], ['Istanbul Bosphorus view', 'İstanbul'], ['Cappadocia landscape', 'Kapadokya'], ['Izmir waterfront', 'İzmir']],
  azerbaycan: [['Baku skyline', 'Bakü'], ['Baku old city Icherisheher', 'İçerişehir']],
  kazakistan: [['Astana skyline', 'Astana'], ['Almaty view', 'Almatı']],
  kirgizistan: [['Bishkek city', 'Bişkek'], ['Issyk-Kul lake', 'Isık Göl']],
  ozbekistan: [['Tashkent city', 'Taşkent'], ['Samarkand Registan', 'Semerkant'], ['Bukhara old town', 'Buhara']],
  turkmenistan: [['Ashgabat city', 'Aşkabat']],
  'dogu-turkistan': [['Kashgar old city', 'Kaşgar'], ['Urumqi skyline', 'Urumçi'], ['Tian Shan Xinjiang landscape', 'Tanrı Dağları']],
  tataristan: [['Kazan Kremlin', 'Kazan']], kirim: [['Bakhchisaray Khan Palace', 'Bahçesaray']],
  kktc: [['Kyrenia harbour', 'Girne']], gagavuzya: [['Comrat city', 'Komrat']],
};
const CATEGORY: Record<string, [string, string][]> = {
  ekonomi: [['container port cranes', 'Ticaret'], ['stock exchange trading board', 'Ekonomi']],
  enerji: [['oil refinery', 'Enerji'], ['high voltage power lines', 'Enerji']],
  spor: [['football stadium pitch', 'Spor']], kultur: [['Turkish carpet weaving', 'Kültür']],
  teknoloji: [['data center servers', 'Teknoloji']], egitim: [['university library reading room', 'Eğitim']],
  savunma: [['military jet formation', 'Savunma']], diplomasi: [['international conference hall flags', 'Diplomasi']],
};
const FALLBACK: [string, string][] = [['Tian Shan mountains landscape', 'Tanrı Dağları'], ['Central Asia steppe landscape', 'Bozkır'], ['Registan Samarkand', 'Semerkant']];

const FREE = /^(cc0|cc[ -]by([ -]sa)?([ -][\d.]+)?|public domain|pd)/i;
const SKIP = /map|flag|logo|coat of arms|seal of|diagram|plan of|stamp|banknote|1[89]\d\d/i;
const cache = new Map<string, NewsImage[]>();

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Commons araması yoğunken hata döner; aralıklı yeniden denenir. */
async function request(url: string): Promise<any> {
  let problem = '';
  for (const delay of [1000, 5000, 15000]) {
    await wait(delay);
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'OtukenNewsBot/1.0 (https://otugenhaber.web.app)' } });
    const data: any = res.ok ? await res.json() : null;
    if (data && !data.error) return data;
    problem = data?.error?.info ?? `Commons ${res.status}`;
  }
  throw new Error(problem);
}

async function search(query: string, label: string): Promise<NewsImage[]> {
  if (cache.has(query)) return cache.get(query)!;
  const url = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '30', prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1280' })}`;
  const out: NewsImage[] = [];
  const seen = { sonuc: 0, lisans: 0, bicim: 0 };
  try {
    const data: any = await request(url);
    for (const page of Object.values<any>(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index)) {
      const info = page.imageinfo?.[0], meta = info?.extmetadata ?? {};
      const license = stripHtml(meta.LicenseShortName?.value ?? '');
      seen.sonuc++;
      if (!FREE.test(license)) seen.lisans++; else if (info?.mime !== 'image/jpeg' || info.width < 1000 || info.width < info.height) seen.bicim++;
      if (!info?.thumburl || !FREE.test(license) || info.mime !== 'image/jpeg' || info.width < 1000 || info.width < info.height || SKIP.test(page.title)) continue;
      out.push({
        url: safeUrl(info.thumburl), credit: (stripHtml(meta.Artist?.value ?? '') || 'Wikimedia Commons katkıcısı').slice(0, 80),
        source: safeUrl(info.descriptionurl), license, licenseUrl: safeUrl(meta.LicenseUrl?.value),
        alt: `${label} temsili görseli`, caption: `Temsili görsel: ${label}. Haberdeki olayın fotoğrafı değildir.`,
      });
    }
  } catch (e) { console.warn(`GÖRSEL ${query}: ${(e as Error).message}`); return []; }
  if (!out.length) console.warn(`GÖRSEL ${query}: uygun sonuç yok ${JSON.stringify(seen)}`);
  cache.set(query, out);
  return out;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function imageQueries(title: string, regions: string[], category: string): [string, string][] {
  const place = PLACES.find(([keys]) => keys.some((k) => hasWord(title, k)));
  if (place) return [[place[1], place[2]]];
  const byRegion = regions.flatMap((r) => REGION[r] ?? []);
  // Konu görseli bölge görselinden daha anlamlıysa önce o gelir.
  return CATEGORY[category] && !regions.includes('dogu-turkistan') ? CATEGORY[category] : byRegion.length ? byRegion : FALLBACK;
}

export async function commonsImage(title: string, regions: string[] = [], category = ''): Promise<NewsImage | null> {
  const list = imageQueries(title, regions, category), h = hash(title);
  // Seçilen arama sonuç vermezse genel manzaraya düşülür.
  for (const [q, label] of [list[h % list.length], FALLBACK[h % FALLBACK.length]]) {
    const found = await search(q, label);
    if (found.length) return found[(h >>> 3) % found.length];
  }
  return null;
}
