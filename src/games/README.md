# Oyun modülleri

- `moviedle/`: günlük oyun; saf domain, kayıt, oturum ve geçici ekranı içerir.
- `cinema-grid-xox/`, `actordle/`, `time-attack/`, `blur-battle/`: sonraki aşamalar.

Her oyun kendi dizininde geliştirilecek. Gerektikçe `components/`, `domain/`,
`hooks/` ve modülün dışa açılan `index.ts` dosyası eklenebilir. Gelecek oyun
dizinleri henüz boştur. Moviedle `/` ve `/moviedle` yollarından açılır.

Bağımlılık yönü: `app → games → shared / data sözleşmeleri`.
Bir oyun diğer oyunun iç dosyalarını import etmemeli. Paylaşılması gereken UI
`shared/ui`, tasarım kuralları `shared/design-system` altında tutulmalı.
Domain kuralları React'ten bağımsız olmalı; testler ilgili kodun yanında bulunmalı.
