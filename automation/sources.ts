export interface Source {
  id: string; name: string; url: string; lang: string;
  group: string;          // aynı yayın grubu "bağımsız ikinci kaynak" sayılmaz
  trust: 1 | 2;           // 1: yerleşik ajans/kamu yayıncısı/uzman kuruluş, 2: diğer
  official: boolean;      // resmî kurumun kendi açıklaması (birincil kaynak)
  regions: string[];      // başlıkta ülke bulunamazsa varsayılan
  critical?: boolean;     // hızlı taramaya dahil
  strict?: boolean;       // yalnızca Türk dünyası eşleşmesi olan haberler alınır
  feedImages?: boolean;   // yalnızca yayın izniniz varsa true yapın
  imageLicense?: string;
}

/**
 * Akış adresleri ilk `npm run health` çalıştırmasında doğrulanmalıdır. Kaynakların kullanım
 * koşullarını yayına almadan önce inceleyin (bkz. docs/RAPOR.md). Yönetici panelinden kapatılabilir.
 */
export const SOURCES: Source[] = [
  { id: 'trt-dunya', name: 'TRT Haber – Dünya', url: 'https://www.trthaber.com/dunya_articles.rss', lang: 'tr', group: 'trt', trust: 1, official: false, regions: [], strict: true, critical: true },
  { id: 'trt-gundem', name: 'TRT Haber – Gündem', url: 'https://www.trthaber.com/gundem_articles.rss', lang: 'tr', group: 'trt', trust: 1, official: false, regions: ['turkiye'] },
  { id: 'trt-kultur', name: 'TRT Haber – Kültür', url: 'https://www.trthaber.com/kultur_sanat_articles.rss', lang: 'tr', group: 'trt', trust: 1, official: false, regions: ['turkiye'] },
  { id: 'aa-guncel', name: 'Anadolu Ajansı', url: 'https://www.aa.com.tr/tr/rss/default?cat=guncel', lang: 'tr', group: 'aa', trust: 1, official: false, regions: ['turkiye'], critical: true },
  { id: 'bbc-tr', name: 'BBC Türkçe', url: 'https://feeds.bbci.co.uk/turkce/rss.xml', lang: 'tr', group: 'bbc', trust: 1, official: false, regions: [], strict: true },
  { id: 'rferl', name: 'RFE/RL', url: 'https://www.rferl.org/api/ambigqml-vomx-tpeyv_gqm', lang: 'en', group: 'rferl', trust: 1, official: false, regions: [], strict: true },
  { id: 'rfa-uyghur', name: 'RFA Uyghur', url: 'https://www.rfa.org/arc/outboundfeeds/uyghur/rss/', lang: 'ug', group: 'rfa', trust: 1, official: false, regions: ['dogu-turkistan'], critical: true },
  { id: 'hrw', name: 'Human Rights Watch', url: 'https://www.hrw.org/rss/news', lang: 'en', group: 'hrw', trust: 1, official: false, regions: [], strict: true },
  { id: 'un-news', name: 'UN News', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml', lang: 'en', group: 'un', trust: 1, official: true, regions: [], strict: true },
  { id: 'gazeta-uz', name: 'Gazeta.uz', url: 'https://www.gazeta.uz/ru/rss/', lang: 'ru', group: 'gazeta-uz', trust: 2, official: false, regions: ['ozbekistan'] },
  { id: 'kloop', name: 'Kloop', url: 'https://kloop.kg/feed/', lang: 'ru', group: 'kloop', trust: 2, official: false, regions: ['kirgizistan'] },
  { id: '24kg', name: '24.kg', url: 'https://24.kg/rss/', lang: 'ru', group: '24kg', trust: 2, official: false, regions: ['kirgizistan'] },
  { id: 'uhrp', name: 'Uyghur Human Rights Project', url: 'https://uhrp.org/statement/feed/', lang: 'en', group: 'uhrp', trust: 2, official: false, regions: ['dogu-turkistan'] },
  { id: 'uhrp2', name: 'Uyghur Human Rights Project', url: 'https://uhrp.org/report/feed/', lang: 'en', group: 'uhrp', trust: 2, official: false, regions: ['dogu-turkistan'] },
  { id: 'qha', name: 'Kırım Haber Ajansı', url: 'https://www.qha.com.tr/feed', lang: 'tr', group: 'qha', trust: 2, official: false, regions: ['kirim'] },
  { id: 'qha2', name: 'Kırım Haber Ajansı', url: 'https://qha.com.tr/rss.xml', lang: 'tr', group: 'qha', trust: 2, official: false, regions: ['kirim'] },
];

/** Yönetici panelinden eklenen kaynak. trust 2 ise tek başına otomatik yayımlanmaz. */
export function customSource(id: string, d: Record<string, any>): Source {
  const host = (() => { try { return new URL(d.url).hostname.replace(/^www\./, ''); } catch { return id; } })();
  // Bilinen bir yayın grubunun ikinci akışı "bağımsız kaynak" sayılmaz.
  const known = SOURCES.find((s) => new URL(s.url).hostname.replace(/^(www|feeds)\./, '') === host);
  return { id, name: String(d.name), url: String(d.url), lang: String(d.lang), group: known?.group ?? host, trust: d.trust === 1 ? 1 : 2, official: false, regions: d.region ? [String(d.region)] : [], strict: !d.region };
}
