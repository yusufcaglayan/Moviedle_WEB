# Usher ipucu arayüzü — 7 Kasım 2026

- Amber/pirinç kâğıt etiket buton: ASK THE USHER / GÖREVLİYE SOR.
- Üç zımba deliği kalan hakkı gösterir; kullanılmış delikler sönük/dolu.
- Kullanıcı onayıyla toplam ipucu hakkı 3'e sınırlandı. İlk ipucu oyuncu,
  sonraki ikisi henüz eşleşmemiş alanlardan gelir. Üçüncüden sonra buton pasif.
- Basma hareketi 200 ms sürer; azaltılmış hareket tercihinde oynatılmaz.
- Her ipucu 1–2 derece eğik, krem zeminli, daktilo fontlu ayrı kâğıt nottur.
  Notlar kullanım sırasıyla alta eklenir; başlık USHER’S NOTE 1/3 biçimindedir.
- Yazılar 14–18 px; buton 52 px, Give up? bağlantısının dokunma alanı 44 px.
- Give up? sayfanın altındadır. Native dialog ile onay ister; iptal ve Escape
  oyunu devam ettirir. Onay cevabı açar; kazanma veya ek tahmin oluşturmaz.
- Streak/skor sistemi bulunmadığı için olmayan bir skor cezası veya streak kaybı
  vaat edilmez. İpuçlarının tahmin sayısını artırmadığı açıkça yazılır.
- Eski kayıtların ipuçları korunur; eski sürümde üçten fazla not açılmışsa
  bunlar EARLIER NOTE olarak görünür, yeni ipucu verilemez.

Bu değişiklik ipucu/vazgeçme sunumuna ve onaylanan üç ipucu sınırına özeldir.
Katalog, puan kaynakları, tür taksonomisi, günlük manifest ve bilet yırtılma
animasyonları değiştirilmedi. IMDb/Letterboxd veya TMDB puan entegrasyonu yapılmadı.

Doğrulama:
- npm run check başarılı: 17 dosyada 87 / 87 test; lint, strict TS ve build geçti.
- Tarayıcıda üç hak, deliklerin sönmesi, notların sırası, tükenince pasifleşme,
  yenilemede sınırın korunması doğrulandı.
- Give up? onayından önce cevap açılmıyor. Keep playing ve Escape iptal ediyor;
  Reveal answer kazanmış saymadan bitiriyor.
- 390 px görünümde yatay taşma yok. Not metinlerinin hesaplanan fontları
  14/18 px; dialog düğmeleri 45 px. Konsolda hata görülmedi.
- Günlük kayda dokunmadan localhost geliştirme test sayfasında denendi.
- Büyük JS parçası uyarısı sürüyor; yeni bağımlılık eklenmedi.

Test sayfası: http://127.0.0.1:5173/dev/moviedle
Gerçek günlük ekran: http://127.0.0.1:5173/moviedle
Ekran görüntüsü: design-preview/screenshots/usher-hints-mobile.jpg
