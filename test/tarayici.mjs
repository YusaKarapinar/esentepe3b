// Başsız Chrome'u DevTools protokolüyle sürer. Paket gerekmez, node 22+ ve google-chrome yeter.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff': 'font/woff' };
export const bek = ms => new Promise(r => setTimeout(r, ms));
export function sunucu(kok) {                                    // boş bir portta, önbelleksiz
  const s = http.createServer((q, c) => {
    const y = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(kok, y.endsWith('/') ? y + 'index.html' : y);
    fs.readFile(f, (h, b) => { c.writeHead(h ? 404 : 200, { 'Content-Type': TUR[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); c.end(h ? '' : b); });
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r({ adres: `http://127.0.0.1:${s.address().port}/`, kapat: () => { s.close(); s.closeAllConnections(); } })));
}
// Sahne ekran kartında çizilir; kart yoksa Chrome kendiliğinden yazılımla (swiftshader) çizer: aynı sonuç, işlemci dolar.
export async function ac(w, h, mobil, yogunluk = mobil ? 2 : 1) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'esentepe3b-')), pf = path.join(dizin, 'DevToolsActivePort');
  const p = spawn('google-chrome', ['--headless=new', '--no-first-run', '--use-angle=gl-egl', '--enable-unsafe-swiftshader', '--user-data-dir=' + dizin, '--remote-debugging-port=0', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  const bitti = new Promise(r => p.on('exit', r)), son = async () => { p.kill(); await bitti; fs.rmSync(dizin, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); };
  let t; for (let i = 0; i < 100 && !t; i++) { try { const port = fs.readFileSync(pf, 'utf8').split('\n')[0]; t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type == 'page'); } catch { } if (!t) await bek(100); }
  if (!t) { await son(); throw Error('Chrome açılmadı'); }
  const s = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => s.onopen = r); let id = 0; const b = new Map(), hata = [];
  s.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) { b.get(m.id)?.(m); b.delete(m.id); }
    if (m.method == 'Runtime.exceptionThrown') hata.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method == 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) hata.push(m.params.args.map(a => a.value || a.description).join(' ').slice(0, 900));
  };
  const c = (method, params = {}) => new Promise(r => { b.set(++id, r); s.send(JSON.stringify({ id, method, params })); });
  await c('Network.enable'); await c('Network.setCacheDisabled', { cacheDisabled: true }); await c('Runtime.enable'); await c('Page.enable');
  await c('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: yogunluk, mobile: mobil }); if (mobil) await c('Emulation.setTouchEmulationEnabled', { enabled: true });
  const o = {
    c, hata, bek, son,
    js: async x => { const q = await c('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (q.result.exceptionDetails) throw Error(x.slice(0, 80) + ' ' + q.result.exceptionDetails.exception.description); return q.result.result.value; },
    git: async u => { await c('Page.navigate', { url: u }); for (let i = 0; i < 200; i++) { await bek(150); try { if (await o.js('window.HAZIR===true')) return; } catch { } } throw Error('açılmadı ' + hata.join('\n') + await o.js('document.getElementById("durum")?.textContent')); },
    cek: async f => fs.writeFileSync(f, Buffer.from((await c('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')),
  };
  return o;
}
