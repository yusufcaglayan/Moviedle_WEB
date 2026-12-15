# GuessIt — Moviedle

Gerçek Wikidata kataloğuyla çalışan, mobil öncelikli günlük sinema oyunu.
React + TypeScript + Vite + Tailwind + React Router; Vitest ve Docker Compose.
Backend, hesap veya veritabanı gerekmez.

## Çalıştırma

Node.js 24 ve npm gerekir:

~~~sh
npm ci
npm run dev
~~~

http://localhost:5173/moviedle (veya /). Varsayılan dil İngilizce;
EN/TR seçimi Türkçeyi açar. Film adı veya alternatif isimle arayın,
listeden seçip Guess düğmesine basın. ↑/↓, Enter ve Escape desteklenir.
Sınırsız tahmin; tekrar engeli; kazanınca kilit; en yeni bilet üsttedir.
Biletler en fazla 3 tür ve 2 stüdyo gösterir; karşılaştırmalar tam kümelerle yapılır.
ASK THE USHER en fazla 3 ipucu verir: önce oyuncu, sonra henüz eşleşmemiş alanlar.
Kalan haklar üç zımba deliğiyle, ipuçları kâğıt notlarla gösterilir.
Sayfa altındaki Give up? bağlantısı onay ister; onaylanırsa cevap açılır ve oyun kazanmış sayılmadan biter. İpuçları ve bu bitiş de
localStorage ile korunur. Film adları EN/TR arayüz seçiminden bağımsız olarak İngilizce gösterilir;
özgün ve yerel adlarla da arama yapılır.
Arama sonuçlarında popülerlik önceliklidir; puanlar ancak geçerli kaynak varsa ikinci ölçüttür.
Biletler gerçek karşılaştırmaları gösterir. İlerleme localStorage'da gün bazında
saklanır; bozuk/engellenmiş kayıt uygulamayı çökertmez.

~~~sh
npm run check       # ESLint + strict TypeScript + üretim derlemesi + Vitest
npm run build
npm run preview     # http://localhost:4173; üretim çıktısını yerelde inceleme
docker compose up --build
docker compose exec web npm run check
docker compose down
~~~

Docker Desktop Linux motoru çalışmalıdır. Docker geliştirme servisi 5173'ü
kullanır. Yerel Vite açıksa önce durdurun veya ayrı doğrulama için:
~~~sh
docker compose run --rm -p 127.0.0.1:5174:5173 web
~~~
Kaynaklar bind mount; bağımlılıklar ayrı volume; polling ile hot reload.
Bu geliştirme konteyneri internete açık üretim sunucusu değildir. Yayınlama
bu görevde yapılmadı; statik dist/ çıktısı SPA yönlendirmesiyle barındırılabilir.

## Katalog ve günlük cevaplar

- Guessable Movies: 2.846 film; 80 üretim ülkesi, 1910’lardan 2020’lere dönemler.
- Daily Answer Pool: 500 film (src/data/movies/catalog/daily-answer-pool.json). Sıralama iki kaynaklı
  sayının ortalamasıdır: son 60 günün İngilizce + Türkçe Wikipedia görüntülenmesi ve
  Wikimedia sitelink sayısı; son iki yılın filmleri yalnız görüntülenmeyle sıralanır.
  Yıl, 40–300 dk süre, tür, yönetmen, ülke ve oyuncu ipucu zorunludur; stüdyo değildir.
  Elle ekleme/çıkarma: scripts/data/daily-pool-curation.json. Yenilemek için
  node scripts/build-daily-pool.mjs, sonra prepare-catalog.mjs --replace-future.
- IMDb ve Letterboxd alanları ayrı ölçeklerle korunur. Arama sırasında sağlayıcı
  sorgusu yapılmaz; kullanıcı Guess'e bastığında seçilen filmin puanı `null` ise
  geliştirme sunucusu tek OMDb ve/veya Letterboxd isteği gönderir. Letterboxd
  sayfası Vite proxy üzerinden alınır ve JSON-LD `aggregateRating` değeri ayrıştırılır.
  Canlı oturumda `movies.json` dosyasını değiştirmez, böylece HMR ile sayfa
  yenilenmez. Sayfa refresh veya sekme kapanışında bekleyen puanlar `movies.json`
  içine kalıcı olarak yazılır; server kapanışında da bu işlem tamamlanır.
  Kaynaklı puanlar Oyunda kullanılır, kaynağı olmayan puanlar Unavailable /
  Veri yok ve ? olarak gösterilir.
- Kaynak revizyonları movies.json ve provenance.json içinde saklanır.
  Bunlar resmî Wikidata beyanlarıdır; her alanın bağımsız editoryal teyidi değildir.

[Alan doluluk raporu](docs/catalog-quality.json) ·
[Kaynaklar ve kullanım koşulları](src/data/movies/catalog/SOURCES.md) ·
[Teslim ve doğrulama raporu](docs/moviedle-release.md)

Gün sınırı 00:00 UTC. Sabit manifest 2026-11-01–2029-12-31 arasını kapsar.
Bugün ve önceki yayımlanmış günler daily-manifest-history.json ile sabitlenir.
Takvim deste mantığıyla dağıtılır: her havuz filmi, hiçbir film tekrar etmeden önce
bir kez gelir; tekrarlar arasında en az 180 gün vardır. Hiç cevap olmamış yeni filmler
(son iki yıl) en popülerden başlayarak iki günde bir öne alınır. Manifest bittiğinde rastgele cevap
üretilmez; yeni bulmaca yayımlanmadığı gösterilir. Yayımlama sorumlusu süre
bitmeden yeni tarihleri eklemelidir.

## Veri yenileme

Uygulama açılışında veya build sırasında dış API çağrısı yapılmaz.
Aşağıdaki komutlar yalnızca bakım/içe aktarma içindir:

~~~sh
node scripts/expand-wikidata.mjs
node scripts/prepare-catalog.mjs
npm run check
~~~

İçe aktarıcı resmî SPARQL / wbgetentities kullanır; önbellek, maxlag,
seri istek, bekleme ve Retry-After desteği vardır. Önbellek git/Docker dışıdır.
Gerçek bir yenileme için önbelleği bilinçli olarak arşivleyip yeni seçimle
yeniden çalıştırın; mevcut katalogdaki ID'leri ve yayımlanmış eşlemeleri koruyun.
Eski import-wikidata.mjs komutu da genişletilmiş içe aktarıcıya yönlenir.
prepare-catalog.mjs varsayılan olarak mevcut manifesti koruyarak sona ekler.
--replace-future yalnızca yayımlanmamış takvimi bilinçli olarak yeniden hazırlamak
içindir; bugünü ve geçmiş günleri değiştiremez.
Süre sürümleri çelişen 45 film için İngilizce Wikipedia sinema süresi
src/data/movies/catalog/runtime-overrides.json'dadır; movies.json değişmez.

TMDB adaptörü scripts/providers/tmdb.mjs altında bağımsız ve içe aktarma
zamanına özeldir. Gerçek TMDB verisi alınmadı. İleride kullanım hakkı ve atıf
gereklilikleri tamamlanınca TMDB_READ_ACCESS_TOKEN ortam değişkeniyle kullanılabilir.
Anahtarı VITE_ önekiyle tanımlamayın veya kaynak koduna yazmayın.
.env.example yalnızca değişken adını içerir; .env dosyaları git dışında tutulur.
OMDb anahtarı için `.env.local` dosyasına `OMDB_API_KEY=...` ekleyin.
Başarılı OMDb veya Letterboxd yanıtı canlı oturumda `movies.json.tmp` dosyasına
yazılır;
sayfa refresh/sekmeyi kapatma beacon'ı veya Vite server kapanışıyla atomik olarak
`movies.json` üzerine yeniden adlandırılır. Böylece oyun sırasında sayfa
bölünmez, refresh/restart sonrası tekrar sorgu yapılmaz.
TMDB sonucu mevcut Wikidata kaydını otomatik değiştirmez; alanlar ve kaynak
kimlikleri incelenerek birleştirilmelidir.

## Modüller

- src/data/movies/: model, repository, gerçek katalog ve cevap havuzları.
- src/games/moviedle/: mevcut domain, günlük sistem, kayıt ve gerçek oyun ekranı.
- src/shared/ui/movie-ticket/: onaylı bilet çizimi, geometri ve hareket motoru.
- src/design-preview/: yalnızca geliştirmede açılan sentetik tasarım örnekleri.
- scripts/: resmî veri içe aktarma, kalite raporu/manifest hazırlığı ve TMDB adaptörü.

Önizlemeler /design-preview/ticket-stack, /design-preview/ticket-ledger ve
/design-preview/ticket-animations yollarında çalışır. SAMPLE DATA örnekleri
gerçek oyundan ayrıdır; üretim rotalarına veya oyun kataloğuna dahil edilmez.

[Güncel durum, test sayfası ve olası sorunlar](docs/status-moviedle.md) son kontrolleri içerir.
Geliştirmede /dev/moviedle sayfası üstteki Reset test game düğmesiyle sınırsız
sıfırlanabilir. Günlük kayıt korunur; bu test rotası üretim çıktısına alınmaz.
Önceki temel sürümde 67 test yerelde ve Docker'da çalıştırıldı; son doğrulama ayrıntıları teslim
raporunda tutulur. Paket eklenmedi. Mevcut geliştirme zincirinde minimatch
kaynaklı 10 orta düzey audit bulgusu sürüyor; üretim bağımlılıklarında 0 bulgu var.
