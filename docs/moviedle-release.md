# Moviedle — gerçek katalog ve oyun entegrasyonu

5 Kasım 2026 teslim durumu. Bu sürüm yerelde oynanabilir; internete yayımlanmadı.

## Katalog

- Guessable Movies: 1.697 kayıt. İlk 118 katalog ID'si korunur.
- Daily Answer Pool: 297 kayıt; kaynak metadata alanları tam, 40–300 dakika,
  en az 60 Wikimedia sitelink'i. IMDb/Letterboxd günlük uygunluk şartı değildir.
- Katalogda 65 üretim ülkesi ve 12 on yıllık dönem; günlük havuzda 30 ülke ve
  11 dönem bulunur. Tarihî ülke adları ayrı Wikidata etiketleri olarak sayılır.
- ID, IMDb kimliği, TMDB kimliği ve normalize başlık+yıl çakışması bulunmadı.
  Alias başına yeni kayıt üretilmez; farklı yeniden çevrimler ada göre birleştirilmez.
- Yeni kayıtlar resmî Wikidata revizyonlarından gelir. Yapısal doğrulama ve kaynak
  izlenebilirliği sağlandı; 1.697 filmin her alanının bağımsız editoryal teyidi yapılmadı.

Alan dolulukları (1.697 kayıt üzerinden):
- ID, başlık, çıkış yılı, tür, üretim ülkesi: %100.
- Süre: 1.579 kayıt, %93,05.
- Yönetmen: 1.696 kayıt, %99,94.
- Yapım stüdyosu: 1.512 kayıt, %89,10.
- IMDb: %0. Letterboxd: %0. Her iki puan alanı null.

Makinece okunabilir rapor: catalog-quality.json. Ülke, on yıl, tür ve yaygınlık
dağılımları ile bütün alanların pay/payda oranları bu dosyadadır.
Daily Answer Pool'da gerekli altı metadata alanının doluluğu %100'dür.

## Sağlayıcılar

Kullanılan API'ler: Wikidata SPARQL ve wbgetentities. Lisans CC0.
IMDb ve Letterboxd siteleri taranmadı; puan veya veri setleri indirilmedi.
TMDB import adaptörü hazır fakat anahtar ve kullanım hakkı olmadığı için
gerçek çağrı yapılmadı. Ağsız sözleşme testleri geçer. TMDB vote_average değeri
IMDb veya Letterboxd puanı olarak kullanılmaz.

RatingSource modeli provider, URL, alınma tarihi ve lisansı saklar; ölçekler
IMDb/10 ve Letterboxd/5 olarak ayrıdır. Gerçek oyunda lisanslı puan yokluğu
açıkça belirtilir ve alan unknown olarak karşılaştırılır.
Ayrıntılı şartlar ve resmî bağlantılar: ../src/data/movies/catalog/SOURCES.md.

## Günlük manifest

2026-11-01–2029-12-31, toplam 1.157 gün; gün sınırı 00:00 UTC.
daily-manifest-history.json, 2026-11-01–2026-11-05 tarihli yayımlanmış beş
puzzle ID / film ID eşlemesini sabit tutar. Günün puzzle ID'si tarih tabanlıdır.
Bugünün cevabı değiştirilmedi; eski günler yeni kalite eşiğine zorla geçirilmedi.

Gelecek kayıtlar yalnızca 297 günlük adaydan gelir. Önceki 180 gündeki
cevaplar dışlanır; yakın dönemde ülke, dönem ve tür tekrarını azaltan puanlama
ve tarih+QID SHA-256 eşitlik çözümü kullanılır. Sonuç JSON'a yazılır;
istemci bu seçimi yeniden hesaplamaz. Havuz sırası değişmesi eski günü etkilemez.
prepare-catalog.mjs varsayılan olarak takvimin sonuna ekler; geçmiş dosyasını
değiştiren bir işlem hata verir. --replace-future açık bakım seçeneğidir.

Manifest bittiğinde rastgele film veya farklı kullanıcıya farklı cevap yoktur.
Yayımlanmış bulmaca bulunamadığı gösterilir, tahmin formu sunulmaz.
Takvim sona ermeden bakım sorumlusu yeni tarihleri hazırlamalıdır.

## Gerçek oyunda çalışanlar

/moviedle ve / gerçek katalogla çalışır. Varsayılan İngilizce, EN/TR seçimi.
Film adı/alternatif isim araması, klavye ve dokunmatik seçim, sınırsız tahmin,
aynı film engeli, gerçek karşılaştırmalar, en yeni biletin üstte görünmesi,
doğru filmde kazanma sayısı ve yeni tahmin kilidi çalışır.

Onaylı bilet geometrisi ve animasyon motoru shared/ui/movie-ticket altına taşındı;
örnek veri bağımlılığı olmayan aynı çizim kodu gerçek tahmin olaylarında çalışır.
Yanlış tahmin yırtılıp okunabilir kalır. Doğru tahminde koçan perforasyondan
ayrılır, kazanma görünümü belirir; USED yoktur.
Animasyon oyun durumunu yönetmez; tahmin önce kaydedilir, görsel hareket bağımsız
çalışır. Yeni girişi kilitlemez. Reduced motion kısa sönme kullanır.
Yenileme sonrası biletler son hâliyle geri gelir; giriş animasyonu tekrarlanmaz.

localStorage anahtarları ve mevcut v1 kayıt formatı değiştirilmedi. Her gün ayrı
kayıt; UTC gün değişince yeni oturum. Bozuk veya erişilemeyen kayıt güvenli
yönetilir. Hesap/backend/veritabanı eklenmedi.
SAMPLE DATA geliştirme önizlemeleri ayrı kalır ve üretim rotalarından çıkarılır.

## Doğrulama

- npm run check: ESLint, strict TypeScript, Vite build ve 67 Vitest testi başarılı.
- npm run build: başarılı; yaklaşık 1,61 MB JS / 304 KB gzip. Vite 500 KB üzeri
  parça uyarısı veriyor; build hatası değildir.
- Linux Docker geliştirme servisi: 5174 portunda başlatıldı; uygulama açıldı.
  5173 mevcut yerel Vite tarafından kullanıldığı için alternatif port seçildi.
- Aynı kontroller Docker konteynerinde çalıştırıldı.
- Tarayıcı: gerçek arama, Türkçe alias, klavye Enter ile seçim, yanlış ve doğru
  tahmin hareketleri, kazanma kilidi, yenilemede 2 biletin korunması doğrulandı.
- 390 px mobil ve 1440 px masaüstü görünümde yatay taşma yok. Mobil sayaç görünür.
- EN/TR seçimi ve null puanların ? / Unavailable görünümü doğrulandı.
- Tarayıcı konsolunda hata/uyarı görülmedi. Fiziksel cihaz testi yapılmadı.
- Kaynak bind mount güncellemeleri Docker Vite HMR'de algılandı.
- Üretim JS'inde SAMPLE DATA, sample-inception, MOTION WORKSHOP bulunmadığı kontrol edildi.
- npm audit: mevcut geliştirme zincirinde minimatch nedeniyle 10 orta düzey
  bulgu devam ediyor (GHSA-g3hv-75wg-m249). npm audit --omit=dev: 0 bulgu.

Ekran görüntüleri:
design-preview/screenshots/moviedle-live-mobile.jpg
design-preview/screenshots/moviedle-live-desktop.jpg

## Yayından önce kalanlar

1. 10 orta düzey geliştirme bağımlılığı bulgusunu uyumlu sürümlerle çözme ve
   tam kontrolü yeniden çalıştırma. Bu görevde sürüm düşürme/force audit fix yapılmadı.
2. Gerçek IMDb/Letterboxd puanları isteniyorsa kullanım ve yeniden yayımlama
   hakları olan sağlayıcı. Bu olmadan iki puan ipucu kullanılamaz; diğer altı alanla
   oyun oynanabilir. TMDB gerçek anahtar testi ve atıf/lisans yükümlülükleri de açık.
3. Özellikle günlük 297 kayıtta editoryal metadata incelemesi; Wikidata'nın tür
   alt kategorileri çok ayrıntılı olabilir ve ülke/dönem dağılımı Batı/yakın dönem
   ağırlıklıdır. Her metadata beyanını bağımsız doğrulanmış kabul etmeyin.
4. Üretim barındırma, SPA fallback ve HTTPS yapılandırması; kullanıcı cihazlarında
   son erişilebilirlik/performance denemesi. Paket boyutu iyileştirmesi değerlendirmesi.
5. 2029 sonundan önce manifest bakım planı. Cevaplar istemci snapshot'ındadır;
   bu sürüm rekabetçi hile önleme sağlamaz.

## Dosya değişiklikleri

Veri:
src/data/movies/movie.ts, local-movie-repository.ts, catalog.ts, pools.ts;
catalog/movies.json, provenance.json, daily-answer-ids.json, SOURCES.md.

İçe aktarma:
scripts/expand-wikidata.mjs, import-wikidata.mjs, prepare-catalog.mjs,
providers/tmdb.mjs, providers/tmdb.test.mjs; .env.example.

Oyun:
src/games/moviedle/MoviedlePage.tsx, moviedle.css, components/MovieSearch.tsx,
components/movie-ticket-data.ts; daily-manifest.json, daily-manifest-history.json;
src/app/moviedle-services.ts.

Ortak bilet:
src/shared/ui/movie-ticket/AnimatedMovieTicket.tsx, language.ts, paper-motion.ts,
ticket-tear.ts, ticket-preview.css, ticket-animation.css.
Önceki design-preview çizim dosyaları örnek veri bağlayan ince wrapper/yeniden
dışa aktarımlara dönüştü. Örnek katalog üretim motoruna taşınmadı.

Testler:
catalog.test.ts, manifest.test.ts, routes.test.tsx,
components/movie-ticket-data.test.ts, shared/ui/movie-ticket/paper-motion.test.ts,
scripts/providers/tmdb.test.mjs ve vite.config.ts test keşfi.
README, kaynak koşulları, bu rapor ve catalog-quality.json güncellendi.
