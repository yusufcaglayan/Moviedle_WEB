# GuessIt / Moviedle — güncel durum raporu

7 Kasım 2026. Yerel geliştirme sürümüdür; internete yayımlanmadı.

## Şu an nasıl test edilir?

http://127.0.0.1:5173/dev/moviedle

Bu sayfa yalnızca npm run dev sırasında vardır. Üstteki “Reset test game /
Testi sıfırla” düğmesi, bugünün aynı filmiyle testi yeniden başlatır. Tahminler,
ipuçları, kazanma ve cevabı açma durumu temizlenir. İstediğin kadar tekrarlanabilir.
Test sayfası gerçek kataloğu, aynı oyun motorunu ve bilet animasyonlarını kullanır.

Test kaydı guessit:playground: önekiyle ayrı saklanır. /moviedle günlük kaydı
değiştirilmez. Tarayıcı depolaması engellenirse test sayfası bellekte devam eder;
bu durumda sayfa yenilemesi test ilerlemesini kaybettirebilir.

Günlük oyunda da tek tahmin sınırı YOKTUR. Farklı filmlerle sınırsız tahmin vardır.
Bir film adı yazıldıktan sonra otomatik tamamlama listesinden film seçilmelidir.
Guess, seçim yapılana kadar pasiftir. Doğru film bulunduğunda veya Show answer
kullanıldığında o oturum yeni tahmin kabul etmez. Aynı film ikinci kez seçilemez.

## Film sayısı ve veri durumu

- Tahmin kataloğu: 2.846 gerçek film; 80 üretim ülkesi etiketi.
- Günlük cevap havuzu (3 Aralık 2026): 500 film (src/data/movies/catalog/daily-answer-pool.json). Sıralama iki kaynaklı
  sayının ortalamasıdır: son 60 günün İngilizce + Türkçe Wikipedia görüntülenmesi ve
  Wikimedia sitelink sayısı; son iki yılın filmleri yalnız görüntülenmeyle sıralanır.
  Yıl, 40–300 dk süre, tür, yönetmen, ülke ve oyuncu ipucu zorunludur; stüdyo değildir.
  Elle ekleme/çıkarma: scripts/data/daily-pool-curation.json. Yenilemek için
  node scripts/build-daily-pool.mjs, sonra prepare-catalog.mjs --replace-future.
- İngilizce film başlığı: 2.846 / 2.846, %100.
  Arayüz TR seçilse bile film adları İngilizcedir. Örneğin Parasite.
  Orijinal/yerel isimler arama takma adı olarak korunur; Parazit ile bulunabilir.
- Oyuncu ipucu: 2.841 filmde var; günlük havuzdaki 500 filmin hepsinde var.
- Karşılaştırılabilir süre: 2.665 film, %93,64.
- Sürüm çelişkisi olan süre: 180 film. Kaynaklı süre aralığı gösterilir;
  karşılaştırma unknown olur. The Secret Life of Pets 2 süresi hâlâ eksiktir.
- Tür, yönetmen, ülke ve yıl: %100 dolu.
- Stüdyo: 2.608 film, %91,64. Diğer 238 filmde uydurulmadan boş kalır.
- IMDb ve Letterboxd gerçek puanları: %0; tümü null. Ayrı ölçekler ve
  puan kaynağı/tarih/lisans modeli korunur.

Wikidata'nın resmî SPARQL ve wbgetentities API'leri kullanılır. Snapshot oyunun
içinde yereldir; oyuncu arama/tahmin yaparken API çağrısı olmaz. Seçim rastgele
değildir: en az 35 Wikimedia sitelink'i bulunan 2.824 film ile korunmuş eski
katalog ID'leri birleştirilir. Popülerlik göstergesi Wikimedia yaygınlığıdır;
gişe veya seyirci puanı değildir. Popülerlik ilk sıralama ölçütüdür. Gerçek ve
kullanıma uygun puan bulunduğunda puan ikinci ölçüt olabilir; şu an bu alan boş.

Katalogda tekrarlanan QID / IMDb / TMDB kimliği yoktur. Kaynak revizyonları
saklanır. Metadata, Wikidata beyanlarıyla kaynaklandırılmıştır; bütün beyanlar
ayrıca stüdyo veya dağıtımcı arşivlerinden bağımsız editoryal teyit edilmiş değildir.
TMDB adaptörü hazırdır; gerçek anahtarla kullanılmadı. Scraping yapılmadı.

## Oyun mantığı

Gün sınırı 00:00 UTC'dir. Sabit tarih–film manifesti 2026-11-01–2029-12-31
arasındaki 1.157 günü kapsar. 3 Aralık 2026 dahil geçmiş günler değişmedi;
2026-12-04 sonrası deste mantığıyla yeniden dağıtıldı (README, Günlük cevaplar).

Her tahmin bugünün filmiyle karşılaştırılır:
- Yıl, süre ve mevcutsa puanlar: eşit yeşil; farklı kırmızı ve gizli değere yönelen ok.
- Tür: tam küme eşit yeşil, kısmi ortak sarı, hiç ortak yoksa kırmızı.
- Yönetmen/ülke/stüdyo: en az bir ortak değer yeşil.
- Eksik veri: unknown; kırmızı uyuşmazlık sayılmaz.
- Ekranda en fazla 3 tür, 2 stüdyo basılır; tam kümelerle karşılaştırılır.
- En yeni tahmin üsttedir. Doğru cevap film ID'siyle belirlenir.
- En fazla 3 ipucu: önce oyuncu, sonra henüz yeşil eşleşmemiş ve açılmamış alanlardan.
- Sayfa altındaki Give up? onay ister. İptal oyunu sürdürür; onay cevabı açar, kazanma veya ek tahmin yazmaz.
- Tahminler, ipuçları ve bitiş durumu günlük localStorage kaydına yazılır.
- Yanlış bilet yırtılır; doğru biletin koçanı ayrılır. Azaltılmış hareket desteklenir.

Backend, hesap, veritabanı ve cihazlar arası senkronizasyon yoktur.

## Olası problem ve bozulma senaryoları

1. Depolama engellenmesi, kota veya tarayıcı verilerinin silinmesi:
   Günlük ilerleme kaydedilemeyebilir. Günlük oyun uyarı gösterir; bozuk JSON güvenle
   boş oturuma döner. Test sayfası engellenmiş depolamada bellek kullanır.
2. Aynı günü iki sekmede oynamak:
   Sekmelerin ilerlemesi canlı senkronize edilmez. Son kaydeden sekme diğerinin
   ilerlemesini ezebilir. Aynı anda tek oyun sekmesi kullanılması uygundur.
3. Cihaz saatinin/tarihinin yanlış olması:
   Gün anahtarı cihaz saatinden hesaplanır. Yanlış günün bulmacası açılabilir.
4. Manifestin 2029 sonunda bitmesi:
   Yeni cevap kendiliğinden üretilmez. Bulmaca yayımlanmadığı gösterilir;
   bakım sırasında ileri tarihler eklenmelidir.
5. Katalog bakımında ID silinmesi veya geçersiz kayıt eklenmesi:
   Hedef ID yoksa oyun yüklenemez; geçmiş bir tahmin ID'si yoksa oturum sıfırlanır.
   Geçersiz katalog alanı başlangıçta doğrulama hatası verebilir. Kalıcı ID'leri
   korumak ve güncellemeden önce kontrolleri çalıştırmak gerekir.
6. Kaynak verisindeki yanlışlık/ayrıntı farkı:
   Aynı filmin farklı sürüm süreleri, ayrıntılı tür taksonomisi veya stüdyo
   isimleri beklenmedik karşılaştırmalar doğurabilir. Otomatik kontroller,
   her metadata beyanının içerik açısından doğru olduğunu kanıtlamaz.
7. Çok fazla tahmin / düşük güçlü mobil cihaz:
   Her bilet birden fazla çizim katmanı kullanır. Uzun geçmişte DOM ve bellek
   büyür; fiziksel cihazlarda performans testi gerekir. JS paketi yaklaşık
   2,74 MB / 493 KB gzip; Vite büyük parça uyarısı sürüyor.
8. İstemci tarafında cevap ve kayıt:
   Manifest ve katalog tarayıcıya gönderilir. Bu sürüm rekabetçi hile önleme veya
   sunucu tarafından doğrulanan skor sağlamaz.
9. Geliştirme sunucusunun kapatılması:
   127.0.0.1 adresi açılmaz. npm run dev ile başlatılmalıdır. /dev/moviedle üretim
   sürümünde bilerek bulunmaz; npm run preview ile test sayfası açılmaz.
10. Üretim barındırma:
    Yayına alınmadı. HTTPS ve React Router için SPA fallback yapılandırması gerekir.
    Aksi hâlde doğrudan /moviedle adresini yenilemek sunucuda 404 verebilir.

## Kontroller ve güvenlik

- npm run check başarılı: ESLint, strict TypeScript, üretim derlemesi,
  17 test dosyasında 87 / 87 Vitest testi.
- Peş peşe birden fazla tahmin yapılabildiği tarayıcıda doğrulandı.
- Kazanma ve Show answer sonrası reset, ipuçlarının temizlenmesi ve yeniden
  tahmin yapılabilmesi doğrulandı.
- Test resetinin günlük kaydı değiştirmediği hem testte hem tarayıcıda doğrulandı.
- 2.846 filmin hepsinin İngilizce başlığı kontrol edildi. Türkçe arayüzde
  Parazit araması Parasite sonucunu döndürdü.
- 390 px mobil görünümde yatay taşma yok; sıfırlama düğmesi kullanılabilir.
- Üretim JS'inde test rotası, reset kontrolleri, test kayıt katmanı ve SAMPLE DATA yok.
- Güncel npm audit: geliştirme bağımlılıklarında 10 orta önem düzeyi bulgu;
  yüksek/kritik bulgu yok. npm audit --omit=dev: 0 bulgu.
  Bilinen minimatch zinciri ayrıca uyumlu sürümlerle düzeltilmelidir;
  bu görevde force audit fix veya gereksiz bağımlılık değişikliği yapılmadı.
- Bu adımda Docker testi yeniden çalıştırılmadı; önceki temel sürüm Docker'da
  doğrulanmıştı. İnternete dağıtım ve fiziksel cihaz testi yapılmadı.

Kaynak koşulları: ../src/data/movies/catalog/SOURCES.md
Sayısal doluluk raporu: catalog-quality.json
Ekran görüntüsü: design-preview/screenshots/moviedle-playground.jpg
## Kodun yedek durumu

Depoda henüz ilk Git commit'i ve uzak depo tanımı yok. Kod yerel dosyalarda
bulunuyor; Git geçmişinden eski sürüme dönme veya uzak yedekten kurtarma şu an
mümkün değil. Yayından ve daha büyük değişikliklerden önce ilk commit ve güvenli
uzak yedek oluşturulması gerekir. Bu görevde otomatik commit/push yapılmadı.
