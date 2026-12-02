# Movie Ticket — animasyon prototipi

Geliştirme sunucusu: `npm run dev`.
Adres: [Ticket Animations](http://127.0.0.1:5173/design-preview/ticket-animations).

## Revizyon 2 — elde yırtılma ve dil seçimi

- Üç önizleme İngilizce açılır; sağ üstte EN/TR seçimi vardır. Seçim aynı sekmenin
  oturumunda korunur. Dil değişimi tamamlanan biletleri sıfırlamaz. Üretim oyun
  ekranının dili bu aşamada değiştirilmedi.
- Buton ilgili bileti ekrana getirir. 520 ms sağlam bilet gösterildikten sonra
  çekiş başlar; başlangıçta açık bir kesik gösterilmez.
- Yanlış tahminde yırtık soldan sağa ilerler. Ucun ilerisindeki kâğıt köprüsü
  bağlı kalır. Liflerde kısa takılmalar ve ardından çekiş vardır; tam ayrılma
  yalnızca son bağlantı koptuğunda olur.
- Doğru tahminde kupon yukarıdan aşağı perforasyon boyunca yırtılır. Alt kısmı
  hâlâ bağlıyken kupon çekilir; ana kâğıt hafifçe karşı kuvvet uygular. Düşüş ancak
  tam kopuştan sonra başlar. Mühür sonrasında basılır; erken bir USED görünümü yoktur.
- Tamamlanan bilet “Film found / Enjoy the show” ve giriş onayı metniyle kazanmayı
  vurgular. Mühür ana kâğıttadır.
- Hareketler yerel zaman çizelgelerinde; kâğıt köprüsünün SVG kesim alanı yalnızca
  oynatma sırasında kısa bir kare döngüsünde daraltılır. Reset bu döngüyü de durdurur.
- Yırtık ilerlemesinin monotonluğu, uç sınırları ve dil çevirisinin sentetik puanları
  değiştirmemesi için dört test eklendi. EN/TR gezinmesi, azaltılmış hareket ve
  yırtılma ortasında Reset tarayıcıda doğrulandı.

Ara kareler: [sağlam başlangıç](screenshots/wrong-rip-v2-0.jpg),
[ilerleyen yatay yırtık](screenshots/wrong-rip-v2-midpoint.jpg),
[alt kısmı hâlâ bağlı kupon](screenshots/correct-rip-v2-midpoint.jpg).
Önceki son durum görselleri aşağıda tarihsel ilk prototip kanıtlarıdır.

Bu sayfa gerçek Moviedle'ye bağlı değildir. İki örnek tahmin, sentetik puanlar ve
bağımsız görsel durumlar içerir. Mevcut Stack/Ledger ekranları korunur.
Kontrol kuponu bu prototipte mobilde de sağda, dikey perforasyonla ayrılmıştır.

## Deneme

- **Test Wrong Guess:** kâğıt ortadaki yazısız aralıktan düzensiz bir hat boyunca
  ayrılır. Üst ve alt parça farklı zamanlama, eğilme ve dönüşlerle çekilir;
  küçük bir ayrıklıkla yerlerinde kalır. Sekiz özellik ve bilet numarası korunur.
- **Test Correct Guess:** sağ kupon perforasyondan kopar, dönerek aşağı düşer ve
  görünür kalır. Kırmızı USED damgası kupona değil, ana kâğıdın sağ altındaki
  ayrılmış boş alana darbe/geri sekme hareketiyle basılır.
- **Reset:** iki örneği sağlam duruma döndürür; devam eden hareketleri ve henüz
  basılmamış damgayı da iptal eder. Denemeler tekrar oynatılabilir.
- **Azaltılmış hareketi dene:** test sırasında doğrudan son duruma geçer.
  Sistem tercihi ayrıca otomatik okunur; hareket sürerken sistem tercihi
  azaltılmış harekete dönerse zaman çizelgeleri sonlandırılır.

İki denemenin son görünümü sayfa açıkken geçmişte kalır; diğer denemeyi başlatmak
onu silmez. Sayfayı yenilemek veya Reset demoyu sıfırlar. Gerçek oyunun günlük
ilerlemesine, localStorage'a, manifestine veya film kataloğuna yazılmaz.

## Uygulama

Yeni bağımlılık yok. [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate)
ile çok aşamalı yer değiştirme/dönüş zaman çizelgeleri kullanılır. Kâğıt kesimleri
SVG clipPath, lifler SVG çizgileridir; damga SVG mürekkep dokusu içerir. Yırtık
konturu sabit tohumla değişken aralıklarda üretilir, yeniden çizimde rastgele
değişmez. Kesim hattı ResizeObserver ile yazı aralığına yerleştirilir.

Hareket sırasında tahmin verisi değişmez. Görsel kopyalar erişilebilirlik ağacından
saklıdır; tek semantik biletin alanları ve durum mesajı korunur. Tamamlanan
animasyonlar serbest bırakılır, son biçim statik stillerle tutulur. Reset/unmount
eski geri çağrıları etkisizleştirir. [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
tercihi ilk oynatmada ve oynatma sırasında dikkate alınır.

Rota yalnızca geliştirmede dinamik yüklenir. Tailwind kaynak taramasında
`src/design-preview` dışlanır; önizlemeye ait sözcüklerden üretim CSS'i türetilmez.
Oyun motoru, üretim oyun ekranı ve gerçek katalog değiştirilmedi.

## Kontroller

- `npm run check`: lint, TypeScript, üretim derlemesi ve **56/56 test** başarılı
  (52 mevcut + 4 yırtık ilerlemesi/dil testi).
- Tarayıcıda normal oynatma, tekrar oynatma, iki geçmiş görünümünün birlikte
  korunması ve hareket ortasında Reset doğrulandı.
- Azaltılmış hareket seçeneğinde iki sonuç da doğru son biçime geçti.
- Mobil ve masaüstünde sekiz alan korundu; damga ana biletin içinde kaldı.
  Yatay taşma ve yinelenen SVG ID görülmedi. Tarayıcı hata/uyarı günlüğü temiz.
- Üretim JS/CSS çıktı adları önceki sürümle aynı:
  `index-Xg4fxQvh.js`, `index-DKTahkJC.css`. Önizleme dosyaları pakete girmez.
- Fiziksel telefon üzerinde performans veya FPS ölçümü yapılmadı; responsive
  masaüstü tarayıcısında doğrulandı. Hareket kalitesi bu prototip üzerinden onaya sunulur.

Ekran kanıtları: [masaüstü](screenshots/ticket-animations-desktop.jpg),
[mobil](screenshots/ticket-animations-mobile.jpg).

Yeni kaynaklar: `TicketAnimationPreview.tsx`, `ticket-animation.css`,
`ticket-tear.ts`, `paper-motion.ts`, `paper-motion.test.ts`, `preview-language.ts`
(`src/design-preview` altında). Rota yapılandırması ve Tailwind
tarama kapsamı güncellendi. Gerçek oyuna entegrasyon yapılmadı.
