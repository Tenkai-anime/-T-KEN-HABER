/** Kısa ansiklopedi maddeleri. Yayına almadan önce bir tarih editörüne okutun. */
export interface Entry { id: string; name: string; period: string; text: string; figures: string; documents: string; sources: string[] }
const TDV = 'TDV İslâm Ansiklopedisi';
const CHI = 'Peter B. Golden, An Introduction to the History of the Turkic Peoples (1992)';
export const HISTORY: Entry[] = [
  { id: 'gokturkler', name: 'Göktürkler', period: '552–744', text: '“Türk” adını resmî devlet adı olarak kullandığı bilinen ilk büyük bozkır devletidir. Doğu ve batı kanatlarına ayrılmış, 682’de İkinci Kağanlık olarak yeniden kurulmuştur. Ötüken, kağanlığın kutsal merkezi sayılır.', figures: 'Bumin Kağan, İstemi Yabgu, Bilge Kağan, Kül Tigin, Tonyukuk', documents: 'Orhun Yazıtları (8. yüzyıl)', sources: [CHI, TDV] },
  { id: 'uygurlar', name: 'Uygurlar', period: '744–840 (Ötüken Kağanlığı)', text: 'Göktürklerin ardından Ötüken merkezli kağanlığı kurdular. 840’taki yıkılışın ardından Turfan–Koço ve Gansu çevresinde yeni devletler kuruldu; yerleşik şehir kültürü ve yazılı edebiyat gelişti.', figures: 'Kutluk Bilge Kül Kağan, Bögü Kağan', documents: 'Karabalgasun Yazıtı; Uygur yazmaları', sources: [CHI, TDV] },
  { id: 'karahanlilar', name: 'Karahanlılar', period: '840–1212', text: 'İslâm’ı devlet dini olarak benimseyen ilk Türk hanedanlarındandır. Kaşgar ve Balasagun başlıca merkezleriydi.', figures: 'Satuk Buğra Han, Yusuf Has Hacib, Kâşgarlı Mahmud', documents: 'Kutadgu Bilig (1069); Dîvânu Lugâti’t-Türk (1070’ler)', sources: [CHI, TDV] },
  { id: 'hunlar', name: 'Hunlar', period: 'MÖ 3. yy – MS 5. yy', text: 'Asya Hunları (Xiongnu) ve Avrupa Hunları büyük bozkır güçleriydi. Hunların dili ve Xiongnu ile Avrupa Hunları arasındaki bağ bilim dünyasında tartışmalıdır.', figures: 'Mete (Modu), Attila', documents: 'Çin ve Roma kronikleri', sources: [CHI, TDV] },
  { id: 'selcuklular', name: 'Selçuklular', period: '1040–1308 (Büyük ve Anadolu kolları)', text: 'Dandanakan Savaşı’nın (1040) ardından İran merkezli büyük bir devlet kurdular. 1071 Malazgirt Zaferi Anadolu’nun kapılarını açtı.', figures: 'Tuğrul Bey, Alp Arslan, Melikşah', documents: 'Siyasetnâme (Nizâmülmülk)', sources: [TDV] },
  { id: 'osmanli', name: 'Osmanlı', period: 'yaklaşık 1299–1922', text: 'Söğüt çevresindeki beylikten üç kıtaya yayılan bir imparatorluğa dönüştü. 1453’te İstanbul fethedildi; saltanat 1922’de kaldırıldı.', figures: 'Osman Gazi, Fatih Sultan Mehmed, Kanunî Sultan Süleyman', documents: 'Tanzimat Fermanı (1839); 1876 Kanûn-ı Esâsî', sources: [TDV] },
  { id: 'diger', name: 'Diğer Türk devletleri', period: 'Orta Çağ – Yeni Çağ', text: 'Hazar Kağanlığı, İdil Bulgarları, Altın Orda, Timurlular, Babürlüler, Kazak ve Özbek hanlıkları, Kırım Hanlığı bu geniş tarihin parçalarıdır.', figures: 'Emir Timur, Ali Şir Nevaî, Babür', documents: 'Babürnâme', sources: [CHI, TDV] },
];
export const TIMELINE: [string, string][] = [['552', 'Göktürk Kağanlığı kuruldu.'], ['744', 'Uygur Kağanlığı kuruldu.'], ['1040', 'Dandanakan Savaşı.'], ['1071', 'Malazgirt Savaşı.'], ['1453', 'İstanbul’un fethi.'], ['1923', 'Türkiye Cumhuriyeti ilan edildi.'], ['1991', 'Azerbaycan, Kazakistan, Kırgızistan, Özbekistan ve Türkmenistan bağımsızlığını ilan etti.']];
/** "Bugün tarihte": yalnızca kesin gün bilgisi olan olaylar. Anahtar: AA-GG */
export const ON_THIS_DAY: Record<string, string[]> = {
  '05-29': ['1453: İstanbul fethedildi.'], '10-29': ['1923: Türkiye Cumhuriyeti ilan edildi.'], '12-16': ['1991: Kazakistan bağımsızlığını ilan etti.'],
  '08-31': ['1991: Özbekistan ve Kırgızistan bağımsızlık ilan etti.'], '10-18': ['1991: Azerbaycan bağımsızlık anayasa aktını kabul etti.'], '10-27': ['1991: Türkmenistan bağımsızlık bildirisini kabul etti (ülkede bugün bağımsızlık günü 27 Eylül’dür).'],
  '08-26': ['1071: Malazgirt Savaşı.'], '05-18': ['1944: Kırım Tatarlarının sürgünü başladı.'], '11-12': ['1933: Kaşgar’da Doğu Türkistan İslam Cumhuriyeti ilan edildi.'], '04-23': ['1920: TBMM açıldı.'],
};
