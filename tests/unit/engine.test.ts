import { describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { detectCategory, detectRegions, sensitiveReasons } from '../../automation/classify';
import { isSameStory } from '../../automation/dedupe';
import { decide } from '../../automation/policy';
import { validateAi } from '../../automation/ai';
import { canonicalUrl, fetchFeed, parseFeed } from '../../automation/rss';
import { runPipeline } from '../../automation/pipeline';
import { MemoryStore } from '../../automation/store';
import { pickFor } from '../../automation/push';
import { customSource } from '../../automation/sources';
import type { Source } from '../../automation/sources';
import { renderArticle, sitemap } from '../../automation/seo-lib';
import { isStale } from '../../src/lib/data';

// Aşağıdaki tüm haber metinleri TEST VERİSİDİR; hiçbir yerde yayımlanmaz.
const NOW = Date.parse('2026-01-10T12:00:00Z');
const item = (title: string, path: string, hoursAgo: number | null, desc = 'test metni') =>
  `<item><title>${title}</title><link>https://example.test/${path}</link><description><![CDATA[<p>${desc}</p>]]></description>${hoursAgo === null ? '' : `<pubDate>${new Date(NOW - hoursAgo * 3600_000).toUTCString()}</pubDate>`}</item>`;
const rss = (...items: string[]) => `<?xml version="1.0"?><rss version="2.0"><channel>${items.join('')}</channel></rss>`;
const src = (id: string, extra: Partial<Source> = {}): Source => ({ id, name: id, url: id, lang: 'tr', group: id, trust: 1, official: false, regions: [], strict: true, ...extra });

describe('sınıflandırma', () => {
  it('ülke ve kategori belirler', () => {
    expect(detectRegions('Kazakistan’da yeni müze açıldı', '')).toEqual(['kazakistan']);
    expect(detectCategory('Kazakistan’da yeni müze açıldı', '')).toBe('kultur');
    expect(detectRegions('Uyghur families speak out', '')).toContain('dogu-turkistan');
  });
  it('kısa anahtar sözcükte yanlış eşleşme yapmaz', () => {
    expect(detectRegions('Ufak bir gelişme', '')).toEqual([]);
    expect(detectRegions('Tuval üzerine resim', '')).toEqual([]);
    expect(detectRegions("Ufa'da toplantı", '')).toEqual(['baskurdistan']);
  });
  it('hassas haberleri işaretler', () => {
    expect(sensitiveReasons('Bakü’de saldırı', '', ['azerbaycan'], 'gundem').length).toBeGreaterThan(0);
    expect(sensitiveReasons('Urumçi’de festival', '', ['dogu-turkistan'], 'kultur')).toContain('Doğu Türkistan haberi: editör onayı zorunlu');
    expect(sensitiveReasons('Astana’da kitap fuarı', '', ['kazakistan'], 'kultur')).toEqual([]);
  });
});

describe('tekrar engelleme ve yayın politikası', () => {
  it('aynı haberi tanır, farklı sayıları ayırır', () => {
    expect(isSameStory('Astana’da uluslararası kitap fuarı açıldı', 'Astana’da uluslararası kitap fuarı kapılarını açtı')).toBe(true);
    expect(isSameStory('Enflasyon yüzde 5 oldu', 'Enflasyon yüzde 7 oldu')).toBe(false);
    expect(canonicalUrl('https://a.test/x?utm_source=1&id=2#y')).toBe('https://a.test/x?id=2');
  });
  const ref = { id: 'a', name: 'a', group: 'a', url: 'u', title: 't', publishedAt: 1, official: false, trust: 2 as const };
  const base = { sources: [ref], sensitiveReasons: [], hasDate: true, hasTurkish: true, autoSingleTrusted: true };
  it('güvensiz tek kaynağı, hassas ve tarihsiz haberi bekletir', () => {
    expect(decide(base).status).toBe('pending');
    expect(decide({ ...base, sources: [{ ...ref, trust: 1 }] })).toMatchObject({ status: 'published', verification: 'unverified' });
    expect(decide({ ...base, sources: [{ ...ref, official: true }], sensitiveReasons: ['x'] }).status).toBe('pending');
    expect(decide({ ...base, sources: [ref, { ...ref, group: 'b' }] })).toMatchObject({ status: 'published', verification: 'multi' });
    expect(decide({ ...base, hasDate: false }).status).toBe('pending');
    expect(decide({ ...base, hasTurkish: false }).status).toBe('pending');
  });
  it('AI uydurma sayı üretirse reddeder', () => {
    const input = { title: '3 okul açıldı', excerpt: '', lang: 'tr', sourceName: 'x' };
    expect(() => validateAi(input, { title: { tr: '5 okul' }, summary: { tr: 'a' } })).toThrow();
    expect(validateAi(input, { title: { tr: '3 okul' }, summary: { tr: '<b>3</b> okul' } }).summary.tr).toBe('3 okul');
  });
});

describe('uçtan uca tarama (yerel HTTP sunucusu)', () => {
  it('toplar, ayıklar, birleştirir, onaya gönderir ve ikinci turda tekrar eklemez', async () => {
    const feeds: Record<string, string> = {
      '/a': rss(item('Astana’da uluslararası kitap fuarı açıldı', 'a1', 1), item('Urumçi’de yeni açıklama', 'a2', 2), item('Kazakistan’da eski haber', 'a3', 200), item('Paris’te konser', 'a4', 1), item('Bakü’de tarihsiz duyuru', 'a5', null)),
      '/b': rss(item('Astana’da uluslararası kitap fuarı kapılarını açtı', 'b1', 1)),
    };
    const server = createServer((q, s) => { const body = feeds[q.url!]; s.statusCode = body ? 200 : 500; s.end(body ?? ''); });
    await new Promise<void>((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    const store = new MemoryStore();
    const run = () => runPipeline({ sources: ['a', 'b', 'broken'].map((id) => src(id, { url: `${base}/${id}` })), store, fetchFeed, now: NOW });
    const first = await run();
    const second = await run();
    server.close();
    const list = [...store.articles.values()];
    const by = (t: string) => list.find((a) => a.title.tr!.includes(t))!;
    expect(list).toHaveLength(3); // eski ve ilgisiz haber alınmadı
    expect(by('kitap fuarı')).toMatchObject({ status: 'published', sourceCount: 2, verification: 'multi' });
    expect(by('Urumçi').status).toBe('pending');
    expect(by('tarihsiz').status).toBe('pending');
    expect(first.status).toMatchObject({ found: 3, failedSources: 1, lastSuccessAt: NOW });
    expect(second.status.found).toBe(0);
  });
  it('tüm kaynaklar bozulursa son başarılı zaman ilerlemez', async () => {
    const store = new MemoryStore(); store.last = { lastSuccessAt: 5 };
    const r = await runPipeline({ sources: [src('x')], store, fetchFeed: async () => { throw new Error('kapalı'); }, now: NOW });
    expect(r.status.lastSuccessAt).toBe(5);
    expect(isStale(r.status as never, NOW)).toBe(true);
  });
  it('AI kotası dolunca yabancı haber sonraki tura kalır', async () => {
    const store = new MemoryStore();
    const feed = async () => parseFeed(rss(item('Kazakhstan opens museum', 'q1', 1)));
    await runPipeline({ sources: [src('e', { lang: 'en' })], store, fetchFeed: feed, now: NOW, summarizer: async () => { throw new Error('Gemini HTTP 429'); } });
    expect(store.articles.size).toBe(0);
    expect(store.index.seen).toEqual({});
  });
  it('AI yokken yabancı dildeki haber yayımlanmaz; bozuk XML hata verir', async () => {
    const store = new MemoryStore();
    await runPipeline({ sources: [src('e', { lang: 'en' })], store, fetchFeed: async () => parseFeed(rss(item('Kazakhstan opens museum', 'e1', 1))), now: NOW });
    expect([...store.articles.values()][0].status).toBe('pending');
    expect(() => parseFeed('<html></html>')).toThrow();
  });
});

describe('SEO ve güvenlik', () => {
  const a = { id: '1', slug: 's', title: { tr: '</script><img onerror=x>', en: 'T' }, summary: { tr: '$& "o"' }, sources: [{ name: 'k', url: 'https://k.test' }], publishedAt: NOW, updatedAt: NOW, author: 'ÖTÜKEN', image: null } as never;
  it('haber HTML’ine kod enjekte edilemez', () => {
    const html = renderArticle('<html lang="tr"><head><title>x</title></head><body><div id="root"></div></body></html>', a, 'tr', 'https://o.test');
    expect(html).not.toContain('<img onerror');
    expect(html).toContain('NewsArticle');
    expect(html).toContain('hreflang="en"');
    expect(sitemap('https://o.test', ['/'], [a])).toContain('https://o.test/en/haber/s');
  });
});

describe('doğruluk ve bildirim', () => {
  it('kaynak başlığı değişen yayındaki haber editöre döner', async () => {
    const store = new MemoryStore();
    const run = (title: string) => runPipeline({ sources: [src('a')], store, fetchFeed: async () => parseFeed(rss(item(title, 'z1', 1))), now: NOW });
    await run('Astana’da yeni köprü açıldı');
    expect([...store.articles.values()][0].status).toBe('published');
    await run('Köprü haberinde düzeltme yayımlandı');
    expect([...store.articles.values()][0]).toMatchObject({ status: 'pending', verification: 'needs_review' });
  });
  it('hatalı sayılı çeviriyi tek başına atar; bildirim yalnızca takip edilene gider', () => {
    const r = validateAi({ title: '3 okul', excerpt: '', lang: 'tr', sourceName: 'x' }, { title: { tr: '3 okul', en: '4 schools' }, summary: { tr: '3', en: '4' } });
    expect(Object.keys(r.title)).toEqual(['tr']);
    const a = { breaking: false, regions: ['kirim'], category: 'kultur' } as never;
    expect(pickFor({ regions: ['kirim'] }, [a])).toBe(a);
    expect(pickFor({ regions: ['tuva'] }, [a])).toBeUndefined();
    expect(customSource('x', { name: 'n', url: 'https://www.trthaber.com/a.rss', lang: 'tr' }).group).toBe('trt');
  });
});

describe('gerçek veride görülen hatalar', () => {
  it('dünya haberini Türkiye saymaz, il adını tanır', () => {
    expect(detectRegions('İran Cumhurbaşkanı açıklama yaptı', '')).toEqual([]);
    expect(detectRegions("Van ilçesi; Muğla'da yağış", '')).toEqual(['turkiye']);
    expect(detectCategory('İçişleri Bakanlığından meteorolojik uyarı', '')).toBe('gundem');
  });
  it('mühimmat ve katliam haberleri onaya gider', () => {
    for (const t of ['Tankere mühimmat isabet etti', 'Katliamlarda yakınlarını yitirdi']) expect(sensitiveReasons(t, '', [], 'gundem').length).toBeGreaterThan(0);
  });
  it('AI çevirisindeki hassas içerik de onaya gider', async () => {
    const store = new MemoryStore();
    await runPipeline({ sources: [src('r', { lang: 'ru', regions: ['kirgizistan'], strict: false })], store, now: NOW,
      fetchFeed: async () => parseFeed(rss(item('Милиция задержала людей', 'r1', 1))),
      summarizer: async () => ({ title: { tr: 'Polis kişileri gözaltına aldı' }, summary: { tr: 'Gözaltı' } }) });
    expect([...store.articles.values()][0].status).toBe('pending');
  });
});
