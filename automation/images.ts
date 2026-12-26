/** Yalnızca başlıkta adı geçen bilinen bir yer için Wikimedia Commons arşiv görseli. Eşleşme yoksa görsel yok. */
import type { NewsImage } from '../shared/types';
import { hasWord, safeUrl } from '../shared/text';
import { stripHtml } from './rss';

const PLACES: [string[], string, string][] = [
  [['ankara'], 'Ankara skyline', 'Ankara'], [['istanbul'], 'Istanbul Bosphorus view', 'İstanbul'],
  [['bakü', 'baku'], 'Baku skyline', 'Bakü'], [['şuşa', 'shusha'], 'Shusha city', 'Şuşa'],
  [['astana'], 'Astana skyline', 'Astana'], [['almatı', 'almaty'], 'Almaty view', 'Almatı'],
  [['bişkek', 'bishkek'], 'Bishkek city', 'Bişkek'], [['taşkent', 'tashkent'], 'Tashkent city', 'Taşkent'],
  [['semerkant', 'samarkand'], 'Samarkand Registan', 'Semerkant'], [['aşkabat', 'ashgabat'], 'Ashgabat city', 'Aşkabat'],
  [['urumçi', 'urumqi'], 'Urumqi skyline', 'Urumçi'], [['kaşgar', 'kashgar'], 'Kashgar old city', 'Kaşgar'],
  [['kazan'], 'Kazan Kremlin', 'Kazan'], [['ufa'], 'Ufa city', 'Ufa'], [['lefkoşa', 'nicosia'], 'North Nicosia', 'Lefkoşa'],
  [['komrat', 'comrat'], 'Comrat city', 'Komrat'],
];

const FREE = /^(cc0|cc[ -]by([ -]sa)?([ -][\d.]+)?|public domain|pd)/i;
const cache = new Map<string, NewsImage | null>();

export async function commonsImage(title: string): Promise<NewsImage | null> {
  const hit = PLACES.find(([keys]) => keys.some((k) => hasWord(title, k)));
  if (!hit) return null;
  const [, query, label] = hit;
  if (cache.has(query)) return cache.get(query)!;
  const url = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '5', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1280' })}`;
  let result: NewsImage | null = null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'OtukenNewsBot/1.0' } });
    const data: any = await res.json();
    for (const page of Object.values<any>(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index)) {
      const info = page.imageinfo?.[0], meta = info?.extmetadata ?? {};
      const license = stripHtml(meta.LicenseShortName?.value ?? '');
      if (!info?.thumburl || !FREE.test(license)) continue;
      result = {
        url: safeUrl(info.thumburl), credit: stripHtml(meta.Artist?.value ?? '') || 'Wikimedia Commons katkıcısı',
        source: safeUrl(info.descriptionurl), license, licenseUrl: safeUrl(meta.LicenseUrl?.value),
        alt: `${label} arşiv görseli`, caption: `Arşiv görseli: ${label}. Haberdeki olayın fotoğrafı değildir.`,
      };
      break;
    }
  } catch { return null; }
  cache.set(query, result);
  return result;
}
