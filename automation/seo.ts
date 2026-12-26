/** Derlemeden sonra çalışır: haber başına statik HTML, sitemap, RSS, robots.txt. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { LANG_IDS, type Article } from '../shared/types';
import { REGIONS } from '../shared/taxonomy';
import { articlePath, newsSitemap, renderArticle, rssFeed, sitemap } from './seo-lib';
import { admin } from './admin';

const site = (process.env.SITE_URL ?? '').replace(/\/$/, '');
if (!/^https:\/\//.test(site)) throw new Error('SITE_URL tanımlanmalı (ör. https://proje-id.web.app)');
const q = await admin().db.collection('articles').where('status', '==', 'published').orderBy('publishedAt', 'desc').limit(500).get();
const articles = q.docs.map((d) => d.data() as Article);
const template = readFileSync('dist/index.html', 'utf8');
const write = (p: string, c: string) => { mkdirSync(dirname(join('dist', p)), { recursive: true }); writeFileSync(join('dist', p), c); };

for (const a of articles) for (const l of LANG_IDS) if (a.title[l]) write(`${articlePath(a, l)}.html`, renderArticle(template, a, l, site));
write('sitemap.xml', sitemap(site, ['/', '/canli', '/harita', '/tarih', '/hakkinda', ...REGIONS.map((r) => `/bolge/${r.id}`)], articles));
write('news-sitemap.xml', newsSitemap(site, articles, Date.now()));
write('rss.xml', rssFeed(site, articles));
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /yonetim\nSitemap: ${site}/sitemap.xml\nSitemap: ${site}/news-sitemap.xml\n`);
console.log(`SEO: ${articles.length} haber için sayfa üretildi.`);
