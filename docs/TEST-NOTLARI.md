# Genel test notları — 16 Aralık 2026

Bütün oyunlar masaüstünde (1440, 1180, 1024 px) ve telefonda (375 px) oyuncu gibi
oynandı. Konsolda hata yok. `tsc`, `eslint`, `vitest` (163 test) ve `vite build` geçiyor.

## Bu turda düzeltilenler

- **Actordle uyruk:** Tek bir "ana ülke" doğum yerine göre seçiliyordu. Bu yüzden Amy
  Adams "İtalya", Martin Lawrence "Almanya", Nicole Kidman "ABD" görünüyordu. Artık en
  fazla iki vatandaşlık gösteriliyor ("UK / USA").
  - Yeşil: ülkeler birebir aynı.
  - Turuncu: ortak bir ülke ya da aynı kıta.
- **Actordle günlük cevaplar:** 1900 öncesi doğan sessiz film yıldızları (Emil
  Jannings, Lillian Gish…) ve az tanınan oyuncular günlük cevap olmaktan çıkarıldı.
  Hâlâ tahmin edilebilirler. Havuz: 386 oyuncu.
- **Actordle arama:** "vince" yazınca Vincent Price, Vince Vaughn'ın önüne geçiyordu.
  Artık tam kelime eşleşmesi öne çıkıyor.
- **404 sayfası:** Beyaz ve stilsizdi. Artık koyu sinema temasında, "Oyunlara dön"
  düğmesiyle açılıyor.
- **Moviedle (1101–1360 px dizüstü genişliği):** Bilet değerleri kelimenin ortasından
  bölünüyordu ("adventur e", "Colum bia"). Düzeldi.
  - Büyük bilet: işaretler etiketin yanına taşındı.
  - Arkadaki küçük biletler: uzun metin "…" ile kısalıyor.
- **Moviedle biletlerindeki "1/8" sayacı** kaldırıldı. Bilet zaten her ipucunu ✓ ✕ ≈
  ile gösteriyor.
- **Enter kısayolu:** Sayfanın herhangi bir yerinde Enter, oyunun arama kutusuna
  götürüyor. Bir düğme seçiliyse ya da pencere açıksa karışmıyor.
- Actordle sayfası için ekran testi eklendi.

## Açık kalan zayıflıklar / eksikler (tartışılmalı)

### Actordle
1. **Oscar sütunu onur ödüllerini de sayıyor.** Danny Glover (insani yardım ödülü),
   Jackie Chan ve Tom Cruise (onur ödülü) "Kazandı" görünüyor. Oyuncu bunu "oyunculuk
   Oscar'ı" diye anlayabilir. Seçenek: yalnızca 4 oyunculuk kategorisini saymak.
2. **Wikidata vatandaşlıkları bazen şaşırtıcı.** Tom Hanks "USA / Greece" görünüyor
   (onursal Yunan vatandaşlığı). Veri doğru ama sezgisel değil.
3. **Veri bir anlık görüntü.** "Hayatta / Vefat etti" ve Oscar bilgisi
   `node scripts/build-actors.mjs` yeniden çalıştırılmadıkça güncellenmez.
   Ara ara çalıştırılmalı; günlük sıra korunur.
4. **Portreler Wikimedia Commons'tan doğrudan yükleniyor.** Commons çökerse ya da dosya
   silinirse baş harfler görünür. Her görselin kendi lisansı var, ama dipnotta yalnızca
   genel bir "Wikimedia Commons" bağlantısı var. Görsel başına atıf yok.
5. **Sonucu paylaşma düğmesi yok.** Loldle/Wordle'daki gibi emoji kareleri
   kopyalanamıyor. İstatistik yalnızca seri ve rekor.
6. **Telefonda tahmin tablosu yana kayıyor.** Loldle'da da böyle, ama ilk kez
   oynayan sağdaki sütunları kaçırabilir.
7. **Paket boyutu:** Actordle sayfası 856 KB (gzip 142 KB). Sadece o sayfada
   yükleniyor ama oyuncu verisi küçültülebilir.

### Genel
8. **Yeni gün 00:00 UTC'de başlıyor** (Türkiye'de 03:00). Moviedle ile aynı.
   Bilinçli bir seçim mi, konuşulmalı.
9. **Sesler varsayılan olarak kapalı.** Sağ üstteki hoparlör düğmesiyle açılıyor.
   Yeni oyuncu animasyon seslerini hiç duymayabilir.
10. **Moviedle, 1101–1360 px'teki küçük biletler:** "DIRECTOR", "LANGUAGE" gibi
    etiketler "DIRECT…" diye kısalıyor. Okunur ama ideal değil.
11. **Telefonda üst menü yana kayıyor.** Altı oyun (Trivia dahil) sığmıyor.
12. **Trivia hâlâ "yakında".**
13. **`src/data/movies/catalog/movies.json`** geliştirme sunucusunun puan
    güncellemesiyle sürekli değişiyor. Bilerek commit edilmiyor.

## Hâlâ test gerekenler
- Gerçek telefonlarda (iOS Safari, Android Chrome) dokunma ve ses.
- Actordle'da gün değişimi (gece 00:00 UTC'de sayfa açıkken yeni yıldıza geçiş).
- Yavaş bağlantıda portre ve afiş yükleme.
