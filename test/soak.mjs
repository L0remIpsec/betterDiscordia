// Soak test: a busy React "Discord" for N seconds with the built plugin running.
// Usage: node --expose-gc test/soak.mjs [seconds] [off]
// Reports heap growth and the plugin's scan cost. "off" runs the same churn without the plugin, for a baseline.
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const SECONDS = Number(process.argv[2] ?? 30);
const OFF = process.argv[3] === 'off';
const CODE = readFileSync(new URL('../dist/betterDiscordia.plugin.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

const dom = new JSDOM('<!doctype html><html><head><title>Discord</title></head><body><div id="app-mount"></div></body></html>',
  { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;
for (const k of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLIFrameElement', 'Node', 'Element', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'Event']) {
  Object.defineProperty(globalThis, k, { value: window[k], configurable: true, writable: true });
}
let errors = 0; const firstErrors = [];
window.console.error = (...a) => { errors++; if (firstErrors.length < 3) firstErrors.push(a.map((x) => String(x?.stack ?? x)).join(' ').slice(0, 400)); };
window.matchMedia = () => ({ matches: false });

const subs = new Map();
const dispatcher = {
  subscribe: (t, f) => { if (!subs.has(t)) subs.set(t, new Set()); subs.get(t).add(f); },
  unsubscribe: (t, f) => subs.get(t)?.delete(f),
  dispatch: (a) => { for (const f of subs.get(a.type) ?? []) f(a); },
};
const data = new Map([['betterDiscordia:state', { welcomed: true }]]);
window.BdApi = {
  Data: { load: (n, k) => structuredClone(data.get(`${n}:${k}`)), save: (n, k, v) => data.set(`${n}:${k}`, structuredClone(v)) },
  DOM: { addStyle() {}, removeStyle() {} }, UI: { showToast() {} },
  Webpack: { getByKeys: (...keys) => ([dispatcher].find((m) => keys.every((k) => k in m)) ?? null), getStore: () => null },
  Patcher: { before() {}, unpatchAll() {} }, ContextMenu: { patch: () => () => {}, buildItem: (p) => p },
};

const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { flushSync } = await import('react-dom');
const h = React.createElement;

let setState; let nextId = 100000;
const mk = () => {
  const id = String(nextId++);
  return { id, iso: new Date(Date.now() - Math.random() * 1e8).toISOString(), parts: ['hi ', { a: 1 }, ` ${words(5 + (nextId % 30))}`] };
};
function App() {
  const [s, set] = React.useState({ messages: Array.from({ length: 50 }, mk), typers: [], badge: 1 });
  setState = set;
  return h(React.Fragment, null,
    h('div', { className: 'numberBadge_x' }, s.badge),
    h('section', { className: 'panels_x' }, h('div', null, 'me')),
    h('ol', { 'data-list-id': 'chat-messages' }, ...s.messages.map((m) => h('li', { key: m.id, id: `chat-messages-222-${m.id}` },
      h('span', { className: 'timestamp_t' }, h('time', { dateTime: m.iso }, 'x')),
      h('div', { id: `message-content-${m.id}` }, m.parts.map((p, i) => (typeof p === 'string' ? p : h('a', { key: i, href: '#' }, 'link'))))))),
    s.typers.length ? h('div', { className: 'typing_x' }, h('span', null, h('strong', null, s.typers[0]), ' is typing...')) : null);
}
const root = createRoot(window.document.getElementById('app-mount'));
flushSync(() => root.render(h(App)));

let plugin = null;
if (!OFF) {
  window.module = { exports: {} };
  window.eval(`(function (module, exports) {\n${CODE}\n})(window.module, window.module.exports);`);
  plugin = new window.module.exports({});
  plugin.start();
}
await sleep(200);
const heap = () => { global.gc?.(); global.gc?.(); return process.memoryUsage().heapUsed / 1048576; };
const h0 = heap();
const t0 = Date.now();
let tick = 0;
const samples = [];
while (Date.now() - t0 < SECONDS * 1000) {
  tick++;
  flushSync(() => setState((s) => ({
    messages: [...s.messages.slice(1), mk()],
    typers: tick % 3 ? ['Someone'] : [],
    badge: 1 + (tick % 200),
  })));
  dispatcher.dispatch({ type: 'MESSAGE_DELETE', guildId: '111', channelId: '222', id: String(tick) });
  if (tick % 10 === 0) dispatcher.dispatch({ type: 'MESSAGE_CREATE', channelId: '222', message: { id: String(tick), content: 'hello', timestamp: new Date().toISOString() } });
  await sleep(50);
  if (tick % 100 === 0) samples.push(heap().toFixed(1));
}
const h1 = heap();
const st = plugin?.app?.stats;
console.log(JSON.stringify({
  mode: OFF ? 'plugin off' : 'plugin on', seconds: SECONDS, updates: tick,
  heapStartMB: h0.toFixed(1), heapEndMB: h1.toFixed(1), growthMB: (h1 - h0).toFixed(1), heapSamplesMB: samples,
  scans: st?.flushes, avgScanMs: st ? (st.totalMs / Math.max(1, st.flushes)).toFixed(2) : null, worstScanMs: st?.maxMs.toFixed(1), deferred: st?.deferred,
  greyface: plugin?.app?.state.greyface, chaosLevel: plugin?.app?.state.chaosLevel, errors, firstErrors,
}));
plugin?.stop();
root.unmount();
window.close();
process.exit(0);
