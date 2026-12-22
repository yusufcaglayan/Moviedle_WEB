# Film verileri ve kullanım koşulları

Koşullar resmî sağlayıcı belgelerinden 5 Kasım 2026 tarihinde kontrol edildi.
Bu katalog yalnızca Wikidata'nın yapılandırılmış verilerinden oluşturulmuştur.
Hiçbir sağlayıcıya kullanıcı tahminleri gönderilmez; oyun sırasında API çağrısı yoktur.

## Wikidata — kullanılan kaynak

7 Kasım 2026 snapshot: **2.846 kayıt**. En az 35 Wikimedia sitelink’i olan
2.824 film, popülerlik sırasıyla resmî SPARQL’den seçildi (güvenlik sınırı 3.500).
Mevcut katalog ID’leri de korunarak birleşim alındı. Tahmin kataloğunda doğrulanmış
başlık ve yıl yeterlidir; diğer alanların eksikliği popüler bir filmi dışlamaz.
Günlük cevap havuzu ayrıca seçilir: 500 film (Wikipedia görüntülenmesi + sitelink; bkz. README).

Önceki veri kaybının bir nedeni Wikidata’nın ortak dil (mul) etiketleriydi.
wbgetentities çağrıları languagefallback=1 kullanır; önbellek birleştirmesi dil
etiketlerini silmez. Titanic, Avatar, Inception, The Dark Knight ve Interstellar
gibi popüler kayıtların katalogda kalması regresyon testiyle doğrulanır.

Sitelink sayısı uluslararası sayfa/dil yaygınlığı göstergesidir; gişe veya seyirci
puanı değildir. Katalog ve arama popülerlik önceliklidir. Puanlar kullanıma uygun
bir kaynaktan gelirse sıralamada ikinci ölçüt olabilir; şu an tüm puanlar null.
Tüm dünyadaki her popüler filmin veya bir puan listesinin eksiksiz kapsandığı
iddia edilmez. Ayrıntılı dağılımlar docs/catalog-quality.json içindedir.

[Resmî veri erişimi](https://www.wikidata.org/wiki/Wikidata:Data_access) üzerinden
SPARQL ve wbgetentities JSON API kullanıldı; web sayfası scraping yapılmadı.
[Yapılandırılmış veri CC0'dır](https://www.wikidata.org/wiki/Wikidata:Licensing).
Her filmde source.url, source.revision, source.retrievedAt ve source.license;
ilişkili etiketlerin revizyonları provenance.json içinde bulunur.
Revizyon bağlantısı: https://www.wikidata.org/w/index.php?title=QID&oldid=REVISION.
Bunlar kaynağı tekrar incelemeye yarar; her beyanın bağımsız birincil kaynaktan
editoryal doğrulandığı anlamına gelmez.

İçe aktarma politikası:
- Tek seferde 40 varlık; seri istekler, önbellek, maxlag=5, User-Agent.
- Önbellekte bulunmayan çağrılardan önce 5 saniye bekleme. HTTP 429'da Retry-After
  kadar beklenir; en fazla üç deneme. 60 saniyeyi aşan/bilinmeyen beklemede işlem
  durdurulur. Kaynakların limitlerini aşmak için paralel istek kullanılmaz.
- P577: Gregorian takvimindeki, 1888–içe aktarma yılı aralığında en erken beyan.
  Diğer takvimler doğrudan Gregorian yılı sayılmaz. Örneğin Q181069 içindeki
  başka takvimli yıl 1, 2002 Gregorian vizyon tarihi yerine kullanılmadı.
- P2047: dakika/saat/saniye dakikaya çevrilir ve en yakın tam dakikaya yuvarlanır.
  Öncelikli beyanlar kullanılır. Tek standart (sürüm/bölgeye özel olmayan) süre
  varsa o seçilir. Çözülemeyen farklı sürüm sürelerinde runtimeMinutes null kalır;
  doğrulanmış runtimeVariants bilette aralık olarak gösterilir ve karşılaştırılmaz.
- P136 tür, P57 yönetmen, P495 üretim ülkesi, P272 yapım şirketi.
- P364 özgün dil (scripts/add-original-languages.mjs): preferred beyan varsa o,
  yoksa normal beyanlar. Varyantlar ana dile katlanır (Amerikan/İngiliz İngilizcesi
  → İngilizce, Mandarin/Kanton → Çince). Oyunlarda ülke yerine dil kullanılır.
  Dağıtım şirketi yapım stüdyosu olarak kullanılmaz.
- Preferred/normal beyanlar; deprecated dışlanır. Çözülemeyen etiket veya
  bilinmeyen beyan varsa eksik bir kümeyi tam gibi sunmak yerine null.
- EN/TR etiketleri, alias'lar ve P1476 özgün başlıklar alternatif adlarda tutulur.
  NFKC, harf/aksan/noktalama normalizasyonu aramada uygulanır. Aynı kayıt alias
  başına çoğaltılmaz. QID, IMDb ve TMDB kimlik tekrarları kontrol edilir.
  Aynı adla yapılmış farklı filmler yalnızca ada bakılarak birleştirilmez.
- IMDb kimliği P345 ve TMDB kimliği P4947 yalnızca eşleme içindir; puan değildir.

2.665 kayıtta karşılaştırılabilir süre bulunur. 180 filmde kaynakta birden fazla
sürüm süresi vardır; tek bir değer uydurulmaz. The Secret Life of Pets 2 kaydında
henüz süre bulunmaz. Stüdyo 238 kayıtta eksiktir; yönetmen bütün kayıtlarda doludur.
Gösterilen ad 2.846 kaydın tamamında doğrulanmış İngilizce etikettir;
arayüz dilinden etkilenmez. P1476/P364/P218 ile özgün ad ayrıca metadata ve
arama aliası olarak korunur (2.844 kayıt). Yerel adlarla arama yapılabilir.
P161 (ve animasyonlarda P725) üzerinden, P1545 sıra bilgisi varsa ilk sıradaki
oyuncu ilk ipucu için alınır. castHints tam oyuncu listesi değildir. 2.841 kayıtta
oyuncu ipucu vardır; 500 günlük cevabın hepsinde bulunur.

Türler Wikidata'nın ayrıntılı alt türlerini içerir; tek bir ortak tür bile
motorun mevcut kısmi eşleşme kuralına tabidir.

## TMDB — adaptör hazır, veri alınmadı

scripts/providers/tmdb.mjs yalnızca Node içe aktarma katmanında çalışır; tarayıcı
oyununa bağlanmaz. TMDB_READ_ACCESS_TOKEN değişkenini okuyup Bearer header'ında
gönderir. Anahtar URL'de, VITE_ değişkeninde, loglarda veya kaynak dosyalarında
saklanmaz. .env.example yalnızca değişken adını belgeler.

[Movie Details](https://developer.themoviedb.org/reference/movie-details) ve
[Credits](https://developer.themoviedb.org/reference/movie-credits) sözleşmelerine
göre runtime, genres, crew/Director, countries ve companies ayrıştırılır;
birden çok değer korunur. Append-to-response ile credits/alternative_titles
tek çağrıda alınır. Sonuç otomatik olarak Wikidata kaydının üzerine yazılmaz.

[API koşulları/atıf](https://developer.themoviedb.org/docs/faq): ticari olmayan
kullanımda atıf gereklidir; gelir amaçlı ticari kullanım için sağlayıcıyla ayrı
anlaşma gerekir. Veri etkinleştirilmeden önce Credits/About alanında onaylı TMDB
logosu ve şu bildirim eklenmelidir:
“This product uses the TMDB API but is not endorsed or certified by TMDB.”
Şu an TMDB verisi kullanılmadığından bu atıf oyuna konmadı.

[Hız sınırları](https://developer.themoviedb.org/docs/rate-limiting) değişebilir.
Adaptör seri kuyruk, çağrılar arasında en az 300 ms, 429/Retry-After ve sınırlı
deneme kullanır. Testler ağ çağırmayan, açıkça sentetik yanıtlarla çalışır.
Gerçek anahtarla entegrasyon henüz doğrulanmadı.

## IMDb ve Letterboxd — geliştirici oturumunda artımlı puanlar

[IMDb resmî veri setleri](https://developer.imdb.com/non-commercial-datasets/)
kişisel/ticari olmayan koşullara bağlıdır; erişilebilir olmak bu oyunda yeniden
yayımlama hakkı verildiği anlamına gelmez. 22 Aralık 2026'da eksik 2048 IMDb puanı
resmî `title.ratings.tsv.gz` dosyasından, IMDb kimliğiyle (P345) eşleştirilerek bir
kez eklendi; daha önce OMDb'den gelen puanlar değiştirilmedi. Her puanın kaynağı
ratingSources.imdb içindedir. IMDb kimliği olmayan Nymphomaniac (Q3346699) puansızdır.
Sonradan eklenen filmlerin puanını geliştirme sunucusu yine OMDb'den alır.
IMDb sitesi taranmadı. Ticari kullanım veya yeniden yayımlama izni alınmadı;
site ticari amaçla yayımlanmadan önce bu izin gerekir.

[Letterboxd API](https://letterboxd.com/api-beta/access/) başvuru ve onaya bağlıdır;
[koşulları](https://letterboxd.com/legal/terms-of-use/) ayrıca geçerlidir.
Bu geliştirme akışı resmi API yerine Letterboxd film sayfasındaki JSON-LD
`aggregateRating` değerini Vite proxy üzerinden okur. Üretim build'ine veya
tarayıcıya anahtar eklenmez. Kullanım hakları ve yeniden yayımlama onayı
doğrulanmadan bu yöntem üretim verisi olarak kabul edilmez.

Movie modeli IMDb/10 ve Letterboxd/5 için ayrı branded sayısal türleri ve
ratingSources.imdb / ratingSources.letterboxd içinde provider, URL,
retrievedAt, license alanlarını korur. Gerçek oyunda puan yoksa Unavailable /
Veri yok ve unknown durumu vardır. Tamamen doğru filmde dahi bu iki alan
puan uydurularak yeşile çevrilmez. Sentetik puanlar sadece test/DEV önizlemelerinde.

## Box Office oyunu — hasılat ve afişler (14 Aralık 2026)

`box-office.json`, `node scripts/add-box-office.mjs` ile üretilir; katalogdaki filmler
için dünya geneli hasılat (ABD doları, enflasyona göre düzeltilmemiş) ve afiş içerir.

- **Hasılat:** Filmin İngilizce Wikipedia makalesindeki bilgi kutusunun `gross` alanı
  (yalnızca $ tutarları; başka para birimi okunmaz, birden çok tutar varsa en büyüğü).
  Bilgi kutusunda kullanılabilir tutar yoksa Wikidata P2142 (P3005 = dünya geneli,
  birim USD) kullanılır. Her kayıtta `grossSource` hangisinin kullanıldığını söyler.
  İki kaynak 1,5 kattan fazla ayrışınca betik listeyi yazdırır. Wikipedia metni
  CC BY-SA 4.0, Wikidata CC0'dır; burada yalnızca rakam (olgu) alınır.
- **Seyirci sayısı kullanılmadı:** Wikidata'da bilet/izleyici sayısı yalnızca dağınık
  ülkeler için var, dünya geneli güvenilir bir kaynak bulunamadı.
- **Afiş:** İngilizce Wikipedia makalesinin baş görseli (PageImages API). Dosyalar
  indirilmez, Wikimedia sunucusundan gösterilir; çoğu adil kullanım (non-free)
  gerekçesiyle yüklenmiştir ve oyun altbilgisi makaleye bağlantı verir.
- Oyunda yalnızca yeterince tanınan (≥45 sitelink) ve ≥5 milyon $ hasılatlı filmler çıkar.
- İstekler seri, 2 sn aralıklı, maxlag=5, `scripts/.wikidata-cache` önbelleğiyle.
