'use strict';
const T = THREE, $ = id => document.getElementById(id), gv = document.body, AZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TUR = { fakulte: 'Fakülteler', ortak: 'Ortak yerler', yeme: 'Yeme içme', idari: 'İdari birimler', enstitu: 'Enstitü ve araştırma', subu: 'SUBÜ (Uygulamalı Bilimler)', spor: 'Spor', yurt: 'Yurtlar' };
const RENK = { zemin: 0x9db277, yol: 0x5b5f63, patika: 0xcdbf9f, saha: 0x3f9560, su: 0x3d86b8, pist: 0xb5553c, kaide: 0x6f5a45, yazi: 0xf3ead8 };
const CATI = { kutuphane: 0xc4553f, yemekhane: 0xb9473c, m3: 0xa9675a, 'spor-bilimleri': 0xa23a3a, 'spor-salonu': 0xe0b23c, sargem: 0xa8453d, 'sabahattin-zaim': 0xb0493f, kyk: 0xb0493f, cami: 0xb9c4c8 };
const kisit = (x, a, b) => Math.min(b, Math.max(a, x)), kar = (a, b, t) => a + (b - a) * t, yum = t => t * t * (3 - 2 * t);
const sade = s => s.toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();

let V, sec = -1, kirli = true, dk = devicePixelRatio, konumNo = null, ben = null;
const k = { a: -.35, b: .72, d: 520, x: 0, y: 0, z: 10 }, genel = () => innerHeight > innerWidth ? { a: -.12, b: 1.02, d: 470, x: 0, y: 2, z: 10 } : { a: -.35, b: .78, d: 520, x: 0, y: 0, z: 10 };

/* ---------- sahne ---------- */
let r;
try { r = new T.WebGLRenderer({ canvas: $('sahne'), antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch { $('durum').textContent = 'Bu cihaz 3B görüntüyü açamadı. Başka bir tarayıcı dene.'; throw new Error('WebGL yok'); }
r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const sahne = new T.Scene(), kam = new T.PerspectiveCamera(26, 1, 15, 2400), isin = new T.Raycaster(), P = new T.Vector3();
const gok = new T.HemisphereLight(0xffffff, 0xb8b0a0, 1), gunes = new T.DirectionalLight(0xffffff, 2);
gunes.castShadow = true; Object.assign(gunes.shadow.camera, { left: -150, right: 150, bottom: -150, top: 150, near: 5, far: 700 });
const kucukEkran = Math.min(screen.width, screen.height) < 700; gunes.shadow.mapSize.setScalar(kucukEkran ? 2048 : 4096); gunes.shadow.normalBias = .14; gunes.shadow.bias = -.0004;
sahne.add(gok, gunes);
const uGece = { value: 0 }, uSec = { value: 0 }, uVurgu = { value: new T.Color(0xb3261e) };
const altlik = new T.Mesh(new T.PlaneGeometry(2400, 2400), new T.ShadowMaterial({ opacity: .2 })); altlik.position.z = -.1; altlik.receiveShadow = true; sahne.add(altlik);
let binaMesh, zeminMesh, lamba;

const GURULTU = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
function zeminMalzeme(renk, doku) {
  const m = new T.MeshStandardMaterial({ color: renk, roughness: .95, flatShading: true });
  if (doku) m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;\n' + GURULTU).replace('#include <color_fragment>', '#include <color_fragment>\nfloat g=gur(vK.xy*.09)*.6+gur(vK.xy*.35)*.4;diffuseColor.rgb*=mix(vec3(.84,.9,.8),vec3(1.14,1.06,1.),g);');
  };
  return m;
}
function binaMalzeme() {
  const m = new T.MeshStandardMaterial({ color: 0xf1eadc, roughness: .8, flatShading: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uGece, uSec, uVurgu });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aUst;attribute float aYer;attribute vec3 aCati;varying vec3 vK;varying float vU;varying float vY;varying vec3 vC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=position;vU=aUst;vY=aYer;vC=aCati;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;varying float vU;varying float vY;varying vec3 vC;uniform float uGece;uniform float uSec;uniform vec3 uVurgu;\n' + GURULTU)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 yn=normalize(cross(dFdx(vK),dFdy(vK)));float isik=0.;
        if(yn.z>.35)diffuseColor.rgb=vC;
        else if(vU>0.&&abs(yn.z)<.3){
          vec2 w=vec2(dot(vK.xy,normalize(vec2(-yn.y,yn.x)))/.95,(vU-vK.z-.42)/.8);
          vec2 f=fract(w),c=floor(w);float ince=max(fwidth(w.x),fwidth(w.y));
          float cam=step(.2,f.x)*step(f.x,.8)*step(.22,f.y)*step(f.y,.78);
          cam=mix(cam,.34,smoothstep(.3,.8,ince))*step(0.,w.y);
          float yanik=mix(step(.52,h2(c+floor(yn.xy*7.)+vY*3.1)),.48,smoothstep(.3,.8,ince));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.38,.44),vec3(.07,.09,.13),uGece),cam*.8);
          isik=cam*yanik*uGece*(1.+1.6*smoothstep(.3,.8,ince));
        }
        float secili=step(.5,uSec)*step(abs(vY-uSec),.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,uVurgu,secili*(yn.z>.35?.85:.45));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.36)*isik*2.2+uVurgu*secili*uGece*.35;');
  };
  return m;
}

async function yukle() {
  const veriSoz = fetch('veri.json').then(c => { if (!c.ok) throw 0; return c.json(); });
  const al = async u => { const c = await fetch(u); if (!c.ok) throw 0; return c; };
  let ham;
  if (window.DecompressionStream) {
    const g = await (await al('kampus.bin.gz')).arrayBuffer(), b = new Uint8Array(g);
    ham = b[0] == 31 && b[1] == 139 ? await new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : g;
  } else ham = await (await al('kampus.bin')).arrayBuffer();
  V = await veriSoz;
  const D = {}, S = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
  for (const n in V.bolum) { const [t, o, s] = V.bolum[n]; D[n] = new S[t](ham, o, s); }
  const konum = q => { const p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 250 - (i % 3 == 2 ? 0 : 110); return new T.BufferAttribute(p, 3); };
  const geo = (v, f) => { const g = new T.BufferGeometry(); g.setAttribute('position', konum(v)); g.setIndex(new T.BufferAttribute(f, 1)); g.computeVertexNormals(); return g; };
  const ekle = m => { m.castShadow = m.receiveShadow = true; sahne.add(m); return m; };
  const zg = geo(D.zv, D.zf); let o = 0; V.grup.forEach((n, i) => { zg.addGroup(o, n * 3, i); o += n * 3; });
  zeminMesh = ekle(new T.Mesh(zg, [zeminMalzeme(RENK.zemin, true), ...['yol', 'patika', 'saha', 'su', 'pist', 'kaide'].map(n => zeminMalzeme(RENK[n]))]));
  const bg = geo(D.bv, D.bf), nb = D.bu.length, cati = new Float32Array(nb * 3), c = new T.Color(), ust = Float32Array.from(D.bu, x => x / 250);
  for (let i = 0; i < nb; i++) { const y = V.yerler[D.bb[i] - 1]; c.set(CATI[y?.k] ?? 0xd9d2c4).toArray(cati, i * 3); }
  bg.setAttribute('aUst', new T.BufferAttribute(ust, 1)); bg.setAttribute('aYer', new T.BufferAttribute(Float32Array.from(D.bb), 1)); bg.setAttribute('aCati', new T.BufferAttribute(cati, 3));
  binaMesh = ekle(new T.Mesh(bg, binaMalzeme()));
  ekle(new T.Mesh(geo(D.yv, D.yf), new T.MeshStandardMaterial({ color: RENK.yazi, roughness: .7, flatShading: true })));
  // ağaç: maketteki yedi kenarlı kubbe
  const p = [], ix = [], H = [[1.2, -.6], [1.2, .35], [.85, 1], [.3, 1.55]];
  for (const [y, z] of H) for (let i = 0; i < 7; i++) p.push(y * Math.cos(i / 7 * 2 * Math.PI), y * Math.sin(i / 7 * 2 * Math.PI), z);
  for (let h = 0; h < 3; h++) for (let i = 0; i < 7; i++) { const a = h * 7 + i, b = h * 7 + (i + 1) % 7; ix.push(a, b, b + 7, a, b + 7, a + 7); }
  for (let i = 1; i < 6; i++) ix.push(21, 21 + i, 22 + i);
  const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ag.setIndex(ix); ag.computeVertexNormals();
  const n = D.ag.length / 5, im = new T.InstancedMesh(ag, new T.MeshStandardMaterial({ roughness: .95, flatShading: true }), n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Vector3(0, 0, 1), sc = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const [x, y, z, s, a] = D.ag.subarray(i * 5, i * 5 + 5), t = (i * 7919 % 100) / 100;
    im.setMatrixAt(i, M.compose(P.set(x / 250 - 110, y / 250 - 110, z / 250), Q.setFromAxisAngle(E, a / 1000), sc.setScalar(s / 1000)));
    im.setColorAt(i, c.setHSL(kar(.27, .36, t), kar(.32, .4, 1 - t), kar(.24, .34, (i * 31 % 17) / 17)));
  }
  im.frustumCulled = false; ekle(im);
  // yol lambaları
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(.12, 'rgba(255,205,120,.75)'); gr.addColorStop(.4, 'rgba(255,170,70,.2)'); gr.addColorStop(1, 'rgba(255,150,50,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const lg = new T.BufferGeometry(), lp = konum(D.la); for (let i = 0; i < lp.count; i++) lp.setZ(i, lp.getZ(i) + .7); lg.setAttribute('position', lp);
  lamba = new T.Points(lg, new T.PointsMaterial({ map: new T.CanvasTexture(cv), size: 30, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); sahne.add(lamba);
}

/* ---------- gündüz ve gece ---------- */
// Güneşin Esentepe'deki yeri (yaklaşık): yükseklik ve kuzeyden saat yönünde açı, radyan
function gunesYeri(t) {
  const g = (t - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5, B = 2 * Math.PI * (g - 81) / 365, dek = .4093 * Math.sin(B);
  const denk = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), saat = ((t.getUTCHours() * 60 + t.getUTCMinutes() + denk + 4 * V.merkez[1]) / 4 - 180) * Math.PI / 180, en = V.merkez[0] * Math.PI / 180;
  const yuk = Math.asin(Math.sin(en) * Math.sin(dek) + Math.cos(en) * Math.cos(dek) * Math.cos(saat));
  return [yuk, Math.PI + Math.atan2(Math.sin(saat), Math.cos(saat) * Math.sin(en) - Math.tan(dek) * Math.cos(en))];
}
const TEMA = ['simdi', 'gunduz', 'gece'], TAD = { simdi: 'Şimdiki saat', gunduz: 'Gündüz', gece: 'Gece' };
const SIMGE = { simdi: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', gunduz: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', gece: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>' };
let tema = 'simdi';
// [yükseklik°, gök üst, gök alt, ışık rengi, ışık, dolgu üst, dolgu alt, dolgu, gece]
const EVRE = [[-9, 0x0d1830, 0x35486c, 0xa9c0ee, 1.35, 0x93abdc, 0x2a3040, 1.25, 1], [-1, 0x33406a, 0xe39a78, 0xffb48a, 1.1, 0xb9b4d6, 0x5a4a4a, .85, .75], [7, 0x86a9c9, 0xf6d7ae, 0xffd3a0, 2, 0xe6ecf5, 0x9a8c78, 1, .08], [22, 0x9fc3d6, 0xebe8dc, 0xfff3df, 2.5, 0xffffff, 0xb8b0a0, 1.15, 0]];
function isikla() {
  const t = new Date(); let [yuk, aci] = gunesYeri(t);
  if (tema == 'gunduz') { yuk = .75; aci = 5.4; } else if (tema == 'gece') { yuk = -.4; aci = 5.4; }
  const de = yuk * 180 / Math.PI; let i = 0; while (i < 2 && de > EVRE[i + 1][0]) i++;
  const A = EVRE[i], B = EVRE[i + 1], u = kisit((de - A[0]) / (B[0] - A[0]), 0, 1), rk = j => new T.Color(A[j]).lerp(new T.Color(B[j]), u), sy = j => kar(A[j], B[j], u);
  gunes.color.copy(rk(3)); gunes.intensity = sy(4); gok.color.copy(rk(5)); gok.groundColor.copy(rk(6)); gok.intensity = sy(7); uGece.value = sy(8);
  if (de < -1) aci = 5.4; const e = Math.max(yuk, .42); // alçak güneşte gölge kampüsü kapatmasın
  gunes.position.set(Math.sin(aci) * Math.cos(e), Math.cos(aci) * Math.cos(e), Math.sin(e)).multiplyScalar(320);
  altlik.material.opacity = kar(.2, .45, uGece.value); if (lamba) { lamba.material.opacity = uGece.value; lamba.visible = uGece.value > .02; }
  const g1 = '#' + rk(1).getHexString(); gv.style.setProperty('--g1', g1); gv.style.setProperty('--g2', '#' + rk(2).getHexString()); gv.classList.toggle('gece', uGece.value > .5);
  document.querySelector('meta[name=theme-color]').content = g1; r.shadowMap.needsUpdate = true; kirli = true;
  const b = $('tema'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIMGE[tema]}</svg>`; b.title = 'Işık: ' + TAD[tema]; b.setAttribute('aria-label', `Işık: ${TAD[tema]}. Değiştir`);
}
$('tema').onclick = () => { tema = TEMA[(TEMA.indexOf(tema) + 1) % 3]; isikla(); bildir(tema == 'simdi' ? 'Işık şu anki saate göre' : TAD[tema]); };

/* ---------- kamera ---------- */
let ucus = 0, kayma = 0, kaymaH = 0;
const dar = () => innerWidth < 700;
function kamera() {
  const w = innerWidth, h = innerHeight, D = k.d * Math.max(1, 1.12 * h / w * (h > w ? .86 : 1)), cb = Math.cos(k.b);
  kam.up.set(0, k.b > 1.5 ? 1 : 0, k.b > 1.5 ? 0 : 1);
  if (k.b > 1.5) kam.up.set(-Math.sin(k.a), Math.cos(k.a), 0);
  kam.position.set(k.x + D * Math.sin(k.a) * cb, k.y - D * Math.cos(k.a) * cb, k.z + D * Math.sin(k.b)); kam.lookAt(k.x, k.y, k.z);
  if (dar() ? kayma : sec >= 0) kam.setViewOffset(w, h, dar() ? 0 : w < 1000 ? -209 : -110, dar() ? kayma : 0, w, h); else kam.clearViewOffset();
  kam.updateMatrixWorld();
}
function sinirla() { k.x = kisit(k.x, -100, 100); k.y = kisit(k.y, -96, 99); k.b = kisit(k.b, .12, 1.54); k.d = kisit(k.d, 70, 760); }
function uc(h, ms = 900, bitti) {
  const b = { ...k }, no = ++ucus, t0 = performance.now(); let da = (h.a ?? k.a) - k.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  const son = { ...b, ...h, a: b.a + da }; if (AZ) { Object.assign(k, son); kirli = true; bitti?.(); return; }
  const adim = t => { if (no != ucus) return; const u = kisit((t - t0) / ms, 0, 1), s = yum(u); for (const n in b) k[n] = kar(b[n], son[n], s); kirli = true; if (u < 1) requestAnimationFrame(adim); else { ucus++; bitti?.(); } };
  requestAnimationFrame(adim); setTimeout(() => adim(t0 + ms), ms + 400);
}
$('genel').onclick = () => { secim(-1); uc(genel()); };

/* ---------- dokunma ---------- */
const tus = new Map(); let hiz = [0, 0], basla = null, sonT = 0;
const cv = $('sahne');
function kaydir(dx, dy) {
  const o = k.d * .00105 * (dar() ? 1.5 : 1), c = Math.cos(k.a), s = Math.sin(k.a), y = dy / Math.max(.45, Math.sin(k.b));
  k.x -= (dx * c + y * s) * o; k.y -= (dx * s - y * c) * o;
}
cv.addEventListener('pointerdown', e => {
  if (gv.classList.contains('tur')) return turBitir(); listeKapat(); cv.setPointerCapture(e.pointerId); tus.set(e.pointerId, [e.clientX, e.clientY]); ucus++; hiz = [0, 0];
  basla = tus.size == 1 ? [e.clientX, e.clientY] : null;
});
cv.addEventListener('pointermove', e => {
  const o = tus.get(e.pointerId); if (!o) return; const y = [e.clientX, e.clientY], dx = y[0] - o[0], dy = y[1] - o[1];
  if (basla && Math.hypot(y[0] - basla[0], y[1] - basla[1]) > 7) basla = null;
  if (tus.size == 1) { if (e.shiftKey || e.buttons & 6) kaydir(dx, dy); else { k.a -= dx * .0052; k.b += dy * .0045; hiz = [dx, dy]; sonT = performance.now(); } }
  else if (tus.size == 2) {
    const d = [...tus].find(([i]) => i != e.pointerId)[1], u = q => Math.hypot(q[0] - d[0], q[1] - d[1]), ac = q => Math.atan2(q[1] - d[1], q[0] - d[0]);
    k.d *= kisit(u(o) / Math.max(1, u(y)), .8, 1.25); const f = ac(y) - ac(o); k.a += Math.atan2(Math.sin(f), Math.cos(f)); kaydir(dx / 2, dy / 2);
  }
  tus.set(e.pointerId, y); sinirla(); kirli = true;
});
const birak = e => {
  if (!tus.delete(e.pointerId)) return;
  if (e.type == 'pointerup' && basla) dokun(e.clientX, e.clientY);
  else if (!tus.size && !AZ && performance.now() - sonT < 60) { const no = ++ucus, a = () => { if (no != ucus) return; hiz = hiz.map(q => q * .92); k.a -= hiz[0] * .0052; k.b += hiz[1] * .0045; sinirla(); kirli = true; if (Math.hypot(...hiz) > .15) requestAnimationFrame(a); }; requestAnimationFrame(a); }
  basla = null;
};
cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (gv.classList.contains('tur')) return; ucus++; k.d *= Math.exp(kisit(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) / 700); sinirla(); kirli = true; }, { passive: false });
function dokun(x, y) {
  const et = E.findIndex(({ e, s }, i) => { if (e.style.display == 'none' || e.classList.contains('nokta') && i != sec) return false; const b = s.getBoundingClientRect(); return x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 4 && y <= b.bottom + 4; });
  if (et >= 0) return secim(et);
  kamera(); isin.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), kam);
  const h = isin.intersectObjects([binaMesh, zeminMesh], false)[0]; let n = -1;
  if (h?.object == binaMesh) n = binaMesh.geometry.attributes.aYer.getX(h.face.a) - 1;
  if (h && n < 0) { let en = 3.6; V.yerler.forEach((q, i) => { const m = Math.hypot(q.x - h.point.x, q.y - h.point.y); if (m < en && (!q.bina || h.object == binaMesh)) { en = m; n = i; } }); }
  secim(n);
}

/* ---------- etiketler ---------- */
let E = []; const benE = document.createElement('div'); benE.id = 'ben'; benE.innerHTML = '<i></i>'; benE.hidden = true;
function etiketKur() {
  E = V.yerler.map(q => { const e = document.createElement('div'), s = document.createElement('span'); e.className = q.t; s.textContent = q.ad; e.append(document.createElement('i'), s); $('etiketler').append(e); return { e, s }; });
  $('etiketler').append(benE); document.fonts.ready.then(() => { E.forEach(q => q.g = 0); kirli = true; });
}
function izdus(x, y, z) { P.set(x, y, z).project(kam); return [(P.x + 1) * innerWidth / 2, (1 - P.y) * innerHeight / 2]; }
const KUCUK = new Set(['yeme', 'spor', 'enstitu', 'yurt']);
function etiketle() {
  const w = innerWidth, h = innerHeight, dolu = ['bul', 'kart', 'araclar', 'hakkindaac'].map(i => $(i).getBoundingClientRect()).filter(b => b.width).map(b => [b.left, b.top, b.right, b.bottom]), yakin = k.d < 330, sira = V.yerler.map((_, i) => i); if (sec >= 0) { sira.splice(sec, 1); sira.unshift(sec); }
  for (const n of sira) {
    const q = V.yerler[n], u = E[n], [x, y] = izdus(q.x, q.y, q.z + .5), s = n == sec, dis = x < -20 || x > w + 20 || y < 0 || y > h;
    if (dis || (!s && !yakin && KUCUK.has(q.t))) { u.e.style.display = 'none'; continue; }
    u.e.style.display = ''; u.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (!u.g) { u.e.classList.remove('nokta'); u.g = u.s.offsetWidth || 120; }
    const g = u.g / 2 + 4, a = [x - g, y - 34, x + g, y - 3], cak = !s && (a[0] < 0 || a[2] > w || dolu.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]));
    u.e.classList.toggle('sec', s); u.e.classList.toggle('nokta', cak); if (!cak) dolu.push(a);
  }
  if (ben) { const [x, y] = izdus(ben.x, ben.y, ben.z); benE.style.transform = `translate(${x}px,${y}px)`; }
}

/* ---------- seçim ve kart ---------- */
function secim(n, uzak = false, not) {
  sec = n; uSec.value = n + 1; const q = V.yerler[n]; $('kart').hidden = !q; gv.classList.toggle('kartli', !!q);
  const u = new URL(location); u.hash = ''; q ? u.searchParams.set('yer', q.k) : u.searchParams.delete('yer'); history.replaceState(null, '', u);
  document.title = q ? q.ad + ' · Esentepe 3B' : 'Esentepe 3B';
  if (q) {
    $('ktur').textContent = TUR[q.t]; $('kad').textContent = q.ad; $('kac').textContent = not || q.ac; $('keski').hidden = !q.eski;
    $('kharita').href = `https://www.google.com/maps/search/?api=1&query=${q.lat},${q.lon}`; uVurgu.value.set(getComputedStyle(E[n].e).getPropertyValue('--c').trim());
    const kh = $('kart').offsetHeight; gv.style.setProperty('--kh', kh + 'px'); kaymaH = dar() ? kh / 2 : 0;
    uc({ x: q.x, y: q.y, z: q.z, d: uzak ? 190 : Math.min(k.d, 260), b: kisit(k.b, .55, 1.1) }, uzak ? 1300 : 700);
  } else { kaymaH = 0; }
  const no = {}; kaydirma = no; const s0 = kayma, t0 = performance.now(), a = t => { if (kaydirma != no) return; const v = kisit((t - t0) / 350, 0, 1); kayma = kar(s0, kaymaH, yum(v)); kirli = true; if (v < 1) requestAnimationFrame(a); }; requestAnimationFrame(a);
  kirli = true;
}
let kaydirma;
$('kartkapat').onclick = () => secim(-1);
$('kpaylas').onclick = async () => {
  const q = V.yerler[sec], url = `${location.origin}${location.pathname}?yer=${q.k}`;
  if (navigator.share) { try { await navigator.share({ title: q.ad, text: q.ad + ', Esentepe kampüsü', url }); } catch (e) { if (e.name != 'AbortError') kopyala(url); } } else kopyala(url);
};
async function kopyala(u) { try { await navigator.clipboard.writeText(u); bildir('Link kopyalandı'); } catch { prompt('Linki kopyala:', u); } }
let bt; function bildir(s) { const b = $('bildirim'); b.textContent = s; b.classList.add('ac'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('ac'), 3200); }

/* ---------- arama ---------- */
// Derslik kodu: SABİS'te doğrulanan bloklar. 3203 -> M3, "S2 301" -> S2. M1 ve M2 doğrulanamadı.
function derslik(q) {
  let m = q.match(/^(?:m ?[3-8] )?(?:derslik |amfi )?([3-8])([0-4])\d\d ?[a-z]?$/); const bul = a => V.yerler.findIndex(y => y.k == a);
  if (m) { const kat = '3478'.includes(m[1]) && +m[2] ? `, ${m[2]}. kat` : ''; return { n: bul('m' + m[1]), ad: q.toUpperCase(), ac: `M${m[1]} Blok${kat}` }; }
  m = q.match(/^s ?([12]) ?\d{3}$/); return m && { n: bul('siyasal-s' + m[1]), ad: q.toUpperCase(), ac: `Siyasal Bilgiler Fakültesi, S${m[1]} Blok` };
}
let secenek = [], on = 0;
function dugme(n, ad, ac, not) { const b = document.createElement('button'), d = document.createElement('div'); b.type = 'button'; b.className = V.yerler[n].t; d.textContent = ad; if (ac) { const s = document.createElement('small'); s.textContent = ac; d.append(s); } b.append(d); b.onclick = () => { $('ara').value = ''; listeKapat(); secim(n, true, not); }; secenek.push(b); return b; }
function listele() {
  const S = $('sonuc'), q = sade($('ara').value); S.textContent = ''; S.hidden = false; S.scrollTop = 0; secenek = []; on = 0; $('kapat').hidden = false; $('ara').setAttribute('aria-expanded', 'true');
  if (!q) { for (const t in TUR) { const h = document.createElement('h3'); h.textContent = TUR[t]; S.append(h); V.yerler.forEach((y, n) => y.t == t && S.append(dugme(n, y.ad, y.ac))); } return; }
  const d = derslik(q); if (d) S.append(dugme(d.n, d.ad, d.ac, `${d.ad}: ${d.ac}`));
  else {
    const kel = q.split(' '); V.yerler.map((y, n) => { const ad = sade(y.ad), hep = ` ${ad} ${sade(y.ac)} ${sade(y.ara)} ${sade(TUR[y.t])}`; return [(kel.every(w => hep.includes(' ' + w)) ? (ad == q ? 0 : ad.startsWith(q) ? 1 : kel.every(w => (' ' + ad).includes(' ' + w)) ? 2 : 3) : kel.every(w => hep.includes(w)) && q.length > 2 ? 4 : 9) + (y.t == 'yeme' && ad != q && !/kantin|yeme|kafe/.test(q) ? 2.5 : 0), n]; })
      .filter(a => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, n]) => S.append(dugme(n, V.yerler[n].ad, V.yerler[n].ac)));
  }
  if (secenek.length) secenek[0].classList.add('on');
  else { const p = document.createElement('p'); p.textContent = /\d{3}/.test(q) ? 'Bu kodu bulamadım. Bildiğim derslikler: M3–M8 (örnek: 3203) ve S1–S2 (örnek: S2 301).' : 'Bulamadım. Daha kısa yazmayı dene.'; S.append(p); }
}
function listeKapat() { $('sonuc').hidden = true; $('kapat').hidden = true; $('ara').setAttribute('aria-expanded', 'false'); $('ara').blur(); }
$('ara').addEventListener('focus', listele); $('ara').addEventListener('input', listele); $('kapat').onclick = () => { $('ara').value = ''; listeKapat(); };
$('ara').addEventListener('keydown', e => {
  if (e.key == 'Enter') { e.preventDefault(); if ($('ara').value.trim()) secenek[on]?.click(); }
  else if (e.key == 'ArrowDown' || e.key == 'ArrowUp') { e.preventDefault(); if (!secenek.length) return; secenek[on].classList.remove('on'); on = (on + (e.key == 'ArrowDown' ? 1 : -1) + secenek.length) % secenek.length; secenek[on].classList.add('on'); secenek[on].scrollIntoView({ block: 'nearest' }); }
});
addEventListener('keydown', e => { if (e.key != 'Escape' || $('hakkinda').open) return; if (gv.classList.contains('tur')) turBitir(); else if (!$('sonuc').hidden) listeKapat(); else if (sec >= 0) secim(-1); });

/* ---------- konum ---------- */
function konumKapat() { if (konumNo != null) navigator.geolocation.clearWatch(konumNo); konumNo = ben = null; benE.hidden = true; $('konum').setAttribute('aria-pressed', 'false'); kirli = true; }
$('konum').onclick = () => {
  if (konumNo != null) return konumKapat(); if (!navigator.geolocation) return bildir('Bu tarayıcı konumu desteklemiyor');
  bildir('Konumun aranıyor'); $('konum').setAttribute('aria-pressed', 'true'); let ilk = true;
  konumNo = navigator.geolocation.watchPosition(({ coords: c }) => {
    const x = (c.longitude - V.merkez[1]) * V.kx / V.olcek, y = (c.latitude - V.merkez[0]) * V.ky / V.olcek + V.sy;
    if (Math.abs(x) > V.en / 2 || y > V.boy / 2 + V.sy || y < -V.boy / 2 + V.sy) { konumKapat(); return bildir('Şu an haritanın dışındasın. Kampüse gelince tekrar dene.'); }
    isin.set(P.set(x, y, 200), new T.Vector3(0, 0, -1)); ben = { x, y, z: (isin.intersectObject(zeminMesh, false)[0]?.point.z ?? 10) + .4 }; benE.hidden = false; kirli = true;
    if (ilk) { ilk = false; if (c.accuracy > 80) bildir(`Konum yaklaşık, ${Math.round(c.accuracy)} metre sapabilir`); uc({ x, y, z: ben.z, d: Math.min(k.d, 260) }); }
  }, h => { konumKapat(); bildir(h.code == 1 ? 'Konum izni verilmedi' : 'Konumun bulunamadı'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
};
$('hakkindaac').onclick = () => $('hakkinda').showModal(); $('hakkindakapat').onclick = () => $('hakkinda').close(); $('hakkinda').onclick = e => { if (e.target == $('hakkinda')) $('hakkinda').close(); };

/* ---------- açılış ---------- */
function turBitir() {
  if (!gv.classList.contains('tur')) return; gv.classList.remove('tur'); uc(genel(), 1100);
  let g; try { g = localStorage.ipucu; localStorage.ipucu = 1; } catch { } if (!g) bildir(matchMedia('(pointer:coarse)').matches ? 'Tek parmakla döndür, iki parmakla kaydır ve yaklaştır' : 'Sürükleyerek döndür, sağ tuşla kaydır, tekerlekle yaklaştır');
}
$('gec').onclick = turBitir;
function boyut() { dk = Math.min(devicePixelRatio, 2); r.setPixelRatio(dk); r.setSize(innerWidth, innerHeight, false); kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); kirli = true; }
addEventListener('resize', boyut);
function ciz() { kamera(); r.render(sahne, kam); if (!gv.classList.contains('tur')) etiketle(); }
// Telefon yetişemezse çözünürlüğü kademeli düşür
let onceki = 0, yavas = 0;
function dongu(t) {
  if (kirli) { kirli = false; ciz(); const f = t - onceki; yavas = f > 42 && f < 400 ? yavas + 1 : Math.max(0, yavas - 2); if (yavas > 24 && dk > 1) { yavas = 0; dk = Math.max(1, dk * .75); r.setPixelRatio(dk); kirli = true; } }
  onceki = t; requestAnimationFrame(dongu);
}

yukle().then(() => {
  const s = new URLSearchParams(location.search), n = V.yerler.findIndex(q => q.k == s.get('yer')); if (TEMA.includes(s.get('isik'))) tema = s.get('isik');
  boyut(); isikla(); etiketKur(); setInterval(() => tema == 'simdi' && isikla(), 60000);
  if (n >= 0 || AZ || s.has('tursuz')) { gv.classList.remove('tur'); Object.assign(k, genel()); if (n >= 0) secim(n, true); }
  else {
    $('durum').textContent = 'Fakülteni, dersliğini, kantinini bul'; $('gec').hidden = false; Object.assign(k, { a: -1.5, b: .3, d: 250, x: 10, y: 25, z: 16 }); sinirla();
    const no = ucus; setTimeout(() => { if (no == ucus) uc({ a: -.9, b: .42, d: 230, x: 0, y: 30, z: 16 }, 3200, () => uc(genel(), 3000, turBitir)); }, 350);
  }
  requestAnimationFrame(dongu); window.HAZIR = true;
}).catch(h => { console.error(h); $('durum').textContent = 'Kampüs yüklenemedi. Bağlantını kontrol edip sayfayı yenile.'; });
