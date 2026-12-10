// Herramienta (probe): screenshots de GD-Index con Edge headless + CDP (sin deps).
// Requiere: mock-server en :8137 y Edge headless ya corriendo con CDP en :9222
// (lo lanza el wrapper de PowerShell; spawn desde node queda vetado por el sandbox).
// Uso: node probe/screenshot.mjs  -> guarda PNGs en probe/evidencia/
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const PORT = 9222;
const APP = "http://localhost:8137";
const OUT = join(process.cwd(), "probe", "evidencia");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Esperar a que CDP conteste
let version = null;
for (let i = 0; i < 20 && !version; i++) {
  await sleep(500);
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    version = await r.json();
  } catch {}
}
if (!version) { console.error("CDP no respondió"); process.exit(1); }

// Target nuevo
let target;
try {
  target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(APP)}`, { method: "PUT" })).json();
} catch {
  target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(APP)}`)).json();
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));

let msgId = 0;
const pending = new Map();
const handlers = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  } else if (m.method && handlers.has(m.method)) {
    handlers.get(m.method)(m.params);
  }
};
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
const on = (method, fn) => handlers.set(method, fn);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error("JS: " + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result?.value;
};
const waitFor = async (expr, timeoutMs = 15000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (await evaluate(expr)) return true;
    await sleep(250);
  }
  throw new Error("timeout esperando: " + expr);
};

let loaded = false;
on("Page.loadEventFired", () => (loaded = true));
await send("Page.navigate", { url: APP });
await waitFor("document.readyState === 'complete'");
await waitFor("document.fonts.status === 'loaded'");
await sleep(400);

const shot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  await writeFile(join(OUT, name), Buffer.from(data, "base64"));
  console.log("OK", name);
};

// 01 — vista lista (ES), raíz "Mi Drive"
await waitFor("document.querySelectorAll('.file-row').length >= 8");
await sleep(600);
await shot("01-lista.png");

// 02 — vista grilla con miniaturas
await evaluate(`document.getElementById('viewToggleBtn').click()`);
await waitFor(`[...document.querySelectorAll('.grid-thumb')].every(i => i.complete && i.naturalWidth > 0)`);
await sleep(500);
await shot("02-grilla.png");

// 03 — búsqueda global (volver a lista primero)
await evaluate(`document.getElementById('viewToggleBtn').click()`);
await sleep(200);
await evaluate(`(() => {
  const s = document.getElementById('searchInput');
  s.value = 'blade';
  s.dispatchEvent(new Event('input', { bubbles: true }));
})()`);
await waitFor(`document.querySelector('.crumb.current')?.textContent.includes('Resultados') && document.querySelectorAll('.file-row').length >= 1`);
await sleep(600);
await shot("03-busqueda.png");

// 04 — modal de preview con video (m3u visible)
await evaluate(`(() => {
  const s = document.getElementById('searchInput');
  s.value = '';
  s.dispatchEvent(new Event('input', { bubbles: true }));
})()`);
await waitFor("document.querySelectorAll('.file-row').length >= 8");
await evaluate(`(() => {
  const row = [...document.querySelectorAll('.file-row')].find(r => r.textContent.includes('Blade Runner'));
  row.click();
})()`);
await waitFor("(() => { const v = document.querySelector('#modalBody video'); return v && v.readyState >= 2; })()");
await evaluate(`(() => { const v = document.querySelector('#modalBody video'); v.muted = true; v.currentTime = 3.2; return new Promise(r => v.addEventListener('seeked', r, { once: true })); })()`);
await sleep(600);
await shot("04-modal-video.png");

// 05 — versión EN
await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
await sleep(300);
await evaluate(`document.getElementById('langToggleBtn').click()`);
await sleep(500);
await shot("05-english.png");

ws.close();
process.exit(0);
