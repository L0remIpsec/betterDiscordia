/**
 * Crash hunt: a fake Discord rendered by real React 18, with the BUILT plugin running on top.
 * React re-renders, edits, adds, removes and reorders things under the plugin's decorations.
 * Fails on any React/DOM error, on decorations going stale, and on a mutation feedback loop
 * (which would freeze Discord).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const CODE = readFileSync(new URL('../dist/betterDiscordia.plugin.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

function fakeBd() {
  const data = new Map();
  const subs = new Map();
  const dispatcher = {
    subscribe: (t, f) => { if (!subs.has(t)) subs.set(t, new Set()); subs.get(t).add(f); },
    unsubscribe: (t, f) => subs.get(t)?.delete(f),
    dispatch: (a) => { for (const f of subs.get(a.type) ?? []) f(a); },
  };
  const MessageActions = { sendMessage() {}, editMessage() {} };
  const patches = [];
  const messages = new Map();
  return {
    dispatcher, messages, data,
    api: {
      Data: { load: (n, k) => structuredClone(data.get(`${n}:${k}`)), save: (n, k, v) => data.set(`${n}:${k}`, structuredClone(v)) },
      DOM: { addStyle() {}, removeStyle() {} },
      UI: { showToast() {} },
      Webpack: {
        getByKeys: (...keys) => [dispatcher, MessageActions].find((m) => keys.every((k) => k in m)) ?? null,
        getModule: () => null,
        getStore: (name) => ({
          MessageStore: { getMessage: (c, id) => messages.get(id) ?? null },
          UserStore: { getCurrentUser: () => ({ id: '999', username: 'thraxx', globalName: 'Thraxx' }) },
          ChannelStore: { getChannel: () => ({ guild_id: '111' }) },
        })[name] ?? null,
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
      ContextMenu: { patch: () => () => {}, buildItem: (p) => p },
    },
  };
}

test('React keeps rendering normally under betterDiscordia', async (t) => {
  const dom = new JSDOM('<!doctype html><html><head><title>Discord</title></head><body><div id="app-mount"></div></body></html>',
    { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  for (const k of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLIFrameElement', 'Node', 'Element', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'Event', 'KeyboardEvent', 'MouseEvent']) {
    Object.defineProperty(globalThis, k, { value: window[k], configurable: true, writable: true });
  }
  const errors = [];
  window.console.error = (...a) => errors.push(`[plugin console] ${a.map(String).join(' ')}`);
  const origError = console.error;
  console.error = (...a) => errors.push(`[react console] ${a.map(String).join(' ')}`);
  t.after(() => { console.error = origError; });
  window.addEventListener('error', (e) => errors.push(`[window] ${e.message}`));
  window.matchMedia = () => ({ matches: false });

  const React = (await import('react')).default;
  const { createRoot } = await import('react-dom/client');
  const { flushSync } = await import('react-dom');
  const h = React.createElement;

  const bd = fakeBd();
  bd.data.set('betterDiscordia:settings', { fnord_rate: 0.25 });
  window.BdApi = bd.api;

  // ---- a Discord-shaped React app -------------------------------------
  const renderPart = (p, i) => (typeof p === 'string' ? p
    : p.t === 'a' ? h('a', { key: i, href: '#' }, p.text)
      : p.t === 'ts' ? h('span', { key: i, className: 'timestamp_m9' }, h('span', null, p.text))
        : h('strong', { key: i }, p.text));
  function Message({ m, compact }) {
    const content = m.parts.length === 1 && typeof m.parts[0] === 'string' ? m.parts[0] : m.parts.map(renderPart);
    return h('li', { id: `chat-messages-222-${m.id}`, className: `messageListItem_x1` },
      h('div', { className: `message_m1 ${compact ? 'compact_m3' : 'cozy_m2'}` },
        h('h3', { className: 'header_h1' },
          h('span', { className: 'username_u1' }, m.author),
          h('span', { className: 'timestamp_t1' }, h('time', { id: `message-timestamp-${m.id}`, dateTime: m.iso, 'aria-label': m.iso }, m.label))),
        h('div', { id: `message-content-${m.id}`, className: 'markup_c1' }, content),
        ...m.embeds.map((e, i) => h('article', { key: `e${i}`, className: 'embed_e1' }, h('div', null, e)))));
  }
  let setState;
  function App() {
    const [s, set] = React.useState(initial);
    setState = set;
    return h(React.Fragment, null,
      h('nav', null,
        h('div', { 'data-list-item-id': 'guildsnav___home' },
          h('div', { className: 'childWrapper_x1' }, s.home === 'svg' ? h('svg', { className: 'logo_x2' }, h('path', { d: s.homePath })) : h('img', { alt: 'home' }))),
        s.badge ? h('div', { className: 'numberBadge_ab12' }, s.badge) : null),
      h('section', { className: 'panels_q1' }, h('div', { className: 'container_q2' }, s.panelUser),
        h('button', { className: 'mute_b1', 'aria-label': s.muted ? 'Unmute' : 'Mute' }, h('span', { className: 'lbl_b2' }, s.muted ? 'Unmute' : 'Mute'))),
      s.tooltip ? h('div', { className: 'tooltip_t1' }, h('div', { className: 'tooltipText_t2' }, s.tooltip)) : null,
      h('main', null,
        h('ol', null,
          h('div', { key: 'div1', className: 'divider_d1 hasContent_d2', role: 'separator', 'aria-label': s.dividerDate }, h('span', { className: 'content_d3' }, s.dividerDate)),
          ...s.messages.map((m) => h(Message, { key: m.id, m, compact: s.compact }))),
        s.typers.length ? h('div', { className: 'typing_y1' }, h('span', { className: 'text_y2' },
          h('strong', null, s.typers[0]),
          ...(s.typers.length > 1 ? [' and ', h('strong', { key: 'b' }, s.typers[1]), ' are typing...'] : [' is typing...']))) : null,
        h('form', { className: 'form_f1' },
          h('div', { className: 'placeholder_p1', 'aria-hidden': true }, `Message #${s.channel}`),
          h('div', { className: 'buttons_f2' }, ...s.buttons.map((b) => h('button', { key: b, type: 'button' }, b))))),
      s.popout ? h('div', { className: 'userPopoutOuter_p1' }, h('div', { className: 'scroller_p2' }, h('img', { src: 'https://cdn.discordapp.com/avatars/999/a.png' }), h('div', null, s.popout))) : null,
      s.spinner ? h('div', { className: 'spinner_s1' }, h('span', { className: 'inner_s2' })) : null);
  }
  const msg = (id, parts, extra = {}) => ({ id, author: 'Hung Mung', iso: '2026-11-03T12:00:00.000Z', label: '12:00', parts, embeds: [], ...extra });
  const initial = {
    home: 'svg', homePath: 'M0 0', badge: 23, panelUser: 'Thraxx', dividerDate: 'November 3, 2026', compact: false,
    typers: ['Hung Mung'], buttons: ['GIF', 'Emoji'], popout: 'About me', spinner: true, muted: false, tooltip: null, channel: 'general',
    messages: [
      msg('1230', ['Per my last email, synergy. ', { t: 'a', text: 'link' }, ` ${words(30)} `, { t: 'ts', text: 'Tuesday, November 3, 2026 3:04 PM' }, ' done.']),
      msg('2300', [`plain text ${words(40)}`]),
      msg('3333', ['mixed ', { t: 'b', text: 'bold' }, ` ${words(20)}`], { embeds: ['preview'] }),
    ],
  };
  bd.messages.set('1230', { id: '1230', content: `Per my last email <t:1793732640:F> done`, author: { id: '999' }, timestamp: '2026-11-03T12:00:00.000Z' });

  const root = createRoot(window.document.getElementById('app-mount'));
  flushSync(() => root.render(h(App)));

  // ---- start the plugin ----------------------------------------------
  window.module = { exports: {} };
  window.eval(`(function (module, exports) {\n${CODE}\n})(window.module, window.module.exports);`);
  const plugin = new window.module.exports({});
  plugin.start();
  await sleep(80);
  const $ = (s) => window.document.querySelector(s);
  const $$ = (s) => window.document.querySelectorAll(s);
  assert.ok($$('.bdd-ddate').length >= 3, 'decorated');
  assert.ok($$('.bdd-fnord').length > 0, 'fnords in');
  assert.equal($('.numberBadge_ab12').textContent, '43₅');

  // ---- React does Discord things under the plugin ----------------------
  const steps = [
    ['badge count changes', (s) => ({ ...s, badge: 7 })],
    ['badge disappears', (s) => ({ ...s, badge: 0 })],
    ['badge returns', (s) => ({ ...s, badge: 125 })],
    ['second typer', (s) => ({ ...s, typers: ['Hung Mung', 'Zarathud'] })],
    ['typer leaves', (s) => ({ ...s, typers: ['Zarathud'] })],
    ['nobody typing', (s) => ({ ...s, typers: [] })],
    ['typing again', (s) => ({ ...s, typers: ['Sri Syadasti'] })],
    ['edit: rich to plain string', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '1230' ? { ...m, parts: ['now just a string'] } : m)) })],
    ['edit: plain string to rich', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '1230' ? { ...m, parts: ['a ', { t: 'a', text: 'b' }, ` c ${words(25)}`] } : m)) })],
    ['edit: plain string grows', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '2300' ? { ...m, parts: [`plain text edited ${words(60)}`] } : m)) })],
    ['edit: insert a link in the middle', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '3333' ? { ...m, parts: ['mixed ', { t: 'a', text: 'new' }, ' ', { t: 'b', text: 'bold' }, ` ${words(20)}`] } : m)) })],
    ['edit: remove the middle', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '3333' ? { ...m, parts: ['mixed ', ` ${words(20)}`] } : m)) })],
    ['embed loads', (s) => ({ ...s, messages: s.messages.map((m) => (m.id === '2300' ? { ...m, embeds: ['late preview'] } : m)) })],
    ['embed removed', (s) => ({ ...s, messages: s.messages.map((m) => ({ ...m, embeds: [] })) })],
    ['new message', (s) => ({ ...s, messages: [...s.messages, msg('4444', [`hello ${words(10)}`], { iso: '2026-11-03T13:00:00.000Z' })] })],
    ['first message deleted', (s) => ({ ...s, messages: s.messages.slice(1) })],
    ['messages reordered', (s) => ({ ...s, messages: [...s.messages].reverse() })],
    ['timestamp relabels', (s) => ({ ...s, messages: s.messages.map((m) => ({ ...m, label: 'Yesterday at 12:00' })) })],
    ['timestamp datetime changes (reused element)', (s) => ({ ...s, messages: s.messages.map((m) => ({ ...m, iso: '2028-02-29T12:00:00.000Z' })) })],
    ['compact mode', (s) => ({ ...s, compact: true })],
    ['cozy again', (s) => ({ ...s, compact: false })],
    ['divider date changes', (s) => ({ ...s, dividerDate: 'November 4, 2026' })],
    ['popout closes', (s) => ({ ...s, popout: null })],
    ['popout opens', (s) => ({ ...s, popout: 'Different person' })],
    ['popout content changes', (s) => ({ ...s, popout: 'Changed' })],
    ['spinner gone', (s) => ({ ...s, spinner: false })],
    ['spinner back', (s) => ({ ...s, spinner: true })],
    ['home icon path changes', (s) => ({ ...s, homePath: 'M1 1' })],
    ['home icon becomes an img', (s) => ({ ...s, home: 'img' })],
    ['home icon back to svg', (s) => ({ ...s, home: 'svg' })],
    ['panel user changes', (s) => ({ ...s, panelUser: 'Malaclypse' })],
    ['chat bar gains a button', (s) => ({ ...s, buttons: ['Gift', ...s.buttons, 'Sticker'] })],
    ['chat bar loses a button', (s) => ({ ...s, buttons: ['Emoji'] })],
    ['mute', (s) => ({ ...s, muted: true })],
    ['unmute', (s) => ({ ...s, muted: false })],
    ['mute again', (s) => ({ ...s, muted: true })],
    ['tooltip appears', (s) => ({ ...s, tooltip: 'Direct Messages' })],
    ['tooltip changes', (s) => ({ ...s, tooltip: 'Add a Server' })],
    ['tooltip to a non-label', (s) => ({ ...s, tooltip: 'Hung Mung\u2019s Cabal' })],
    ['tooltip gone', (s) => ({ ...s, tooltip: null })],
    ['tooltip back', (s) => ({ ...s, tooltip: 'Friends' })],
    ['channel placeholder changes', (s) => ({ ...s, channel: 'random' })],
    ['all messages replaced (channel switch)', (s) => ({ ...s, messages: [msg('7777', ['new channel']), msg('8888', ['x ', { t: 'a', text: 'y' }, ' z'])] })],
  ];
  for (const [label, fn] of steps) {
    try {
      flushSync(() => setState(fn));
    } catch (e) {
      errors.push(`[react threw] ${label}: ${e.message}`);
    }
    await sleep(25);
  }

  // Decorations still right after all that
  assert.equal($('.numberBadge_ab12').textContent, '1000₅', 'badge re-converted (125)');
  assert.match($('.text_y2').textContent, /^Sri Syadasti is /);
  assert.doesNotMatch($('.text_y2').textContent, /typing/);
  for (const time of $$('time[datetime]')) {
    const labels = Array.from(time.parentElement.children).filter((c) => c.classList.contains('bdd-ddate'));
    assert.equal(labels.length, 1, `exactly one ddate label for ${time.id}`);
    assert.equal(labels[0].dataset.bddKey.split('|')[0], String(Date.parse(time.getAttribute('datetime'))), `label follows datetime for ${time.id}`);
  }
  assert.equal($$('.bdd-ddate-divider').length, 1);
  assert.match($('.bdd-ddate-divider').textContent, /16th day of The Aftermath/, 'divider follows its new date');
  assert.equal($$('.bdd-popecard').length, 1);
  assert.equal($$('.bdd-chao-home').length, 1);
  assert.equal($$('.bdd-odd-button').length, 1);
  assert.equal($$('.bdd-panel').length, 1);
  assert.equal($('.lbl_b2').textContent, 'Unhush', 'tongue follows React (muted → Unmute → Unhush)');
  assert.equal($('.mute_b1').getAttribute('aria-label'), 'Unmute', 'aria stays plain and current');
  assert.equal($('.tooltipText_t2').textContent, 'Fellow Popes');
  assert.equal($('.placeholder_p1').textContent, 'Commit an act of Discord in #random');

  // ---- no feedback loop: once settled, nothing keeps changing ---------
  await sleep(300);
  let mutations = 0;
  const watch = new window.MutationObserver((recs) => { mutations += recs.length; });
  watch.observe(window.document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true });
  await sleep(2600); // spans two 1-second ticks and the 5-second rescan boundary at most once
  watch.disconnect();
  assert.ok(mutations < 25, `idle mutations: ${mutations} (a loop would be thousands)`);

  // ---- Greyface and stop, then React carries on ------------------------
  plugin.app.toggleGreyface();
  await sleep(30);
  flushSync(() => setState((s) => ({ ...s, badge: 3, typers: ['A', 'B'], messages: [...s.messages, msg('9999', ['after greyface'])] })));
  await sleep(30);
  plugin.app.toggleGreyface();
  await sleep(30);
  plugin.stop();
  await sleep(30);
  for (const [label, fn] of steps.slice(0, 12)) {
    try { flushSync(() => setState(fn)); } catch (e) { errors.push(`[react threw after stop] ${label}: ${e.message}`); }
  }
  assert.equal($$('.bdd').length, 0);
  flushSync(() => setState((s) => ({ ...s, muted: !s.muted })));
  flushSync(() => setState((s) => ({ ...s, muted: !s.muted })));
  assert.match($('.lbl_b2').textContent, /^(Mute|Unmute)$/, 'plain words after stop, and React still in charge');
  assert.match($('.placeholder_p1').textContent, /^Message #/);
  flushSync(() => root.unmount());
  assert.deepEqual(errors.filter((e) => !/Warning: Each child in a list should have a unique "key"/.test(e)), [], 'no React or plugin errors');
});
