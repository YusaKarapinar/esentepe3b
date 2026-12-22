"""Veri denetimi (yalnız standart Python): python3 araclar/denetle.py
Durdurduğu hatalar: kaynağı yazılmamış yer ya da cephe, yayındaki listeden sessizce düşen yer,
yeniden üretilmemiş veri.json, içerikle uyuşmayan ?v= numarası.
uret.py işe başlarken veri() bölümünü, gönderim kancası hepsini çalıştırır."""
import json, subprocess, sys
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
KAYNAK = {
    'sabis': 'SAÜ SABİS mekân listesi', 'osm': 'OpenStreetMap', 'plan': 'SAÜ 2018 yerleşim planı',
    'gmaps': 'Google Maps ekranına bakılarak elle girildi', 'uydu': 'uydu görüntüsü',
    'foto': 'SAÜ tanıtım galerisi ya da Wikimedia Commons fotoğrafı', 'sanal': 'SAÜ 3D Sanal Kampüs modeline bakıldı (2018)',
    'rapor': 'kütüphane 2025 faaliyet raporu', 'yerinde': 'kampüste gözle görüldü', 'tahmin': 'doğrulanmadı',
}

def kaynak_hatasi(s):
    p = s.split(',') if isinstance(s, str) and s else []
    if not p: return 'kaynak yok'
    if t := [q for q in p if q not in KAYNAK]: return f'bilinmeyen kaynak {t}, seçenekler: {", ".join(KAYNAK)}'

def yer_satirlari(kok=KOK):
    for no, s in enumerate((kok / 'araclar/yerler.txt').read_text(encoding='utf-8').splitlines(), 1):
        if s and s[0] != '#': yield no, s.split('|')

def yayindaki(kok=KOK):
    """Son üretilen ve canlıdaki veri.json içindeki kısa adlar."""
    metin = [(kok / 'veri.json').read_text(encoding='utf-8')] if (kok / 'veri.json').exists() else []
    g = subprocess.run(['git', '-C', str(KOK), 'show', 'origin/main:veri.json'], capture_output=True, text=True)
    if g.returncode == 0: metin.append(g.stdout)
    return {y['k'] for m in metin for y in json.loads(m)['yerler']}

def veri(kok=KOK):
    h, adlar = [], []
    for no, s in yer_satirlari(kok):
        if len(s) != 8: h.append(f'yerler.txt:{no} 8 sütun olmalı, {len(s)} var'); continue
        adlar.append(s[0])
        if q := kaynak_hatasi(s[7]): h.append(f'yerler.txt:{no} {s[0]}: {q}')
        if s[6] and 'plan' not in s[7].split(','): h.append(f'yerler.txt:{no} {s[0]}: "eski" işaretli ama kaynağı plan değil')
    h += [f'yerler.txt: {a} iki kez yazılmış' for a in sorted({a for a in adlar if adlar.count(a) > 1})]
    for c in json.loads((kok / 'araclar/ek.json').read_text(encoding='utf-8'))['cephe']:
        q = kaynak_hatasi(c[5]) if len(c) == 6 else 'altı alan olmalı: x, y, renk, cam, kat, kaynak'
        if q: h.append(f'ek.json cephe {c[:2]}: {q}')
    silinen = {}
    for no, s in enumerate((kok / 'araclar/silinen.txt').read_text(encoding='utf-8').splitlines(), 1):
        if not s or s[0] == '#': continue
        p = s.split('|')
        if len(p) != 3 or not all(q.strip() for q in p): h.append(f'silinen.txt:{no} biçim: kısa-ad|tarih|neden')
        else: silinen[p[0]] = p[2]
    h += [f'{a} yayındaydı, listeden düşmüş. Bilerek sildiysen nedenini araclar/silinen.txt içine yaz' for a in sorted(yayindaki(kok) - set(adlar) - set(silinen))]
    return h

def uretim(kok=KOK):
    """veri.json, yerler.txt ile aynı mı?"""
    a = {s[0]: (s[2], s[3], s[4], s[5], bool(s[6])) for _, s in yer_satirlari(kok) if len(s) == 8}
    b = {y['k']: (y['t'], y['ad'], y['ac'], y['ara'], y['eski']) for y in json.loads((kok / 'veri.json').read_text(encoding='utf-8'))['yerler']}
    f = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
    return [f'veri.json eski, uret.py çalıştırılmamış. Farklı yerler: {", ".join(f[:8])}'] if f else []

if __name__ == '__main__':
    import surum
    h = veri() + uretim() + surum.denetle()
    print('\n'.join('HATA ' + q for q in h) or 'veri denetimi geçti'); sys.exit(bool(h))
