"""Maketten site verisi üretir: kampus.bin.gz + veri.json.  Kullanım: python araclar/uret.py <maket klasörü>"""
import gzip, json, math, sys, numpy as np, shapely as sh
from pathlib import Path
from shapely.geometry import Point, MultiPoint, Polygon, LineString
from shapely.ops import voronoi_diagram, nearest_points
kok = Path(__file__).parent.parent; maket = Path(sys.argv[1]).resolve(); sys.path.insert(0, str(maket))
import model as m
SY = m.SERIT / 2                                        # maketin ortasını sıfıra al
def ucgen(q): o = q.to_mesh(); return np.asarray(o.vert_properties)[:, :3].astype(float), np.asarray(o.tri_verts)
def sik(v, f): u, i = np.unique(f, return_inverse=True); return v[u], i.reshape(-1, 3)
def normal(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
# --- yerler
yerler = []
for s in (kok / 'araclar/yerler.txt').read_text().splitlines():
    if not s or s[0] == '#': continue
    k, p, tur, ad, ac, ara, eski = s.split('|'); px = tuple(map(float, p.split())); x, y = m.uydu(px)
    yerler.append(dict(k=k, x=x, y=y, lat=round(40.75 - px[1] / 1535 * .0155, 6), lon=round(30.3215 + px[0] / 1500 * .02, 6), t=tur, ad=ad, ac=ac, ara=ara, eski=bool(eski)))
assert len({y['k'] for y in yerler}) == len(yerler)
# --- binalar: yer adı düşen bina o yere bağlanır, birden çok adı olan bina noktalara göre bölünür
izler = [q.project() for q in m.govde]; sekil = [sh.union_all([Polygon(c).buffer(0) for c in q.to_polygons()]) for q in izler]
bag = {}
for n, y in enumerate(yerler):
    if y['t'] == 'spor' and y['k'] != 'spor-salonu' or y['k'] == 'durak': continue
    p = Point(y['x'], y['y']); d = [g.distance(p) for g in sekil]; i = int(np.argmin(d))
    if d[i] < (.6 if y['k'].startswith('kantin') or y['k'] == 'mediko' else 1.5): bag.setdefault(i, []).append(n)
for p in ((272, 592), (310, 583), (282, 640), (319, 631)):                 # SARGEM dört blok
    i = int(np.argmin([g.distance(Point(*m.uydu(p))) for g in sekil])); bag[i] = [next(n for n, y in enumerate(yerler) if y['k'] == 'sargem')]
cami = [i for i, g in enumerate(sekil) if g.distance(Point(*m.uydu((938, 576)))) < .5]
V, F, U, B, no = [], [], [], [], 0
def ekle(q, yer, pencere=True):
    global no
    v, f = ucgen(q); n = normal(v, f); a = f[(n[:, 2] > -.5)]; v, f = sik(v, a); ust = v[:, 2].max()
    alt = float(min(m.zemin(v[:, 0], v[:, 1]))) - .6; v[:, 2] = np.maximum(v[:, 2], alt)      # zemin altını kırp
    V.append(v); F.append(f + no); no += len(v); U.append(np.full(len(v), ust if pencere else 0)); B.append(np.full(len(v), yer + 1))
for i, q in enumerate(m.govde):
    ns = bag.get(i, [])
    if len(ns) < 2: ekle(q, ns[0] if ns else (next(n for n, y in enumerate(yerler) if y['k'] == 'cami') if i in cami else -1), i not in cami); continue
    pts = [Point(yerler[n]['x'], yerler[n]['y']) for n in ns]
    for h in voronoi_diagram(MultiPoint(pts), envelope=sekil[i].buffer(20)).geoms:
        n = ns[int(np.argmin([h.distance(p) for p in pts]))]; c = q ^ m.prizma(h, 0, 90)
        if c.num_tri(): ekle(c, n)
bv, bf, bu, bb = np.vstack(V), np.vstack(F), np.concatenate(U), np.concatenate(B)
for n, y in enumerate(yerler):
    a = bv[bb == n + 1]; y['z'] = float(max(m.zemin(y['x'], y['y']), *(a[:, 2] if len(a) else [0]))); y['bina'] = bool(len(a))
# --- zemin: sınıflara göre ayrılmış üçgenler
v, f = ucgen(m.parca['yer'].simplify(.035)); n = normal(v, f); f, n = f[n[:, 2] > -.5], n[n[:, 2] > -.5]; c = v[f].mean(1); yuz = n[:, 2] > .3
sinif = np.zeros(len(f), int)
for j, g in ((1, m.yol), (1, m.kosu), (2, m.patika), (3, m.sahalar), (4, m.su)): sinif[yuz & sh.contains_xy(g, c[:, 0], c[:, 1])] = j
kosu = yuz & sh.contains_xy(m.kosu, c[:, 0], c[:, 1]); sinif[kosu] = 5
kenar = (n[:, 2] < .05) & ((abs(abs(c[:, 0]) - m.W / 2) < .01) | (abs(c[:, 1] + m.D / 2) < .01) | (abs(c[:, 1] - m.D / 2) < .01) | (c[:, 1] < -m.D / 2)); sinif[kenar | (c[:, 1] < -m.D / 2 - .01)] = 6
o = np.argsort(sinif, kind='stable'); f = f[o]; grup = np.bincount(sinif, minlength=7).tolist(); zv, zf = sik(v, f)
yv, yf = ucgen(m.parca['yazi']); n = normal(yv, yf); yv, yf = sik(yv, yf[n[:, 2] > -.5])
# --- yol lambaları
L = []
for e in m.veri:
    hw = e.get('tags', {}).get('highway')
    if e['type'] != 'way' or hw not in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'pedestrian'): continue
    l = LineString([m.xy(p['lat'], p['lon']) for p in e['geometry']])
    for d in np.arange(3, l.length, 7):
        p = l.interpolate(d)
        if m.harita.buffer(-1).contains(p) and all((p.x - a) ** 2 + (p.y - b) ** 2 > 20 for a, b, _ in L): L.append((p.x, p.y, m.zemin(p.x, p.y)))
A = np.array(m.agac_p)
# --- yaz
parca, veri = [], {}
def koy(ad, a, tip):
    a = np.ascontiguousarray(a, dtype=tip); off = sum(len(p) for p in parca); parca.append(a.tobytes() + b'\0' * (-a.nbytes % 4)); veri[ad] = [tip[1:], off, a.size]
def konum(v): return np.round((v + [110, 110 + SY, 0]) * 250)
koy('zv', konum(zv), '<u2'); koy('zf', zf, '<u4'); koy('bv', konum(bv), '<u2'); koy('bf', bf, '<u4'); koy('bu', np.round(bu * 250), '<u2'); koy('bb', bb, '<u1')
koy('yv', konum(yv), '<u2'); koy('yf', yf, '<u4'); koy('ag', np.c_[konum(A[:, :3]), A[:, 3] * 1000, (A[:, 4] % 6.28) * 1000], '<u2'); koy('la', konum(np.array(L)), '<u2')
ham = b''.join(parca); (kok / 'kampus.bin').write_bytes(ham); (kok / 'kampus.bin.gz').write_bytes(gzip.compress(ham, 9, mtime=0))
for y in yerler: y['x'], y['y'], y['z'] = round(y['x'], 2), round(y['y'] + SY, 2), round(y['z'], 2)
json.dump(dict(bolum=veri, grup=grup, yerler=yerler, merkez=m.MERKEZ, olcek=m.OLCEK, kx=m.KX, ky=m.KY, sy=SY, en=m.W, boy=m.D), open(kok / 'veri.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'zemin {len(zf)} üçgen {grup}, bina {len(bf)}, ağaç {len(A)}, lamba {len(L)}, yer {len(yerler)}; ham {len(ham)//1024} KB, gz {(kok/"kampus.bin.gz").stat().st_size//1024} KB')
print('binasız yer:', [y['k'] for y in yerler if not y['bina']])
