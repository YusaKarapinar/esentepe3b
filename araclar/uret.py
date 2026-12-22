# /// script
# requires-python = "==3.12.*"
# dependencies = ["numpy", "scipy", "shapely", "trimesh", "manifold3d", "mapbox-earcut", "fonttools", "pillow"]
# ///
"""Site verisini üretir: kampus.bin(.gz), veri.json, zemin.webp, cevre.webp, yakin/*.webp
Kullanım: uv run araclar/uret.py <maket klasörü>        (paket sürümleri uret.py.lock içinde)
Uydu görüntüsü yalnız ölçüm içindir (çatı rengi, zemin türü, ağaç yeri); siteye konmaz."""
import gzip, json, math, multiprocessing, sys, numpy as np, shapely as sh, denetle
from pathlib import Path
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter, distance_transform_edt
from scipy.spatial import cKDTree
from shapely.geometry import Point, MultiPoint, Polygon, LineString, box
from shapely.ops import voronoi_diagram, unary_union, polygonize
from manifold3d import Manifold as M
if h := denetle.veri(): sys.exit('Üretim durdu:\n' + '\n'.join(h))
kok = Path(__file__).resolve().parent.parent; maket = Path(sys.argv[1]).resolve(); sys.path.insert(0, str(maket))
import model as m
topla = m.topla
SY = m.SERIT / 2; W, D = m.W, m.D; harita = m.harita; BINA = 1.25; KAT = 3.6 * BINA / m.OLCEK
rng = np.random.default_rng(54); ek = json.load(open(kok / 'araclar/ek.json')); ek0 = m.ek; U = m.uydu
uydu = np.asarray(Image.open(maket / 'site-kaynak/uydu.jpg').convert('RGB')).astype(float)
def cok(p): return Polygon([U(q) for q in p]).buffer(0)
GEN = 200                                                    # çevre arazinin yarı genişliği (mm)
uydu2 = np.asarray(Image.open(maket / 'site-kaynak/genis.jpg').convert('RGB')).astype(float)
def pikselde(x, y, a):                                       # mm -> görüntü pikseli (satır, sütun)
    la, lo = m.MERKEZ[0] + np.asarray(y, float) * m.OLCEK / m.KY, m.MERKEZ[1] + np.asarray(x, float) * m.OLCEK / m.KX
    return ((40.75 - la) / .0155 * 1535, (lo - 30.3215) / .02 * 1500) if a.shape[0] == 1535 else ((40.756 - la) / .028 * a.shape[0], (lo - 30.315) / .033 * a.shape[1])
def ornek(a, x, y): return map_coordinates(a, pikselde(x, y, a), order=1, mode='nearest')
gz_ = np.arange(-GEN - 4, GEN + 5.); la_, lo_ = np.meshgrid(m.MERKEZ[0] + gz_ * m.OLCEK / m.KY, m.MERKEZ[1] + gz_ * m.OLCEK / m.KX, indexing='ij'); q = m.z
ZG = map_coordinates(q['z'], [(q['lat'][0] - la_) / (q['lat'][0] - q['lat'][1]), (lo_ - q['lon'][0]) / (q['lon'][1] - q['lon'][0])], order=3, mode='nearest')
ZG = m.TABAN + (gaussian_filter(ZG, 25 / m.OLCEK, mode='nearest') - m.H.min()) / m.OLCEK
def zemin(x, y):
    r = map_coordinates(ZG, [np.atleast_1d(y) + GEN + 4, np.atleast_1d(x) + GEN + 4], order=1, mode='nearest'); return r if np.ndim(x) else float(r[0])
genis = Point(0, 0).buffer(150)
renk0 = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def ucgen(q): o = q.to_mesh(); return np.asarray(o.vert_properties)[:, :3].astype(float), np.asarray(o.tri_verts)
def sik(v, f): u, i = np.unique(f, return_inverse=True); return v[u], i.reshape(-1, 3)
def normal(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

# ---------- yerler ----------
yerler = []
for s in (kok / 'araclar/yerler.txt').read_text().splitlines():
    if not s or s[0] == '#': continue
    k, p, tur, ad, ac, ara, eski, _ = s.split('|'); px = tuple(map(float, p.split())); x, y = U(px)
    yerler.append(dict(k=k, x=x, y=y, lat=round(40.75 - px[1] / 1535 * .0155, 6), lon=round(30.3215 + px[0] / 1500 * .02, 6), t=tur, ad=ad, ac=ac, ara=ara, eski=bool(eski)))
assert len({y['k'] for y in yerler}) == len(yerler)

# ---------- binalar ----------
ham = [(m.alan(e), e['tags']) for e in m.veri if e['type'] != 'node' and 'building' in e.get('tags', {}) and e['tags']['building'] != 'construction']
ham += [(cok(b['p']), {**b, 'building': b.get('building', 'ek')}) for b in ek0['bina'] + ek['bina']]
# farklı yükseklikte bölümleri olan binalar
for b in ek['bol']:
    i = next(i for i, (g, t) in enumerate(ham) if g.distance(Point(U(b['n']))) < .4); g, t = ham.pop(i)
    for p in b['p']: q = cok(p); ham += [(x, t) for x in m.polys(g.intersection(q))]; g = g.difference(q)
    ham += [(x, t) for x in m.polys(g)]
egik = [Point(U(p)) for p in ek['cati']]; B = []
for g, t in ham:
    tam = g.area; g = g.intersection(genis)
    if g.area < .55 or g.area < .5 * tam or ('building:levels' not in t and t['building'] != 'ek' and any(g.distance(Point(U(p))) < .3 for p in ek['sil'])): continue
    cep = next((c for c in ek['cephe'] if g.buffer(.12).contains(Point(U(c[:2])))), None)      # fotoğraftan okunan cephe ve kat
    if cep and cep[4]: t = {**t, 'm': cep[4] * 3.6 + 1}
    g = sh.simplify(g, .03); g = g if t['building'] == 'mosque' else max(m.polys(g), key=lambda p: p.area); ic = g.buffer(-.25); ic = ic if ic.area > .3 else g
    a, b, c, d = ic.bounds; X, Y = np.meshgrid(np.arange(a, c, .15), np.arange(b, d, .15)); o = sh.contains_xy(ic, X, Y)
    r = np.array([np.median(ornek(uydu[..., i], X[o], Y[o])) for i in range(3)]) if o.sum() else np.array([190, 185, 175])
    L = r.mean(); r = L + (r - L) * (1.3 if np.ptp(r) / r.max() > .24 else .55); r = np.clip(r * (.72 * 255 * (L / 255) ** .55 / L), 40, 238)      # gölgeyi aç, rengi koru
    q = np.vstack([np.asarray(p.exterior.coords) for p in m.polys(g)]); zz = zemin(q[:, 0], q[:, 1])
    ust = max(zz.mean() + max(.55, m.metre(t, g) * BINA / m.OLCEK), zz.max() + .45); alt = zz.min() - .4
    R = g.minimum_rotated_rectangle; k = np.asarray(R.exterior.coords); e1, e2 = k[1] - k[0], k[2] - k[1]
    if np.hypot(*e1) < np.hypot(*e2): k = np.roll(k[:-1], -1, 0); e1, e2 = e2, -e1
    en = np.hypot(*e2); pz = lambda g, a, b: m.prizma(g, a, b)
    if (any(g.buffer(.25).contains(p) for p in egik) or t.get('cati') == 1) and t['building'] != 'mosque':
        y = min(en * .3, 1.0); a, b = k[0] + e2 / 2, k[1] + e2 / 2; pay = e1 / np.hypot(*e1) * en * .12
        q = [(*p, ust - .3) for p in k[:4]] + [(*p, ust) for p in k[:4]] + [(*(a + pay), ust + y), (*(b - pay), ust + y)]
        s = m.prizma(g, alt, ust) + (M.hull_points(np.array(q, 'f4')) ^ m.prizma(g, alt, ust + 9))
    else:
        s = m.prizma(g, alt, ust); i = g.buffer(-.22, join_style=2)
        if t['building'] != 'mosque' and i.area > .8: s = s - m.prizma(i, ust - .16, ust + 1)
    dv = (cep[2], cep[3]) if cep else ('e9dfc6', 5) if t['building'] == 'mosque' else ('f6f2e8', 0)
    B.append(dict(dv=dv, g=g, s=s, r=r, ust=ust, pen=t['building'] != 'tribun', cami=t['building'] == 'mosque'))
def kubbe(x, y, r, z0, renk, basik=.9, boyun=0): return dict(g=Point(x, y).buffer(r), s=M.cylinder(max(boyun, .05) + .3, r, r, 40).translate((x, y, z0 - .3)) + M.sphere(r, 40).scale((1, 1, basik)).translate((x, y, z0 + boyun)), r=np.array(renk, float), ust=z0, pen=False, cami=False)
cx, cy = U((938, 576)); cz = zemin(cx, cy); hr = cok([(919, 577), (951, 562), (960, 580), (928, 597)]); gri = [196, 203, 206]
B.append(dict(dv=('e9dfc6', 5), g=hr, s=m.prizma(hr, cz - .5, cz + 2.3), r=np.array(gri, float), ust=cz + 2.3, pen=True, cami=True)); B.append({**kubbe(cx, cy, 1.75, cz + 2.3, gri, .95, .45), 'cami': True})
cami = next(b for b in B if b['cami']); l = max(m.polys(cami['g']), key=lambda p: p.area).exterior      # revak kubbeleri: dış duvarın 0,42 mm içinde
rk = cami['g'].buffer(-.3); koyulan = []
for d in np.arange(0, l.length, .95):
    p, q = l.interpolate(d), l.interpolate(d + .05); v_ = np.array([q.x - p.x, q.y - p.y]); v_ /= np.hypot(*v_) + 1e-9
    for s in (1, -1):
        c = Point(p.x - v_[1] * .46 * s, p.y + v_[0] * .46 * s)
        if rk.contains(c) and hr.distance(c) > .4 and all(c.distance(o) > .8 for o in koyulan): koyulan.append(c); B.append({**kubbe(c.x, c.y, .34, cami['ust'], gri, .8), 'cami': True})
for p in ek['minare']:
    x, y = U(p); z0 = zemin(x, y); s = M.cylinder(5.4, .2, .17, 14).translate((x, y, z0 - .3)) + M.cylinder(1.9, .19, .015, 14).translate((x, y, z0 + 5.1)) + M.cylinder(.5, .3, .26, 14).translate((x, y, z0 - .1))
    for h_ in (2.6, 4.0): s = s + M.cylinder(.2, .19, .31, 14).translate((x, y, z0 + h_))
    B.append(dict(dv=('ece9e2', 4), g=Point(x, y).buffer(.3), s=s, r=np.array(gri, float), ust=z0 + 7, pen=True, cami=True))
for px, py, r, renk, bas in ek['kubbe']:
    x, y = U((px, py)); r = r * .1658; alt = max([b['ust'] for b in B if b['g'].contains(Point(x, y))] or [zemin(x, y)]); yer = alt == zemin(x, y)
    B.append(kubbe(x, y, r, alt, [int(renk[i:i + 2], 16) for i in (0, 2, 4)], bas, 1.6 if yer else .1))
# ana giriş kapısı: yola dik üç kule ve üstünde kiriş
kp = Point(U(ek['kapi'])); yl = min((LineString([m.xy(p['lat'], p['lon']) for p in e['geometry']]) for e in m.veri if e.get('tags', {}).get('highway') in ('trunk', 'primary', 'secondary', 'tertiary')), key=lambda l: l.distance(kp))
t_ = yl.project(kp); a, b = yl.interpolate(t_ - .5), yl.interpolate(t_ + .5); yon = math.degrees(math.atan2(b.y - a.y, b.x - a.x)); kg = zemin(kp.x, kp.y)
kut = lambda w, d, z0, z1, kay: M.cube((w, d, z1 - z0)).translate((-w / 2, kay - d / 2, z0)).rotate((0, 0, yon)).translate((kp.x, kp.y, kg))
B.append(dict(g=kp.buffer(.4), s=topla([kut(.7, .75, -.6, 2.3, q) for q in (-2.6, 0, 2.6)] + [kut(.45, 5.4, 1.35, 1.8, 0)]), r=np.array([214, 204, 186], float), ust=kg + 2.3, pen=False, cami=False))
izler = unary_union([b['g'] for b in B])
KUC = ('atm', 'ptt', 'coffy', 'lumo', 'ala-cafe', 'ford-otosan', 'merkez-kantin', 'bilgisayar-lab'); kucuk = {}; bag = {}; sekil = [b['g'] for b in B]
for n, y in enumerate(yerler):
    if y['t'] == 'spor' and y['k'] != 'spor-salonu' or y['t'] == 'ulasim' or y['k'] in ('helikopter', 'manzara', 'otopark-insan', 'trugo', 'ahsap-kafe', 'personel-lokali', 'gotik-cafe'): continue
    p = Point(y['x'], y['y']); d = [g.distance(p) for g in sekil]; i = int(np.argmin(d))
    if d[i] < (.6 if y['k'].startswith('kantin') else 1.5): (kucuk if y['k'] in KUC or y['k'].startswith('kantin') else bag).setdefault(i, []).append(n)
no_ = {y['k']: n for n, y in enumerate(yerler)}
V, F, UU, BB, RR, DD, AC, no = [], [], [], [], [], [], [], 0
def ekle(q, b, yer):
    global no
    v, f = ucgen(q); n = normal(v, f); ok = n[:, 2] > -.5; v, f = sik(v, f[ok]); n = n[ok]
    # duvar yönü: pencere ızgarası bununla hizalanır
    AC.append(np.round(np.arctan2(n[:, 1], n[:, 0]) % (2 * math.pi) * 10000)); V.append(v); F.append(f + no); no += len(v); UU.append(np.full(len(v), b['ust'] if b['pen'] else 0)); BB.append(np.full(len(v), yer + 1)); RR.append(np.tile(np.round(b['r']), (len(v), 1))); c, st = b.get('dv', ('f6f2e8', 0)); DD.append(np.tile([int(c[i:i + 2], 16) for i in (0, 2, 4)] + [st], (len(v), 1)))
for i, b in enumerate(B):
    ns = [no_['cami']] if b['cami'] else bag.get(i, [])
    if len(ns) < 2: ekle(b['s'], b, ns[0] if ns else -1); continue
    pts = [Point(yerler[n]['x'], yerler[n]['y']) for n in ns]
    for h in voronoi_diagram(MultiPoint(pts), envelope=b['g'].buffer(20)).geoms:
        c = b['s'] ^ m.prizma(h, 0, 90)
        if c.num_tri(): ekle(c, b, ns[int(np.argmin([h.distance(p) for p in pts]))])
for i, ns in kucuk.items():
    for n in ns: yerler[n]['ev'] = B[i]['ust']
bv, bf, bu, bb, br = np.vstack(V), np.vstack(F), np.concatenate(UU), np.concatenate(BB), np.vstack(RR)
for n, y in enumerate(yerler):
    a = bv[bb == n + 1]; y['z'] = float(max(zemin(y['x'], y['y']), y.pop('ev', 0), *(a[:, 2] if len(a) else [0]))); y['bina'] = bool(len(a))

# ---------- zemin resmi ----------
EN = dict(trunk=9, primary=8, secondary=7.5, tertiary=7.5, residential=6.5, unclassified=6, living_street=6, service=5, pedestrian=5, track=3, footway=2.6, steps=2.6, path=2)
yollar, yaya, otopark, saha, ortay = [], [], [], [], []
for e in m.veri:
    t = e.get('tags', {}); hw = t.get('highway')
    if e['type'] == 'node': continue
    if hw in EN:
        l = LineString([m.xy(p['lat'], p['lon']) for p in e['geometry']]); s = l.buffer(EN[hw] / 2 / m.OLCEK)
        if t.get('area') == 'yes' or (hw == 'pedestrian' and l.is_ring and l.length < 60 and t.get('area') != 'no' and False): s = Polygon(l.coords).buffer(0)
        (yaya if hw in ('pedestrian', 'footway', 'steps', 'path', 'track') else yollar).append((s, l, hw))
        if hw in ('tertiary', 'secondary', 'primary'): ortay.append(l)
    elif t.get('amenity') == 'parking': otopark.append(m.alan(e))
    elif t.get('leisure') == 'pitch': saha.append(m.alan(e))
otopark += [cok(p) for p in ek0['otopark'] + ek['otopark']]; yolg = unary_union([g for g, _, _ in yollar]); stad = m.pist[0]; hx, hy = U((909, 826)); h = Point(hx, hy)
def dik(g): k = np.asarray(g.minimum_rotated_rectangle.exterior.coords)[:4]; return np.roll(k, -1, 0) if np.hypot(*(k[1] - k[0])) < np.hypot(*(k[2] - k[1])) else k     # k0-k1 uzun kenar
gol = unary_union([p for e in m.veri if e.get('tags', {}).get('name') == 'Sapanca Gölü' for p in polygonize(unary_union([LineString([m.xy(q['lat'], q['lon']) for q in w['geometry']]) for w in e['members'] if w['role'] == 'outer']))]).buffer(0)
k = dik(stad); u = (k[1] - k[0]) / np.hypot(*(k[1] - k[0])); c = k.mean(0); L_, H_ = np.hypot(*(k[1] - k[0])), np.hypot(*(k[3] - k[0]))
def kap(b): return LineString([stc - u * (L_ - H_) / 2, stc + u * (L_ - H_) / 2]).buffer(H_ / 2 - b)      # stadyum kapsülü
stc = c
serit = []                                                   # otopark çizgileri, yalnız yakın karolarda
def zemin_resmi(gw, gh, PX, SS, kaynak, yakin=False):      # yakin: aynı resmin keskin kenarlı, ayrıntılı hâli
    oy = PX / 14 if yakin else 1; kes = 13 if yakin else 5; kenar = 0
    W, D = int(2 * gw), int(2 * gh); GN, YK = W * PX, D * PX
    gX, gY = np.meshgrid((np.arange(GN // 2) + .5) * 2 / PX - W / 2, D / 2 - (np.arange(YK // 2) + .5) * 2 / PX)
    R_, G_, B_ = [ornek(gaussian_filter(kaynak[..., i], 1.3), gX, gY) for i in range(3)]; 
    bmask = np.asarray((lambda i, d: [d.polygon([((x + W / 2) * PX / 2, (D / 2 - y) * PX / 2) for x, y in p.buffer(.3).exterior.coords], fill=1) for p in m.polys(izler)] and i)(*(lambda i: (i, ImageDraw.Draw(i)))(Image.new('L', (GN // 2, YK // 2))))).astype(bool)
    dolu = distance_transform_edt(bmask, return_distances=False, return_indices=True); R_, G_, B_ = [q[tuple(dolu)] for q in (R_, G_, B_)]      # bina altını komşu zeminle doldur
    if yakin:                                               # toprak ve çim sınırı düz bulanıklık yerine girintili olsun
        kz = np.random.default_rng(9); kenar = sum(k * (lambda q: q / q.std())(gaussian_filter(kz.normal(size=gX.shape).astype('f4'), s)) for s, k in ((1.5, .05), (5, .08), (14, .09)))
    Lm = .3 * R_ + .59 * G_ + .11 * B_; mx = np.maximum(np.maximum(R_, G_), B_); dy = (mx - np.minimum(np.minimum(R_, G_), B_)) / (mx + 1)
    yum = lambda a, s=2.2: np.clip((gaussian_filter(a.astype(float), s * oy) - .5 + kenar) * kes + .5, 0, 1)[..., None]
    renk = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
    yesil = np.clip((G_ - R_) / 26, 0, 1)[..., None]; ton = gaussian_filter(Lm, 5 * oy)[..., None]
    z = renk('9c9c68') * (1 - yesil) + renk('76934f') * yesil; z = z * np.clip(.8 + ton / 480, .8, 1.1)
    toprak = (R_ > G_ * 1.03) & (dy > .17) & (Lm > 88); k = yum(toprak); z = z * (1 - k) + (renk('ab9068') * np.clip(.75 + ton / 480, .8, 1.12)) * k
    beton = (dy < .19) & (Lm > 112); k = yum(beton); z = z * (1 - k) + renk('c3beb0') * k
    tugla = (R_ > G_ * 1.24) & (R_ > B_ * 1.2) & (Lm > 95) & (gX > U((690, 0))[0]) & (gX < U((985, 0))[0]) & (gY < U((0, 690))[1]) & (gY > U((0, 860))[1]); k = yum(tugla, 1.6); z = z * (1 - k) + renk('c4806a') * k
    resim = Image.fromarray(np.uint8(np.clip(z, 0, 255))).resize((GN * SS, YK * SS), Image.BICUBIC); cz_ = ImageDraw.Draw(resim)
    nk = lambda c: [((x + W / 2) * PX * SS, (D / 2 - y) * PX * SS) for x, y in np.asarray(c)[:, :2]]
    def boya(g, r):
        for p in m.polys(g) if g.geom_type != 'Polygon' else [g]:
            if p.interiors:
                a = Image.new('L', resim.size); q = ImageDraw.Draw(a); q.polygon(nk(p.exterior.coords), fill=255); [q.polygon(nk(i.coords), fill=0) for i in p.interiors]; resim.paste('#' + r, mask=a)
            elif not p.is_empty: cz_.polygon(nk(p.exterior.coords), fill='#' + r)
    def cizgi(l, r, w): cz_.line(nk(l.coords), fill='#' + r, width=max(1, round(w * PX * SS)), joint='curve')
    for p in ek['beton']: boya(cok(p), 'c3beb0')
    boya(gol.intersection(box(-GEN, -GEN, GEN, GEN)), '4f7f9c')
    for p in otopark: boya(p.buffer(.06), 'd9d5c9'); boya(p, 'a5a49e')
    for g, l, hw in yaya:
        if hw != 'track' and hw != 'path': boya(g.buffer(.05), 'e6ddca')
        boya(g, {'pedestrian': 'c98b74', 'track': 'c0a67e', 'path': 'c0a67e'}.get(hw, 'd6c7ab'))
    for p in ek['meydan']: boya(cok(p), 'c4806a')
    for y in ek['yol']: g = LineString([U(p) for p in y['p']]).buffer(y['en'] / 2 / m.OLCEK); boya(g.buffer(.07), 'd8d4c8'); boya(g, y['renk'])
    boya(yolg.buffer(.09), 'd8d4c8'); boya(yolg, '7d8083')
    for l in ortay:
        for d in np.arange(.3, l.length - .3, 1.3): cizgi(LineString([l.interpolate(d), l.interpolate(d + .55)]), 'eeece4', .055)
    # süs havuzu
    boya(h.buffer(3.0), 'c4806a'); boya(h.buffer(2.35), 'dccfb9'); boya(h.buffer(1.45), 'efe9dc'); boya(h.buffer(1.25), '5da3c4')
    for e in m.veri:
        t = e.get('tags', {})
        if (t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool') and t.get('name') != 'Sapanca Gölü' and e['type'] == 'way':
            g = m.alan(e)
            if g.distance(h) > 3: boya(g.buffer(.12), 'efe9dc'); boya(g, '5da3c4')
    # kortlar ve sahalar: zemin rengi uydudan
    def cizgili(k, renk_, cz='f3f3ec', yuv=.12, w=.07):
        f = lambda a, b: (k[0] + (k[1] - k[0]) * a + (k[3] - k[0]) * b); boya(Polygon(k), renk_); u, v = np.hypot(*(k[1] - k[0])), np.hypot(*(k[3] - k[0])); p, q = .35 / u, .35 / v
        cizgi(LineString([f(p, q), f(1 - p, q), f(1 - p, 1 - q), f(p, 1 - q), f(p, q)]), cz, w); cizgi(LineString([f(.5, q), f(.5, 1 - q)]), cz, w); c = Point(f(.5, .5)); cizgi(LineString(c.buffer(v * yuv).exterior.coords), cz, w); return f
    def kort(g, tip):
        k = dik(g); f = lambda a, b: k[0] + (k[1] - k[0]) * a + (k[3] - k[0]) * b; dq = lambda a, b, c, d: [f(a, b), f(c, b), f(c, d), f(a, d), f(a, b)]
        boya(Polygon(k).buffer(.12), 'a4544f' if tip != 'kirmizi' else 'b9402c'); ls = lambda *p: cizgi(LineString(p), 'f3f3ec', .055)
        if tip == 'tenis': boya(Polygon(dq(.17, .2, .83, .8)), '5c9a72'); ls(*dq(.17, .2, .83, .8)); ls(*dq(.32, .28, .68, .72)); ls(f(.32, .5), f(.68, .5)); ls(f(.5, .16), f(.5, .84))
        else:
            if tip == 'basket': boya(Polygon(dq(.05, .08, .95, .92)), '6b9f76')
            ls(*dq(.05, .08, .95, .92)); ls(f(.5, .08), f(.5, .92)); o = Point(f(.5, .5)); cizgi(LineString(o.buffer(.26).exterior.coords), 'f3f3ec', .055)
            for a, b in ((.05, .24), (.76, .95)): ls(*dq(a, .36, b, .64))
    for g in saha + [cok(p) for p in ek['saha']]:
        if g.distance(stad) < .1: continue
        c = g.buffer(-.3).centroid; a, b = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(-1, 1, 7)); r = [np.median(ornek(uydu[..., i], c.x + a, c.y + b)) for i in range(3)]
        tip = next((t for x, y, t in ek['kort'] if g.buffer(.1).contains(Point(U((x, y))))), None)
        if tip: kort(g, tip)
        else: cizgili(dik(g), '46904a' if r[1] > r[0] else '5d9a62')
    # helikopter pisti: iki daire ve H
    k = np.array([U(p) for p in ((709, 642), (772, 672), (748, 714), (692, 684))]); a, b = k[1] - k[0], k[3] - k[0]; ua, ub = a / np.hypot(*a), b / np.hypot(*b)
    for s in (.27, .72):
        c = k[0] + a * s + b * .5 + (k[2] - k[1] - b) * s * .5; cizgi(LineString(Point(c).buffer(np.hypot(*b) * .36).exterior.coords), 'f2f0ea', .1); w = .55
        for q in (-1, 1): cizgi(LineString([c + ua * w * .6 * q - ub * w, c + ua * w * .6 * q + ub * w]), 'f2f0ea', .13)
        cizgi(LineString([c - ua * w * .6, c + ua * w * .6]), 'f2f0ea', .13)
    # stadyum: kapsül biçimli pist, çizgili saha
    c = stc
    boya(kap(-.9), 'cbc7bb'); boya(kap(0), 'bd5f48')
    for i in range(1, 6): cizgi(LineString(kap(i * .2).exterior.coords), 'e6b7a8', .03)
    boya(kap(1.2), '4b8747'); v_ = np.array([-u[1], u[0]]); sl, sw = (L_ - H_) / 2 + 2.5, H_ / 2 - 1.75; f = lambda a, b: c + u * a * sl + v_ * b * sw
    for i in range(10):
        if i % 2: boya(Polygon([f(-1 + i * .2, -1), f(-.8 + i * .2, -1), f(-.8 + i * .2, 1), f(-1 + i * .2, 1)]), '569450')
    hat = lambda *p: cizgi(LineString([f(*q) for q in p]), 'f6f6f0', .07)
    hat((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)); hat((0, -1), (0, 1)); cizgi(LineString(Point(f(0, 0)).buffer(1.35).exterior.coords), 'f6f6f0', .07)
    for s in (-1, 1): hat((s, -.6), (s * .7, -.6), (s * .7, .6), (s, .6)); hat((s, -.27), (s * .9, -.27), (s * .9, .27), (s, .27))
    if yakin:
        for l in serit: cizgi(l, 'ece9df', .03)
    resim = resim.resize((GN, YK), Image.LANCZOS)
    return resim, W, D, GN, YK

# ---------- ağaçlar ----------
g3 = [gaussian_filter(uydu[..., i], 1.6) for i in range(3)]; Lt = .3 * g3[0] + .59 * g3[1] + .11 * g3[2]
ortu = ((Lt < 84) & (g3[1] > g3[0] * 1.05) & (g3[1] > g3[2] * 1.06)).astype(float); ortu = gaussian_filter(ortu, .9)
yasak = unary_union([yolg.buffer(.12), izler.buffer(.3), kap(-.6), h.buffer(3)] + [g.buffer(.15) for g in saha + [cok(p) for p in ek['saha']]] + [p.buffer(-.1) for p in otopark] + [g for g, _, hw in yaya if hw == 'pedestrian'])
ARA = 1.28; pts = np.array([(-W / 2 + (i + j % 2 / 2) * ARA, -D / 2 + j * ARA * .866) for j in range(int(D / (ARA * .866)) + 1) for i in range(int(W / ARA) + 1)]) + rng.normal(0, .17, ((int(D / (ARA * .866)) + 1) * (int(W / ARA) + 1), 2))
ic = harita.buffer(-.7).difference(yasak); sh.prepare(ic); pts = pts[sh.contains_xy(ic, pts[:, 0], pts[:, 1])]; pts = pts[ornek(ortu, pts[:, 0], pts[:, 1]) > .5]
i, j = np.nonzero((ortu > .35) & (ortu == maximum_filter(ortu + 0, 7)))                        # tek duran küçük ağaçlar
tek = np.c_[((30.3215 + j / 1500 * .02) - m.MERKEZ[1]) * m.KX / m.OLCEK, ((40.75 - i / 1535 * .0155) - m.MERKEZ[0]) * m.KY / m.OLCEK]; tek = tek[sh.contains_xy(ic, tek[:, 0], tek[:, 1])]
sec = []; son = cKDTree(pts)
for p in tek:
    if son.query(p)[0] > .95 and all(np.hypot(*(p - q)) > .75 for q in sec[-400:]): sec.append(p)
A = np.vstack([np.c_[pts, rng.uniform(.62, .92, len(pts))], np.c_[np.array(sec), rng.uniform(.4, .56, len(sec))]]); lum = ornek(gaussian_filter(Lt, 3), A[:, 0], A[:, 1])
ton_ = np.clip((lum - 38) / 50, 0, 1); igne = (rng.uniform(0, 1, len(A)) < np.clip((.42 - ton_) * 2.4, 0, .85)) & (A[:, 2] > .6)
A = np.c_[A[:, :2], zemin(A[:, 0], A[:, 1]), A[:, 2] * 1000, ton_ * 1000, igne]; A = A[np.argsort(A[:, 5], kind='stable')]
# çevre: daha seyrek ve iri ağaçlar
g4 = [gaussian_filter(uydu2[..., i], 1.2) for i in range(3)]; L4 = .3 * g4[0] + .59 * g4[1] + .11 * g4[2]; or4 = gaussian_filter(((L4 < 84) & (g4[1] > g4[0] * 1.04)).astype(float), .8); AR2 = 1.95
P2 = np.array([(-150 + (i + j % 2 / 2) * AR2, -150 + j * AR2 * .866) for j in range(int(300 / (AR2 * .866)) + 1) for i in range(int(300 / AR2) + 1)]); P2 = P2 + rng.normal(0, .3, P2.shape)
dis = genis.buffer(-2).difference(harita.buffer(-.6)).difference(unary_union([yolg.buffer(.3), izler.buffer(.5)])); P2 = P2[sh.contains_xy(dis, P2[:, 0], P2[:, 1])]; P2 = P2[ornek(or4, P2[:, 0], P2[:, 1]) > .5]
t4 = np.clip((ornek(gaussian_filter(L4, 2), P2[:, 0], P2[:, 1]) - 38) / 50, 0, 1); A = np.vstack([A, np.c_[P2, zemin(P2[:, 0], P2[:, 1]), rng.uniform(1.0, 1.4, len(P2)) * 1000, t4 * 1000, rng.uniform(0, 1, len(P2)) < .2]]); A = A[np.argsort(A[:, 5], kind='stable')]
# otoparklardaki arabalar
arac = []
for g in otopark:
    if any(g.contains(Point(U(p))) for p in ek['arabasiz']): continue
    k = dik(g); uz, en_ = np.hypot(*(k[1] - k[0])), np.hypot(*(k[3] - k[0])); a, b = (k[1] - k[0]) / uz, (k[3] - k[0]) / en_; ser = g.difference(yolg.buffer(.05)).buffer(.06); sh.prepare(ser)
    sira = [.45] if en_ < 1.8 else [q for j in range(int(en_ / 2.35) + 1) for q in (j * 2.35 + .45, j * 2.35 + 1.9) if q < en_ - .3]
    for q in sira:
        for w_ in np.arange(.35, uz - .2, .41):
            p = k[0] + a * w_ + b * q; l = LineString([p + a * .205 - b * .33, p + a * .205 + b * .33])
            if ser.contains(l): serit.append(l)
            ko = np.array([p + a * .15 + b * .33, p - a * .15 + b * .33, p - a * .15 - b * .33, p + a * .15 - b * .33])
            if ser.contains(Polygon(ko)) and rng.uniform() < .62: arac.append((p[0], p[1], zemin(p[0], p[1]), (math.atan2(b[1], b[0]) + 2 * math.pi) % (2 * math.pi) * 1000, rng.integers(0, 12)))
# resimler: ağaç ve bina diplerini koyulaştır
def golge(W, D, GN, YK, PX):
    i = Image.new('L', (GN // 2, YK // 2)); q = ImageDraw.Draw(i); f = PX / 2; nk = lambda x, y: ((x + W / 2) * f, (D / 2 - y) * f)
    for x, y, _, s, *_ in A: X_, Y_ = nk(x, y); e = s / 1000 * f; q.ellipse([X_ - e, Y_ - e, X_ + e, Y_ + e], fill=190)
    for p in m.polys(izler): q.polygon([nk(*c) for c in p.buffer(.25).exterior.coords], fill=255)
    return Image.fromarray(np.uint8(gaussian_filter(np.asarray(i).astype(float), .42 * f))).resize((GN, YK), Image.BICUBIC)
def golgele(r, g):
    g = np.asarray(g)[..., None] / 255; return Image.fromarray(np.uint8(np.asarray(r) * (1 - g * np.array([.5, .42, .46]))))
W, D = m.W, m.D
KARO, KPX, PAY = 4, 32, 8                                    # yakın zemin: 4x4 karo, mm başına piksel, kenar payı (piksel)
def yakin_yap():
    r, *o = zemin_resmi(W / 2, D / 2, KPX, 2, uydu, True); g = golge(*map(int, o), KPX); a, b = r.width // KARO, r.height // KARO; (kok / 'yakin').mkdir(exist_ok=True)
    r, g = [Image.fromarray(np.pad(np.asarray(q), ((PAY, PAY), (PAY, PAY), (0, 0))[:np.asarray(q).ndim], 'edge')) for q in (r, g)]
    for j in range(KARO):                                    # j: güneyden kuzeye
        for i in range(KARO):
            kt = (i * a, (KARO - 1 - j) * b, (i + 1) * a + 2 * PAY, (KARO - j) * b + 2 * PAY); golgele(r.crop(kt), g.crop(kt)).save(kok / f'yakin/{j * KARO + i}.webp', quality=74, method=4)
def yap(i):                                                  # resimler birbirinden bağımsız, ayrı süreçte çizilir
    if i == 2: return yakin_yap()
    gw, gh, px, kay, ad, kal = [(W / 2, D / 2, 14, uydu, 'zemin', 82), (GEN, GEN, 4, uydu2, 'cevre', 78)][i]
    r, *o = zemin_resmi(gw, gh, px, 2, kay); golgele(r, golge(*map(int, o), px)).save(kok / (ad + '.webp'), quality=kal, method=4)
sur = [multiprocessing.get_context('fork').Process(target=yap, args=(i,)) for i in (0, 1, 2)]; [q.start() for q in sur]

# ---------- arazi ----------
gx = np.linspace(-GEN, GEN, 161); X, Y = np.meshgrid(gx, gx); n, w = X.shape
zv = np.c_[X.ravel(), Y.ravel(), zemin(X.ravel(), Y.ravel())]; i = np.arange(n * w).reshape(n, w); a, b, c_, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); zf = np.vstack([np.c_[a, b, c_], np.c_[a, c_, d]])
LL = []
for g, l, hw in yollar:
    for d in np.arange(2.5, l.length, 5.5):
        p = l.interpolate(d)
        if harita.buffer(6).contains(p) and all((p.x - a) ** 2 + (p.y - b) ** 2 > 14 for a, b, _ in LL): LL.append((p.x, p.y, zemin(p.x, p.y)))
# ---------- uzak arazi: göl ve dağlar ----------
q = np.load(maket / 'veri/uzak.npz'); HU, AU = 84, 288; rr = 132 * (2900 / 132) ** (np.arange(HU) / (HU - 1)); aa = np.arange(AU) / AU * 2 * math.pi; RR_, AA = np.meshgrid(rr, aa, indexing='ij'); ux, uy = (RR_ * np.cos(AA)).ravel(), (RR_ * np.sin(AA)).ravel()
la, lo = m.MERKEZ[0] + uy * m.OLCEK / m.KY, m.MERKEZ[1] + ux * m.OLCEK / m.KX; ko = [(q['lat0'] - la) / q['adim'], (lo - q['lon0']) / q['adim']]
h1, h2 = [map_coordinates(gaussian_filter(q['z'], s), ko, order=1, mode='nearest') for s in (1.2, 5)]; t = np.clip((RR_.ravel() - 300) / 1200, 0, 1); uh = h1 * (1 - t) + h2 * t
sh.prepare(gol); d_ = np.array([gol.boundary.distance(Point(x, y)) for x, y in zip(ux, uy)]); ici = sh.contains_xy(gol, ux, uy); d_ = np.where(ici, d_, -d_); uh = np.where(ici, 29.5, np.maximum(uh, 30.5))
uz = m.TABAN + (uh - m.H.min()) / m.OLCEK - np.clip((215 - RR_.ravel()) / 30, 0, 1) * 2.2      # yakın arazinin altında kalsın
gz2 = gaussian_filter(np.random.default_rng(3).normal(size=(HU, AU)), (1.2, 2), mode=('nearest', 'wrap')).ravel() * 3; or_ = np.clip((uh - 70) / 160 + gz2 * .5, 0, 1)[:, None]; ova = np.clip(.5 + gz2[:, None], 0, 1)
uc = (renk0('93a062') * ova + renk0('b0a877') * (1 - ova)) * (1 - or_) + renk0('4d6a3c') * or_
# ---------- yaz ----------
parca, veri = [], {}
def koy(ad, a, tip):
    a = np.ascontiguousarray(a, dtype=tip); veri[ad] = [tip[1:], sum(len(p) for p in parca), a.size]; parca.append(a.tobytes() + b'\0' * (-a.nbytes % 4))
konum = lambda v: np.round((v + [210, 210, 40]) * 150)
for ad, v, f in (('z', zv, zf), ('b', bv, bf)): koy(ad + 'v', konum(v), '<u2'); koy(ad + 'f', f, '<u4')
koy('bu', np.where(bu != 0, np.round((bu + 40) * 150), 0), '<u2'); koy('bb', bb, '<u1'); koy('br', br, '<u1'); koy('bd', np.vstack(DD), '<u1'); koy('ba', np.concatenate(AC), '<u2'); koy('ag', np.c_[konum(A[:, :3]), A[:, 3:5]], '<u2'); koy('uz', np.round((uz + 40) * 50), '<u2'); koy('uc', np.c_[uc, np.clip(128 + d_ * 6, 0, 255)], '<u1'); koy('la', konum(np.array(LL)), '<u2'); C_ = np.array(arac); koy('ar', np.c_[konum(C_[:, :3]), C_[:, 3:]], '<u2')
ham = b''.join(parca); (kok / 'kampus.bin').write_bytes(ham); (kok / 'kampus.bin.gz').write_bytes(gzip.compress(ham, 9, mtime=0))
for y in yerler: y['x'], y['y'], y['z'] = round(y['x'], 2), round(y['y'], 2), round(y['z'], 2)
json.dump(dict(uzak=[HU, AU, 132, 2900], karo=[KARO, KPX, PAY], yolad=[[a, *(round(q, 2) for q in U((x, y))), round(zemin(*U((x, y))), 2)] for a, x, y in ek['yolad']], bolum=veri, yuvarlak=int((A[:, 5] == 0).sum()), kat=round(KAT, 4), yerler=yerler, merkez=m.MERKEZ, olcek=m.OLCEK, kx=m.KX, ky=m.KY, sy=0, en=W, boy=D, gen=GEN), open(kok / 'veri.json', 'w'), ensure_ascii=False, separators=(',', ':'))
[q.join() for q in sur]; assert not any(q.exitcode for q in sur), 'zemin resmi üretilemedi'
print(f'bina {len(B)} ({len(bf)} üçgen), ağaç {len(A)} (iğne yapraklı {int(A[:, 5].sum())}, tek {len(sec)}), lamba {len(LL)}, araba {len(arac)}; gz {(kok/"kampus.bin.gz").stat().st_size//1024} KB, zemin {(kok/"zemin.webp").stat().st_size//1024}+{(kok/"cevre.webp").stat().st_size//1024} KB, yakın karolar {sum(p.stat().st_size for p in (kok/"yakin").iterdir())//1024} KB')
print('binasız yer:', [y['k'] for y in yerler if not y['bina']])
