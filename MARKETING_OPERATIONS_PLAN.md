# 🎄 SANTA RUSH 2027 — Proje Yönetimi & 26 Günlük Viral Büyüme Operasyon Planı

**Proje Durumu:** Web + PWA + Android + iOS (Tek Kod Tabanı) Kuruldu  
**Hedef:** 31 Aralık 2026 Gece Yarısına Kadar 1M+ Oyuncu & Viral Yayılım  
**Tarih:** 5 Aralık 2026 (Yılbaşına 26 Gün)

---

## 1. Ürün & Teknoloji Mimarisi (3'ü 1 Arada)
- **Web & PWA (`dist/`):** ~20 KB gzipped boyutunda, 0.2 saniyede açılan sıfır sürtünmeli (zero-friction) anında oyun. Linke tıklayan herkes indirme beklemeden oynar.
- **Android (`android/`):** Capacitor 9 native projesi, Haptics + Native Share entegre.
- **iOS (`ios/`):** Capacitor 9 Xcode projesi + `codemagic.yaml` ile Mac gerektirmeden bulut `.ipa` derlemesi.
- **Dahili Viral Motor:**
  - **Meydan Okuma Linki (`?c=SKOR&n=AD`):** Her oyun sonu tek tıkla WhatsApp / Instagram / X paylaşımı. Linki açan arkadaş doğrudan *"X sana meydan okudu: 14.500 puan! Geçebilir misin?"* ekranıyla başlar.
  - **Otomatik Skor Kartı PNG:** Instagram Story ve WhatsApp Durum için optimize edilmiş yüksek kontrastlı Yılbaşı Skor Kartı.
  - **Çift Dil (TR / EN):** Tarayıcı dilini otomatik algılar, global ve yerel viraliteyi aynı anda yakalar.

---

## 2. 26 Günlük Operasyon Takvimi (5 Aralık – 31 Aralık 2026)

### Faz 1: Hızlı Yayılım & Mağaza Gönderimi (5 – 10 Aralık)
- **Gün 1 (5 Aralık):** Web & PWA sürümünü Vercel / Cloudflare Pages / Netlify üzerine canlıya al (`npm run build` -> `dist/`).
- **Gün 2 (6 Aralık):** Codemagic üzerinden `android-release` (.aab) ve `ios-release` (.ipa) buildlerini al, Google Play Console & App Store Connect incelemesine gönder.
- **Gün 3–5 (7–9 Aralık):** İlk 20 kısa video (TikTok / Instagram Reels / YouTube Shorts) çekimi ve günlük 3 içerik yayını.
- **Gün 6 (10 Aralık):** WhatsApp grupları, Telegram kanalları ve X üzerinden "En Yüksek Skor Yarışması" başlat.

### Faz 2: Viral Kanca & Influencer Çarpanı (11 – 22 Aralık)
- **Kısa Video Hook Şablonları (İlk 2 Saniye):**
  1. *"Yılbaşına kadar 50.000 puanı geçen ilk kişiye sürpriz!"* (Rekabet kancası)
  2. *"Rudolph Turbo modunu açtığım an ekran çıldırdı 🔥"* (Görsel tatmin / ASMR kancası)
  3. *"Arkadaşına bu linki at, skorunu geçemezse sana kahve ısmarlasın ☕"* (Sosyal meydan okuma)
- **Mikro-Influencer Seeding:** 10K–100K takipçili 30 mobil oyun / eğlence içerik üreticisine özel `?n=INFLUENCER` meydan okuma linki gönder.
- **ASO (App Store & Google Play Optimizasyonu):**
  - **TR Anahtar Kelimeler:** `yılbaşı oyunu, noel baba oyunu, hediye oyunu, yılbaşı 2027, offline oyun`
  - **EN Anahtar Kelimeler:** `christmas game, santa sleigh game, new year 2027, hyper casual winter, chimney drop`

### Faz 3: Yılbaşı Zirvesi & Geri Sayım Patlaması (23 – 31 Aralık)
- **24–26 Aralık (Noel Zirvesi):** Global EN içerikleri artır, Reddit (`r/WebGames`, `r/iosgaming`, `r/AndroidGaming`) ve Product Hunt lansmanı yap.
- **28–31 Aralık (Büyük Final):** "2027'ye Son 72 Saat" turnuvası. 31 Aralık 23:00–00:30 arası canlı yayınlarda "Gece Yarısı Skor Maratonu".

---

## 3. Monetizasyon Stratejisi (İndirme + Gelir Dengesi)
1. **Web Sürümü:** Tamamen ücretsiz ve reklamsız başla (maksimum K-faktörü / viral paylaşım için sürtünme sıfır olmalı).
2. **iOS & Android (AdMob + IAP):**
   - **Rewarded Video (Ödüllü Reklam):** "Oyun bittiğinde 1 kez devam et (2x Kar Tanesi)" — kullanıcı dostu, yüksek eCPM.
   - **Interstitial:** Sadece her 3 oyunda bir (ilk 2 oyunda reklam gösterme ki retention düşmesin).
   - **No-Ads + VIP Altın Geyik Paketi:** $1.99 tek seferlik satın alma.

---

## 4. Hemen Yapılacak Teknik Komutlar
```powershell
# 1. Web canlıya alma (dist/ klasörünü deploy et)
npm run build

# 2. Android & iOS projelerini güncelleme
npm run cap:sync

# 3. Android Studio veya Xcode'da açma
npx cap open android
npx cap open ios
```
