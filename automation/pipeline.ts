import type { Article, SourceRef, SystemStatus } from '../shared/types';
import { LANG_IDS } from '../shared/types';
import { slugify } from '../shared/text';
import type { Source } from './sources';
import type { Store } from './store';
import type { FeedItem } from './rss';
import type { Summarizer } from './ai';
import { detectCategory, detectRegions, sensitiveReasons } from './classify';
import { isSameStory, urlId } from './dedupe';
import { decide } from './policy';
import type { NewsImage } from '../shared/types';

export interface PipelineOptions {
  sources: Source[]; store: Store; fetchFeed: (url: string) => Promise<FeedItem[]>;
  summarizer?: Summarizer; findImage?: (title: string, regions: string[], category: string) => Promise<NewsImage | null>;
  now?: number; maxAgeHours?: number; maxNew?: number; maxAi?: number; intervalMin?: number; autoSingleTrusted?: boolean; partial?: boolean;
}

export async function runPipeline(o: PipelineOptions) {
  const now = o.now ?? Date.now();
  const maxAge = (o.maxAgeHours ?? 48) * 3600_000;
  const config = await o.store.sourceConfig();
  const sources = [...o.sources, ...(o.partial ? [] : config.custom)].filter((s) => !config.disabled.has(s.id));
  const errors: { source: string; message: string }[] = [];
  const feeds: Record<string, { ok: boolean; items: number; error: string }> = {};

  const fetched = await Promise.all(sources.map(async (s) => {
    try {
      const items = await o.fetchFeed(s.url);
      feeds[s.id] = { ok: true, items: items.length, error: '' };
      return items.map((item) => ({ item, source: s }));
    } catch (e) {
      const message = (e as Error).message;
      feeds[s.id] = { ok: false, items: 0, error: message };
      errors.push({ source: s.id, message });
      return [];
    }
  }));

  // Eski haberler yeni gibi gösterilmez; gelecek tarihler de reddedilir.
  const candidates = fetched.flat()
    .filter(({ item }) => item.publishedAt === null || (now - item.publishedAt <= maxAge && item.publishedAt <= now + 3600_000))
    .sort((a, b) => (b.item.publishedAt ?? 0) - (a.item.publishedAt ?? 0));
  const index = await o.store.loadIndex();
  const keep = now - 96 * 3600_000; // azami haber yaşından uzun
  index.seen = Object.fromEntries(Object.entries(index.seen).filter(([, at]) => at >= keep));
  index.recent = index.recent.filter((r) => r.at >= now - 72 * 3600_000).slice(-600);

  const fresh: Article[] = [];
  let found = 0, published = 0, pending = 0, aiCalls = 0, aiErrors = 0, aiBlocked = false;
  for (const { item, source } of candidates) {
    if (found >= (o.maxNew ?? 60)) break;
    const id = urlId(item.link);
    if (index.seen[id]) {
      // Kaynak başlığını sonradan belirgin biçimde değiştirdiyse haber yayından editöre döner.
      const own = index.recent.find((r) => r.id === id);
      const title = item.title.slice(0, 300);
      if (own && !own.titles.some((t) => t === title || isSameStory(t, title))) {
        own.titles.push(title);
        await o.store.update(id, (art) => {
          const note = 'Kaynak başlığını değiştirdi; yeniden inceleniyor';
          if (art.status === 'published') art.status = 'pending';
          art.verification = 'needs_review';
          art.reasons.push(`kaynağın yeni başlığı: ${title}`);
          art.updatedAt = now;
          art.history.push({ at: now, by: 'otomasyon', note });
        });
      }
      continue;
    }
    let regions = detectRegions(item.title, item.excerpt);
    if (!regions.length) { if (source.strict) continue; regions = source.regions; }

    const ref: SourceRef & { trust: 1 | 2 } = { id: source.id, name: source.name, group: source.group, url: item.link, title: item.title.slice(0, 300), publishedAt: item.publishedAt ?? now, official: source.official, trust: source.trust };
    const category = detectCategory(item.title, item.excerpt);
    const reasons = sensitiveReasons(item.title, item.excerpt, regions, category);

    const match = index.recent.find((r) => r.titles.some((t) => isSameStory(t, item.title)));
    if (match) {
      if (!match.groups.includes(source.group)) {
        match.groups.push(source.group);
        match.titles.push(ref.title);
        await o.store.update(match.id, (art) => {
          art.sources.push(ref);
          art.sourceCount = new Set(art.sources.map((x) => x.group)).size;
          art.updatedAt = now;
          art.history.push({ at: now, by: 'otomasyon', note: `Yeni kaynak eklendi: ${source.name}` });
          if (art.verification === 'unverified') art.verification = 'multi';
          // Yeni kaynak hassas unsur taşısa bile yayımlanmış metin değişmez; editöre işaretlenir.
          const fresh = reasons.filter((r) => !art.reasons.includes(r));
          art.reasons.push(...fresh);
          if (fresh.length) art.sensitive = true;
        });
      }
      index.seen[id] = now;
      continue;
    }

    // AI kotası dolduysa yabancı dildeki haber "görüldü" sayılmaz; sonraki turda yeniden denenir.
    const canAi = !!o.summarizer && !aiBlocked && aiCalls < (o.maxAi ?? 8);
    if (o.summarizer && !canAi && source.lang !== 'tr') continue;

    found++;
    let title: Article['title'] = {}, summary: Article['summary'] = {}, aiGenerated = false;
    const original = LANG_IDS.find((l) => l === source.lang);
    if (canAi && o.summarizer) {
      aiCalls++;
      try {
        const r = await o.summarizer({ title: item.title, excerpt: item.excerpt, lang: source.lang, sourceName: source.name });
        title = r.title; summary = r.summary; aiGenerated = true;
      } catch (e) {
        aiErrors++;
        const message = (e as Error).message;
        errors.push({ source: `ai:${source.id}`, message });
        if (message.includes('429')) {
          aiBlocked = true;
          if (source.lang !== 'tr') { found--; continue; }
        }
      }
    }
    if (!aiGenerated) {
      // AI yoksa metin uydurulmaz: kaynağın başlığı ve kısa bir spot, kaynağa atıfla gösterilir.
      const short = item.excerpt.length > 220 ? `${item.excerpt.slice(0, 220).replace(/\s+\S*$/, '')}…` : item.excerpt;
      title = { [original ?? 'tr']: ref.title };
      summary = { [original ?? 'tr']: short };
      if (!original) { title = { tr: ref.title }; summary = { tr: short }; }
    }

    // Rusça vb. kaynaklarda hassas sözcükler ancak çeviride görülebilir.
    if (aiGenerated) for (const l of ['tr', 'en'] as const) for (const r of sensitiveReasons(title[l] ?? '', summary[l] ?? '', regions, category)) if (!reasons.includes(r)) reasons.push(r);

    const decision = decide({ sources: [ref], sensitiveReasons: reasons, hasDate: item.publishedAt !== null, hasTurkish: aiGenerated || source.lang === 'tr', autoSingleTrusted: o.autoSingleTrusted ?? true });

    let image: NewsImage | null = null;
    if (source.feedImages && item.image) image = { url: item.image, credit: source.name, source: item.link, license: source.imageLicense ?? 'Yayıncı izni', licenseUrl: '', alt: ref.title, caption: `Fotoğraf: ${source.name}` };
    else if (o.findImage) image = await o.findImage(item.title, regions, category);

    const article: Article = {
      id, slug: `${slugify(title.tr ?? ref.title)}-${id.slice(0, 6)}`, originalLang: source.lang, title, summary, regions, category,
      status: decision.status, verification: decision.verification, sensitive: reasons.length > 0, reasons: decision.reasons,
      sources: [ref], sourceCount: 1, image, author: aiGenerated ? 'ÖTÜKEN Haber Merkezi (AI destekli özet)' : 'ÖTÜKEN Haber Merkezi',
      publishedAt: ref.publishedAt, fetchedAt: now, updatedAt: now, breaking: false, aiGenerated,
      history: [{ at: now, by: 'otomasyon', note: decision.status === 'published' ? 'Otomatik yayımlandı' : 'Editör onayına gönderildi' }],
    };
    await o.store.create(article);
    index.seen[id] = now;
    index.recent.push({ id, titles: [ref.title], groups: [source.group], at: now });
    if (decision.status === 'published') { published++; fresh.push(article); } else pending++;
  }

  await o.store.saveIndex(index);
  const ok = Object.values(feeds).filter((f) => f.ok).length;
  const previous = await o.store.status();
  const status: Partial<SystemStatus> = {
    lastRunAt: now, lastSuccessAt: ok > 0 ? now : previous.lastSuccessAt ?? 0, intervalMin: o.intervalMin ?? 15,
    ...(o.partial ? {} : { sourceCount: sources.length, failedSources: sources.length - ok }), found, published, pending, aiCalls, aiErrors, aiEnabled: !!o.summarizer,
  };
  await o.store.writeRun(status, errors, feeds);
  return { status, errors, feeds, fresh };
}
