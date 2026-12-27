# ÖTÜKEN teslim raporu

## Mimari
GitHub Actions (15 dk) → RSS → yaş/tekrar süzgeci → sınıflandırma → (isteğe bağlı) AI özet → görsel → yayın politikası →
Firestore → site (gerçek zamanlı dinleyiciler). Üç saatte bir: derleme + haber başına SEO sayfaları → Firebase Hosting.
Cloud Functions, Storage ve ücretli API kullanılmaz. Yönetici yetkisi Admin SDK ile verilen custom claim'dir ve kurallarda denetlenir.

## Test sonuçları (27 Aralık 2026)
| Alan | Durum |
|---|---|
| Tip denetimi, derleme, 16 birim/uçtan uca test | Geçti |
| 4 Firestore güvenlik kuralı testi (GitHub Actions, emülatör) | Geçti |
| Gerçek RSS okuma (GitHub Actions, deneme modu) | 12 kaynak, hata yok |
| Sayfa görünümleri, masaüstü ve mobil (sahte Firebase; yeni diller ve yeni panel formlarından önce) | Açıldı |
| Firebase'e yazma, üyelik, admin işlemleri, bildirim | **Test edilmedi** |
| Gemini özet/çeviri, Wikimedia görseli, YouTube oynatıcı | **Test edilmedi** |
| Firebase Hosting yayını ve zamanlanmış tarama | **Test edilmedi** (Firebase tanımlanana kadar atlanır) |

## Eksik erişimler
Firebase projesi ve servis hesabı; GitHub deposu; (isteğe bağlı) Gemini API anahtarı; alan adı; iletişim adresi.

## Kaynaklar
`automation/sources.ts` içindeki 12 akış 27.12.2026'da GitHub Actions'ta okundu. RFE/RL akışının son haberi 11 günlüktü.
Denenip çalışmayanlar çıkarıldı: UHRP, World Uyghur Congress, Eurasianet, AZERTAC, QHA, Azattyq Rýhy.
**Doğu Türkistan için şu an tek kaynak RFA Uyghur.** Azerbaycan, Türkmenistan, Kırım, KKTC ve Rusya'daki cumhuriyetler için özel kaynak yok.

## Yayından önce mutlaka
- **Kullanım koşulları:** RSS'in açık olması yeniden yayın izni değildir. Özellikle Anadolu Ajansı içeriği aboneliğe tabidir;
  izin almadan kullanacaksanız yönetici panelinden kapatın. AI yokken kaynağın başlığı ve en fazla 220 karakterlik spotu gösterilir.
- Akış fotoğrafları varsayılan olarak **kullanılmaz** (`feedImages` yalnızca yazılı izinle açılmalı).
  Bu yüzden haberlerin çoğu fotoğrafsız görünür; Wikimedia arşiv görseli yalnızca başlıkta bilinen bir şehir geçerse eklenir.
- Arayüzün Azerbaycanca/Uygurca metinlerini ve tarih maddelerini bir uzmana okutun.
- Gemini ücretsiz katmanında gönderilen metinler Google tarafından ürün geliştirmede kullanılabilir; yalnızca herkese açık haber metni gönderilir.

## Ücretsiz kota sınırları
- **GitHub Actions:** public depoda ücretsiz. Private depoda aylık 2.000 dakika yetmez (yalnızca tarama ~2.900 dk).
  Zamanlanmış işler gecikebilir; public depoda 60 gün hareketsizlikte kapatılır. Panel 45 dakikayı aşan gecikmede uyarır.
- **Firestore Spark:** günde 50.000 okuma. Bir ana sayfa ziyareti kabaca 80–100 okuma; yaklaşık 500 ziyaret/günden sonra yetmeyebilir.
- **AI:** tur başına en fazla 8 çağrı; kota dolunca yabancı haber sonraki tura kalır. AI yoksa yabancı haberler onay kuyruğuna gider.

## Çalışacak şekilde kodlanan özellikler
17 bölge sayfası, Doğu Türkistan merkezi ve konu süzgeçleri, canlı akış ve son dakika bandı, arama, harita, tarih arşivi,
video merkezi, üyelik/kaydetme/takip/yorum, sayfa açıkken bildirim, yönetici onayı/düzenleme/zamanlama, kaynak aç-kapat,
video ve yorum yönetimi, tarama/hata/denetim kayıtları, sitemap, news sitemap, RSS, robots, NewsArticle, Open Graph, hreflang.

## Sonradan eklenenler
Panelden haber taslağı ve RSS kaynağı ekleme; kk/ky/uz/tk dilleri (arayüz metinleri uzman kontrolünden geçmedi);
kapalıyken bildirim (FCM, denenmedi); kaynak başlığı değişince veya kaynak sayfası silinince haberin yayından inmesi;
zamanlanmış görevleri etkin tutma adımı (GitHub davranışına bağlı, garanti değil).

## Henüz olmayanlar
- Kullanıcı dosya/fotoğraf gönderimi (Storage Blaze planı ister).
- Haber API entegrasyonu (yalnız RSS); görselin yapay zekâ ile doğrulanması (editör denetler).
- Panelden ülke/kategori ekleme; ziyaretçi istatistiği; tıklanmaya göre "popüler".
- Yorum dışındaki isteklerde hız sınırı (öneri: Firebase App Check).
- Farklı dillerdeki aynı olay, AI olmadan birleştirilemez; benzer başlık eşleştirmesi bazı tekrarları kaçırabilir.
- Otomasyon bir haberin doğru olduğunu kanıtlayamaz; yalnızca kaynağı, tarihi ve tutarlılığı denetler.
- Google News kabulü garanti edilmez.

## Bildirim kurulumu
GitHub Variables: `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_VAPID_KEY`.
