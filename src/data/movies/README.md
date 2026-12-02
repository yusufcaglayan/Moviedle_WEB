# Film veri erişimi

`MovieRepository` oyunların kullanacağı sağlayıcıdan bağımsız sözleşmedir.
`Movie` yıl, ayrı ölçekli IMDb/Letterboxd puanları, süre, türler, yönetmenler,
ülkeler ve stüdyoları destekler. Eksik metadata `null` olur. JSON girişleri
`parseMovie` ile çalışma anında doğrulanır.
Kaynaklı `englishTitle` gösterilen başlıktır; özgün `originalTitle` ve yerelleştirilmiş isimler
`aliases` ile aranabilir. `castHints` tam oyuncu listesi değildir: ilk ipucu için
kaynakta belirtilen bir oyuncudur. `runtimeVariants`, çözülemeyen farklı sürüm
sürelerini korur; bunlar tek bir karşılaştırılabilir süreye uydurulmaz.
Bulunamayan film `null`, sonuçsuz arama boş dizi döndürür.
Adaptör hataları reddedilen Promise olarak iletilir; UI hata gösterimini üstlenir.

`createLocalMovieRepository`, kaynaklı Wikidata snapshot'ının yerel adaptörüdür.
Kaynak/lisans bilgileri `catalog/SOURCES.md` içindedir. Boş adaptör de korunur.
Uygulama çalışma anında ağ isteği yapmaz. Gelecekte eklenecek sağlayıcı bu
sözleşmeyi uygulamalı, `app` katmanında oluşturulup modüllere enjekte edilmelidir.
Oyunlar sağlayıcıya özel endpoint veya SDK import etmemeli.
