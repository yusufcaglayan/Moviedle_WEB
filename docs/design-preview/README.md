# Movie Ticket — tasarım keşfi

Bu iki ekran yalnızca geliştirme önizlemesidir; gerçek Moviedle arayüzüne
entegre edilmedi. `npm run dev` ardından:

Önizlemeler varsayılan İngilizce, sağ üstteki EN/TR seçimiyle Türkçedir. Seçim
önizlemeler arasında korunur; üretim oyun ekranı bu dil değişikliğinin dışındadır.

- [A — Ticket Stack](http://127.0.0.1:5173/design-preview/ticket-stack)
- [B — Ticket Ledger](http://127.0.0.1:5173/design-preview/ticket-ledger)
- [Hareket prototipi — Ticket Animations](http://127.0.0.1:5173/design-preview/ticket-animations)
  ([deneme ve uygulama notları](animations.md))

Stack her tahmini kendi biletinde sunar; mobilde dikey, masaüstünde yataydır.
Ledger aynı tahminleri tek büyük biletin satırlarında toplar. Masaüstünde sekiz
karşılaştırma sütunu, mobilde etiketli kompakt özellik grupları kullanır.

Her ikisi `src/design-preview/sample-guesses.ts` içindeki aynı üç temsili
tahmini kullanır. IMDb/Letterboxd puanları tamamen sentetiktir ve ekranda
işaretlenmiştir. Örnekler repository, gerçek katalog, günlük manifest veya
localStorage ile bağlantılı değildir. Arama ve gönderme alanı görsel örnektir;
bu ekranlarda yeni tahmin oynanmaz. Alternatifler arasındaki gezinme çalışır.

Kâğıt, koparma çizgileri, barkodlar, film makarası ve grain CSS/SVG ile üretilir.
Sistem fontları kullanılır; harici font/görsel/bağımlılık eklenmedi. Stack/Ledger
statiktir; animasyonlar ayrı Ticket Animations geliştirme rotasında denenir.

## Üretimden ayrım

`src/app/routes.tsx` içinde rotalar `import.meta.env.DEV` koşuluyla ve dinamik
import ile tanımlıdır. `npm run build`/`npm run preview` önizlemeleri içermez;
bu yollar mevcut bulunamadı rotasına düşer. Önizleme CSS'i geliştirmede de yalnızca
`tp-` sınıflarında etkilidir. `/moviedle` ekranına geçişte stil sızıntısı görülmedi.

## Doğrulama

- `npm run check`: ESLint, strict TypeScript, üretim derlemesi ve **56/56 test** geçti.
- İki alternatif **390×844** ve **1440×1080** CSS viewport boyutlarında incelendi.
  Yatay taşma görülmedi; her tahminde sekiz özellik mevcut.
- DOM üzerinden iki tasarımın 24 özellik değerinin aynı olduğu doğrulandı.
- Ledger'ın mobil uzun metinleri iki sütuna, sayısal değerleri dört sütuna ayrıldı.
- Üretim oyun ekranı, CSS, domain dosyaları ve gerçek film kataloğunun çalışma
  öncesi/sonrası SHA-256 değerleri aynı.
- Üretim JS/CSS dosya adları önceki derlemeyle aynı kaldı:
  `index-Xg4fxQvh.js`, `index-DKTahkJC.css`. `dist` taramasında önizleme rotası,
  örnek veri ve bilet CSS'i bulunmadı.
- Önizleme ilk yükleme fallback'i eklendi. Oyun testleri değiştirilmedi.

Tam sayfa ekran görüntüleri (JPEG; tarayıcı yakalaması kaydırma çubuğunu dışlayabilir):

- [Ticket Stack — mobil](screenshots/ticket-stack-mobile.jpg)
- [Ticket Stack — masaüstü](screenshots/ticket-stack-desktop.jpg)
- [Ticket Ledger — mobil](screenshots/ticket-ledger-mobile.jpg)
- [Ticket Ledger — masaüstü](screenshots/ticket-ledger-desktop.jpg)

Oluşturulan kaynaklar: `src/design-preview/TicketPreview.tsx`,
`src/design-preview/sample-guesses.ts`, `src/design-preview/ticket-preview.css`.
Mevcut uygulama kaynaklarında yalnızca `src/app/routes.tsx` genişletildi.
Gerçek arayüze entegrasyon, tasarım seçimi/onayı sonrasında ayrı aşamadır.
