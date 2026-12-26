import { LANG_IDS, type Article, type Lang } from '../shared/types';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const articlePath = (a: Article, l: Lang) => (l === 'tr' ? `/haber/${a.slug}` : `/${l}/haber/${a.slug}`);
const langsOf = (a: Article) => LANG_IDS.filter((l) => a.title[l]);

export function renderArticle(template: string, a: Article, l: Lang, site: string): string {
  const url = site + articlePath(a, l), title = a.title[l]!, desc = (a.summary[l] ?? '').slice(0, 200);
  const ld = {
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: title.slice(0, 110), description: desc, inLanguage: l,
    datePublished: new Date(a.publishedAt).toISOString(), dateModified: new Date(a.updatedAt).toISOString(), mainEntityOfPage: url,
    author: { '@type': 'Organization', name: a.author }, publisher: { '@type': 'Organization', name: 'ÖTÜKEN', logo: { '@type': 'ImageObject', url: `${site}/logo.svg` } },
    isBasedOn: a.sources.map((s) => s.url), ...(a.image ? { image: [a.image.url] } : {}),
  };
  const head = [
    `<title>${esc(title)} | ÖTÜKEN</title>`, `<meta name="description" content="${esc(desc)}">`, `<link rel="canonical" href="${esc(url)}">`,
    ...langsOf(a).map((x) => `<link rel="alternate" hreflang="${x}" href="${esc(site + articlePath(a, x))}">`),
    `<meta property="og:type" content="article">`, `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:url" content="${esc(url)}">`,
    a.image ? `<meta property="og:image" content="${esc(a.image.url)}">` : '',
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
  const body = `<article><h1>${esc(title)}</h1><p>${esc(a.summary[l] ?? '')}</p><p>${esc(a.author)}</p><ul>${a.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul></article>`;
  return template.replace(/<html lang="[^"]*"/, `<html lang="${l}"${l === 'ug' ? ' dir="rtl"' : ''}`)
    .replace(/<title>[\s\S]*?<\/title>/, '').replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', () => `${head}\n</head>`).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

export function sitemap(site: string, staticPaths: string[], articles: Article[]) {
  const urls = [...staticPaths.map((p) => `<url><loc>${esc(site + p)}</loc></url>`),
    ...articles.flatMap((a) => langsOf(a).map((l) => `<url><loc>${esc(site + articlePath(a, l))}</loc><lastmod>${new Date(a.updatedAt).toISOString()}</lastmod></url>`))];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
}

export function newsSitemap(site: string, articles: Article[], now: number) {
  const urls = articles.filter((a) => now - a.publishedAt < 48 * 3600_000 && a.title.tr).map((a) =>
    `<url><loc>${esc(site + articlePath(a, 'tr'))}</loc><news:news><news:publication><news:name>ÖTÜKEN</news:name><news:language>tr</news:language></news:publication><news:publication_date>${new Date(a.publishedAt).toISOString()}</news:publication_date><news:title>${esc(a.title.tr!)}</news:title></news:news></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.join('')}</urlset>`;
}

export function rssFeed(site: string, articles: Article[]) {
  const items = articles.filter((a) => a.title.tr).slice(0, 50).map((a) => `<item><title>${esc(a.title.tr!)}</title><link>${esc(site + articlePath(a, 'tr'))}</link><guid>${a.id}</guid><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate><description>${esc(a.summary.tr ?? '')}</description></item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>ÖTÜKEN</title><link>${esc(site)}</link><description>Türk Dünyasının Gündemi</description><language>tr</language>${items.join('')}</channel></rss>`;
}
