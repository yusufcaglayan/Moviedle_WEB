# Oyun modülleri

- `moviedle/`: günlük oyun; saf domain, kayıt, oturum ve geçici ekranı içerir.
- `cinema-grid-xox/`: Cinema Grid XOX, `/cinema-grid` rotası. Aynı cihazda iki kişilik
  3×3 film tahtası. `domain/categories.ts` kategorileri, `domain/board.ts` her karesi
  çözülebilir tahtayı (en az 3 film, 2'si tanınmış), `domain/match.ts` sıra, kazanma ve
  beraberlik kurallarını içerir. `?board=<sayı>` aynı tahtayı yeniden açar.
- `blur-battle/`: bulanık afişten film adını tahmin eden `/blur-battle` oyunu.
- `actordle/`: `/actordle` rotasında günlük oyuncu tahmini (Loldle mantığı). Veri
  `scripts/build-actors.mjs` ile Wikidata'dan üretilen `src/data/actors/actors.json`;
  `domain/game.ts` karşılaştırma (yeşil/turuncu/kırmızı), günlük yıldız ve aramayı içerir.
- `time-attack/`: sonraki aşama.

Her oyun kendi dizininde geliştirilecek. Gerektikçe `components/`, `domain/`,
`hooks/` ve modülün dışa açılan `index.ts` dosyası eklenebilir. Henüz yapılmayan oyun
dizinleri boştur. Moviedle `/` ve `/moviedle` yollarından açılır.

Bağımlılık yönü: `app → games → shared / data sözleşmeleri`.
Bir oyun diğer oyunun iç dosyalarını import etmemeli. Paylaşılması gereken UI
`shared/ui`, tasarım kuralları `shared/design-system` altında tutulmalı.
Domain kuralları React'ten bağımsız olmalı; testler ilgili kodun yanında bulunmalı.
