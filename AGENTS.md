# Esentepe 3B

Sakarya Üniversitesi Esentepe kampüsünün 3B haritası. Derleme adımı ve çalışma zamanı paketi yok: `index.html`, `uygulama.js`, `stil.css` ve üretilmiş veri dosyaları.

**`main` canlı sitedir.** `main`'e giden her commit GitHub Pages ile https://yusakarapinar.github.io/esentepe3b/ adresine çıkar. Dalda çalış; `main`'e göndermeden önce Yuşa'ya sor. Depo herkese açık.

## Kurulum (her klonda bir kez)

`git config core.hooksPath .githooks`

- `pre-commit`: `?v=` numarasını günceller, veri denetimini çalıştırır.
- `pre-push`: yalnız `main` için, gönderilecek commit'i ayrı klasörde dener. Kalan test gönderimi durdurur; `--no-verify` ile geçme.

## Neyi nerede değiştirirsin

| İstek | Dosya |
|---|---|
| Yer adı, konumu, arama kelimesi | `araclar/yerler.txt` |
| Cephe rengi, cam tipi, kat, ek bina, zemin parçası | `araclar/ek.json` |
| Model ve zemin çizimi | `araclar/uret.py` |
| Arayüz, kamera, arama | `uygulama.js`, `stil.css`, `index.html` |

`kampus.bin`, `kampus.bin.gz`, `veri.json`, `zemin.webp`, `cevre.webp`, `yakin/` (yaklaşınca inen zemin karoları) üretilir, elle değiştirilmez. İlk üç satırdan biri değişince yeniden üret:

`uv run araclar/uret.py <maket klasörü>` (yaklaşık 45 sn)

Maket klasörü depoda yok; Yuşa'nın bilgisayarında `~/Documents/SAU-Kampus-P1S`. Uydu görüntüleri ve fotoğraflar (`site-kaynak/`) başkalarının telifinde: bak ve ölç, bu depoya koyma.

## Kaynak kuralı

Her yerin (`yerler.txt` son sütun) ve her cephenin (`ek.json` → `cephe`, altıncı alan) kaynağı yazılır. Kodların anlamı `araclar/denetle.py` içindeki `KAYNAK` sözlüğünde.

- Görmediğin şeyi `tahmin` diye işaretle. Yandaki binaya benzetmek de tahmindir.
- Resmî listede yok diye yer silme; listeler eksik. Bilerek silinen yer `araclar/silinen.txt` içine nedeniyle yazılır.

## Test

- `python3 araclar/denetle.py` ve `python3 test/denetle_test.py`: veri kuralları, anında biter.
- `node test/test.mjs`: başsız Chrome'da bütün site, yarım dakika kadar. Tek grup: `node test/test.mjs arama,secim`. Ekran görüntüleri `/tmp/esentepe3b-test` içine düşer.

Testte kameranın durmasını `dur(t)` ile bekle; sabit süre yavaş makinede yanlış hata verir.
