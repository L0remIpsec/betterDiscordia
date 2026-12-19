// The offline build must contain no network code at all, and both builds must make no request
// until someone asks. This is what the README promises; this test is what keeps it true.
//
// No single check can prove "no network code", so there are four, each covering what the others miss:
//   1. What went in: esbuild reports which source files are in each bundle. The offline one must be
//      made of src/ files only, and of exactly the standard build's files minus the updater's.
//   2. What it says: the offline bundle's text is held to allowlists (the parts of window, BdApi and
//      Discord it may name, the elements it may create, where a CSS url() may point, which URLs may
//      appear at all) and a list of words that have no business in it.
//   3. What it does: the bundle runs in a page where everything that can reach a network is a
//      tripwire, every part of the plugin is poked, and nothing may trip.
//   4. That the checks bite: a list of known ways to reach the network is run through 2, and each one
//      must be caught. Add to that list whenever you think of a new one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { FLAVORS, optionsFor } from '../build.mjs';
import { LOOKS, LOOK_IDS, FEAST_CSS } from '../src/data/looks.js';
import { themeCss } from '../src/ui/theme.js';
import { css as mainCss } from '../src/ui/styles.js';
import { APPLE_TABLE } from '../src/core/apple.js';
import { EFFECTS } from '../src/core/holydays.js';
import { toErisian, SEASONS } from '../src/core/ddate.js';

const read = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), 'utf8');
const OFFLINE = read('betterDiscordia-offline.plugin.js');
const STANDARD = read('betterDiscordia.plugin.js');
const split = (code) => { const i = code.indexOf('*/') + 2; return [code.slice(0, i), code.slice(i)]; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// 1. What went in
// ---------------------------------------------------------------------------
/** Everything the updater is made of. None of it may be in the offline bundle; all of it is in the standard one. */
const UPDATER_FILES = ['node_modules/@noble/ed25519/index.js', 'src/bd/revelation.js', 'src/core/revelation.js', 'src/data/release-key.js'];

test('dist/ is what the source builds to, and the offline bundle is the standard one minus the updater', async () => {
  const made = {};
  for (const f of FLAVORS) {
    const r = await build({ ...optionsFor(f), write: false, metafile: true, logLevel: 'silent' });
    const inputs = Object.entries(Object.values(r.metafile.outputs)[0].inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k).sort();
    made[f.flavor] = { text: r.outputFiles[0].text, inputs };
    assert.equal(read(f.file), made[f.flavor].text, `dist/${f.file} is stale: run npm run build`);
  }
  const { standard, offline } = made;
  for (const f of UPDATER_FILES) assert.ok(standard.inputs.includes(f), `the standard build contains ${f}`);
  for (const f of offline.inputs) assert.ok(f.startsWith('src/'), `the offline build contains ${f}, which is not this project's own source`);
  assert.deepEqual(offline.inputs, standard.inputs.filter((f) => !UPDATER_FILES.includes(f)), 'offline = standard minus the updater, file for file');
});

// ---------------------------------------------------------------------------
// 2. What it says
// ---------------------------------------------------------------------------
const HEADER_KEYS = ['name', 'author', 'description', 'version', 'flavor', 'source', 'license'];

/** Words and shapes with no business in the offline bundle. */
const FORBIDDEN = [
  [/\bfetch\b/, 'fetch'], [/\bNet\b/, 'BdApi.Net'], [/XMLHttpRequest/, 'XMLHttpRequest'], [/WebSocket/, 'WebSocket'], [/EventSource/, 'EventSource'],
  [/sendBeacon/, 'sendBeacon'], [/WebTransport/, 'WebTransport'], [/RTC[A-Z]|webkitRTC/, 'WebRTC'], [/\b(Shared)?Worker\b|serviceWorker|importScripts/, 'a worker'],
  [/\bimport\s*\(/, 'import()'], [/\brequire\b/, 'require'], [/\beval\b/, 'eval'], [/\bFunction\b/, 'Function'], [/\bprocess\b/, 'process'],
  [/\bImage\b/, 'Image'], [/\bAudio\b/, 'Audio'], [/\.open\b|\bopen\s*\(/, 'window.open'],
  [/\blocation\??\s*\.\s*(href|assign|replace|reload)\b/, 'navigation'],
  [/\.(src|srcset|href|action|formAction|poster|codeBase|ping|background)\s*=(?!=)/, 'a property that loads a URL being set'],
  // Setting one loads; reading one (getAttribute) does not.
  [/\b(set|toggle)Attribute(NS)?\(\s*([^,()]*,\s*)?["'`](src|srcset|href|xlink:href|action|formaction|poster|ping|background|codebase|srcdoc|data)["'`]/, 'an attribute that loads a URL being set'],
  [/\battrs:\s*\{[^}]*\b(src|srcset|href|action|formaction|poster|ping|background|codebase|srcdoc)\b["'`]?\s*:/, 'an attribute that loads a URL, through el()'],
  [/<\s*(img|image|script|link|iframe|frame|object|embed|video|audio|source|track|use|feImage|form|base|meta|a)\b/i, 'markup for an element that loads a URL'],
  [/@import|@font-face|@namespace|image-set\s*\(/i, 'CSS that loads'],
  [/["'`(]\s*\/\/[\w-]+(\.[\w-]+)+/, 'a protocol-relative URL'],
  [/\b(win|window|globalThis|self|api|BdApi)\s*\[/, 'window or BdApi reached by a computed name'],
  [/github/i, 'GitHub'], [/verifyAsync|ed25519/i, 'the signature library'], [/\brevelation\s*\(/, 'the updater'],
  [/Check for Revelation/, 'the updater button'], [/id:\s*"revelations"/, 'the updater setting'], [/allowedUrl|pickLatest|browser_download_url/, "the updater's helpers"],
];

/** Everything else is an allowlist: [what, a pattern that finds each use, the uses that are fine]. */
const ALLOWED = [
  ['a part of BdApi', /\bapi\??\.([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)?)/g,
    ['Data', 'Data.load', 'Data.save', 'DOM.addStyle', 'DOM.removeStyle', 'UI.showToast', 'Webpack.getByKeys', 'Webpack.getStore', 'Patcher', 'Patcher.unpatchAll', 'ContextMenu', 'ContextMenu.patch']],
  ['a part of window', /\bwin\??\.([A-Za-z_$][\w$]*)/g,
    ['DiscordNative', 'MutationObserver', 'addEventListener', 'removeEventListener', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame',
      'console', 'document', 'getComputedStyle', 'innerHeight', 'location', 'matchMedia', 'navigator', 'performance',
      // The three event classes the ODD# button hands text to the message box with. Events go to an element on the page; none of them loads or sends.
      'InputEvent', 'ClipboardEvent', 'DataTransfer',
      // Chaos Speak: random bytes for a nonce, and the browser's own key stretching for a private seed. Arithmetic on this machine; neither loads or sends.
      'crypto']],
  ['a global', /\b(?:globalThis|window|self)\??\.([A-Za-z_$][\w$]*)/g, ['BdApi', 'location']],
  ['a part of navigator', /\bnavigator\??\.([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)?)/g, ['clipboard.writeText']],
  ['a part of DiscordNative', /\bDiscordNative\??\.([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)?)/g, ['clipboard', 'clipboard.copy']],
  ["one of Discord's modules, by keys", /\bbyKeys\(([^)]*)\)/g,
    ['"dispatch", "subscribe", "unsubscribe"', '"sendMessage", "editMessage"', '"ComponentDispatch"', '"dispatchToLastSubscribed", "emitter"', '...keys2']],
  ["one of Discord's stores", /\bstore\(([^)]*)\)/g, ['"UserStore"', '"MessageStore"', '"ChannelStore"', 'name']],
  ['a created element', /\bcreateElement\(([^)]*)\)/g, ['"style"', 'tag']],
  // Inline SVG data, or a #fragment inside that SVG (a filter). Nothing with a host or a path.
  // Inline SVG data, or a #fragment inside that SVG (a filter). Nothing with a host or a path. (… = "starts with".)
  ['a CSS url()', /\burl\(\s*(.{0,24})/g, ['"data:image/svg+xml,$…', '#n)"…', '#m)"…']],
  // The SVG namespace (not a request) and the message-link text "Copy as ODD" writes. Any scheme, so ws:// and the rest are covered.
  ['a URL', /\b([a-z][a-z0-9+.-]*:\/\/[^\s"'`)]*)/gi, ['http://www.w3.org/2000/svg', 'https://discord.com/channels/${channel?.guild_id…']],
];
const normal = (s) => s.replace(/\?\./g, '.');

/** Every way the bundle's text breaks the rules above. An empty list is a pass. */
function problems(code) {
  const [header, body] = split(code);
  const out = [];
  for (const m of header.matchAll(/^\s*\*\s*@(\w+)/gm)) if (!HEADER_KEYS.includes(m[1])) out.push(`header field @${m[1]}`);
  if (/@updateUrl|@website|@invite|@donate|@patreon/i.test(header)) out.push('a header field for an update tool or a link to follow');
  for (const [re, what] of FORBIDDEN) { const m = re.exec(body); if (m) out.push(`${what}: ${JSON.stringify(m[0])}`); }
  for (const [what, re, fine] of ALLOWED) {
    for (const m of body.matchAll(re)) {
      const use = normal(m[1]);
      // URLs and url() targets are matched on how they start (the rest is built at run time); everything else exactly.
      const ok = what === 'a CSS url()' || what === 'a URL' ? fine.some((f) => (f.endsWith('…') ? use.startsWith(normal(f.slice(0, -1))) : use === f)) : fine.includes(use);
      if (!ok) out.push(`${what} that is not on the list: ${JSON.stringify(m[0].slice(0, 80))}`);
    }
  }
  return out;
}

test('the offline build has no network code in it', () => {
  const [header] = split(OFFLINE);
  assert.match(header, /@flavor offline/);
  assert.deepEqual(problems(OFFLINE), [], 'the offline build names something it should not');
});

test('the standard build is the one with the updater', () => {
  const [header, body] = split(STANDARD);
  assert.match(header, /@flavor standard/);
  assert.match(body, /api\.github\.com\/repos\/\$\{repo\}\/releases/);
  assert.match(body, /Check for Revelation/);
  assert.ok(problems(STANDARD).length > 5, 'and the checks above do see it');
});

// ---------------------------------------------------------------------------
// 4. That the checks bite (before 3, since it is about 2)
// ---------------------------------------------------------------------------
/** Known ways to reach a network from a plugin, written the way esbuild would emit them. Each must be caught. */
const SINKS = {
  'fetch': 'app.win.fetch(u);',
  'fetch, destructured': 'let { fetch: f } = app.win; f(u);',
  'fetch, by a computed name': 'app.win[k](u);',
  'BdApi.Net': 'app.env.api.Net.fetch(u);',
  'XMLHttpRequest': 'let x = new XMLHttpRequest(); x.send();',
  'WebSocket': 'new app.win.WebSocket("wss://example.org");',
  'a ws:// address alone': 'let u = "ws://example.org/x";',
  'sendBeacon': 'app.win.navigator.sendBeacon(u, "x");',
  'another part of navigator': 'app.win.navigator.serviceWorker.register(u);',
  'window.open': 'app.win.open(u);',
  'window.open, destructured': 'let { open } = app.win; open(u);',
  'navigation': 'app.win.location.href = u;',
  'WebRTC': 'new app.win.RTCPeerConnection({ iceServers: [{ urls: s }] }).createDataChannel("x");',
  'a worker': 'new app.win.Worker(u);',
  'eval': '(0, eval)(s);',
  'Function': 'new app.win.Function("u", s)(u);',
  'import()': 'import(u);',
  'require': 'let https = require("https");',
  'an <img> beacon': 'let i = app.doc.createElement("img"); i.src = u; app.doc.body.append(i);',
  'new Image()': 'new app.win.Image().src = u;',
  'a <link> stylesheet': 'let l = app.doc.createElement("link"); l.rel = "stylesheet", l.href = u;',
  'a <script>': 'let s = app.doc.createElement("script"); s.src = u;',
  'an attribute that loads': 'e.setAttribute("src", u);',
  'an element that loads, as markup': 'e.innerHTML = `<img alt="">`;',
  'an SVG <use> or <image>': 'e.innerHTML = `<svg><use/></svg>`;',
  'a form': 'f.action = u, f.submit();',
  'CSS @import': 'var c = `@import "x.css";`;',
  'CSS @font-face': 'var c = `@font-face { font-family: x; }`;',
  'CSS url() to a host': 'var c = `.bdd-banner { background: url(//example.org/pixel.gif); }`;',
  'CSS url() built from a setting': 'setVar("--bdd-bg", `url(${settings.poee_title})`);',
  'CSS url() to a relative file': 'var c = `.x { background: url(x.png); }`;',
  'a protocol-relative URL': 'let u = "//example.org/p.gif?t=" + t;',
  'an https URL': 'let u = "https://example.org/x";',
  "Discord's own HTTP module": 'app.env.byKeys("get", "post", "patch")?.get({ url: "/users/@me" });',
  'another Discord store': 'env.store("GuildStore").getGuilds();',
  'Webpack.getModule': 'api.Webpack.getModule((m) => m.get && m.post);',
  'BdApi.UI.showChangelogModal with a remote banner': 'app.env.api.UI.showChangelogModal?.({ title: "x", banner: b, changes: [] });',
  'BdApi.Plugins': 'app.env.api.Plugins.reload("x");',
  'DiscordNative beyond the clipboard': 'win.DiscordNative.remoteApp.relaunch();',
  'the updater, compiled in after all': 'features.revelation = revelation(app);',
  'an @updateUrl header': null, // tested below: it is a header, not code
};

test('the checks catch every known way to reach a network', () => {
  for (const [name, code] of Object.entries(SINKS)) {
    if (code === null) continue;
    assert.ok(problems(`${OFFLINE}\n${code}\n`).length > 0, `not caught: ${name}  (${code})`);
  }
  for (const field of ['@updateUrl https://example.org/x.plugin.js', '@website https://example.org', '@anything else']) {
    assert.ok(problems(OFFLINE.replace(' * @version', ` * ${field}\n * @version`)).length > 0, `not caught: header ${field}`);
  }
});

test('no stylesheet the plugin can write loads anything', () => {
  const sheets = [mainCss({ hue: '#ffd700' }), FEAST_CSS];
  for (const look of LOOKS) for (const feast of [false, true]) sheets.push(themeCss(look, { ornaments: true, fonts: true, feast }));
  for (const css of sheets) assert.deepEqual(cssProblems(css), []);
  assert.equal(sheets.length, 2 + LOOKS.length * 2);
});

/** A stylesheet (or style attribute) may point url() at inline data or a #fragment, and nowhere else. */
function cssProblems(css) {
  const out = [];
  // %23 is a # inside an SVG that is itself inline data: a filter reference, written url(#m) before encoding.
  for (const m of String(css).matchAll(/url\(\s*["']?([^"')]{0,40})/gi)) if (!/^(data:|#|%23)/i.test(m[1])) out.push(`url(${m[1]}`);
  for (const m of String(css).matchAll(/@import|@font-face|@namespace|image-set\s*\(/gi)) out.push(m[0]);
  return out;
}

// ---------------------------------------------------------------------------
// 3. What it does
// ---------------------------------------------------------------------------
const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const PAGE = `<!doctype html><html><head><title>#general | Cabal - Discord</title></head><body>
<div id="app-mount">
  <nav class="guilds_g1"><div data-list-item-id="guildsnav___home"><div><svg class="logo_x2"><path d="M0 0"/></svg></div></div><div class="numberBadge_ab12">23</div></nav>
  <div class="sidebar_s9"><header><h2 class="name_n0">Cabal</h2></header><div class="name_n1">Friends</div><button aria-label="Mute"><span>Mute</span></button></div>
  <section class="panels_q1"><div>Thraxx</div></section>
  <main class="chatContent_c0"><section class="title_t0"><h1>general</h1></section>
    <ol data-list-id="chat-messages">
      <div class="divider_d1" role="separator" aria-label="November 3, 2026"><span class="content_d3">November 3, 2026</span></div>
      <li id="chat-messages-222-1230"><div class="cozy_m2"><h3><span class="timestamp_t1"><time datetime="2026-11-03T12:00:00.000Z">Today at 12:00 PM</time></span></h3>
        <div id="message-content-1230">Per my last email we meet <span class="timestamp_m9">Tuesday, November 3, 2026 3:04 PM</span> for 23 action items ${words(30)}</div>
        <article class="embed_e1"><div>A link preview</div></article></div></li>
      <li id="chat-messages-222-2300"><div class="compact_m3"><span class="timestamp_t1"><time datetime="2026-11-03T13:00:00.000Z">1:00 PM</time></span>
        <div id="message-content-2300">hello world ${words(40)}</div></div></li>
    </ol>
    <div class="typing_y1"><span><strong>Hung Mung</strong> is typing...</span></div>
    <form><div class="channelTextArea_a1"><div class="buttons_f2"><button>GIF</button></div></div></form>
  </main>
  <div class="userPopoutOuter_p1"><div class="scroller_p2">A profile, /999/ and all</div></div>
  <div class="spinner_s1"><span></span></div>
  <div role="dialog"><input placeholder="Search"><div role="menu"><span>Delete Message</span></div></div>
</div></body></html>`;

/** Everything on window that can reach a network or run code from a string. Reading any of them is a trip. */
const TRIPWIRES = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'Image', 'Audio', 'RTCPeerConnection', 'webkitRTCPeerConnection',
  'RTCDataChannel', 'Worker', 'SharedWorker', 'importScripts', 'open', 'require', 'process', 'Function', 'eval', 'BroadcastChannel'];
const NATIVE_USED = new Set(['clipboard', 'clipboard.copy']);
const LOADING_ATTRS = new Set(['src', 'srcset', 'href', 'xlink:href', 'action', 'formaction', 'poster', 'data', 'ping', 'background', 'codebase', 'manifest', 'srcdoc']);
const TAGS_MADE = new Set(['div', 'span', 'button', 'input', 'label', 'select', 'option', 'textarea', 'fieldset', 'legend']);
const TAGS_IN_MARKUP = new Set(['svg', 'title', 'circle', 'path', 'g', 'polygon', 'text', 'span']);
const BDAPI_USED = new Set(['Data', 'Data.load', 'Data.save', 'DOM', 'DOM.addStyle', 'DOM.removeStyle', 'UI', 'UI.showToast', 'Webpack', 'Webpack.getByKeys', 'Webpack.getStore',
  'Patcher', 'Patcher.before', 'Patcher.instead', 'Patcher.unpatchAll', 'ContextMenu', 'ContextMenu.patch', 'ContextMenu.buildItem']);
const MODULES_ASKED = new Set(['keys:dispatch,subscribe,unsubscribe', 'keys:sendMessage,editMessage', 'keys:ComponentDispatch', 'keys:dispatchToLastSubscribed,emitter',
  'store:UserStore', 'store:MessageStore', 'store:ChannelStore']);

/**
 * Load a build into a fake Discord where every way out is watched. Returns the plugin and a
 * report of what it touched: tripwires read, parts of BdApi used, modules asked for, elements made,
 * markup and CSS written, and (after the run) attributes on everything it created.
 */
function sandbox(code, { settings = {}, state = { welcomed: true, lookAnnounced: 'x' } } = {}) {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const { document } = window;
  window.matchMedia = () => ({ matches: false });
  const seen = { tripped: [], bdapi: new Set(), native: new Set(), modules: new Set(), tags: new Set(), markup: [], css: [], fetched: [], errors: [] };
  window.console.error = (...a) => seen.errors.push(a.map(String).join(' '));

  // A fake BdApi; every property read on it (two levels down) is recorded. It offers more than the offline build may use.
  const data = new Map([['betterDiscordia:settings', settings], ['betterDiscordia:state', state]]);
  const subs = new Map();
  const dispatcher = {
    subscribe: (t, f) => { if (!subs.has(t)) subs.set(t, new Set()); subs.get(t).add(f); },
    unsubscribe: (t, f) => subs.get(t)?.delete(f),
    dispatch: (a) => { for (const f of subs.get(a.type) ?? []) f(a); },
  };
  const sent = [];
  const MessageActions = { sendMessage(c, m) { sent.push(m.content); }, editMessage(c, i, m) { sent.push(m.content); } };
  const stores = {
    MessageStore: { getMessage: (c, id) => ({ id, channel_id: c, content: 'we meet <t:1793732640:F>', author: { id: '999' }, timestamp: '2026-11-03T12:00:00.000Z' }) },
    UserStore: { getCurrentUser: () => ({ id: '999', username: 'thraxx', globalName: 'Thraxx' }) },
    ChannelStore: { getChannel: () => ({ guild_id: '111' }) },
  };
  const patches = [];
  const menus = new Map();
  const real = {
    Data: { load: (n, k) => { const v = data.get(`${n}:${k}`); return v === undefined ? undefined : structuredClone(v); }, save: (n, k, v) => data.set(`${n}:${k}`, structuredClone(v)) },
    DOM: { addStyle: (id, css) => { seen.css.push(css); }, removeStyle() {} },
    UI: { showToast() {}, showChangelogModal() {}, alert() {}, showConfirmationModal() {} },
    Net: { fetch: async (url) => { seen.fetched.push(String(url)); return { status: 404, text: async () => '[]', headers: { get: () => null } }; } },
    Webpack: {
      getByKeys: (...keys) => { seen.modules.add(`keys:${keys.join(',')}`); return [dispatcher, MessageActions].find((m) => keys.every((k) => k in m)) ?? null; },
      getStore: (name) => { seen.modules.add(`store:${name}`); return stores[name] ?? null; },
      getModule: () => { seen.modules.add('getModule'); return null; },
    },
    Patcher: (() => {
      // BetterDiscord's order: every "before" patch, then the "instead" patches (the original itself when there are none).
      const hooks = new Map();
      const hook = (obj, method) => {
        if (!hooks.has(obj)) hooks.set(obj, new Map());
        const mine = hooks.get(obj);
        if (!mine.has(method)) {
          const h = { orig: obj[method], before: [], instead: [] };
          mine.set(method, h);
          obj[method] = function patched(...args) {
            for (const cb of h.before) cb(this, args);
            if (!h.instead.length) return h.orig.apply(this, args);
            let out;
            for (const cb of h.instead) out = cb(this, args, h.orig.bind(this));
            return out;
          };
          patches.push(() => { obj[method] = h.orig; mine.delete(method); });
        }
        return mine.get(method);
      };
      return {
        before(name, obj, method, cb) { hook(obj, method).before.push(cb); },
        instead(name, obj, method, cb) { hook(obj, method).instead.push(cb); },
        unpatchAll() { while (patches.length) patches.pop()(); },
      };
    })(),
    ContextMenu: { patch(id, cb) { menus.set(id, cb); return () => menus.delete(id); }, buildItem: (props) => ({ props }) },
    Plugins: { folder: '/nowhere', get: () => null },
    Themes: {},
  };
  const watch = (obj, into, path = '') => new Proxy(obj, { get(t, k) {
    if (typeof k !== 'string') return t[k];
    const p = path ? `${path}.${k}` : k;
    into.add(p);
    const v = t[k];
    return v && typeof v === 'object' && !path ? watch(v, into, p) : v;
  } });
  window.BdApi = watch(real, seen.bdapi);
  // Discord's desktop bridge: the plugin may copy to the clipboard through it, and that is all.
  window.DiscordNative = watch({ clipboard: { copy() {} }, remoteApp: {}, fileManager: {}, http: {}, nativeModules: {} }, seen.native);

  // The DOM: what gets created, what markup and CSS get written. asDiscord(fn) is for the test's own
  // changes to the page (Discord re-rendering underneath), which are not the plugin's doing.
  const made = [];
  let watching = true;
  const asDiscord = (fn) => { watching = false; try { return fn(); } finally { watching = true; } };
  const createElement = document.createElement.bind(document);
  document.createElement = (tag, ...rest) => { const e = createElement(tag, ...rest); if (watching) { seen.tags.add(String(tag).toLowerCase()); made.push(e); } return e; };
  for (const proto of [window.Element.prototype, window.HTMLElement.prototype]) {
    const d = Object.getOwnPropertyDescriptor(proto, 'innerHTML');
    if (d?.set) Object.defineProperty(proto, 'innerHTML', { ...d, set(v) { if (watching) seen.markup.push(String(v)); d.set.call(this, v); } });
  }
  const insert = window.Element.prototype.insertAdjacentHTML;
  window.Element.prototype.insertAdjacentHTML = function (where, html) { if (watching) seen.markup.push(String(html)); return insert.call(this, where, html); };
  const setProperty = window.CSSStyleDeclaration.prototype.setProperty;
  window.CSSStyleDeclaration.prototype.setProperty = function (name, value, ...rest) { seen.css.push(`${name}: ${value}`); return setProperty.call(this, name, value, ...rest); };

  window.module = { exports: {} };
  window.eval(`(function (module, exports) {\n${code}\n})(window.module, window.module.exports);`);

  // The tripwires go in after the bundle is loaded (loading it is this test's own eval), before any of it runs.
  for (const name of TRIPWIRES) {
    Object.defineProperty(window, name, { configurable: true, get() { seen.tripped.push(name); return undefined; }, set() { seen.tripped.push(`${name} =`); } });
  }
  Object.defineProperty(window.navigator, 'sendBeacon', { configurable: true, get() { seen.tripped.push('navigator.sendBeacon'); return undefined; } });
  Object.defineProperty(window.navigator, 'serviceWorker', { configurable: true, get() { seen.tripped.push('navigator.serviceWorker'); return undefined; } });

  /** After the run: every element the plugin made or marked as its own, and what is on it. */
  const inspect = () => {
    const out = [];
    const ours = new Set(made);
    for (const e of document.querySelectorAll('.bdd, .bdd-root, .bdd *, .bdd-root *')) ours.add(e);
    for (const e of Array.from(ours)) for (const c of e.querySelectorAll?.('*') ?? []) ours.add(c);
    for (const e of ours) {
      for (const a of Array.from(e.attributes ?? [])) {
        if (LOADING_ATTRS.has(a.name.toLowerCase())) out.push(`<${e.tagName.toLowerCase()} ${a.name}="${a.value.slice(0, 60)}">`);
        if (a.name === 'style') for (const p of cssProblems(a.value)) out.push(`<${e.tagName.toLowerCase()} style> ${p}`);
      }
    }
    for (const html of seen.markup) {
      for (const m of html.matchAll(/<\s*([a-zA-Z][\w:-]*)/g)) if (!TAGS_IN_MARKUP.has(m[1])) out.push(`markup <${m[1]}>`);
      for (const m of html.matchAll(/\s([\w:-]+)\s*=/g)) if (LOADING_ATTRS.has(m[1].toLowerCase())) out.push(`markup attribute ${m[1]}`);
      for (const p of cssProblems(html)) out.push(`markup ${p}`);
    }
    for (const css of seen.css) for (const p of cssProblems(css)) out.push(`stylesheet ${p}`);
    return out;
  };
  const plugin = new window.module.exports({});
  return { window, document, plugin, seen, inspect, asDiscord, dispatcher, MessageActions, menus, sent, data };
}

/** Poke everything the plugin has: every Look, Apple outcome, whollyday effect, macro, tool button and setting. */
async function exercise({ window, document, plugin, dispatcher, MessageActions, menus, asDiscord }) {
  const today = toErisian(new Date());
  plugin.start();
  await sleep(80);
  const app = plugin.app;
  const key = (code, mods = {}) => document.dispatchEvent(new window.KeyboardEvent('keydown', { code, key: code.replace(/^(Digit|Key)/, '').toLowerCase(), bubbles: true, cancelable: true, ...mods }));
  // every whollyday effect, today (St. Tib's Day takes none)
  if (!today.isStTibs) app.updateSetting('custom_whollydays', JSON.stringify(EFFECTS.map((action) => ({ name: `${action} Day`, season: SEASONS[today.seasonIndex], day: today.dayOfSeason, action }))));
  for (const id of LOOK_IDS) app.look.preview(id, 60_000);
  app.look.endPreview();
  for (const mode of ['weekday', 'start', 'season']) app.updateSetting('look_mode', mode);
  for (const row of APPLE_TABLE) { app.apple.outcome(row); app.state.overrides = {}; }
  app.apple.drop(5);
  document.querySelector('.bdd-apple')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  app.state.overrides = {};
  app.enigma.fire(['BY_REQUEST'], { force: true });
  dispatcher.dispatch({ type: 'MESSAGE_CREATE', channelId: '222', message: { id: '123', content: words(23), timestamp: new Date().toISOString() } });
  for (let i = 0; i < 60; i++) dispatcher.dispatch({ type: 'MESSAGE_DELETE', guildId: '111', channelId: '222', id: String(i) });
  dispatcher.dispatch({ type: 'MESSAGE_DELETE_BULK', guildId: '111', ids: ['1', '2', '3'] });
  dispatcher.dispatch({ type: 'GUILD_BAN_ADD', guildId: '111' });
  MessageActions.sendMessage('222', { content: '{ddate} {yold} {odd} {holyday} {hail} {d5} {fnord} {pope} and one hot dog bun' });
  MessageActions.editMessage('222', '1', { content: '{pope}' });
  const tree = { props: { children: [] } };
  menus.get('message')?.(tree, { message: { id: '1230', channel_id: '222', timestamp: '2026-11-03T12:00:00.000Z' }, channel: { guild_id: '111' } });
  await tree.props.children[0]?.props.action();
  document.querySelector('.bdd-odd-button')?.click();
  document.querySelector('.bdd-pomodoro')?.click();
  document.querySelector('.bdd-banner button')?.click();
  document.querySelector('#message-content-1230').dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 5, clientY: 5 }));
  for (const ch of 'kallisti') key(`Key${ch.toUpperCase()}`);
  // Discord carries on underneath: a new message, an edit, a badge, a placeholder
  asDiscord(() => {
    const li = document.createElement('li');
    li.id = 'chat-messages-222-4444';
    li.innerHTML = `<span class="timestamp_t1"><time datetime="${new Date(2028, 1, 29, 12).toISOString()}">x</time></span><div id="message-content-4444">synergy ${words(30)}</div>`;
    document.querySelector('ol').append(li);
    document.querySelector('.numberBadge_ab12').firstChild.nodeValue = '7';
    document.querySelector('input').setAttribute('placeholder', 'Search Cabal');
  });
  await sleep(120);
  // the settings panel: every tool, every setting, both ways
  const panel = plugin.getSettingsPanel();
  document.body.append(panel);
  for (const b of panel.querySelectorAll('button')) { b.click(); await sleep(5); }
  if (app.state.greyface) app.toggleGreyface();
  app.state.overrides = {};
  for (const box of panel.querySelectorAll('input[type=checkbox]')) for (let i = 0; i < 2; i++) { box.checked = !box.checked; box.dispatchEvent(new window.Event('change')); }
  for (const sel of panel.querySelectorAll('select')) { const was = sel.value; for (const o of sel.options) { sel.value = o.value; sel.dispatchEvent(new window.Event('change')); } sel.value = was; sel.dispatchEvent(new window.Event('change')); }
  for (const range of panel.querySelectorAll('input[type=range]')) for (const v of [range.min, range.max]) { range.value = v; range.dispatchEvent(new window.Event('input')); range.dispatchEvent(new window.Event('change')); }
  for (const text of panel.querySelectorAll('input[type=text], input[type=number], input[type=color], textarea')) text.dispatchEvent(new window.Event('change'));
  app.updateSetting('tongue_aria', true);
  app.updateSetting('see_fnords', true);
  app.updateSetting('eristic_intensity', 5);
  app.reconcile();
  await sleep(120);
  panel.remove();
  key('Digit5', { ctrlKey: true, shiftKey: true });
  await sleep(30);
  key('Digit5', { ctrlKey: true, shiftKey: true });
  await sleep(1300); // the one-second ticker, at least once
  return app;
}

test('the offline build, run and poked all over, touches nothing that could reach a network', async () => {
  const box = sandbox(OFFLINE);
  const app = await exercise(box);
  assert.equal(app.revelation, null);
  assert.match(app.pinealScan(), /no network code at all/);
  const before = box.inspect();
  box.plugin.stop();
  const { seen } = box;
  assert.deepEqual(seen.tripped, [], 'read something that can reach a network or run code from a string');
  assert.deepEqual(seen.fetched, [], 'called BdApi.Net.fetch');
  assert.deepEqual([...seen.bdapi].filter((p) => !BDAPI_USED.has(p)), [], 'used a part of BdApi that is not on the list');
  assert.deepEqual([...seen.native].filter((p) => !NATIVE_USED.has(p)), [], 'used a part of DiscordNative that is not the clipboard');
  assert.deepEqual([...seen.modules].filter((m) => !MODULES_ASKED.has(m)), [], "asked for one of Discord's modules that is not on the list");
  assert.deepEqual([...seen.tags].filter((t) => !TAGS_MADE.has(t)), [], 'created an element that is not on the list');
  assert.deepEqual(before, [], 'wrote an attribute, markup or CSS that loads something');
  // And it did get poked: the run saw the Looks' stylesheets, the SVG markup, and the parts of Discord it uses.
  assert.ok(seen.css.length > LOOK_IDS.length && seen.markup.length > 5 && seen.modules.size === MODULES_ASKED.size && seen.tags.size >= 8, 'the exercise reached the plugin');
  assert.deepEqual(seen.errors.filter((e) => !/Golden Apple|clipboard/i.test(e)), [], 'and nothing broke on the way');
  box.window.close();
});

test('the same watch does see the standard build asking GitHub, and only when asked', async () => {
  const box = sandbox(STANDARD);
  const app = await exercise(box); // includes pressing Check for Revelation and Install the Revelation in the panel
  assert.ok(box.seen.bdapi.has('Net') && box.seen.bdapi.has('Net.fetch'), 'the watch on BdApi sees the updater');
  assert.equal(box.seen.fetched.length, 1, 'one request, from pressing Check for Revelation');
  assert.match(box.seen.fetched[0], /^https:\/\/api\.github\.com\/repos\/L0remIpsec\/betterDiscordia\/releases/);
  assert.equal(app.settings.revelations, 'off', 'the exercise left Revelations as it found them');
  box.plugin.stop();
  box.window.close();
});

test('neither build makes a request on its own; the standard one only when asked', async () => {
  for (const [name, code] of [['offline', OFFLINE], ['standard', STANDARD]]) {
    const { window, plugin, seen } = sandbox(code);
    const calls = seen.fetched;
    plugin.start();
    const panel = plugin.getSettingsPanel();
    const labels = Array.from(panel.querySelectorAll('button')).map((b) => b.textContent);
    const settings = Array.from(panel.querySelectorAll('label')).map((l) => l.textContent);
    if (name === 'offline') {
      assert.ok(!labels.includes('Check for Revelation') && !settings.some((s) => /Revelations/.test(s)), 'offline: no updater UI');
      assert.match(plugin.app.pinealScan(), /no network code at all/);
      assert.equal(plugin.app.revelation, null);
    } else {
      assert.ok(labels.includes('Check for Revelation') && settings.some((s) => /Revelations \(updates\)/.test(s)));
      assert.equal(plugin.app.settings.revelations, 'off', 'off by default');
      await plugin.app.revelation.check(); // what the timers call
      assert.deepEqual(calls, [], 'Off: the timers fetch nothing');
      await plugin.app.revelation.check({ manual: true });
      assert.equal(calls.length, 1, 'the button asks GitHub once');
      assert.match(calls[0], /^https:\/\/api\.github\.com\/repos\/L0remIpsec\/betterDiscordia\/releases/);
    }
    plugin.stop();
    if (name === 'offline') assert.deepEqual(calls, []);
    window.close();
  }
});
