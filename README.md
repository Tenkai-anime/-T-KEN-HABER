# ÖTÜKEN — Türk Dünyasının Gündemi

React + TypeScript + Tailwind, Firebase (Auth, Firestore, Hosting), GitHub Actions.
Ayrıntılı durum, eksikler ve test sonuçları: **docs/RAPOR.md**

## Yayına alma (sırayla)

1. **Firebase projesi** (console.firebase.google.com): Spark (ücretsiz) plan.
   Authentication > E-posta/Parola'yı açın. Firestore veritabanı oluşturun (üretim modu). Web uygulaması ekleyin.
2. **GitHub deposu** açın (ücretsiz dakikalar için *public* önerilir) ve bu klasörü `main` dalına gönderin.
   `.env` ve servis hesabı dosyası **asla** depoya girmemeli.
3. Depo > Settings > Secrets and variables > Actions:
   - *Secrets*: `FIREBASE_SERVICE_ACCOUNT` (Firebase > Proje ayarları > Hizmet hesapları > yeni anahtar; JSON'un tamamı),
     isteğe bağlı `GEMINI_API_KEY` (aistudio.google.com).
   - *Variables*: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`,
     `SITE_URL` (ör. `https://PROJE-ID.web.app`). İsteğe bağlı: `GEMINI_MODEL`, `CRITICAL_SCAN=true`,
     `AUTO_PUBLISH_TRUSTED_SINGLE=false` (her tek kaynaklı haber onaya düşer).
4. Actions sekmesinden sırayla çalıştırın: **Testler** → **Yayınla** (ilk seferde elle; kurallar ve indeksler de yüklenir)
   → **Bakım** (kaynak adreslerini doğrular) → **Haber taraması**.
   Servis hesabı kural/indeks yüklerken yetki hatası verirse bir kez kendi bilgisayarınızda:
   `npx firebase login && npx firebase deploy --only firestore --project PROJE-ID`
5. **İlk yönetici:** sitede üye olun, e-postayı doğrulayın, sonra bilgisayarınızda (Node 20+):
   `npm ci` ve `FIREBASE_SERVICE_ACCOUNT="$(cat anahtar.json)" npm run set-admin -- siz@ornek.com`
   (Windows PowerShell: `$env:FIREBASE_SERVICE_ACCOUNT = Get-Content anahtar.json -Raw`). Çıkış yapıp tekrar girin.

## Komutlar
| Komut | İş |
|---|---|
| `npm run dev` | Yerel site (`.env` gerekli) |
| `npm test` | Birim ve uçtan uca tarama testleri |
| `npm run test:emulator` | Firestore kural testleri (Java 21 gerekir) |
| `npm run ingest -- --dry-run` | Veritabanına yazmadan tarama denemesi |
| `npm run health -- --dry-run` | Kaynak adreslerini kontrol eder |

## Yapı
```
shared/       tipler, ülke/kategori tanımları
automation/   RSS, tekrar engelleme, sınıflandırma, yayın politikası, AI, görsel, SEO, bakım
src/          site ve yönetici paneli
tests/        birim ve güvenlik kuralı testleri
.github/workflows/  tarama, bakım, yayın, test
firestore.rules · firestore.indexes.json · firebase.json
```

## Geri yükleme
Haftalık iş akışının `yedek` çıktısı yalnızca yayımlanmış haberleri içerir (kullanıcı verisi içermez).
Otomatik geri yükleme betiği yoktur.
