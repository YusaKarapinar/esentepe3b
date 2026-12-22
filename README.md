# Esentepe 3B

Sakarya Üniversitesi Esentepe kampüsünün telefonda çalışan 3B haritası. Bina, fakülte ve derslik kodu arar, gerçek saate göre gündüz ya da gece görünür. Bağımsız öğrenci projesidir, üniversitenin resmi sitesi değildir.

- Sunucu yok. Yerelde denemek için: `python3 -m http.server` ve `http://localhost:8000`
- Bina adı düzeltmek: `araclar/yerler.txt`, sonra `uv run araclar/uret.py <maket klasörü>`
- Bir yere link: `?yer=m3`. Işık: `?isik=gunduz` ya da `?isik=gece`
- Site modeli baskı maketinden ayrıdır: gerçek yol genişlikleri, çatı ve zemin renkleri, çevre arazi. Park etmiş arabalar temsilidir.
- `maket/` içindeki dosya 3B yazıcı içindir (20 cm, Bambu Lab P1S). Henüz basılıp denenmedi.

- Her yerin ve cephenin kaynağı veri dosyalarında yazılıdır, `tahmin` olanlar doğrulanmamıştır.
- Klonladıktan sonra: `git config core.hooksPath .githooks`. Test: `node test/test.mjs`. Ayrıntı: `AGENTS.md`

## Kaynaklar

- Harita verisi © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL. `veri.json` ve `kampus.bin` bu veriden türetildi ve ODbL ile paylaşılır.
- Yükseklik: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 ve © Airbus Defence and Space GmbH 2014-2018.
- Ağaç yerleri, çatı ve zemin renkleri: Esri World Imagery üzerinden ölçüldü, görüntünün kendisi depoda yok. Bina adları: SAÜ SABİS mekân listesi ve 2018 yerleşim planı.
- Cephe renkleri ve kat sayıları: SAÜ tanıtım galerisi, SAÜ 3D Sanal Kampüs görüntüleri ve Wikimedia Commons fotoğraflarına bakılarak girildi.
- three.js (MIT), Open Sans (yazı tipi).
