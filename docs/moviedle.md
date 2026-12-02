> Tarihî altyapı raporu. Güncel katalog, entegrasyon ve test sonuçları için [yeni teslim raporuna](moviedle-release.md) bakın.

# Moviedle

## Günlük seçim

Gün sınırı **00:00 UTC** (Türkiye'de 03:00). Cihaz saatleri doğru olan bütün
kullanıcılar aynı uygulama sürümünde aynı hedef filmi görür. Backend/zaman servisi
yoktur. `daily-manifest.json`, 2026-11-01–2027-12-31 arasındaki **426 gün** için
sabit `{id, date, movieId}` eşlemesi tutar. Runtime'da rastgele veya katalog
indeksinden seçim yapılmaz. Katalog sırası değişince geçmiş bulmacalar değişmez.

Yeni günleri yeni kalıcı ID ile ekleyin; yayımlanmış tarihlerin ID/film ID'sini
değiştirmeyin. Manifesti yeni katalog sırasından yeniden üretmeyin. Referans verilen
filmler katalogda kalmalı. Testler bütün referansları ve kesintisiz tarih aralığını
kontrol eder; bitiş tarihi genişletildiğinde kapsam testini de genişletin.
Kapsam dışındaki tarihte rastgele film yerine yayımlanmamış bulmaca durumu gösterilir.

Ekran her saniye ve focus/visibility dönüşünde günü kontrol eder. Gün değişince
Puzzle ID ile anahtarlanmış alt ağaç yeniden kurulur ve o günün kaydı yüklenir.
Gönderim sırasında da gün kontrol edilir; gece yarısı eski güne tahmin yazılmaz.

## Katmanlar ve kurallar

- `data/movies`: ayrı ölçekli branded puan tipleri, veri doğrulaması, repository,
  yerel adaptör ve kaynaklı katalog. `app/moviedle-services.ts` bağımlılıkları kurar.
- `games/moviedle/domain`: saf karşılaştırma, tarih ve tahmin kuralları.
- `storage.ts`: sürümlü localStorage; `session.ts`: repository ile oturum yükleme.
- `components/`: arama combobox'ı ve karşılaştırma. `MoviedlePage.tsx` ekranı
  birleştirir; `moviedle.css` yalnızca geçici responsive görünüm sağlar.

`/` ve `/moviedle` aynı ekranı açar. Landing page veya diğer oyunlar eklenmedi.
Yeni sağlayıcı `MovieRepository` uygular; oyun domain'i sağlayıcıdan bağımsızdır.

Sayısal ok gizli filmin değerine gitmek için gereken yönü gösterir. Türler tam
küme eşitliğinde yeşil, kesişimde sarı, ayrık kümelerde kırmızıdır. Yönetmen,
ülke ve stüdyoda tek ortak değer yeterlidir. Eksik/boş veri `unknown`/gri olur.
Doğru ID kazanmayı belirler; eksik alanlar kazanınca da yeşile çevrilmez.
Tahmin üst sınırı yok; her katalog filmi bir kez seçilebilir. En yeni tahmin
üstte gösterilir. Kazanılınca giriş/gönderim kilitlenir.

Kayıt anahtarı `guessit:moviedle:v1:<puzzleId>`. Yalnızca sürüm, puzzle ID ve
kronolojik tahmin ID'leri saklanır. Kazanma yeniden hesaplanır. Bozuk JSON/şema,
yanlış sürüm/gün, tekrar ID, kazanma sonrası tahmin veya bilinmeyen film içeren
kayıt güvenle sıfırlanır. Engelli depolama/kota uygulamayı çökertmez; kaydetme
hatası kullanıcıya bildirilir. Her gün kendi anahtarından okunur.

## Doğrulama ve sınırlar

- Yerel `npm run check` ve ayrıca `npm run build`: başarılı.
- Docker geliştirme imajı ve Linux konteynerinde `npm run check`: başarılı.
- **9 dosyada 52 test**: karşılaştırma/yönler, ayrı puan ölçekleri, eksik veri,
  tür kümeleri, çoklu yönetmen/ülke/stüdyo, tekrar tahmin, kazanma kilidi,
  deterministik manifest, UTC gün değişimi ve bozuk/engelli kayıt.
- Tarayıcıda arama, Enter/tıklama ile seçim, gönderim, tekrar tahmin engeli,
  yenilemede ilerleme, ikinci tahminde kazanma ve yenilemede kilit doğrulandı.
- 375×812 mobil görünümde yatay taşma görülmedi; tarayıcı hata/uyarı kaydı yok.
  Fiziksel dokunmatik cihazda test yapılmadı.
- Katalog **118 film**; gerçek IMDb/Letterboxd puanı yok. Bu alanlar `unknown`.
  Ayrıntılar: [katalog kaynakları](../src/data/movies/catalog/SOURCES.md).
- Metadata çoğunlukla İngilizce ve ödüllü film ağırlıklı; topluluk kaynağına
  dayanır, bağımsız editoryal doğrulama yapılmadı. Manifest 2027 sonrası genişletilmeli.
- İstemci manifesti, localStorage ve cihaz saati incelenebilir/değiştirilebilir;
  anti-cheat ve sekmeler arasında canlı ilerleme eşitlemesi yoktur.
- `npm audit`: geliştirme araç zincirinde **10 moderate**
  ([minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)).
  `npm audit --omit=dev`: **0** bulgu. Zorunlu sürüm değişikliği uygulanmadı.
- Yeni bağımlılık, backend, hesap, veritabanı, carousel, animasyon ve nihai tasarım yok.

## Bu aşamada eklenen dosyalar

```text
scripts/import-wikidata.mjs
src/app/moviedle-services.ts
src/data/movies/catalog.ts
src/data/movies/catalog.test.ts
src/data/movies/local-movie-repository.ts
src/data/movies/catalog/{movies.json,provenance.json,SOURCES.md}
src/games/moviedle/MoviedlePage.tsx
src/games/moviedle/moviedle.css
src/games/moviedle/daily-manifest.json
src/games/moviedle/manifest.test.ts
src/games/moviedle/session.ts
src/games/moviedle/session.test.ts
src/games/moviedle/storage.ts
src/games/moviedle/storage.test.ts
src/games/moviedle/test-fixtures.ts
src/games/moviedle/components/{MovieSearch,GuessComparison}.tsx
src/games/moviedle/domain/{comparison,daily,game}.ts
src/games/moviedle/domain/{comparison,daily,game}.test.ts
docs/moviedle.md
```

Güncellenenler: `.gitignore`, `.dockerignore`, `eslint.config.js`,
`tsconfig.app.json`, `README.md`, `src/app/{App.tsx,routes.tsx,routes.test.tsx}`,
`src/data/movies/{movie.ts,index.ts,README.md}`, `src/games/README.md`.
Boş `src/games/moviedle/.gitkeep` kaldırıldı. Paketler ve lockfile korunuyor.
