// Kullanım: node test/test.mjs [grup,grup] [--kok <site klasörü>]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ac, sunucu, bek } from './tarayici.mjs';
const arg = process.argv.slice(2), ki = arg.indexOf('--kok'), KOK = path.resolve(ki >= 0 ? arg.splice(ki, 2)[1] : path.join(import.meta.dirname, '..')), secili = arg[0]?.split(',');
const S = await sunucu(KOK), U = S.adres, CIKTI = path.join(os.tmpdir(), 'esentepe3b-test'); fs.mkdirSync(CIKTI, { recursive: true });
const YER = fs.readFileSync(path.join(KOK, 'araclar/yerler.txt'), 'utf8').split('\n').filter(s => s && s[0] != '#').length;
let hatali = 0;
// Kamera kare kare ilerler; yavaş makinede kare gecikir. Bu yüzden saate değil, art arda değişmeyen 8 kareye bakılır.
const dur = t => t.js("new Promise((r,h)=>{const s=performance.now();let o='',n=0;const a=()=>{const y=JSON.stringify([k,kayma]);n=y==o?n+1:0;o=y;if(n>=8)r();else if(performance.now()-s>40000)h(Error('kamera durmadı'));else requestAnimationFrame(a)};requestAnimationFrame(a)})");
const yaz = (t, s) => t.js(`(()=>{const a=$('ara');a.focus();a.value=${JSON.stringify(s)};a.dispatchEvent(new Event('input'));return secenek.map(b=>b.firstChild.firstChild.textContent+'|'+(b.querySelector('small')?.textContent||''))})()`);
const resim = (t, ad) => t.cek(path.join(CIKTI, ad + '.png'));
// Çizimi hafif tutmak için (ekran kartı yoksa işlemci çizer): ekran görüntüsü ve dokunma grupları gerçek telefon gibi 2x, kalanı 1x çizilir (durunca keskin kare dahil; onu yakin grubu dener).
const TEL = [390, 844, true], TEL1 = [390, 844, true, 1];

const GRUP = {
  arama: [TEL, async (t, ok) => {
    await t.git(U + '?tursuz&isik=gunduz');
    let q = await yaz(t, ''); ok('boşken bütün yerler', q.length == YER, q.length); await resim(t, 'liste');
    q = await yaz(t, '3203'); ok('3203', q.length == 1 && q[0] == '3203|M3 Blok, 2. kat', q);
    for (const [a, b] of [['7316-A', '7316 A|M7 Blok, 3. kat'], ['5002', '5002|M5 Blok'], ['M3 3104', 'M3 3104|M3 Blok, 1. kat'], ['S2 301', 'S2 301|Siyasal Bilgiler Fakültesi, S2 Blok'], ['derslik 8101', 'DERSLIK 8101|M8 Blok, 1. kat']]) { q = await yaz(t, a); ok(a, q[0] == b, q[0]); }
    for (const a of ['1203', '2101', '9203', '3903', 'zzzz']) { q = await yaz(t, a); ok(a + ' tahmin etmez', !q.length, await t.js("$('sonuc').textContent.slice(0,40)")); }
    for (const [a, b] of [['muhendislik', 'M1'], ['MÜHENDİSLİK', 'M1'], ['bilgisayar', 'Bilgisayar ve'], ['işletme', 'İşletme Fakültesi'], ['ISLETME', 'İşletme Fakültesi'], ['iletişim', 'İletişim'], ['kantin', 'Merkez Kantin'], ['hazırlık', 'Yabancı Diller'], ['çarşı', 'Kampüs Çarşı'], ['inşaat', 'M8'], ['m8', 'M8 Blok'], ['erasmus', 'SAÜSEM'], ['yemekhane', ''], ['taş kafe', 'Taş Kafe'], ['genç ofis', 'Genç Ofis'], ['lumo', 'Lumo'], ['tramvay', 'SAÜ Tramvay'], ['kahve keyfi', 'Taş Kafe'], ['ahsap', 'Ahşap Kafe'], ['durak', 'Durak'], ['otobüs', ''], ['lokal', 'SAÜ Personel'], ['ford', 'Ford Otosan'], ['giriş', 'Ana Giriş'], ['yazılım', ''], ['ptt', 'PTT'], ['tömer', 'TÖMER'], ['helikopter', 'Helikopter'], ['manzara', 'Sapanca'], ['hotel', 'Kampüs Hotel'], ['mediko', 'Mediko'], ['kahve', '']]) { q = await yaz(t, a); ok('ara ' + a, q.length && q[0].startsWith(b), q.slice(0, 3).map(x => x.split('|')[0]).join(', ')); }
  }],
  secim: [TEL1, async (t, ok) => {
    await t.git(U + '?tursuz&isik=gunduz');
    await yaz(t, 'hukuk'); await t.c('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await t.bek(500); await dur(t);
    ok('Enter seçer', await t.js('V.yerler[sec]?.k') == 'hukuk'); ok('liste kapanır', await t.js("$('sonuc').hidden")); ok('adres', (await t.js('location.search')).includes('yer=hukuk'), await t.js('location.search')); ok('başlık', (await t.js('document.title')).startsWith('Hukuk'));
    const p = await t.js('(()=>{kamera();const q=V.yerler[sec];return izdus(q.x,q.y,q.z)})()'); ok('seçilen bina kart ve arama arasında', Math.abs(p[0] - 195) < 4 && p[1] > 70 && p[1] < await t.js("$('kart').getBoundingClientRect().top"), p.map(Math.round));
    ok('harita linki', /query=40\.74\d+,30\.33\d+/.test(await t.js("$('kharita').href")), await t.js("$('kharita').href"));
    await t.js("navigator.share=undefined;Object.defineProperty(navigator,'clipboard',{value:{writeText:async u=>{window.kop=u}}});secim(V.yerler.findIndex(q=>q.k=='m5'));$('kpaylas').click()"); await t.bek(400); ok('paylaşınca link kopyalanır', (await t.js('window.kop')).endsWith('yer=m5'), await t.js('window.kop'));
  }],
  dokunma: [TEL, async (t, ok) => {
    await t.git(U + '?yer=m3&isik=gunduz'); await dur(t); ok('linkle açılır', await t.js('V.yerler[sec].k') == 'm3');
    const vur = async (x, y) => { await t.c('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await t.c('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.bek(1800); };
    let p = await t.js("(()=>{const q=V.yerler.find(q=>q.k=='kutuphane');return izdus(q.x,q.y+.6,q.z-.2)})()"); await vur(p[0] + 9, p[1] + 7); ok('binaya dokununca seçer', await t.js('V.yerler[sec]?.k') == 'kutuphane', await t.js("V.yerler[sec]?.k||'yok'"));
    await dur(t); p = await t.js("(()=>{const i=V.yerler.findIndex((q,i)=>i!=sec&&E[i].e.style.display!='none'&&!E[i].e.classList.contains('nokta'));const b=E[i].s.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,V.yerler[i].k]})()"); await vur(p[0], p[1]); ok('etikete dokununca seçer', await t.js('V.yerler[sec]?.k') == p[2], p[2]);
    await t.js("$('kartkapat').click()"); await t.bek(500); ok('kart kapanır', await t.js("$('kart').hidden&&sec==-1&&!location.search.includes('yer')"));
  }],
  hareket: [TEL1, async (t, ok) => {
    await t.git(U + '?yer=m3&isik=gunduz'); await dur(t);
    const d = await t.js('k.d'), T2 = (a, b) => [{ x: 195 - a, y: 400, id: 0 }, { x: 195 + b, y: 400, id: 1 }]; await t.c('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: T2(30, 30) }); for (let i = 1; i < 9; i++) await t.c('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: T2(30 + i * 9, 30 + i * 9) }); await t.c('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.bek(200); ok('iki parmakla yaklaşır', await t.js('k.d') < d * .6, Math.round(d) + '→' + Math.round(await t.js('k.d')));
    const a = await t.js('k.a'); await t.c('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 400 }] }); for (let i = 1; i < 6; i++) await t.c('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 + i * 15, y: 400 }] }); await t.c('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); ok('tek parmakla döner', Math.abs(await t.js('k.a') - a) > .2);
  }],
  genel: [TEL1, async (t, ok) => {
    await t.git(U + '?yer=m3&isik=gunduz'); await dur(t); await t.js('k.d=45;kirli=true;0');
    await t.js("$('genel').click()"); await dur(t); ok('tüm kampüs', Math.abs(await t.js('k.d') - 330) < 1, await t.js('k.d'));
  }],
  yakin: [TEL, async (t, ok) => {
    await t.git(U + '?yer=m3&isik=gunduz'); await dur(t); const bekle = async x => { for (let i = 0; i < 80; i++) { if (await t.js(x)) return true; await t.bek(250); } return false; };
    await t.js("dk=1;k.d=45;kirli=true;new Promise(r=>{const a=()=>durgun||kirli?requestAnimationFrame(a):r(0);a()})"); ok('hareket düşük çözünürlükle başlasa da durunca tam çözünürlüğe çıkar', await bekle('durgun&&r.getPixelRatio()==tam&&tam>=2'), await t.js('r.getPixelRatio()+"/"+tam'));
    ok('yakın zemin karosu iner', await bekle('durgun&&new Set(zeminMesh.material).size>1'), await t.js('new Set(zeminMesh.material).size-1'));
    ok('yakın ağaçlar çizilir', await t.js('uOdak.value.z>5'), await t.js('Math.round(uOdak.value.z)')); ok('gölge görünen yere sıkışır', await t.js('golge.R<110'), await t.js('Math.round(golge.R)')); await resim(t, 'yakin');
    await t.js("$('genel').click()"); await dur(t); ok('uzaklaşınca gölge bütün haritayı kaplar', await bekle('durgun&&golge.R==150&&uOdak.value.z<0'), await t.js('golge.R'));
  }],
  gece: [TEL, async (t, ok) => {
    await t.git(U + '?tursuz&isik=gunduz');
    await t.js("$('tema').click()"); ok('gece modu', await t.js("tema=='gece'&&document.body.classList.contains('gece')")); await t.bek(800); await resim(t, 'gece'); await t.js("$('hakkindaac').click()"); await t.bek(300); await resim(t, 'hakkinda');
  }],
  konum: [TEL1, async (t, ok) => {
    const o = U.slice(0, -1); await t.c('Browser.grantPermissions', { origin: o, permissions: ['geolocation'] }); await t.c('Emulation.setGeolocationOverride', { latitude: 40.74165, longitude: 30.3321, accuracy: 12 }); await t.git(U + '?tursuz&isik=gunduz');
    await t.js("$('konum').click()"); await t.bek(2500); const u = await t.js("ben&&[ben.x,ben.y,...(()=>{const q=V.yerler.find(q=>q.k=='kutuphane');return [q.x,q.y]})()]"); ok('konum kütüphanenin yanında', u && Math.hypot(u[0] - u[2], u[1] - u[3]) < 3, u); await resim(t, 'konum'); await t.js("$('konum').click()"); ok('tekrar basınca kapanır', await t.js('ben===null&&konumNo===null'));
    await t.c('Emulation.setGeolocationOverride', { latitude: 41.01, longitude: 28.97, accuracy: 12 }); await t.js("$('konum').click()"); await t.bek(1500); ok('kampüs dışı', (await t.js("$('bildirim').textContent")).includes('dışındasın') && await t.js('konumNo===null'));
    await t.c('Browser.resetPermissions'); await t.c('Browser.setPermission', { permission: { name: 'geolocation' }, setting: 'denied', origin: o }); await t.js("$('konum').click()"); await t.bek(900); ok('izin yok', (await t.js("$('bildirim').textContent")).includes('izni'), await t.js("$('bildirim').textContent"));
  }],
  tur: [[1400, 860, false], async (t, ok) => {
    await t.git(U + '?isik=gunduz'); ok('tur başlar', await t.js("document.body.classList.contains('tur')")); for (let i = 0; i < 100 && await t.js("document.body.classList.contains('tur')"); i++) await t.bek(250); await t.bek(1800); ok('tur biter', await t.js("!document.body.classList.contains('tur')")); await dur(t); ok('tur genel görünümde biter', await t.js("Object.entries(genel()).every(([n,x])=>Math.abs(k[n]-x)<.01)")); await resim(t, 'masaustu');
    ok('uçuş boyunca kamera sıçramaz', await t.js("(()=>{agir=0;let o=turYolu(0);for(let s=.02;s<=TURSN+.02;s+=.02){const y=turYolu(s);if(Math.abs(y.a-o.a)>.03||Math.abs(y.b-o.b)>.012||Math.abs(Math.log(y.d/o.d))>.035||Math.hypot(y.x-o.x,y.y-o.y)>.6)return false;o=y}return true})()"));
    ok('uçuşta gösterilen adlar listede var', await t.js("TURAD.every(([a])=>V.yerler.some(q=>q.k==a))"));
    await t.js("localStorage.tur = '1'"); // Eski sürümde turu izleyen ziyaretçi
    await t.git(U + '?isik=gunduz');
    for (let i = 0; i < 100 && await t.js("document.body.classList.contains('tur')"); i++) await t.bek(250);
    await dur(t);
    ok('ikinci girişte de tam uçuş tamamlanır', await t.js("!document.body.classList.contains('tur') && turE?.length === TURAD.length && Object.entries(genel()).every(([n,x])=>Math.abs(k[n]-x)<.01)"));
  }],
  turgec: [[1400, 860, false], async (t, ok) => { await t.git(U + '?isik=gunduz'); await t.js("$('gec').click()"); ok('tur geçilir', await t.js("!document.body.classList.contains('tur')")); }],
  yatay: [[740, 360, true], async (t, ok) => { await t.git(U + '?yer=siyasal-s1&isik=gunduz'); await t.bek(2500); await resim(t, 'yatay'); ok('yatay telefon açılır', await t.js('V.yerler[sec].k') == 'siyasal-s1'); }],
  kucuk: [[320, 568, true], async (t, ok) => { await t.git(U + '?yer=sanat-a&isik=gunduz'); await t.bek(2500); await resim(t, 'kucuk'); ok('320 taşma yok', await t.js('document.documentElement.scrollWidth<=320')); }],
  // Aşağıdakiler bilerek hata üretir; veri gelmeyince konsola hata yazılması beklenir.
  verisiz: [TEL1, async (t, ok) => { await t.c('Network.setBlockedURLs', { urls: ['*veri.json*'] }); await t.c('Page.navigate', { url: U }); await t.bek(3500); const m = await t.js("document.getElementById('durum').textContent"); ok('veri gelmezse mesaj', m.includes('yüklenemedi'), m); t.hata.length = 0; }],
  eski: [TEL1, async (t, ok) => { await t.c('Page.addScriptToEvaluateOnNewDocument', { source: 'delete window.DecompressionStream' }); await t.git(U + '?tursuz'); const n = await t.js('window.DecompressionStream?-1:V.yerler.length'); ok('eski tarayıcı yedeği', n == YER, n); }],
  yavas: [TEL1, async (t, ok) => { await t.c('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }); const t0 = Date.now(); await t.git(U + '?tursuz'); ok('yavaş 3G (1,6 Mbit) açılış', true, ((Date.now() - t0) / 1000).toFixed(1) + ' sn'); }],
  link: [TEL1, async (t, ok) => { await t.git(U + '?yer=yokboyle'); ok('bilinmeyen link', await t.js('sec==-1')); }],
};

const bilinmeyen = (secili || []).filter(a => !GRUP[a]); if (bilinmeyen.length) { console.error('Bilinmeyen grup:', bilinmeyen.join(), '\nGruplar:', Object.keys(GRUP).join()); process.exit(2); }
async function kos(ad) {
  const [boy, f] = GRUP[ad], sat = [], ok = (a, b, c = '') => { if (!b) hatali++; sat.push((b ? 'OK   ' : 'HATA ') + a + (c !== '' ? ' [' + c + ']' : '')); }, t0 = Date.now(); let t;
  try { t = await ac(...boy); if (boy[3] == 1) { const g = t.git; t.git = async u => { await g(u); await t.js('tam=dk;0'); }; } await f(t, ok); } catch (e) { ok(ad + ' ' + e.message, false); }
  if (t) { ok(ad + ' konsol temiz', !t.hata.length, t.hata.slice(0, 2).join('|')); await t.son(); }
  console.log(`-- ${ad} (${((Date.now() - t0) / 1000).toFixed(0)} sn)\n` + sat.join('\n'));
}
// Gruplar birbirinden bağımsız. Aynı anda en çok 3 tarayıcı (her biri birden çok çekirdek kullanabilir) ve düşük öncelik: test sürerken makine kullanılabilir kalsın.
os.setPriority(10);
const sira = ['tur', 'yakin', 'hareket', 'dokunma', 'konum', 'yavas', 'arama', 'genel', 'secim', ...Object.keys(GRUP)].filter((a, i, d) => d.indexOf(a) == i && (!secili || secili.includes(a)));
await Promise.all(Array.from({ length: 3 }, async () => { for (let a; a = sira.shift();) await kos(a); }));
S.kapat(); console.log(hatali ? hatali + ' HATA' : 'HEPSİ GEÇTİ', '· ekran görüntüleri', CIKTI); process.exitCode = hatali ? 1 : 0;
