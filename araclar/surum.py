"""index.html içindeki ?v= numaralarını yayınlanan dosyaların içeriğinden hesaplar: python3 araclar/surum.py
Dosya değişince numara da değişir, ziyaretçide eski dosya kalmaz. Commit kancası bunu kendisi çalıştırır."""
import hashlib, re
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
DOSYA = ('uygulama.js', 'stil.css', 'veri.json', 'kampus.bin.gz', 'kampus.bin', 'zemin.webp', 'cevre.webp', 'paylasim.jpg', *(f'yakin/{i}.webp' for i in range(16)))
KALIP = re.compile(r'\?v=[0-9a-z]+(?=")')

def hesapla(kok=KOK):
    h = hashlib.sha256()
    for d in DOSYA: h.update(hashlib.sha256((kok / d).read_bytes()).digest())
    return '?v=' + h.hexdigest()[:8]

def denetle(kok=KOK):
    s = hesapla(kok); b = KALIP.findall((kok / 'index.html').read_text(encoding='utf-8'))
    return [] if b and set(b) == {s} else [f'index.html sürümü {sorted(set(b))}, olması gereken {s}: python3 araclar/surum.py']

if __name__ == '__main__':
    p = KOK / 'index.html'; e = p.read_text(encoding='utf-8'); y = KALIP.sub(hesapla(), e)
    if y != e: p.write_text(y, encoding='utf-8'); print('index.html', hesapla())
