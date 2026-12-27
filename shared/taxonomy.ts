export interface Region { id: string; name: string; status: string; lat: number; lng: number; cities: string[]; keywords: string[] }

/** keywords: küçük harf, kök biçiminde; eşleşme sözcük başından yapılır (Türkçe ekler için). */
export const REGIONS: Region[] = [
  { id: 'turkiye', name: 'Türkiye', status: 'Bağımsız devlet', lat: 39.93, lng: 32.86, cities: ['Ankara', 'İstanbul', 'İzmir'], keywords: ['türkiye', 'turkiye', 'turkey', 'ankara', 'istanbul', 'izmir', 'tbmm', 'adana', 'adıyaman', 'afyonkarahisar', 'ağrı', 'aksaray', 'amasya', 'antalya', 'ardahan', 'artvin', 'aydın', 'balıkesir', 'bartın', 'batman', 'bayburt', 'bilecik', 'bingöl', 'bitlis', 'burdur', 'bursa', 'çanakkale', 'çankırı', 'çorum', 'denizli', 'diyarbakır', 'düzce', 'edirne', 'elazığ', 'erzincan', 'erzurum', 'eskişehir', 'gaziantep', 'giresun', 'gümüşhane', 'hakkari', 'hatay', 'ığdır', 'isparta', 'kahramanmaraş', 'karabük', 'karaman', 'kastamonu', 'kayseri', 'kırıkkale', 'kırklareli', 'kırşehir', 'kilis', 'kocaeli', 'konya', 'kütahya', 'malatya', 'manisa', 'mardin', 'mersin', 'muğla', 'nevşehir', 'niğde', 'osmaniye', 'rize', 'sakarya', 'samsun', 'siirt', 'sinop', 'sivas', 'şanlıurfa', 'şırnak', 'tekirdağ', 'tokat', 'trabzon', 'tunceli', 'uşak', 'yalova', 'yozgat', 'zonguldak', 'mehmetçik', 'mhp', 'chp', 'ak parti', 'atatürk', 'fenerbahçe', 'galatasaray', 'beşiktaş', 'trabzonspor'] },
  { id: 'azerbaycan', name: 'Azerbaycan', status: 'Bağımsız devlet', lat: 40.41, lng: 49.87, cities: ['Bakü', 'Gence', 'Şuşa'], keywords: ['azerbaycan', 'azerbaijan', 'azərbaycan', 'bakü', 'baku', 'şuşa', 'gence', 'nahçıvan', 'karabağ', 'karabakh'] },
  { id: 'kazakistan', name: 'Kazakistan', status: 'Bağımsız devlet', lat: 51.17, lng: 71.45, cities: ['Astana', 'Almatı', 'Çimkent'], keywords: ['kazakistan', 'kazakhstan', 'qazaqstan', 'kazak', 'kazakh', 'astana', 'almaty', 'almatı'] },
  { id: 'kirgizistan', name: 'Kırgızistan', status: 'Bağımsız devlet', lat: 42.87, lng: 74.59, cities: ['Bişkek', 'Oş'], keywords: ['kırgız', 'kyrgyz', 'bişkek', 'bishkek'] },
  { id: 'ozbekistan', name: 'Özbekistan', status: 'Bağımsız devlet', lat: 41.3, lng: 69.24, cities: ['Taşkent', 'Semerkant', 'Buhara'], keywords: ['özbek', 'uzbek', 'taşkent', 'tashkent', 'semerkant', 'samarkand', 'buhara', 'bukhara'] },
  { id: 'turkmenistan', name: 'Türkmenistan', status: 'Bağımsız devlet', lat: 37.96, lng: 58.33, cities: ['Aşkabat', 'Türkmenbaşı'], keywords: ['türkmenistan', 'turkmenistan', 'türkmen', 'turkmen', 'aşkabat', 'ashgabat'] },
  { id: 'dogu-turkistan', name: 'Doğu Türkistan', status: 'Resmî adı: Sincan Uygur Özerk Bölgesi (Çin Halk Cumhuriyeti)', lat: 43.82, lng: 87.62, cities: ['Urumçi', 'Kaşgar', 'Hoten', 'Gulca', 'Turfan'], keywords: ['doğu türkistan', 'east turkistan', 'east turkestan', 'uygur', 'uyghur', 'uighur', 'xinjiang', 'sincan uygur', 'urumçi', 'urumqi', 'kaşgar', 'kashgar', 'hotan', 'gulca', 'turfan', 'ئۇيغۇر', 'شەرقىي تۈركىستان'] },
  { id: 'tataristan', name: 'Tataristan', status: 'Rusya Federasyonu’na bağlı cumhuriyet', lat: 55.8, lng: 49.11, cities: ['Kazan', 'Naberejnıye Çelnı'], keywords: ['tataristan', 'tatarstan', 'tatar türk', 'volga tatar', 'kazan tatar'] },
  { id: 'baskurdistan', name: 'Başkurdistan', status: 'Rusya Federasyonu’na bağlı cumhuriyet', lat: 54.73, lng: 55.96, cities: ['Ufa'], keywords: ['başkurt', 'başkurdistan', 'bashkort', 'bashkir', 'ufa'] },
  { id: 'kirim', name: 'Kırım', status: 'Uluslararası hukukta Ukrayna toprağı; 2014’ten beri Rusya işgali altında', lat: 44.95, lng: 34.1, cities: ['Akmescit', 'Bahçesaray'], keywords: ['kırım', 'crimea', 'akmescit', 'bahçesaray'] },
  { id: 'kktc', name: 'Kuzey Kıbrıs', status: 'KKTC; yalnızca Türkiye tarafından tanınmaktadır', lat: 35.19, lng: 33.36, cities: ['Lefkoşa', 'Gazimağusa', 'Girne'], keywords: ['kktc', 'kuzey kıbrıs', 'northern cyprus', 'kıbrıs türk', 'turkish cypriot', 'lefkoşa'] },
  { id: 'gagavuzya', name: 'Gagavuzya', status: 'Moldova’ya bağlı özerk bölge', lat: 46.3, lng: 28.66, cities: ['Komrat'], keywords: ['gagavuz', 'gagauz', 'komrat', 'comrat'] },
  { id: 'altay', name: 'Altay', status: 'Rusya Federasyonu’na bağlı cumhuriyet (Altay Cumhuriyeti)', lat: 51.96, lng: 85.96, cities: ['Gorno-Altaysk'], keywords: ['altay cumhuriyeti', 'altai republic', 'gorno-altay', 'altay türk'] },
  { id: 'tuva', name: 'Tuva', status: 'Rusya Federasyonu’na bağlı cumhuriyet', lat: 51.72, lng: 94.45, cities: ['Kızıl'], keywords: ['tuva', 'tyva', 'tuvan'] },
  { id: 'hakasya', name: 'Hakasya', status: 'Rusya Federasyonu’na bağlı cumhuriyet', lat: 53.72, lng: 91.43, cities: ['Abakan'], keywords: ['hakas', 'khakas', 'abakan'] },
  { id: 'diger', name: 'Diğer Türk Toplulukları', status: 'Irak Türkmenleri, Ahıska, Batı Trakya, Kaşkay ve diğerleri', lat: 35.47, lng: 44.39, cities: ['Kerkük', 'Gümülcine'], keywords: ['kerkük', 'kirkuk', 'ırak türkmen', 'iraqi turkmen', 'ahıska', 'meskhetian', 'batı trakya', 'western thrace', 'kaşkay', 'qashqai', 'güney azerbaycan', 'karaçay', 'balkar', 'kumuk', 'nogay', 'yakut', 'sakha', 'çuvaş', 'chuvash', 'türk dünyası', 'turkic'] },
];

export interface Category { id: string; name: string; keywords: string[] }
/** Sıra önceliktir: ilk en yüksek puanı alan kazanır. */
export const CATEGORIES: Category[] = [
  { id: 'insan-haklari', name: 'İnsan Hakları', keywords: ['insan hakları', 'human rights', 'gözaltı', 'tutuklu', 'detention', 'detained', 'işkence', 'torture', 'zorla çalıştır', 'forced labor', 'forced labour', 'toplama kampı', 'internment', 'soykırım', 'genocide', 'persecution', 'baskı'] },
  { id: 'diplomasi', name: 'Siyaset ve Diplomasi', keywords: ['cumhurbaşkan', 'president', 'dışişleri', 'minister', 'meclis', 'parlament', 'seçim', 'election', 'diplomat', 'büyükelçi', 'ambassador', 'zirve', 'summit', 'anlaşma', 'agreement', 'government'] },
  { id: 'ekonomi', name: 'Ekonomi', keywords: ['ekonomi', 'econom', 'ticaret', 'trade', 'yatırım', 'invest', 'enflasyon', 'inflation', 'ihracat', 'export', 'doğal gaz', 'petrol', 'banka', 'bank', 'enerji', 'energy'] },
  { id: 'egitim', name: 'Eğitim ve Dil', keywords: ['eğitim', 'educat', 'üniversite', 'universit', 'okul', 'school', 'öğrenci', 'student', 'alfabe', 'alphabet', 'ana dil'] },
  { id: 'teknoloji', name: 'Teknoloji', keywords: ['teknoloji', 'technolog', 'yapay zek', 'artificial intelligence', 'uydu', 'satellite', 'yazılım', 'siber', 'cyber', 'dijital', 'digital'] },
  { id: 'bilim', name: 'Bilim', keywords: ['bilim', 'scien', 'araştırma', 'research', 'arkeolo', 'archaeolog', 'uzay'] },
  { id: 'spor', name: 'Spor', keywords: ['spor', 'sport', 'futbol', 'football', 'basketbol', 'voleybol', 'güreş', 'wrestling', 'olimpiyat', 'olympic', 'şampiyon', 'champion', 'maç', 'ligin', 'ligde', 'fenerbahçe', 'galatasaray', 'beşiktaş', 'trabzonspor', 'voleybolcu', 'futbolcu'] },
  { id: 'kultur', name: 'Kültür ve Sanat', keywords: ['kültür', 'cultur', 'sanat', 'müzik', 'music', 'film', 'festival', 'müze', 'museum', 'edebiyat', 'sergi', 'miras', 'heritage', 'nevruz', 'navruz'] },
  { id: 'tarih', name: 'Tarih', keywords: ['tarih', 'histor', 'yıl dönüm', 'anniversary', 'anma', 'osmanlı', 'selçuklu', 'göktürk'] },
  { id: 'gundem', name: 'Gündem', keywords: [] },
];
export const EXTRA_CATEGORIES = [ { id: 'dunya', name: 'Dünya Gündemi' }, { id: 'analiz', name: 'Analiz' }, { id: 'ozel-dosya', name: 'Özel Dosyalar' }, { id: 'roportaj', name: 'Röportajlar' }, { id: 'belgesel', name: 'Belgeseller' } ];
export const ALL_CATEGORIES = [...CATEGORIES.map(({ id, name }) => ({ id, name })), ...EXTRA_CATEGORIES];

export const EAST_TURKISTAN_TOPICS = [
  { id: 'son', name: 'Son gelişmeler', keywords: [] as string[] },
  { id: 'uygur', name: 'Uygur Türkleri', keywords: ['uygur', 'uyghur'] },
  { id: 'haklar', name: 'İnsan hakları', keywords: ['insan hakları', 'human rights', 'gözaltı', 'detention', 'forced'] },
  { id: 'kulturel', name: 'Kültürel haklar', keywords: ['kültürel', 'cultural', 'heritage'] },
  { id: 'egitim-dil', name: 'Eğitim ve dil', keywords: ['eğitim', 'school', 'language', ' dil'] },
  { id: 'din', name: 'Din özgürlüğü', keywords: ['din özgür', 'religio', 'mosque', 'cami', 'quran', 'kuran'] },
  { id: 'aile', name: 'Ailelerin açıklamaları', keywords: ['aile', 'family', 'families', 'relative'] },
  { id: 'diaspora', name: 'Diaspora', keywords: ['diaspora', 'exile', 'sürgün', 'refugee', 'mülteci'] },
  { id: 'rapor', name: 'İnsan hakları raporları', keywords: ['rapor', 'report'] },
  { id: 'bm', name: 'BM açıklamaları', keywords: ['birleşmiş milletler', 'united nations', ' un ', 'ohchr'] },
  { id: 'tarih-kultur', name: 'Tarih ve kültür', keywords: ['tarih', 'histor', 'culture', 'kültür'] },
  { id: 'ekonomi', name: 'Ekonomi ve toplum', keywords: ['ekonomi', 'econom', 'trade', 'cotton', 'pamuk', 'society'] },
];

export const VERIFICATION_LABELS = {
  verified: 'Doğrulanmış', primary: 'Birincil kaynakla desteklenmiş', multi: 'Birden fazla kaynakla desteklenmiş',
  unverified: 'Doğrulanmayı bekliyor', disputed: 'Tartışmalı iddia', needs_review: 'Yönetici incelemesi gerekiyor',
} as const;
