'use strict';
const SURUM = new URL(document.currentScript.src).search;      // index.html içindeki ?v= numarası; araclar/surum.py hesaplar
const T = THREE, $ = id => document.getElementById(id), gv = document.body, AZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TUR = { fakulte: 'Fakülteler', ortak: 'Ortak yerler', yeme: 'Yeme içme', idari: 'İdari birimler', enstitu: 'Enstitü ve araştırma', subu: 'SUBÜ (Uygulamalı Bilimler)', spor: 'Spor', ulasim: 'Duraklar', yurt: 'Yurtlar ve konutlar' };
const kisit = (x, a, b) => Math.min(b, Math.max(a, x)), kar = (a, b, t) => a + (b - a) * t, yum = t => t * t * (3 - 2 * t);
const sade = s => s.toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();

let V, sec = -1, kirli = true, dk = devicePixelRatio, konumNo = null, ben = null;
const k = { a: -.35, b: .72, d: 520, x: 0, y: 0, z: 10 }, genel = () => innerHeight > innerWidth ? { a: -.12, b: .84, d: 330, x: 2, y: 8, z: 18 } : { a: -.3, b: .56, d: 370, x: 2, y: 2, z: 16 };

/* ---------- sahne ---------- */
let r;
try { r = new T.WebGLRenderer({ canvas: $('sahne'), antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch { $('durum').textContent = 'Bu cihaz 3B görüntüyü açamadı. Başka bir tarayıcı dene.'; throw new Error('WebGL yok'); }
r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const sahne = new T.Scene(), kam = new T.PerspectiveCamera(26, 1, 15, 9000), isin = new T.Raycaster(), P = new T.Vector3();
const gok = new T.HemisphereLight(0xffffff, 0xb8b0a0, 1), gunes = new T.DirectionalLight(0xffffff, 2);
gunes.castShadow = true; Object.assign(gunes.shadow.camera, { left: -150, right: 150, bottom: -150, top: 150, near: 5, far: 700 });
const kucukEkran = Math.min(screen.width, screen.height) < 700; gunes.shadow.mapSize.setScalar(kucukEkran ? 2048 : 4096); gunes.shadow.normalBias = .14; gunes.shadow.bias = -.0004;
sahne.add(gok, gunes, gunes.target); const gunYon = new T.Vector3(0, 0, 1);
const uGece = { value: 0 }, uSec = { value: 0 }, uVurgu = { value: new T.Color(0xb3261e) }, uPus = { value: new T.Color() }, uGok = { value: new T.Color() };
const uOdak = { value: new T.Vector3(0, 0, -1) };              // bu dairenin içinde ağaçların ayrıntılı hâli çizilir
let binaMesh, zeminMesh, lamba, karoKur, agacKur;

const GURULTU = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
// Ortak: dünya konumu ve uzaklaştıkça artan pus. ek: [köşe tanım, köşe kod, parça tanım, renk kodu, ışıma kodu]
function yama(m, ek = {}) {
  const anahtar = [ek.kt, ek.kk, ek.pt, ek.renk, ek.yon, ek.isima, ek.son].join('|'); m.customProgramCacheKey = () => anahtar;   // yoksa farklı ekler aynı programı paylaşabilir
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uGece, uSec, uVurgu, uPus, uGok }, ek.uniform);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;varying float vZ;' + (ek.kt || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 dk=vec4(transformed,1.);vZ=transformed.z;
        #ifdef USE_INSTANCING
          dk=instanceMatrix*dk;
        #endif
        vK=dk.xyz;` + (ek.kk || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;varying float vZ;uniform float uGece;uniform float uSec;uniform vec3 uVurgu;uniform vec3 uPus;uniform vec3 uGok;\n' + (ek.pt || '') + GURULTU)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (ek.renk || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (ek.yon || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (ek.isima || ''))
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uPus,1.-exp(-pow(length(vK.xy)/1500.,1.35)));' + (ek.son || ''));
  };
  return m;
}
const zeminMalzeme = (ic, dis, kare = [0, 0, 200, 180]) => yama(new T.MeshStandardMaterial({ roughness: 1, transparent: true }), {
  uniform: { tIc: { value: ic }, tDis: { value: dis }, uKare: { value: new T.Vector4(...kare) } }, pt: 'uniform sampler2D tIc;uniform sampler2D tDis;uniform vec4 uKare;',
  renk: `vec2 kn=smoothstep(vec2(0.),vec2(2.5),vec2(100.,90.)-abs(vK.xy));
    vec3 zr=mix(texture2D(tDis,vK.xy/400.+.5).rgb,texture2D(tIc,(vK.xy-uKare.xy)/uKare.zw+.5).rgb,kn.x*kn.y);
    float ys=smoothstep(.0,.06,zr.g-max(zr.r,zr.b)),ince=1.-smoothstep(.12,.5,fwidth(vK.x*3.));
    zr*=1.+(gur(vK.xy*.4)-.5)*.22+(gur(vK.xy*9.)-.5)*(.10+.34*ys)*ince;
    float cok=1.-smoothstep(.15,.6,fwidth(vK.x*14.)+fwidth(vK.y*14.));zr*=1.+((gur(vK.xy*vec2(31.,27.))-.5)*(.10+.42*ys)+(gur(vK.yx*14.)-.5)*.10)*cok;diffuseColor.rgb=zr;`,
  son: 'gl_FragColor.a=1.-smoothstep(150.,197.,length(vK.xy));',
});
// Yaprak dokusu: yakında yüzeyi ve kenarı pürüzlü gösterir, uzakta kapanır
const agacMalzeme = yakin => yama(new T.MeshStandardMaterial({ roughness: 1 }), {
  uniform: { uOdak }, kt: 'uniform vec3 uOdak;', kk: yakin ? '' : 'if(distance(instanceMatrix[3].xy,uOdak.xy)<uOdak.z)gl_Position=vec4(2.,2.,2.,1.);',
  renk: `float yk=1.-smoothstep(.10,.34,fwidth(vK.x)+fwidth(vK.y));
    vec3 yp=vec3(gur(vK.xy*6.+vK.z*4.),gur(vK.yz*6.+7.),gur(vK.zx*6.+3.)),y2=vec3(gur(vK.xy*17.+vK.z*11.),gur(vK.yz*17.+5.),gur(vK.zx*17.+9.));vec3 yt=yp*.6+y2*.4;${yakin ? 'float y3=1.-smoothstep(.3,1.,fwidth(vK.x*38.)+fwidth(vK.y*38.));yt=mix(yt,yp*.42+y2*.28+vec3(gur(vK.xy*38.+vK.z*23.),gur(vK.yz*38.+3.),gur(vK.zx*38.+6.))*.3,y3);' : ''}
    float yo=(yt.x+yt.y+yt.z)/3.;diffuseColor.rgb*=mix(.42,1.2,smoothstep(0.,1.45,vZ))*mix(1.,.35+1.35*yo,yk);`,
  yon: `normal=normalize(normal+(viewMatrix*vec4(yt-.5,0.)).xyz*2.1*yk);
    if(dot(normalize(vNormal),normalize(vViewPosition))<(yo-.18)*.75*yk)discard;`,
});
const binaMalzeme = kat => yama(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85, flatShading: true }), {
  kt: 'attribute float aUst;attribute float aYer;attribute vec3 aCati;attribute vec3 aDuvar;attribute float aStil;attribute float aAci;varying float vA;varying vec3 vD;varying float vS;varying float vU;varying float vY;varying vec3 vC;', kk: 'vA=aAci;vD=aDuvar;vS=aStil;vU=aUst;vY=aYer;vC=aCati;',
  pt: 'varying float vA;varying vec3 vD;varying float vS;varying float vU;varying float vY;varying vec3 vC;float kutu(vec2 p,vec4 k,vec2 n){vec2 a=smoothstep(k.xz-n,k.xz+n,p)-smoothstep(k.yw-n,k.yw+n,p);return a.x*a.y;}',
  renk: `vec3 yn=normalize(cross(dFdx(vK),dFdy(vK)));float isik=0.,mavi=step(3.5,vS)*step(vS,4.5)*uGece*step(yn.z,.2);
    if(yn.z>.35){float cy=1.-smoothstep(.2,.9,fwidth(vK.x*15.)+fwidth(vK.y*15.));diffuseColor.rgb=vC*(.92+.16*gur(vK.xy*2.2))*(1.+((gur(vK.xy*vec2(29.,33.))-.5)*.22+(gur(vK.xy*7.)-.5)*.10)*cy);}
    else if(vU<-90.)diffuseColor.rgb=vC;
    else if(abs(yn.z)<.3){
      float b1=step(.5,vS)*step(vS,1.5),b2=step(1.5,vS)*step(vS,2.5),b3=step(2.5,vS)*step(vS,3.5);
      diffuseColor.rgb=mix(vec3(dot(vD,vec3(.3,.59,.11))),vD,.72)*1.16*(.96+.06*h2(vec2(vY,floor(vU*3.))));
      vec2 w=vec2(dot(vK.xy,vec2(-sin(vA),cos(vA)))/mix(.52,1.02,b3),(vU-vK.z-mix(.24,.05,b1))/${kat.toFixed(4)});
      vec2 f=fract(w),c=floor(w),kn=max(fwidth(w)*.6,vec2(.001));float ince=max(fwidth(w.x),fwidth(w.y)),uz=smoothstep(.3,.8,ince),yk=1.-smoothstep(.07,.2,ince);
      vec4 pn=vec4(.16,.84,.2,.74);pn=mix(pn,vec4(.07,1.5,.06,1.5),b1);pn=mix(pn,vec4(-1.,2.,.26,.66),b2);pn=mix(pn,vec4(.13,.87,.1,.84),b3);
      float dolu=mix(mix(mix(.37,.86,b1),.4,b2),.58,b3),var=step(0.,w.y)*step(vS,3.5),cam=mix(kutu(f,pn,kn),dolu,uz)*var;
      // yakında: doğrama, orta kayıt, denizlik, sıva
      float ic=kutu(f,pn+vec4(.05,-.05,.055,-.055)*(1.-b1),kn)*(1.-b1),orta=mix(.5,.5+.5*step(.5,f.x),b2);
      ic*=1.-kutu(f,vec4(orta-.022,orta+.022,-1.,2.),kn)*(1.-b1);ic*=1.-b2*(1.-smoothstep(.03,.03+kn.x,f.x));ic*=1.-b3*kutu(f,vec4(-1.,2.,.6,.635),kn);
      float dogr=(cam-ic*cam)*(1.-b1)*yk*var,pencere=kutu(vec2(f.x,.5),vec4(pn.xy+vec2(-.03,.03),0.,1.),kn);
      diffuseColor.rgb*=1.+((gur(vec2(w.x*11.,vK.z*24.))-.5)*.09+(gur(vec2(w.x*2.3,vK.z*3.))-.5)*.10)*yk;
      diffuseColor.rgb*=1.+yk*var*(1.-b1)*pencere*(.16*kutu(vec2(.5,f.y),vec4(0.,1.,pn.z-.06,pn.z),kn)-.22*kutu(vec2(.5,f.y),vec4(0.,1.,pn.z-.12,pn.z-.06),kn));
      diffuseColor.rgb*=1.+.2*yk*step(vU-vK.z,.045);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.83,.77),step(w.y,0.)*step(vD.g,vD.r*.55));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.09,.09),b3*(1.-uz)*step(0.,w.y)*step(.1,f.y)*step(f.y,.84)*(1.-step(.13,f.x)*step(f.x,.87)));
      float r1=h2(c+floor(vA*3.+.2)+floor(vY+.5)*3.1),yanik=mix(step(mix(.55,.12,b3),r1),mix(.45,.85,b3),uz);
      diffuseColor.rgb*=1.-.13*step(.93,f.y)*(1.-uz)*step(0.,w.y);
      vec3 cr=mix(vec3(.05,.07,.09),uGok*.55,.25+.45*mix(r1,.5,uz));cr=mix(cr,vD*(.6+.7*mix(r1,.5,uz)),b1*.75);
      float r2=h2(c.yx+floor(vY+.5)*1.7+3.),perde=step(.58,r2)*(1.-b1)*smoothstep(0.,.02,f.y-mix(pn.w,pn.z,fract(r2*9.)*.8));
      cr=mix(cr,vec3(.42,.40,.36),perde*.6*yk);cr*=1.-yk*(1.-b1)*.5*smoothstep(pn.w-.17,pn.w-.04,f.y);cr*=1.+yk*.35*(f.y-.45+.5*(f.x-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(cr,vec3(.02,.025,.04),uGece),cam*.88);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80,.80,.78),vec3(.22,.23,.25),max(b2,b3)),dogr*.9);cam*=1.-dogr;
      isik=cam*yanik*uGece*(1.+1.6*uz)*(.6+.8*fract(r1*7.));
    }
    float secili=step(.5,uSec)*step(abs(vY-uSec),.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,uVurgu,secili*(yn.z>.35?.8:.4));`,
  isima: 'totalEmissiveRadiance+=vec3(.12,.42,1.)*mavi*1.5+vec3(1.,.66,.3)*isik*2.+uVurgu*secili*(.12+uGece*.4);',
});

async function yukle() {
  const resim = u => new Promise((ok, h) => new T.TextureLoader().load(u, x => { x.colorSpace = T.SRGBColorSpace; x.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); ok(x); }, undefined, h));
  const ic = resim('zemin.webp' + SURUM), dis = resim('cevre.webp' + SURUM); ic.catch(() => 0); dis.catch(() => 0);
  const veriSoz = fetch('veri.json' + SURUM).then(c => { if (!c.ok) throw 0; return c.json(); });
  const al = async u => { const c = await fetch(u); if (!c.ok) throw 0; return c; };
  let ham;
  if (window.DecompressionStream) {
    const g = await (await al('kampus.bin.gz' + SURUM)).arrayBuffer(), b = new Uint8Array(g);
    ham = b[0] == 31 && b[1] == 139 ? await new Response(new Blob([g]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : g;
  } else ham = await (await al('kampus.bin' + SURUM)).arrayBuffer();
  V = await veriSoz;
  const D = {}, S = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
  for (const n in V.bolum) { const [t, o, s] = V.bolum[n]; D[n] = new S[t](ham, o, s); }
  const konum = q => { const p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 150 - (i % 3 == 2 ? 40 : 210); return new T.BufferAttribute(p, 3); };
  const geo = (v, f) => { const g = new T.BufferGeometry(); g.setAttribute('position', konum(v)); g.setIndex(new T.BufferAttribute(f, 1)); g.computeVertexNormals(); return g; };
  const ekle = m => { m.castShadow = m.receiveShadow = true; sahne.add(m); return m; };
  // zemin 16 iç karo ve dış halka: yaklaşınca karonun keskin resmi iner
  { const [KN, KP, PAY] = V.karo, ke = V.en / KN, kb = V.boy / KN, f = D.zf, dilim = Array.from({ length: KN * KN + 1 }, () => []), or = (i, e) => (D.zv[f[i] * 3 + e] + D.zv[f[i + 1] * 3 + e] + D.zv[f[i + 2] * 3 + e]) / 450 - 210;
    for (let i = 0; i < f.length; i += 3) { const a = Math.floor((or(i, 0) + V.en / 2) / ke), b = Math.floor((or(i, 1) + V.boy / 2) / kb); dilim[a >= 0 && a < KN && b >= 0 && b < KN ? b * KN + a : KN * KN].push(f[i], f[i + 1], f[i + 2]); }
    const g = geo(D.zv, Uint32Array.from(dilim.flat())), I = await ic, O = await dis, uzak = zeminMalzeme(I, O), mal = dilim.map(() => uzak); let bas = 0; dilim.forEach((q, i) => { g.addGroup(bas, q.length, i); bas += q.length; });
    zeminMesh = new T.Mesh(g, mal); zeminMesh.receiveShadow = true; sahne.add(zeminMesh);
    let inen = 0; const bitti = () => { if (!--inen) tazele(); };       // karoların hepsi inince tek kare çizilir
    const acik = new Map(), enCok = kucukEkran ? 6 : 9;           // en son kullanılan sonda; telefon belleği dolmasın
    karoKur = ({ x, y, R }, m) => {                                // m: açılış uçuşu için önceden, bu noktadan başlayarak indir
      if (!m && innerHeight * r.getPixelRatio() / (.4617 * uzaklik()) < 11) return;
      const ist = []; for (let n = 0; n < KN * KN; n++) { const cx = (n % KN + .5) * ke - V.en / 2, cy = (Math.floor(n / KN) + .5) * kb - V.boy / 2, u = Math.hypot(Math.max(0, Math.abs(cx - x) - ke / 2), Math.max(0, Math.abs(cy - y) - kb / 2)); if (u < R) ist.push([Math.hypot(cx - (m ?? k).x, cy - (m ?? k).y), n, cx, cy]); }
      const soz = [];
      ist.sort((a, b) => a[0] - b[0]).splice(enCok);
      for (const [, n, cx, cy] of ist.reverse()) {
        const v = acik.get(n); if (v) { acik.delete(n); acik.set(n, v); continue; }
        const kayit = {}; acik.set(n, kayit); inen++;
        soz.push(resim(`yakin/${n}.webp${SURUM}`).then(t => { if (acik.get(n) != kayit) return t.dispose(); r.initTexture(t); kayit.t = t; mal[n] = kayit.m = zeminMalzeme(t, O, [cx, cy, ke + 2 * PAY / KP, kb + 2 * PAY / KP]); }, () => { if (acik.get(n) == kayit) acik.delete(n); }).then(bitti));
      }
      for (const [n, v] of acik) { if (acik.size <= enCok) break; acik.delete(n); mal[n] = uzak; v.t?.dispose(); v.m?.dispose(); }
      return Promise.all(soz);
    }; }
  // uzak arazi: Sapanca Gölü ve dağlar
  { const [hu, au, r0, r1] = V.uzak, p = new Float32Array(hu * au * 3), rk = new Float32Array(hu * au * 3), su = new Float32Array(hu * au), ix = [], c = new T.Color();
    for (let i = 0; i < hu; i++) for (let j = 0; j < au; j++) { const n = i * au + j, q = r0 * (r1 / r0) ** (i / (hu - 1)), a = j / au * 2 * Math.PI; p.set([q * Math.cos(a), q * Math.sin(a), D.uz[n] / 50 - 40], n * 3); c.setRGB(D.uc[n * 4] / 255, D.uc[n * 4 + 1] / 255, D.uc[n * 4 + 2] / 255, T.SRGBColorSpace).toArray(rk, n * 3); su[n] = D.uc[n * 4 + 3] / 255; if (i < hu - 1) { const m = i * au + (j + 1) % au; ix.push(n, n + au, m + au, n, m + au, m); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aRenk', new T.BufferAttribute(rk, 3)); g.setAttribute('aSu', new T.BufferAttribute(su, 1)); g.setIndex(ix); g.computeVertexNormals();
    sahne.add(new T.Mesh(g, yama(new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }), { kt: 'attribute vec3 aRenk;attribute float aSu;varying vec3 vR;varying float vW;', kk: 'vR=aRenk;vW=aSu;', pt: 'varying vec3 vR;varying float vW;',
      renk: 'float su=smoothstep(.485,.515,vW);vec2 tr=mat2(.86,.5,-.5,.86)*vK.xy/vec2(11.,6.5);float ta=h2(floor(tr))*step(vK.z,14.);vec3 yer=vR*(.7+.3*gur(vK.xy*.12)+.3*gur(vK.xy*.9))*mix(vec3(1.),mix(vec3(1.12,1.04,.86),vec3(.8,.95,.76),ta),.75*step(vK.z,14.));diffuseColor.rgb=mix(yer,mix(vec3(.05,.16,.24),uGok*.7,.45)*(.95+.1*gur(vK.xy*vec2(.02,.08))),su);', yon: 'normal=normalize(mix(normal,(viewMatrix*vec4(0.,0.,1.,0.)).xyz,su));',
      isima: 'float ev=h2(floor(vK.xy*.35));totalEmissiveRadiance+=vec3(1.,.68,.34)*step(.965,ev)*(1.-su)*uGece*step(vK.z,8.)*smoothstep(1.3,.2,length(fract(vK.xy*.35)*4.-2.))*.9;' }))); }
  const bg = geo(D.bv, D.bf), nb = D.bu.length, cati = new Float32Array(nb * 3), c = new T.Color(), ust = Float32Array.from(D.bu, x => x ? x / 150 - 40 : -99);
  for (let i = 0; i < nb; i++) c.setRGB(D.br[i * 3] / 255, D.br[i * 3 + 1] / 255, D.br[i * 3 + 2] / 255, T.SRGBColorSpace).toArray(cati, i * 3);
  const dv = new Float32Array(nb * 3), st = new Float32Array(nb); for (let i = 0; i < nb; i++) { c.setRGB(D.bd[i * 4] / 255, D.bd[i * 4 + 1] / 255, D.bd[i * 4 + 2] / 255, T.SRGBColorSpace).toArray(dv, i * 3); st[i] = D.bd[i * 4 + 3]; }
  bg.setAttribute('aDuvar', new T.BufferAttribute(dv, 3)); bg.setAttribute('aStil', new T.BufferAttribute(st, 1));
  bg.setAttribute('aUst', new T.BufferAttribute(ust, 1)); bg.setAttribute('aYer', new T.BufferAttribute(Float32Array.from(D.bb), 1)); bg.setAttribute('aCati', new T.BufferAttribute(cati, 3));
  const bn = bg.toNonIndexed(), ac = new Float32Array(D.ba.length * 3); D.ba.forEach((a, i) => ac.fill(a / 10000, i * 3, i * 3 + 3)); bn.setAttribute('aAci', new T.BufferAttribute(ac, 1));
  binaMesh = ekle(new T.Mesh(bn, binaMalzeme(V.kat)));
  // ağaçlar: yuvarlak taçlı ve iğne yapraklı
  const tac = (H, tepe, n = 7, dis = 0) => { const p = [], ix = []; H.forEach(([y, z], h) => { for (let i = 0; i < n; i++) { const a = (i + h * .5) / n * 2 * Math.PI, w = 1 + .12 * Math.sin(i * 2.4 + h * 1.7) * (n == 7 ? 1 : .5) + dis * (i % 2 - .5); p.push(y * w * Math.cos(a), y * w * Math.sin(a), z); } }); p.push(0, 0, tepe); const son = H.length * n;
    for (let h = 0; h < H.length - 1; h++) for (let i = 0; i < n; i++) { const a = h * n + i, b = h * n + (i + 1) % n; ix.push(a, b, b + n, a, b + n, a + n); } for (let i = 0; i < n; i++) ix.push(son - n + i, son - n + (i + 1) % n, son);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Vector3(0, 0, 1), sc = new T.Vector3(), top = D.ag.length / 5, am = agacMalzeme(), ay = agacMalzeme(true), YAKIN = kucukEkran ? 700 : 1300, cift = [];
  // yakın ağaç: aynı biçimin yumrulu taçlı (yuvarlak) ve katmanlı (iğne yapraklı) hâli
  const yumru = (() => { const H = [], N = 9; for (let i = 0; i < N; i++) { const t = (i + .3) / N * Math.PI; H.push([1.02 * Math.sin(t) ** .8 * (1 - .12 * Math.cos(t)), .68 - .8 * Math.cos(t)]); } const g = tac(H, 1.5, 15), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + .10 * Math.sin(x * 5.1 + z * 3.3 + 1) * Math.sin(y * 4.7 - z * 2.1) + .07 * Math.sin(x * 9.7 - y * 8.3 + z * 7.1); p.setXYZ(i, x * q, y * q, .6 + (z - .6) * (.5 + .5 * q)); } g.computeVertexNormals(); return g; })();
  const cam = tac([[.5, .0], [.86, .06], [.5, .5], [.36, .62], [.66, .66], [.36, 1.08], [.25, 1.2], [.45, 1.24], [.18, 1.62]], 2.1, 13, .16);
  for (const [g, b, n, igne, gy] of [[tac([[.55, -.1], [1, .5], [.78, 1.1]], 1.5), 0, V.yuvarlak, 0, yumru], [tac([[.78, .05], [.4, 1.05]], 2.05), V.yuvarlak, top - V.yuvarlak, 1, cam]]) {
    const im = new T.InstancedMesh(g, am, n);
    for (let j = 0; j < n; j++) {
      const [x, y, z, s, t] = D.ag.subarray((b + j) * 5, (b + j) * 5 + 5), u = t / 1000, h1 = (j * 7919 % 101) / 101, h2 = (j * 31 % 17) / 17, b1 = s / 1000;
      im.setMatrixAt(j, M.compose(P.set(x / 150 - 210, y / 150 - 210, z / 150 - 40), Q.setFromAxisAngle(E, j * 2.4), sc.set(b1, b1, b1 * (.9 + .35 * h2))));
      im.setColorAt(j, igne ? c.setHSL(.32 + .05 * h1, .28, .11 + .06 * u + .03 * h2) : c.setHSL(.235 + .06 * h1, .36 + .1 * h2, .115 + .10 * u + .045 * h2));
    }
    im.frustumCulled = false; ekle(im);
    const iy = new T.InstancedMesh(gy, ay, YAKIN); iy.instanceColor = new T.InstancedBufferAttribute(new Float32Array(YAKIN * 3), 3); iy.count = 0; iy.frustumCulled = false; iy.receiveShadow = true; sahne.add(iy); cift.push([im, iy]);
  }
  agacKur = m => {                                             // m: açılış uçuşunda sabit merkez
    const yakin = m || k.d < 150, ox = m ? m.x : k.x + .16 * (kam.position.x - k.x), oy = m ? m.y : k.y + .16 * (kam.position.y - k.y), aday = [], enUzak = 44 ** 2;
    if (yakin) cift.forEach(([im], c) => { const m = im.instanceMatrix.array; for (let j = 0; j < im.count; j++) { const u = (m[j * 16 + 12] - ox) ** 2 + (m[j * 16 + 13] - oy) ** 2; if (u < enUzak) aday.push([u, c, j]); } });
    aday.sort((a, b) => a[0] - b[0]); uOdak.value.set(ox, oy, !yakin ? -1 : Math.sqrt(aday[YAKIN]?.[0] ?? enUzak)); aday.splice(YAKIN);
    cift.forEach(([im, iy], c) => { let n = 0; for (const [, d, j] of aday) if (d == c) { iy.instanceMatrix.array.set(im.instanceMatrix.array.subarray(j * 16, j * 16 + 16), n * 16); iy.instanceColor.array.set(im.instanceColor.array.subarray(j * 3, j * 3 + 3), n++ * 3); } iy.count = n; iy.instanceMatrix.needsUpdate = iy.instanceColor.needsUpdate = true; });
  };
  // otoparklardaki arabalar
  // araba: gövde, camlı kabin, tavan, tekerlekler; renk köşe rengiyle çarpılır
  const ap = [], ar = [], cz = (ab, ac, bb, bc, z0, z1, w0, w1, yan, ust = yan) => { // alt x aralığı, üst x aralığı, yükseklik, yarı en, yan ve üst renk
    const q = [[ab, -w0, z0], [ac, -w0, z0], [ac, w0, z0], [ab, w0, z0], [bb, -w1, z1], [bc, -w1, z1], [bc, w1, z1], [bb, w1, z1]];
    for (const [f, rn] of [[[0, 1, 5, 4], yan], [[1, 2, 6, 5], yan], [[2, 3, 7, 6], yan], [[3, 0, 4, 7], yan], [[4, 5, 6, 7], ust]]) for (const i of [0, 1, 2, 0, 2, 3]) { ap.push(...q[f[i]]); ar.push(...rn); }
  };
  const BOYA = [1, 1, 1], CAM = [.05, .06, .075], LAS = [.025, .025, .025];
  for (const x of [-.2, .2]) for (const y of [-.115, .115]) { const n = ap.length; cz(x - .05, x + .05, x - .04, x + .04, .0, .095, .022, .022, LAS); for (let i = n + 1; i < ap.length; i += 3) ap[i] += y; }
  cz(-.325, .325, -.33, .32, .04, .11, .128, .132, BOYA); cz(-.33, .32, -.315, .27, .11, .15, .132, .118, BOYA); cz(-.27, .13, -.2, .04, .15, .215, .115, .092, CAM, BOYA);
  cz(.318, .326, .318, .324, .085, .108, .11, .11, [1.6, 1.6, 1.5]); cz(-.337, -.328, -.335, -.328, .085, .11, .115, .115, [.5, .02, .02]);
  const AR = [0xe8e8e6, 0xe8e8e6, 0xf4f4f2, 0xb9bcc0, 0xb9bcc0, 0x7d8288, 0x3b3f45, 0x24262a, 0x9c2b26, 0x274a78, 0x4a5a52, 0xd8d2c2], na = D.ar.length / 5;
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ap, 3)); g.setAttribute('color', new T.Float32BufferAttribute(ar, 3)); g.computeVertexNormals();
    const im = new T.InstancedMesh(g, yama(new T.MeshStandardMaterial({ roughness: .4, metalness: .05, vertexColors: true })), na);
    for (let j = 0; j < na; j++) { const [x, y, z, a, k] = D.ar.subarray(j * 5, j * 5 + 5); im.setMatrixAt(j, M.compose(P.set(x / 150 - 210, y / 150 - 210, z / 150 - 40), Q.setFromAxisAngle(E, a / 1000 + (j % 3 ? 0 : Math.PI)), sc.setScalar(1))); im.setColorAt(j, c.set(AR[k])); }
    im.frustumCulled = false; ekle(im); }
  // yol lambaları
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,226,170,.9)'); gr.addColorStop(.12, 'rgba(255,205,120,.75)'); gr.addColorStop(.4, 'rgba(255,170,70,.2)'); gr.addColorStop(1, 'rgba(255,150,50,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const lg = new T.BufferGeometry(), lp = konum(D.la); for (let i = 0; i < lp.count; i++) lp.setZ(i, lp.getZ(i) + .7); lg.setAttribute('position', lp);
  lamba = new T.Points(lg, new T.PointsMaterial({ map: new T.CanvasTexture(cv), size: 20, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); lamba.renderOrder = 2; sahne.add(lamba);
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
const EVRE = [[-9, 0x0a1326, 0x2c3c5c, 0x9fb6ea, 1.1, 0x7f98d0, 0x1c2230, 1.15, 1], [-1, 0x35457a, 0xc79e98, 0xffb088, 1.5, 0xa9acd6, 0x54474a, 1.1, .8], [7, 0x6f9cc8, 0xf0d6b4, 0xffcf98, 3.6, 0xb9cbe6, 0x77694f, 1.15, .06], [22, 0x5f97c9, 0xd3e0e6, 0xffeed6, 3.9, 0xc4d8f0, 0x77705a, 1.25, 0]];
function isikla() {
  const t = new Date(); let [yuk, aci] = gunesYeri(t);
  if (tema == 'gunduz') { yuk = .72; aci = 4.0; } else if (tema == 'gece') { yuk = -.4; aci = 5.4; }
  const de = yuk * 180 / Math.PI; let i = 0; while (i < 2 && de > EVRE[i + 1][0]) i++;
  const A = EVRE[i], B = EVRE[i + 1], u = kisit((de - A[0]) / (B[0] - A[0]), 0, 1), rk = j => new T.Color(A[j]).lerp(new T.Color(B[j]), u), sy = j => kar(A[j], B[j], u);
  gunes.color.copy(rk(3)); gunes.intensity = sy(4); gok.color.copy(rk(5)); gok.groundColor.copy(rk(6)); gok.intensity = sy(7); uGece.value = sy(8);
  if (de < -1) aci = 5.4; const e = Math.max(yuk, .42); // alçak güneşte gölge kampüsü kapatmasın
  gunes.position.set(Math.sin(aci) * Math.cos(e), Math.cos(aci) * Math.cos(e), Math.sin(e)); gunYon.copy(gunes.position); golgeYer();
  if (lamba) { lamba.material.opacity = uGece.value; lamba.visible = uGece.value > .02; }
  const g1 = '#' + rk(1).getHexString(); gv.style.setProperty('--g1', g1); gv.style.setProperty('--g2', '#' + rk(2).getHexString()); uPus.value.copy(rk(2)).convertLinearToSRGB(); uGok.value.copy(rk(1)); gv.classList.toggle('gece', uGece.value > .5);
  document.querySelector('meta[name=theme-color]').content = g1; r.shadowMap.needsUpdate = true; kirli = true;
  const b = $('tema'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIMGE[tema]}</svg>`; b.title = 'Işık: ' + TAD[tema]; b.setAttribute('aria-label', `Işık: ${TAD[tema]}. Değiştir`);
}
// Gölge haritası yalnız görünen yeri kaplar: yaklaştıkça sıklaşır
let golge = { x: 0, y: 0, R: 150 };
function golgeYer() {
  const { x, y, R } = golge, z = R < 150 ? k.z : 0, c = gunes.shadow.camera, y_ = R < 150 ? R + 6 : R;
  gunes.target.position.set(x, y, z); gunes.position.copy(gunYon).multiplyScalar(320).add(gunes.target.position); gunes.target.updateMatrixWorld();
  c.left = c.bottom = -y_; c.right = c.top = y_; c.updateProjectionMatrix(); gunes.shadow.normalBias = Math.max(.05, .14 * R / 150); r.shadowMap.needsUpdate = true;
}
// Ekranda görünen zemini saran daire; ufuk görünüyorsa bütün harita
const KO = new T.Vector3();
function gorunen() {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    KO.set(u, v, .5).unproject(kam).sub(kam.position); if (KO.z > -.02 * KO.length()) return { x: 0, y: 0, R: 150 };
    for (const z of [k.z - 6, k.z + 6]) { const t = (z - kam.position.z) / KO.z, X = kam.position.x + KO.x * t, Y = kam.position.y + KO.y * t, m = Math.min(1, 150 / Math.hypot(X, Y)); a = Math.min(a, X * m); b = Math.max(b, X * m); c = Math.min(c, Y * m); d = Math.max(d, Y * m); }
  }
  return { x: (a + b) / 2, y: (c + d) / 2, R: Math.min(150, Math.hypot(b - a, d - c) / 2) };
}
function golgeSig(g, durdu) {
  const icinde = golge.R == 150 || Math.hypot(g.x - golge.x, g.y - golge.y) + g.R <= golge.R + .5;
  if (icinde && (!durdu || golge.R < g.R * 1.3)) return;
  const R = g.R * (durdu ? 1.05 : 1.6); if (R > 115 && golge.R == 150) return; golge = R > 115 ? { x: 0, y: 0, R: 150 } : { x: g.x, y: g.y, R }; golgeYer();
}
$('tema').onclick = () => { tema = TEMA[(TEMA.indexOf(tema) + 1) % 3]; isikla(); bildir(tema == 'simdi' ? 'Işık şu anki saate göre' : TAD[tema]); };

/* ---------- kamera ---------- */
let ufuk, ucus = 0, kayma = 0, kaymaH = 0;
const dar = () => innerWidth < 700;
const uzaklik = () => { const w = innerWidth, h = innerHeight; return k.d * Math.max(1, 1.12 * h / w * (h > w ? .86 : 1)); };
function kamera() {
  const w = innerWidth, h = innerHeight, D = uzaklik(), cb = Math.cos(k.b);
  kam.up.set(0, k.b > 1.5 ? 1 : 0, k.b > 1.5 ? 0 : 1);
  if (k.b > 1.5) kam.up.set(-Math.sin(k.a), Math.cos(k.a), 0);
  kam.position.set(k.x + D * Math.sin(k.a) * cb, k.y - D * Math.cos(k.a) * cb, k.z + D * Math.sin(k.b)); kam.lookAt(k.x, k.y, k.z);
  if (dar() ? kayma : sec >= 0) kam.setViewOffset(w, h, dar() ? 0 : w < 1000 ? -209 : -110, dar() ? kayma : 0, w, h); else kam.clearViewOffset();
  kam.updateMatrixWorld();
  const u = Math.round(h / 2 - Math.tan(k.b) / Math.tan(kam.fov * Math.PI / 360) * h / 2 - (dar() ? kayma : 0)); if (u != ufuk) gv.style.setProperty('--uf', Math.max(-3 * h, ufuk = u) + 'px');
}
function sinirla() { k.x = kisit(k.x, -100, 114); k.y = kisit(k.y, -92, 92); k.b = kisit(k.b, .12, 1.54); k.d = kisit(k.d, 45, 520); }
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
let E = [], YA = []; const benE = document.createElement('div'); benE.id = 'ben'; benE.innerHTML = '<i></i>'; benE.hidden = true;
function etiketKur() {
  E = V.yerler.map(q => { const e = document.createElement('div'), s = document.createElement('span'); e.className = q.t; s.textContent = q.ad; e.append(document.createElement('i'), s); $('etiketler').append(e); return { e, s }; });
  YA = V.yolad.map(([ad]) => { const e = document.createElement('div'); e.className = 'yolad'; e.textContent = ad; $('etiketler').append(e); return e; });
  $('etiketler').append(benE); document.fonts.ready.then(() => { E.forEach(q => q.g = 0); kirli = true; });
}
function izdus(x, y, z) { P.set(x, y, z).project(kam); return [(P.x + 1) * innerWidth / 2, (1 - P.y) * innerHeight / 2]; }
const KUCUK = new Set(['yeme', 'spor', 'enstitu', 'yurt', 'ulasim']), KUCUKYER = new Set(['trugo', 'manzara', 'otopark-insan', 'ptt', 'atm', 'osym', 'isitma', 'basimevi', 'genc-ofis', 'kampus-hotel']);
function etiketle() {
  const w = innerWidth, h = innerHeight, dolu = ['bul', 'kart', 'araclar', 'hakkindaac'].map(i => $(i).getBoundingClientRect()).filter(b => b.width).map(b => [b.left, b.top, b.right, b.bottom]), yakin = k.d < 240, sira = V.yerler.map((_, i) => i); if (sec >= 0) { sira.splice(sec, 1); sira.unshift(sec); }
  for (const n of sira) {
    const q = V.yerler[n], u = E[n], [x, y] = izdus(q.x, q.y, q.z + .5), s = n == sec, dis = x < -20 || x > w + 20 || y < 0 || y > h;
    if (dis) { u.e.style.display = 'none'; continue; }
    u.e.style.display = ''; u.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (!u.g) { u.e.classList.remove('nokta'); u.g = u.s.offsetWidth || 120; }
    const g = u.g / 2 + 4, a = [x - g, y - 34, x + g, y - 3], kucuk = !s && !yakin && (KUCUK.has(q.t) || KUCUKYER.has(q.k)), cak = !s && (kucuk || a[0] < 0 || a[2] > w || dolu.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]));
    u.e.classList.toggle('sec', s); u.e.classList.toggle('nokta', cak); u.e.classList.toggle('ufak', kucuk); if (!cak) dolu.push(a);
  }
  V.yolad.forEach(([, X, Y, Z], i) => { const [x, y] = izdus(X, Y, Z), e = YA[i], a = [x - 52, y - 9, x + 52, y + 9], g = k.d < 300 && a[0] > 0 && a[2] < w && y > 0 && y < h && !dolu.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]); e.style.display = g ? '' : 'none'; if (g) { dolu.push(a); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } });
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
    uc({ x: q.x, y: q.y, z: q.z, d: uzak ? 150 : Math.min(k.d, 210), b: kisit(k.b, .55, 1.1) }, uzak ? 1300 : 700);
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
    const kel = q.split(' '); V.yerler.map((y, n) => { const ad = sade(y.ad), hep = ` ${ad} ${sade(y.ac)} ${sade(y.ara)} ${sade(TUR[y.t])}`; return [(kel.every(w => hep.includes(' ' + w)) ? (ad == q ? 0 : ad.startsWith(q) ? 1 : kel.every(w => (' ' + ad).includes(' ' + w)) ? 2 : 3) : kel.every(w => hep.includes(w)) && q.length > 2 ? 4 : 9) + ((y.t == 'yeme' && ad != q && !/kantin|yeme|kafe/.test(q)) || (y.t == 'ulasim' && !/durak|otobus/.test(q)) ? 2.5 : 0), n]; })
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
// Gölden kampüse tek süzülüş. Durak: [sn, a, b, kameranın gerçek uzaklığı, x, y, z]; aralar hızı kesilmeyen eğriyle geçilir.
const TURMERKEZ = { x: 4, y: 14 }, TURSN = 6.8, TURAD = [['cami', 1.5, 3.0], ['kutuphane', 2.7, 4.3], ['m3', 3.9, 5.3]];
let turT = -1, agir = 0, turE;
function turYolu(t) {
  const dik = innerHeight > innerWidth, g = genel(), f = uzaklik() / k.d, y = dik ? 1.65 : 1;
  const Y = [[0, 2.3, .15, dik ? 330 : 215, 8, 22, dik ? 27 : 25], [2.1, 1.98, .27, 84 * y, dik ? 27 : 20, dik ? 40 : 28, 23], [3.6, 1.2, .35, 52 * y, 3, 15, 23], [4.8, .42, .43, 66 * y, -4, 14, 22], [TURSN, g.a, g.b, g.d * f, g.x, g.y, g.z]].map(q => [q[0], q[1], q[2], Math.log(q[3]), ...q.slice(4)]);
  let i = 0; while (i < Y.length - 2 && t > Y[i + 1][0]) i++;
  const A = Y[i], B = Y[i + 1], s = B[0] - A[0], u = kisit((t - A[0]) / s, 0, 1), eg = (j, n) => j == Y.length - 1 ? 0 : j == 0 ? (Y[1][n] - Y[0][n]) / (Y[1][0] - Y[0][0]) * .6 : (Y[j + 1][n] - Y[j - 1][n]) / (Y[j + 1][0] - Y[j - 1][0]);
  const h = [1, 2, 3, 4, 5, 6].map(n => (2 * u ** 3 - 3 * u * u + 1) * A[n] + (u ** 3 - 2 * u * u + u) * s * eg(i, n) + (3 * u * u - 2 * u ** 3) * B[n] + (u ** 3 - u * u) * s * eg(i + 1, n));
  const yk = agir * Math.sin(Math.PI * kisit(t / TURSN, 0, 1));              // telefon yetişemiyorsa daha yüksekten geç
  return { a: h[0], b: h[1] + .22 * yk, d: Math.exp(h[2]) * (1 + .5 * yk) / f, x: h[3], y: h[4], z: h[5] };
}
function turAdlari() {
  turE ??= TURAD.map(([ad]) => { const q = V.yerler.find(q => q.k == ad), e = document.createElement('div'), s = document.createElement('span'); e.className = q.t; s.textContent = q.ad.split(',')[0]; e.append(s); $('turad').append(e); return { q, e }; });
  turE.forEach(({ q, e }, i) => { const [, t0, t1] = TURAD[i], o = turT < t0 || turT > t1 ? 0 : yum(Math.min(1, (turT - t0) / .35, (t1 - turT) / .35)); e.style.opacity = o; if (o) { const [x, y] = izdus(q.x, q.y, q.z + .3); e.style.transform = `translate(${x.toFixed(1)}px,${(y + 10 * (1 - o)).toFixed(1)}px)`; } });
}
// Başlık küçülüp arama kutusuna kayar, kutu onun yerinde belirir
function baslikTasi() {
  if (gv.classList.contains('bitis')) return; const h = document.querySelector('#acilis h1'), m = document.createRange(); m.selectNodeContents(h); const a = m.getBoundingClientRect(), o = h.getBoundingClientRect(), b = $('kutu').getBoundingClientRect(), s = 20 / parseFloat(getComputedStyle(h).fontSize);
  h.style.transform = `translate(${b.left + 46 - o.left - (a.left - o.left) * s}px,${b.top + (b.height - o.height * s) / 2 - o.top}px) scale(${s})`; gv.classList.add('bitis');
}
function tur() {
  const no = ++ucus; let t0, son;
  const adim = t => {
    if (no != ucus) return; t0 ??= t; if (son && t > son) agir = kisit(agir + (t - son > 45 && t - t0 > 300 ? 1 : -.5) * (t - son) / 1200, 0, 1); son = t;
    turT = (t - t0) / 1000; Object.assign(k, turYolu(Math.min(turT, TURSN))); kirli = true; gv.classList.toggle('ucusta', turT > 1.7); if (turT > TURSN - 1.05) baslikTasi();
    if (turT < TURSN) requestAnimationFrame(adim); else turBitir(true);
  };
  requestAnimationFrame(adim); setTimeout(() => no == ucus && turBitir(), TURSN * 1000 + 3000);          // sekme arkadaysa takılı kalmasın
}
function turBitir(vardi) {
  if (!gv.classList.contains('tur')) return; gv.classList.remove('tur'); gv.classList.add('sirali'); turT = -1; turE?.forEach(q => q.e.style.opacity = 0); setTimeout(() => gv.classList.remove('sirali', 'bitis', 'ucusta'), 1500);
  if (vardi === true) { ucus++; kirli = true; } else uc(genel(), 1100);
  let g; try { g = localStorage.ipucu; localStorage.ipucu = 1; } catch { } if (!g) bildir(matchMedia('(pointer:coarse)').matches ? 'Tek parmakla döndür, iki parmakla kaydır ve yaklaştır' : 'Sürükleyerek döndür, sağ tuşla kaydır, tekerlekle yaklaştır');
}
$('gec').onclick = turBitir;
// Hareket ederken dk (telefon yetişemezse kademeli düşer), durunca tam çözünürlük
let tam = 1;
function boyut() {
  const o = devicePixelRatio, w = innerWidth, h = innerHeight; dk = Math.min(o, 2); tam = Math.max(dk, Math.min(o < 2 ? 2 : o, 3, Math.sqrt(8e6 / (w * h))));
  r.setPixelRatio(dk); r.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); kirli = true;
}
addEventListener('resize', boyut);
function ciz(durdu) {
  kamera(); golgeSig(gorunen(), durdu); if (lamba) lamba.material.size = 20 * kisit(k.d / 240, .3, 1); r.render(sahne, kam); if (!gv.classList.contains('tur')) etiketle(); else if (turT >= 0) turAdlari();
}
let onceki = 0, yavas = 0, sonKare = 0, durgun = false;
function yerles() { durgun = true; if (r.getPixelRatio() != tam) r.setPixelRatio(tam); kamera(); agacKur(); karoKur(gorunen()); ciz(true); }
function tazele() { if (durgun) { durgun = false; sonKare = 0; } }   // yeni karo geldi: hareketsizsek bir kare daha
function dongu(t) {
  if (kirli) {
    kirli = false; if (durgun) { durgun = false; if (r.getPixelRatio() != dk) r.setPixelRatio(dk); } ciz(); sonKare = t;
    const f = t - onceki; yavas = f > 42 && f < 400 ? yavas + 1 : Math.max(0, yavas - 2); if (yavas > 24) { yavas = 0; tam = Math.min(tam, Math.max(1, devicePixelRatio)); if (dk > 1) { dk = Math.max(1, dk * .75); r.setPixelRatio(dk); kirli = true; } }
  } else if (!durgun && t - sonKare > (tus.size ? 700 : 160)) yerles();   // parmak ekrandayken acele etme
  onceki = t; requestAnimationFrame(dongu);
}

yukle().then(() => {
  const s = new URLSearchParams(location.search), n = V.yerler.findIndex(q => q.k == s.get('yer')); if (TEMA.includes(s.get('isik'))) tema = s.get('isik');
  boyut(); isikla(); etiketKur(); setInterval(() => tema == 'simdi' && isikla(), 60000);
  if (n >= 0 || AZ || s.has('tursuz')) { gv.classList.remove('tur'); Object.assign(k, genel()); if (n >= 0) secim(n, true); }
  else {
    const no = ucus;
    $('durum').textContent = 'Fakülteni, dersliğini, kantinini bul'; $('gec').hidden = false;
    Object.assign(k, turYolu(0)); agacKur(TURMERKEZ);
    Promise.race([karoKur({ ...TURMERKEZ, R: 30 }, TURMERKEZ), new Promise(r => setTimeout(r, 1500))]).then(() => no == ucus && tur());
  }
  ciz(); gv.classList.remove('yukleniyor');
  requestAnimationFrame(dongu); window.HAZIR = true;
}).catch(h => { console.error(h); $('durum').textContent = 'Kampüs yüklenemedi. Bağlantını kontrol edip sayfayı yenile.'; });
