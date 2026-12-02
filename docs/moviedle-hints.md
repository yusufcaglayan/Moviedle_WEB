> Güncel İngilizce başlık gösterimi, sıfırlanabilir test sayfası ve son kontroller için [durum raporuna](status-moviedle.md) bakın. Bu dosyadaki özgün dilde ad gösterimi daha sonra değiştirildi.

# Moviedle: ipuçları ve popüler katalog — 7 Kasım 2026

## Değişiklikler

- Biletlerde ve ipuçlarında en fazla 3 tür, 2 stüdyo gösterilir.
  Sıra, kaynak sırasıdır. Bilette (+N) kalan değer sayısını belirtir;
  karşılaştırma motoru tam kümeyi kullanır.
- Get a hint önce kaynaklı bir oyuncu gösterir. Sonraki her tıklama, önceki
  tahminlerden hiçbirinde yeşile dönmemiş ve daha önce açılmamış bir alanı açar.
  Kısmi tür eşleşmesi tam bulunmuş sayılmaz; eksik alan için bilgi uydurulmaz.
- Show answer bugünün cevabını gösterip oyunu bitirir. Kazanmış sayılmaz,
  doğru tahmin bileti veya fazladan tahmin oluşturmaz.
- Kullanılmış ipuçları ve cevabı açma durumu localStorage'da korunur.
  Eski v1 kayıtları okunmaya devam eder; bozuk yeni alanlar geçerli tahminleri silmez.
- Orijinal adlar P1476 ve özgün dil eşlemesiyle kullanılır. Yerel isimler alias
  olarak aranabilir. 2.844 kayıtta kaynaklı orijinal ad, iki kayıtta İngilizce
  başlık geri dönüşü vardır. Bu iki başlık Kill Bill: Volume 1 ve
  The Boy in the Striped Pajamas'tır.
- Katalog 1.697'den 2.846 filme çıktı; günlük uygunluk havuzu 347 film.
  En az 35 Wikimedia sitelink'i olan 2.824 film ve korunmuş katalog ID'leri
  birleşir. Günlük manifestin SHA-256 değeri değişmedi:
  fdfe560c1d2150fa79f4bebfe146ed457ab86c89bf67dddf26bf6aa11eacbd60
- Ortak dil (mul) etiketleri languagefallback=1 ile çözüldü. Önceki içe aktarmanın
  dışarıda bıraktığı Titanic, Avatar, Inception, The Dark Knight ve Interstellar
  gibi kayıtlar geri geldi. Tahmin kataloğunda metadata eksikliği artık bu filmleri
  elemez; günlük havuzun kalite filtresi ayrıdır.
- Katalog/arama popülerlik önceliklidir. Sitelink, gişe veya seyirci puanı değil,
  Wikimedia yaygınlık göstergesidir. Kullanıma uygun gerçek puan gelirse puanlar
  ikinci sıralama ölçütüdür; mevcut IMDb/Letterboxd alanları null kalır.

## Süreler ve eksikler

2.665 filmde karşılaştırılabilir süre var. Saniye birimindeki süreler en yakın
dakikaya yuvarlanır. Açıkça tek standart süre varsa sürüme/bölgeye özel
alternatiflerden ayrılır. 180 filmde süreler çözülemeyen sürümlere göre değişir;
bilette kaynaklı minimum–maksimum aralığı gösterilir, durum unknown kalır.
The Secret Life of Pets 2 kaydında henüz süre yoktur.

2.841 filmde oyuncu ipucu vardır. Günlük havuzdaki 347 filmin tamamı bunu destekler.
Oyuncusuz diğer beş tahmin kaydında oyuncu uydurulmaz. Katalog bütün dünyadaki her
popüler filmi veya lisanslı yüksek puan listesini eksiksiz kapsadığını iddia etmez.

## Doğrulama

- npm run check başarılı: ESLint, strict TypeScript, Vite build, 15 dosyada 80 test.
- Tür/stüdyo kesme sırasında tam karşılaştırmanın korunması test edildi.
- Oyuncu ilk ipucu, eşleşmiş yılı atlama, ipucu tekrarı/eksik veri yönetimi,
  cevabı açınca kazanmış saymama ve yeni tahmin kilidi test edildi.
- Yeni kayıt alanlarının yenilemede korunması ve eski/bozuk kayıt uyumu test edildi.
- Gerçek tarayıcıda Joker (2019) tahmininden sonra yıl tekrar ipucu olmadı;
  önce Song Kang-ho, sonra eşleşmemiş türler gösterildi.
- Yenilemeden sonra iki ipucu ve tahmin korunuyor. Show answer sonrasında
  kazanma bildirimi oluşmuyor ve yenilemede cevap açık kalıyor.
- 390 px mobil ve 1440 px masaüstünde yatay taşma yok. Türkçe düğmeler de çalışıyor.
- Tarayıcı konsolunda hata görülmedi. Test localhost oturumunda yapıldı;
  kullanıcının 127.0.0.1 oturumundaki günlük ilerleme değiştirilmedi.
- Bilet animasyonları ve günlük tarih-film eşlemeleri korundu.
- Bu değişiklik için Docker yeniden çalıştırılmadı; önceki temel sürümdeki
  Docker doğrulaması docs/moviedle-release.md içindedir.

Vite'ın büyük parça uyarısı sürüyor: yaklaşık 2,64 MB JS / 478 KB gzip.
Önceki geliştirme bağımlılığı güvenlik bulgularını bu görev değiştirmedi.
Yeni bağımlılık, scraping, puan uydurma, backend veya hesap sistemi eklenmedi.

Güncel alan dolulukları: catalog-quality.json.
Kaynak ve erişim koşulları: ../src/data/movies/catalog/SOURCES.md.

Ekran görüntüleri:
- design-preview/screenshots/moviedle-hints-ready.jpg
- design-preview/screenshots/moviedle-hints-mobile.jpg
