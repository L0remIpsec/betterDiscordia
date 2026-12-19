/**
 * Smoke test: load the BUILT dist/betterDiscordia.plugin.js into a fake Discord page (jsdom)
 * with a fake BdApi, the way BetterDiscord loads it, then poke every feature and check that
 * stop() leaves no trace. This cannot prove Discord's real DOM matches selectors.js; the
 * Pineal Scan in the settings panel does that, live.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { toErisian, SEASONS } from '../src/core/ddate.js';
import { formatDdate } from '../src/core/format.js';
import { colonDate } from '../src/core/odd.js';
import { pbkdf2Sync } from 'node:crypto';
import { decode, STANDARD_KEY } from '../src/core/chaos.js';
/** The key 0.8.0 made from the seed "five tons of flax". Part of the format: if this changes, people who share a seed stop reading each other. */
const SEED_KEY = '61e9c25c7f97916416e698ccf79936996580c054e5236daddb0dfb8009379822';
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dd = (iso, fmt) => formatDdate(toErisian(new Date(iso)), fmt);

const CODE = readFileSync(new URL('../dist/betterDiscordia.plugin.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Wait until fn() is true, for at most ms. Scans are spread over frames, so "after a fixed sleep" is a guess. */
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(20); return fn(); };
const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

const PAGE = `<!doctype html><html><head><title>#general | Cabal - Discord</title></head><body>
<div id="app-mount">
  <nav>
    <div data-list-item-id="guildsnav___home"><div class="childWrapper_x1"><svg class="logo_x2"><path d="M0 0"/></svg></div></div>
    <div class="numberBadge_ab12">23</div>
  </nav>
  <div class="sidebar_s9"><header class="header_h9"><h2 class="name_n0">Cabal</h2></header>
    <div class="name_n1">Friends</div><button aria-label="Mute"><span class="lbl_b1">Mute</span></button></div>
  <section class="panels_q1"><div class="container_q2">Thraxx</div></section>
  <main>
    <ol>
      <div class="divider_d1 hasContent_d2" role="separator" aria-label="November 3, 2026"><span class="content_d3">November 3, 2026</span></div>
      <li id="chat-messages-222-1230"><div class="message_m1 cozy_m2">
        <h3><span class="username_u1">Friends</span><span class="timestamp_t1"><time id="message-timestamp-1230" datetime="2026-11-03T12:00:00.000Z" aria-label="Today at 12:00 PM">Today at 12:00 PM</time></span></h3>
        <div id="message-content-1230" class="markup_c1">Per my last email, we meet <span class="timestamp_m9">Tuesday, November 3, 2026 3:04 PM</span> sharp. Synergy and 23 action items, ${words(30)}</div>
        <article class="embed_e1"><div>A link preview</div></article>
      </div></li>
      <li id="chat-messages-222-2300"><div class="message_m1 compact_m3">
        <span class="timestamp_t1"><time id="message-timestamp-2300" datetime="2026-11-03T13:00:00.000Z">1:00 PM</time></span>
        <div id="message-content-2300" class="markup_c1">hello <a href="#">link</a> world ${words(40)}</div>
      </div></li>
    </ol>
    <div class="typing_y1"><span class="text_y2"><strong>Hung Mung</strong> is typing...</span></div>
    <form class="form_f1"><div class="buttons_f2"><button>GIF</button></div></form>
  </main>
  <div class="userPopoutOuter_p1"><div class="scroller_p2"><img src="https://cdn.discordapp.com/avatars/999/abc.png"></div></div>
  <div class="spinner_s1"><span class="inner_s2"></span></div>
</div></body></html>`;

function fakeBd(window, settings) {
  const data = new Map([['betterDiscordia:settings', settings]]);
  const styles = new Map();
  const toasts = [];
  const subs = new Map();
  const dispatcher = {
    subscribe: (t, f) => { if (!subs.has(t)) subs.set(t, new Set()); subs.get(t).add(f); },
    unsubscribe: (t, f) => subs.get(t)?.delete(f),
    dispatch: (a) => { for (const f of subs.get(a.type) ?? []) f(a); },
  };
  const sent = [];
  const MessageActions = {
    sendMessage(channelId, msg) { sent.push(msg.content); },
    editMessage(channelId, id, msg) { sent.push(`edit:${msg.content}`); },
  };
  const originalSend = MessageActions.sendMessage;
  const patches = [];
  const menus = new Map();
  const messages = {
    1230: { id: '1230', channel_id: '222', content: 'Per my last email, we meet <t:1793732640:F> sharp.', author: { id: '999' }, timestamp: '2026-11-03T12:00:00.000Z' },
    2300: { id: '2300', channel_id: '222', content: 'hello', author: { id: '5' }, timestamp: '2026-11-03T13:00:00.000Z' },
  };
  const api = {
    Data: { load: (n, k) => structuredClone(data.get(`${n}:${k}`)), save: (n, k, v) => data.set(`${n}:${k}`, structuredClone(v)) },
    DOM: {
      addStyle: (id, css) => { styles.set(id, css); },
      removeStyle: (id) => { styles.delete(id); },
    },
    UI: { showToast: (m, o) => toasts.push([m, o?.type]) },
    Webpack: {
      getByKeys: (...keys) => [dispatcher, MessageActions].find((m) => keys.every((k) => k in m)) ?? null,
      getModule: () => null,
      getStore: (name) => ({
        MessageStore: { getMessage: (c, id) => messages[id] ?? null },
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
    ContextMenu: {
      patch(navId, cb) { menus.set(navId, cb); return () => menus.delete(navId); },
      buildItem: (props) => ({ type: 'item', props }),
    },
  };
  return { api, data, styles, toasts, subs, dispatcher, sent, MessageActions, originalSend, menus, patches, messages };
}

function load(window) {
  window.module = { exports: {} };
  window.eval(`(function (module, exports) {\n${CODE}\n})(window.module, window.module.exports);`);
  return window.module.exports;
}

test('betterDiscordia in a fake Discord', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  const errors = [];
  window.console.error = (...a) => errors.push(a.map(String).join(' '));
  window.matchMedia = () => ({ matches: false });

  const today = toErisian(new Date());
  const settings = {
    fnord_rate: 0.25,
    custom_whollydays: JSON.stringify([{ name: 'Test Day', season: SEASONS[today.seasonIndex ?? 0], day: today.dayOfSeason ?? 1, action: 'STAMP_ODD_SIGNATURES' }]),
  };
  const bd = fakeBd(window, settings);
  window.BdApi = bd.api;

  const Plugin = load(window);
  assert.equal(typeof Plugin, 'function', 'module.exports is the plugin class');
  const plugin = new Plugin({ name: 'betterDiscordia' });
  plugin.start();
  await sleep(60);
  const app = plugin.app;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  // Style and welcome
  assert.ok(bd.styles.has('betterDiscordia-main'));
  assert.match($('.bdd-card-title')?.textContent ?? '', /Hail Eris/);
  assert.match($('.bdd-card-body')?.textContent ?? '', /35 features.*Today's Look: /s);

  // 33. the Look: one stylesheet, one class on <html>, chosen by the season
  const season = ['chaos', 'discord', 'confusion', 'bureaucracy', 'aftermath'][toErisian(new Date()).seasonIndex] ?? 'tibs';
  assert.ok(bd.styles.get('betterDiscordia-look')?.includes('--background-primary'), 'Look stylesheet');
  assert.ok(document.documentElement.classList.contains(`bdd-look-${season}`), `html.bdd-look-${season}`);
  // 34. the Erisian tongue
  assert.equal($('.name_n1').textContent, 'Fellow Popes');
  assert.equal($('.lbl_b1').textContent, 'Hush');
  assert.equal($('button[aria-label]').getAttribute('aria-label'), 'Mute', 'screen-reader labels stay plain');
  assert.equal($('.name_n0').textContent, 'Cabal', 'names that are not Discord labels stay');
  assert.equal($('.username_u1').textContent, 'Friends', 'and so does somebody who happens to be called Friends');

  // 1. message timestamps (cozy and compact)
  const t1 = $('#message-timestamp-1230');
  assert.equal(t1.getAttribute('data-bdd-hidden'), 'ts');
  assert.ok(t1.nextElementSibling.textContent.startsWith(`${dd('2026-11-03T12:00:00.000Z', '%{%A, %B %d%}, %Y YOLD')} \u00b7 `), t1.nextElementSibling.textContent);
  assert.ok(t1.nextElementSibling.title.startsWith(`${dd('2026-11-03T12:00:00.000Z', '%{%A, the %e day of %B%} in the YOLD %Y')}\n`));
  assert.ok($('#message-timestamp-2300').nextElementSibling.textContent.startsWith(`${dd('2026-11-03T13:00:00.000Z', '%{%a %b %d%}')} \u00b7 `), 'compact mode is short');

  // 2. divider
  assert.equal($('.bdd-ddate-divider').textContent, '~ Boomtime, the 15th day of The Aftermath, 3192 YOLD ~');
  // 3. <t:> markdown timestamp, matched to the raw message from MessageStore
  const md = $('.timestamp_m9');
  assert.equal(md.getAttribute('data-bdd-hidden'), 'ts');
  const mdOurs = md.parentElement.querySelectorAll('.bdd-ddate');
  assert.equal(mdOurs.length, 1, 'exactly one label, even with a fnord beside it');
  assert.ok(mdOurs[0].textContent.startsWith(dd(1793732640000, '%{%A, the %e day of %B%} in the YOLD %Y')), mdOurs[0].textContent);

  // 9. Pope Card, own profile
  assert.match($('.bdd-popecard').textContent, /GENUINE AND AUTHORIZED.*POPE.*Pope Thraxx/s);
  // 10. Sacred Chao on Home and spinner
  assert.equal($('.logo_x2').getAttribute('data-bdd-hidden'), 'chao');
  assert.ok($('.bdd-chao-home svg'));
  assert.ok($('.spinner_s1 .bdd-chao-spinner'));
  // 11. fnords, invisible, at seams
  assert.ok($$('.bdd-fnord').length > 0, 'some fnords');
  assert.ok(Array.from($$('.bdd-fnord')).every((f) => f.parentElement.id.startsWith('message-content-')));
  // 14. Jake-Day-style stamp on own message (custom whollyday today)
  // (St. Tib's Day has no season and no day, so no whollyday can fall on it: on 29 February there is no stamp and the banner is its own.)
  if (!today.isStTibs) assert.match($('li#chat-messages-222-1230 .bdd-odd-stamp')?.textContent ?? '', /^ODD# III\(c\)\/5,v;\d\d:\d\d:\d\d$/);
  assert.equal($('li#chat-messages-222-2300 .bdd-odd-stamp'), null, 'not on other people\u2019s messages');
  // 6. banner for the custom whollyday
  assert.match($('.bdd-banner')?.textContent ?? '', today.isStTibs ? /St\. Tib's Day/ : /Test Day/);
  // × dismisses it until tomorrow, and a rescan doesn't bring it back
  $('.bdd-banner button').click();
  assert.equal($('.bdd-banner'), null);
  app.reconcile();
  assert.equal($('.bdd-banner'), null, 'stays dismissed');
  assert.equal(bd.data.get('betterDiscordia:state').bannerDismissed, app.apple.dayKey(), 'remembered across restarts');
  // 19. snowflake numerology: 1230 has 23; 2300 has 23 and digit sum 5
  assert.equal($$('li#chat-messages-222-1230 .bdd-snowflake').length, 1);
  assert.equal($$('li#chat-messages-222-2300 .bdd-snowflake').length, 2);
  // 7. ODD# button
  assert.ok($('.buttons_f2 .bdd-odd-button'));
  // 21, 22, 31. panel widget
  assert.match($('.panels_q1 > .bdd-panel')?.textContent ?? '', new RegExp(`${today.yold}.*25:00.*Fnords on screen: \\d+`, 's'));
  // 23. window title
  assert.equal(document.title, `#general | Cabal - Discord \u2014 ${dd(Date.now(), '%{%A, %B %d%}')}`);
  // 24. quinary badge
  assert.equal($('.numberBadge_ab12').textContent, '43\u2085');
  // 25. typing heresy
  assert.doesNotMatch($('.text_y2').textContent, /is typing/);
  assert.match($('.text_y2').textContent, /^Hung Mung is /);
  // 26. Pentabarf V
  assert.match($('.embed_e1 .bdd-pentabarf').textContent, /Prohibited of Believing What he Reads/);
  // 28. Greyface detector
  assert.match($('#message-content-1230 .bdd-greyface').title, /per my last email.*synergy.*action item/);
  // 12. Law of Fives
  assert.ok(document.body.classList.contains('bdd-fives'));

  // React-style re-render: Discord replaces a badge's text; the observer re-converts it.
  $('.numberBadge_ab12').firstChild.nodeValue = '7';
  await sleep(60);
  assert.equal($('.numberBadge_ab12').textContent, '12\u2085');

  // New message arrives: decorated by the observer.
  const li = document.createElement('li');
  li.id = 'chat-messages-222-4444';
  // Noon on 29 February wherever this runs: a fixed UTC instant is already 1 March at UTC+14.
  li.innerHTML = `<span class="timestamp_t1"><time datetime="${new Date(2028, 1, 29, 12).toISOString()}">x</time></span><div id="message-content-4444">tib</div>`;
  $('ol').append(li);
  await sleep(60);
  assert.match(li.querySelector('.bdd-ddate').textContent, /^St\. Tib's Day, 3194 YOLD \u00b7 .* \u00b7 outside time$/);

  // 8, 27, 32. composer macros and the hot dog bun warning, via the patched sendMessage
  bd.MessageActions.sendMessage('222', { content: '{yold} {odd} {d5} `{odd}` one hot dog bun' });
  assert.match(bd.sent[0], new RegExp(`^${toErisian(new Date()).yold} YOLD ODD# III\\(c\\)/5,v;${esc(colonDate(new Date()))} \u{1F3B2} [1-5] \`\\{odd\\}\` one hot dog bun$`, 'u'));
  assert.ok(Array.from($$('.bdd-card-title')).some((n) => n.textContent === 'Pentabarf IV'));
  bd.MessageActions.editMessage('222', '1', { content: '{fnord}' });
  assert.equal(bd.sent[1], 'edit:fnord');
  bd.MessageActions.sendMessage('222', { content: 'behold {pope}' });
  assert.match(bd.sent[2], /^behold\n> THE BEARER OF THIS CARD IS A GENUINE AND AUTHORIZED\n> # POPE\n.*\n> \*\*Pope Thraxx\*\* · .* YOLD\n> -# Genuine and authorized by The HOUSE of APOSTLES of ERIS · ODD# /s);

  // 7. context menu item
  const tree = { props: { children: [] } };
  bd.menus.get('message')(tree, { message: { id: '1230', channel_id: '222', timestamp: '2026-11-03T12:00:00.000Z' }, channel: { guild_id: '111' } });
  assert.equal(tree.props.children[0].props.label, 'Copy as Official Discordian Document');

  // 15. 23 Enigma on a 23-word message in this channel (and not in another)
  bd.dispatcher.dispatch({ type: 'MESSAGE_CREATE', channelId: '333', message: { id: '1', content: words(23), timestamp: new Date().toISOString() } });
  assert.equal($('.bdd-eris'), null, 'other channels do not count');
  bd.dispatcher.dispatch({ type: 'MESSAGE_CREATE', channelId: '222', message: { id: '1', content: words(23), timestamp: new Date().toISOString() } });
  assert.ok($('.bdd-eris'));
  assert.ok(document.body.classList.contains('bdd-transform'));
  assert.equal(document.documentElement.style.getPropertyValue('--bdd-rot'), '0deg', 'class first, at 0deg ...');
  await sleep(60);
  assert.equal(document.documentElement.style.getPropertyValue('--bdd-rot'), '23deg', '... then the angle, so the turn animates');
  assert.match(app.pinealScan(), /watching messages\s+yes/);
  assert.match(app.pinealScan(), /last fired\s+0 min ago, by a message of exactly 23 words/);
  // The banner's × and the rest of our UI must not sit inside Discord's window-drag strip
  assert.match(bd.styles.get('betterDiscordia-main'), /\.bdd-root, \.bdd-root \* \{ -webkit-app-region: no-drag; \}/);

  // 16. Eristic Escalation: 25 deletions in this server reach level 5, Comic Sans
  for (let i = 0; i < 25; i++) bd.dispatcher.dispatch({ type: 'MESSAGE_DELETE', guildId: '111', channelId: '222', id: String(i) });
  await sleep(30); // effects are coalesced per frame
  assert.equal(app.state.chaosLevel, 5);
  assert.ok(document.body.classList.contains('bdd-comic-sans'));

  // 20. the Golden Apple: drop one, and every outcome runs without error
  assert.ok(app.apple.drop(1) >= 1);
  assert.ok($('.bdd-apple'));
  for (const id of ['PRINCIPIA_PASSAGE', 'FILE_ODD', 'CHAO_SPIN', 'SEE_FNORDS', 'FLIP_FEATURE', 'SPLIT_APPLE', 'POPE_TITLE', 'ENIGMA_NOW', 'NOTHING', 'EARLY_APPLE', 'ST_TIBS_MODE', 'COMIC_SANS', 'NEW_LOOK']) {
    assert.equal(app.apple.outcome({ id }), id);
    // FLIP_FEATURE switches a random feature for 5 minutes. Undo it straight away, or 1 run in ~28
    // it flips off the very feature a later outcome (NEW_LOOK) or check depends on.
    if (id === 'FLIP_FEATURE') { assert.equal(Object.keys(app.state.overrides ?? {}).length, 1, 'one feature flipped'); app.state.overrides = {}; }
  }
  app.state.overrides = {};
  app.reconcile();
  assert.ok(document.body.classList.contains('bdd-see-fnords'), 'SEE_FNORDS for 23 s');
  assert.ok(app.popeTitleToday());
  assert.ok(app.state.lookPreview?.until > Date.now(), 'NEW_LOOK previews another Look');
  assert.ok(document.documentElement.classList.contains(`bdd-look-${app.state.lookPreview.id}`));
  assert.notEqual(app.state.lookPreview.id, 'tibs');
  app.look.endPreview();
  assert.ok(document.documentElement.classList.contains('bdd-look-tibs'), 'ST_TIBS_MODE made today St. Tib\'s, so: Outside Time');

  // Greyface: everything off, Discord's own DOM back exactly as it was
  const key = (code, mods = {}) => document.dispatchEvent(new window.KeyboardEvent('keydown', { code, key: code.replace(/^(Digit|Key)/, '').toLowerCase(), bubbles: true, ...mods }));
  key('Digit5', { ctrlKey: true, shiftKey: true });
  await sleep(30);
  assert.equal(app.state.greyface, true);
  assert.equal($$('.bdd-ddate, .bdd-fnord, .bdd-popecard, .bdd-chao-home, .bdd-snowflake, .bdd-greyface, .bdd-pentabarf, .bdd-odd-button, .bdd-panel, .bdd-banner, .bdd-apple, .bdd-odd-stamp').length, 0);
  assert.equal($$('[data-bdd-hidden]').length, 0);
  assert.equal($('.numberBadge_ab12').textContent, '7');
  assert.equal($('.text_y2').textContent, 'Hung Mung is typing...');
  assert.equal(document.title, '#general | Cabal - Discord');
  for (const c of ['bdd-fives', 'bdd-comic-sans', 'bdd-see-fnords', 'bdd-holyday']) assert.ok(!document.body.classList.contains(c), c);
  assert.ok(!bd.styles.has('betterDiscordia-look'), 'Greyface takes the Look off');
  assert.deepEqual(Array.from(document.documentElement.classList).filter((c) => c.startsWith('bdd-')), []);
  assert.equal($('.name_n1').textContent, 'Friends', 'and the plain words come back');
  assert.equal($('.lbl_b1').textContent, 'Mute');
  key('Digit5', { ctrlKey: true, shiftKey: true });
  await sleep(30);
  assert.equal(app.state.greyface, false);
  assert.ok($('.bdd-ddate'), 'and back again');

  // 30. Kallisti: at intensity 2 the fnords go; typing the code brings them back for 23 s
  app.updateSetting('eristic_intensity', 2);
  await sleep(30);
  assert.equal($$('.bdd-fnord').length, 0);
  assert.ok($('.bdd-ddate'), 'level 1 features stay');
  for (const ch of 'kallisti') key(`Key${ch.toUpperCase()}`);
  await sleep(30);
  assert.ok($$('.bdd-fnord').length > 0, 'KALLISTI');
  app.updateSetting('eristic_intensity', 5);

  // Settings panel and the Pineal Scan
  const panel = plugin.getSettingsPanel();
  document.body.append(panel);
  assert.equal(panel.querySelectorAll('fieldset').length, 6);
  Array.from(panel.querySelectorAll('button')).find((b) => b.textContent === 'Pineal Scan').click();
  const scan = panel.querySelector('.bdd-scan').textContent;
  assert.match(scan, /Dispatcher\s+found/);
  assert.match(scan, /messageTime\s+\d+/);
  // Copy scan to clipboard: through Discord's own clipboard, with a toast, so it is plain that something happened
  let copied = null;
  window.DiscordNative = { clipboard: { copy: (text) => { copied = text; } } };
  Array.from(panel.querySelectorAll('button')).find((b) => b.textContent === 'Copy scan to clipboard').click();
  await sleep(20);
  assert.match(copied ?? '', /Discord surfaces found on screen right now:/);
  assert.match(panel.querySelector('.bdd-scan').textContent, /^Copied to the clipboard\./);
  assert.ok(bd.toasts.some(([m, type]) => /copied to your clipboard/i.test(m) && type === 'success'), 'a toast says it was copied');
  delete window.DiscordNative;
  // One long line in the scan must not widen the panel past BetterDiscord's settings window (fieldsets do that unless told not to)
  assert.match(bd.styles.get('betterDiscordia-main'), /\.bdd-settings fieldset \{[^}]*min-width: 0;/);
  assert.match(bd.styles.get('betterDiscordia-main'), /\.bdd-scan \{[^}]*overflow: auto;[^}]*user-select: text;/);
  const box = Array.from(panel.querySelectorAll('input[type=checkbox]'))[0];
  box.checked = !box.checked; box.dispatchEvent(new window.Event('change'));
  assert.equal(bd.data.get('betterDiscordia:settings').respect_reduced_motion, false, 'settings persist');
  panel.remove();

  // stop(): no trace left
  plugin.stop();
  await sleep(30);
  assert.equal($$('.bdd').length, 0, 'no betterDiscordia nodes');
  assert.equal($$('[data-bdd-hidden]').length, 0);
  assert.ok(!bd.styles.has('betterDiscordia-main'));
  assert.equal(document.documentElement.style.length, 0, `no variables left on <html>: ${document.documentElement.getAttribute('style')}`);
  assert.equal(bd.MessageActions.sendMessage, bd.originalSend, 'sendMessage unpatched');
  assert.ok(!bd.styles.has('betterDiscordia-look'));
  assert.deepEqual(Array.from(document.documentElement.classList).filter((c) => c.startsWith('bdd-')), []);
  assert.equal($('.name_n1').textContent, 'Friends');
  assert.equal(bd.menus.size, 0, 'context menu unpatched');
  for (const [type, set] of bd.subs) assert.equal(set.size, 0, `${type} unsubscribed`);
  assert.equal(document.title, '#general | Cabal - Discord');
  assert.equal($('.numberBadge_ab12').textContent, '7');
  assert.equal($('.text_y2').textContent, 'Hung Mung is typing...');
  assert.deepEqual(Array.from(document.body.classList).filter((c) => c.startsWith('bdd-')), []);
  assert.deepEqual(errors, [], 'no pineal events');
  errors.length = 0;

  // A stopped app paints nothing, whatever its leftover panel or setters are asked to do.
  app.updateSetting('see_fnords', true);
  app.updateSetting('apple_of_discord_hue', '#ff0000');
  app.reconcile();
  app.toggleGreyface();
  await sleep(30);
  assert.equal($$('.bdd').length, 0, 'a stopped app repaints nothing');
  assert.ok(!bd.styles.has('betterDiscordia-main') && !bd.styles.has('betterDiscordia-look'), 'and adds no stylesheet');
  app.updateSetting('see_fnords', false);
  app.updateSetting('apple_of_discord_hue', '#ffd700');
  // Saved settings are checked: a hand-edited hue that would break out of the stylesheet is ignored.
  assert.equal(app.updateSetting('apple_of_discord_hue', 'red; } body { display: none'), false);
  assert.equal(app.updateSetting('eristic_intensity', 23), false, 'out of range');
  assert.equal(app.updateSetting('greyface_hotkey', 'g'), false, 'a hotkey with no modifier would swallow that key everywhere');
  assert.equal(app.updateSetting('greyface_hotkey', ''), false);
  assert.equal(app.settings.greyface_hotkey, 'Ctrl+Shift+5');

  // The settings panel of a disabled plugin: saves, paints nothing, the tools rest.
  const disabled = new Plugin({});
  const dpanel = disabled.getSettingsPanel();
  document.body.append(dpanel);
  const fnordBox = Array.from(dpanel.querySelectorAll('label')).find((l) => /See the fnords/i.test(l.textContent))?.querySelector('input');
  assert.ok(fnordBox, 'the See the fnords switch');
  fnordBox.checked = true; fnordBox.dispatchEvent(new window.Event('change'));
  Array.from(dpanel.querySelectorAll('button')).find((b) => b.textContent === 'Drop an apple').click();
  Array.from(dpanel.querySelectorAll('button')).find((b) => b.textContent === 'Try on the next Look').click();
  await sleep(30);
  assert.match(dpanel.querySelector('.bdd-scan').textContent, /isn't running/);
  const strays = $$('.bdd:not(.bdd-settings):not(.bdd-settings *)'); assert.equal(strays.length, 0, `nothing painted on Discord: ${Array.from(strays).map((n) => n.outerHTML.slice(0, 120)).join(' | ')}`);
  assert.ok(!bd.styles.has('betterDiscordia-look'));
  assert.equal(bd.data.get('betterDiscordia:settings').see_fnords, true, 'but the setting is saved');
  dpanel.remove();
  bd.data.set('betterDiscordia:settings', { ...bd.data.get('betterDiscordia:settings'), see_fnords: false });

  // A panel left open across a reload acts on the running app, not the old one.
  const reloaded = new Plugin({});
  bd.data.set('betterDiscordia:state', { greyface: false, welcomed: true, lookAnnounced: 'x' });
  reloaded.start();
  const rpanel = reloaded.getSettingsPanel();
  const before = reloaded.app;
  reloaded.stop();
  reloaded.start(); // what BetterDiscord does when the plugin file changes: a fresh app
  assert.notEqual(reloaded.app, before);
  const intensity = rpanel.querySelector('input[type=range]');
  intensity.value = '3'; intensity.dispatchEvent(new window.Event('change'));
  assert.equal(reloaded.app.settings.eristic_intensity, 3, 'the running app got the change');
  reloaded.app.updateSetting('eristic_intensity', 5);
  reloaded.stop();
  await sleep(30);
  assert.equal($$('.bdd').length, 0);
  errors.length = 0;

  // Safe start: pretend Discord died during a start (booting marker left behind), then start again.
  bd.data.set('betterDiscordia:booting', Date.now());
  const again = new Plugin({});
  again.start();
  await sleep(60);
  assert.equal(again.app.state.greyface, true, 'comes up in Greyface after a failed start');
  assert.equal($$('.bdd-ddate').length, 0);
  await sleep(1600);
  assert.match($('.bdd-card-title')?.textContent ?? '', /started in Greyface/);
  assert.match(again.app.pinealScan(), /previous start did not survive/);
  again.stop();
  assert.equal(bd.data.get('betterDiscordia:booting'), null, 'clean stop clears the marker');
  await sleep(30);

  // Circuit breaker: 23 errors in 23 seconds returns to Greyface on its own.
  const third = new Plugin({});
  bd.data.set('betterDiscordia:state', { greyface: false, welcomed: true });
  third.start();
  await sleep(60);
  assert.equal(third.app.state.greyface, false);
  window.console.error = () => {};
  for (let i = 0; i < 23; i++) third.app.env.pineal('Test', new Error(`boom ${i}`), { quiet: true });
  assert.equal(third.app.state.greyface, true, 'meltdown engages Greyface');
  // (An upgrade from 0.5.x has no Look on record, so that card is up too: the newest card is the meltdown.)
  assert.match(Array.from($$('.bdd-card-title')).at(-1)?.textContent ?? '', /returned to Greyface/);
  assert.equal(bd.data.get('betterDiscordia:pinealLog')?.[0]?.message, 'boom 0', 'log persisted for after a crash');
  third.stop();
  await sleep(30);

  // A hotkey saved by hand without a modifier is not honoured: typing that key does nothing
  bd.data.set('betterDiscordia:state', { greyface: false, welcomed: true, lookAnnounced: 'x' });
  bd.data.set('betterDiscordia:settings', { ...bd.data.get('betterDiscordia:settings'), greyface_hotkey: 'g' });
  const keyed = new Plugin({});
  keyed.start();
  const typed = new window.KeyboardEvent('keydown', { code: 'KeyG', key: 'g', bubbles: true, cancelable: true });
  document.dispatchEvent(typed);
  assert.equal(keyed.app.state.greyface, false);
  assert.equal(typed.defaultPrevented, false, 'the keystroke reaches Discord');
  assert.equal(keyed.app.settings.greyface_hotkey, 'Ctrl+Shift+5', 'the default is used instead');
  keyed.stop();
  bd.data.set('betterDiscordia:settings', { ...bd.data.get('betterDiscordia:settings'), greyface_hotkey: 'Ctrl+Shift+5' });

  // A damaged state file costs some remembered trivia, never the start
  for (const bad of ['oops', 5, [1, 2], { greyface: 'yes', welcomed: true, popeTitle: 'Pope', earlyApple: { day: 1 }, revelation: 'no', stTibsDay: 7 }]) {
    bd.data.set('betterDiscordia:state', bad);
    const dented = new Plugin({});
    dented.start();
    assert.equal(dented.app.state.greyface, false, `starts in Chaos with state ${JSON.stringify(bad)}`);
    assert.equal(dented.app.popeTitleToday(), null);
    assert.ok(dented.getSettingsPanel().querySelector('fieldset'), 'and its settings open');
    dented.stop();
  }
  await sleep(30);

  // Work queued just before a stop must not land after it: an effects refresh (next frame) and the Enigma's turn (two frames)
  const htmlStyle = () => document.documentElement.getAttribute('style');
  const bodyClasses = () => Array.from(document.body.classList).filter((c) => c.startsWith('bdd-'));
  bd.data.set('betterDiscordia:state', { greyface: false, welcomed: true, lookAnnounced: 'x' });
  const racer = new Plugin({});
  racer.start();
  await sleep(60);
  bd.dispatcher.dispatch({ type: 'MESSAGE_DELETE', guildId: '111', channelId: '222', id: 'gone' });
  racer.app.enigma.fire(['BY_REQUEST'], { force: true });
  racer.stop();
  await sleep(120);
  assert.deepEqual(bodyClasses(), [], 'no classes come back after stop');
  assert.equal(document.documentElement.style.length, 0, `no variables come back after stop: ${htmlStyle()}`);
  assert.equal($$('.bdd').length, 0);

  // The safe-start warning is on a 1.5-second timer: a plugin stopped before that shows no card
  bd.data.set('betterDiscordia:state', { greyface: false, welcomed: true, lookAnnounced: 'x' });
  bd.data.set('betterDiscordia:booting', Date.now());
  const hasty = new Plugin({});
  hasty.start();
  assert.equal(hasty.app.safeStart, true);
  hasty.stop();
  await sleep(1700);
  assert.equal($$('.bdd').length, 0, 'nothing is painted by a stopped plugin');

  // A new message after stop() is left alone
  const late = document.createElement('li');
  late.id = 'chat-messages-222-5555';
  late.innerHTML = '<time datetime="2026-11-03T10:00:00.000Z">x</time>';
  $('ol').append(late);
  await sleep(60);
  assert.equal(late.querySelector('.bdd'), null);
  window.close();
});

test('a render too big to scan node by node is still decorated and translated', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  window.matchMedia = () => ({ matches: false });
  const errors = [];
  window.console.error = (...a) => errors.push(a.map(String).join(' '));
  const bd = fakeBd(window, {});
  bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
  window.BdApi = bd.api;
  const Plugin = load(window);
  const plugin = new Plugin({});
  plugin.start();
  await sleep(100);
  const rail = document.querySelector('.sidebar_s9');
  const translated = (rows) => rows.filter((r) => r.textContent === 'Fellow Popes').length;
  // 100 rows, each gaining a label in the same frame: 200 changed nodes, 100 once the nested ones are dropped.
  // 400 rows: too many either way, so the page is rescanned as a whole. Both must end up translated.
  for (const n of [100, 400]) {
    const rows = Array.from({ length: n }, (_, i) => { const row = document.createElement('div'); row.className = `row_r${n}_${i}`; rail.append(row); return row; });
    await sleep(60);
    const before = plugin.app.catchUps;
    for (const row of rows) { const s = document.createElement('span'); s.textContent = 'Friends'; row.append(s); }
    assert.ok(await until(() => translated(rows) === n, 15000), `${translated(rows)} of ${n} labels translated`);
    if (n === 400) assert.ok(plugin.app.catchUps > before, 'by a whole-page catch-up');
  }
  // ... and a new message in the middle of such a storm is decorated like any other
  const li = document.createElement('li');
  li.id = 'chat-messages-222-7777';
  li.innerHTML = '<span class="timestamp_t1"><time datetime="2026-11-03T14:00:00.000Z">x</time></span><div id="message-content-7777">late</div>';
  for (let i = 0; i < 200; i++) rail.append(document.createElement('i'));
  document.querySelector('ol').append(li);
  assert.ok(await until(() => li.querySelector('.bdd-ddate')), 'timestamp decorated');
  plugin.stop();
  assert.equal(document.querySelectorAll('.bdd').length, 0);
  assert.equal(Array.from(rail.querySelectorAll('span')).filter((s) => s.textContent === 'Fellow Popes').length, 0, 'every label put back');
  assert.deepEqual(errors, []);
});

test("Discord hides its Dispatcher from key lookups: it is taken from a store instead", async (t) => {
  const boot = (hide, storeDispatcher) => {
    const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
    const { window } = dom;
    t.after(() => window.close());
    window.matchMedia = () => ({ matches: false });
    window.console.error = () => {};
    const bd = fakeBd(window, {});
    bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
    const { getByKeys, getStore } = bd.api.Webpack;
    // What Discord does now: the Dispatcher is not a module's main export, so a key lookup comes back empty ...
    if (hide) bd.api.Webpack.getByKeys = (...keys) => (keys.includes('dispatch') ? null : getByKeys(...keys));
    // ... but every Flux store still points at it.
    bd.api.Webpack.getStore = (name) => { const s = getStore(name); return s && storeDispatcher(bd) !== undefined ? { ...s, _dispatcher: storeDispatcher(bd) } : s; };
    window.BdApi = bd.api;
    const Plugin = load(window);
    const plugin = new Plugin({});
    plugin.start();
    return { window, document: window.document, bd, plugin };
  };
  const found = boot(true, (bd) => bd.dispatcher);
  await sleep(60);
  assert.match(found.plugin.app.pinealScan(), /Dispatcher\s+found/);
  assert.match(found.plugin.app.pinealScan(), /watching messages\s+yes/);
  found.bd.dispatcher.dispatch({ type: 'MESSAGE_CREATE', channelId: '222', message: { id: '1', content: words(23), timestamp: new Date().toISOString() } });
  assert.ok(found.document.querySelector('.bdd-eris'), 'the 23 Enigma hears messages again');
  for (let i = 0; i < 25; i++) found.bd.dispatcher.dispatch({ type: 'MESSAGE_DELETE', guildId: '111', channelId: '222', id: String(i) });
  await sleep(40);
  assert.equal(found.plugin.app.state.chaosLevel, 5, 'and Eristic Escalation counts again');
  found.plugin.stop();
  for (const [type, set] of found.bd.subs) assert.equal(set.size, 0, `${type} unsubscribed from the store's Dispatcher`);
  // Something else under that name (or nothing) is not mistaken for a Dispatcher, and costs only those two features
  for (const junk of [{}, { dispatch() {} }, 'a string', null]) {
    const lost = boot(true, () => junk);
    assert.match(lost.plugin.app.pinealScan(), /Dispatcher\s+MISSING/, JSON.stringify(junk));
    assert.ok(lost.document.querySelector('.bdd-ddate'), 'the rest still runs');
    lost.plugin.stop();
  }
});

test('the ODD# button hands the ODD# to the message box, checks it arrived, and copies only if it did not', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  window.matchMedia = () => ({ matches: false });
  const bd = fakeBd(window, {});
  bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
  window.BdApi = bd.api;
  // Discord's message box: an editor in the same form as the buttons. (The fake Discord has no ComponentDispatch, like the real one now.)
  const box = document.createElement('div');
  box.setAttribute('role', 'textbox');
  box.setAttribute('contenteditable', 'true');
  box.tabIndex = 0;
  box.textContent = 'hail eris';
  document.querySelector('form').prepend(box);
  // An editor like Discord's: it keeps its own copy of the text, and renders it a moment after taking input.
  const model = ['hail eris'];
  const seen = [];
  const take = (event, text) => { event.preventDefault(); model.push(text); window.setTimeout(() => { box.textContent = model.join(' '); }, 30); };
  let hears = 'beforeinput';
  box.addEventListener('beforeinput', (e) => { seen.push(['beforeinput', e.inputType, document.activeElement === box]); if (hears === 'beforeinput') take(e, e.data); });
  box.addEventListener('paste', (e) => { seen.push(['paste', 'text/plain', document.activeElement === box]); if (hears === 'paste') take(e, e.clipboardData.getData('text/plain')); });
  // A way that only changes what the box shows would be worse than copying. The plugin must not use it.
  document.execCommand = () => { throw new Error('execCommand writes behind the back of the editor'); };
  const copied = [];
  window.DiscordNative = { clipboard: { copy: (text) => copied.push(text) } };
  const plugin = new (load(window))({});
  plugin.start();
  await sleep(60);
  const press = async () => { document.querySelector('.bdd-odd-button').click(); await sleep(700); };
  const ODD = /^ODD# III\(c\)\/5,v;\d\d:\d\d:\d\d $/;

  // 1. The editor takes typed input: one event, to the focused box, and nothing else is tried
  await press();
  assert.deepEqual(seen, [['beforeinput', 'insertText', true]]);
  assert.equal(model.length, 2);
  assert.match(model[1], ODD, 'the ODD#, and a space after it');
  assert.deepEqual(copied, [], 'the clipboard is left alone');
  assert.ok(!bd.toasts.some(([m]) => /clipboard/i.test(m)));

  // 2. Pressed again with one already in the box: the check counts them, it doesn't take the old one for the new
  await press();
  assert.equal(model.length, 3);
  assert.equal(seen.length, 2, 'still one event per press');
  assert.deepEqual(copied, []);

  // 3. An editor that ignores typed input but takes a paste (jsdom has no ClipboardEvent; these stand in for Chrome's)
  window.DataTransfer = class { setData(type, value) { (this.items ??= {})[type] = value; } getData(type) { return this.items?.[type] ?? ''; } };
  window.ClipboardEvent = class extends window.Event { constructor(type, init) { super(type, init); this.clipboardData = init.clipboardData; } };
  hears = 'paste';
  seen.length = 0;
  await press();
  assert.deepEqual(seen.map((s) => s[0]), ['beforeinput', 'paste']);
  assert.equal(model.length, 4);
  assert.match(model[3], ODD);
  assert.deepEqual(copied, [], 'a paste event carries its own text; the clipboard is still left alone');

  // 4. An editor that takes neither: the text did not arrive, so it is copied, with a toast saying so
  hears = 'nothing';
  await press();
  assert.equal(model.length, 4);
  assert.equal(copied.length, 1);
  assert.match(copied[0], ODD);
  assert.ok(bd.toasts.some(([m]) => /ODD# copied to your clipboard/.test(m)));

  // 5. No box at all: copied
  box.remove();
  await press();
  assert.equal(copied.length, 2);
  plugin.stop();
});

test('the saved error log is read at start, then emptied, so "previous session" means the previous session', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  window.matchMedia = () => ({ matches: false });
  window.console.error = () => {};
  const bd = fakeBd(window, {});
  bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
  bd.data.set('betterDiscordia:pinealLog', [{ feature: '23 Enigma', message: 'Dispatcher not found', stack: '', at: Date.now() - 3 * 86_400_000 }]);
  window.BdApi = bd.api;
  const Plugin = load(window);
  // The settings of a plugin that isn't running read the log and leave it where it is
  new Plugin({}).getSettingsPanel();
  assert.equal(bd.data.get('betterDiscordia:pinealLog').length, 1);
  // First start after the error: it is shown as the previous session's, and the saved copy is emptied
  const first = new Plugin({});
  first.start();
  assert.match(first.app.pinealScan(), /Pineal events from the previous session:\n.*23 Enigma: Dispatcher not found/);
  assert.deepEqual(bd.data.get('betterDiscordia:pinealLog'), []);
  first.stop();
  // Next start, nothing having gone wrong since: nothing listed
  const second = new Plugin({});
  second.start();
  assert.doesNotMatch(second.app.pinealScan(), /previous session/);
  // Something goes wrong now: saved at once, and the start after that shows it
  second.app.env.pineal('Test', new Error('boom'), { quiet: true });
  assert.equal(bd.data.get('betterDiscordia:pinealLog')[0].message, 'boom');
  second.stop();
  const third = new Plugin({});
  third.start();
  assert.match(third.app.pinealScan(), /Pineal events from the previous session:\n.*Test: boom/);
  third.stop();
});

test('Pope Cards land on the profiles Discord draws now: the popout and the full profile', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  window.matchMedia = () => ({ matches: false });
  const bd = fakeBd(window, {});
  bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
  window.BdApi = bd.api;
  document.querySelector('[class*="userPopoutOuter"]').remove(); // the old kind of profile: gone from Discord
  const plugin = new (load(window))({});
  plugin.start();
  await sleep(60);
  assert.equal(document.querySelectorAll('.bdd-popecard').length, 0);

  // The markup below is Discord's, as of its December 2026 build: class names and nesting as they are there.
  const avatar = (id, px) => `<div class="wrapper_XpIUHy"><svg class="mask_XpIUHy svg_XpIUHy"><foreignObject><div class="avatarStack_XpIUHy"><img class="avatar_XpIUHy" width="${px}" src="https://cdn.discordapp.com/avatars/${id}/a_0123abcd.webp?size=${px}"></div></foreignObject></svg></div>`;
  const layers = document.createElement('div');
  layers.className = 'layerContainer_VVADeK';
  document.body.append(layers);
  const popout = (themed, owner, bodyHtml) => {
    const layer = document.createElement('div');
    layer.className = 'clickTrapContainer_VVADeK trapClicks_VVADeK';
    layer.innerHTML = `<div class="theme-dark theme-midnight images-dark layer_VVADeK"><div class="animatorRight_98D4cN translate_98D4cN didRender_98D4cN"><div>
      <div class="outer_P1YEjQ theme-dark theme-midnight images-dark user-profile-popout ${themed}">
        <div class="inner_P1YEjQ">
          <header class="header_NOlkhE"><div class="avatar_WRLIGC clickable_WRLIGC">${avatar(owner, 80)}</div></header>
          <div class="body_NOlkhE scrollbarGutterStable_tqapBM thin_tqapBM scrollerBase_tqapBM fade_tqapBM">${bodyHtml}</div>
          <footer class="footer_NOlkhE"><button type="button">Edit Profile</button></footer>
        </div>
      </div></div></div></div>`;
    layers.append(layer);
    return layer;
  };

  // Your own popout, while in a call: somebody else's avatar and yours again, further down
  const mine = popout('custom-theme-background custom-user-profile-theme profile-theme-synced-with-user-theme', '999', `<div class="outer_rmCN9_"><div class="inner_rmCN9_">In a call ${avatar('555', 20)}${avatar('999', 26)}</div></div>`);
  await sleep(150);
  let cards = mine.querySelectorAll('.bdd-popecard');
  assert.equal(cards.length, 1, 'one card on the popout');
  assert.ok(cards[0].parentElement.className.startsWith('body_NOlkhE'), 'in the part that scrolls, under what Discord put there');
  assert.equal(cards[0], cards[0].parentElement.lastElementChild);
  assert.match(cards[0].textContent, /GENUINE AND AUTHORIZED.*POPE/s);
  assert.match(cards[0].querySelector('.bdd-popecard-title').textContent, /^Pope Thraxx$/, 'your own profile: your title');

  // Somebody else's popout. You share a call with them, so your avatar is in it too; the card is theirs, without your title.
  const theirs = popout('themeContainer_NOlkhE', '555', `<div>16 Mutual Friends ${avatar('777', 16)}${avatar('999', 16)}</div>`);
  await sleep(150);
  cards = theirs.querySelectorAll('.bdd-popecard');
  assert.equal(cards.length, 1);
  assert.ok(cards[0].parentElement.className.startsWith('body_NOlkhE'));
  assert.equal(cards[0].querySelector('.bdd-popecard-title'), null, 'not your profile: no title of yours on it');

  // The full profile
  const full = document.createElement('div');
  full.className = 'layer_C_WHpX';
  full.innerHTML = `<div class="focusLock__KoJTP"><div class="root_ZhNJfE root__KoJTP small__KoJTP"><div><div class="layoutContainer_s3DB6Y">
    <div class="outer_P1YEjQ theme-dark theme-midnight images-dark user-profile-modal-v2 outer_ZhNJfE profileContentOuter_s3DB6Y">
      <div class="inner_P1YEjQ profileContentInner_s3DB6Y"><div class="profileContentColumns_s3DB6Y">
        <div class="profile_s3DB6Y">
          <div class="profileHeader_s3DB6Y"><div class="avatar_WRLIGC clickable_WRLIGC">${avatar('555', 120)}</div></div>
          <div class="profileBody_s3DB6Y scrollbarGutterStable_tqapBM thin_tqapBM scrollerBase_tqapBM fade_tqapBM"><div>Member Since</div></div>
        </div>
        <div><div class="tabListScroller_y4ZEM5 thin_tqapBM scrollerBase_tqapBM fade_tqapBM"><div>Activity</div></div></div>
      </div></div>
    </div></div></div></div></div>`;
  layers.append(full);
  await sleep(150);
  cards = full.querySelectorAll('.bdd-popecard');
  assert.equal(cards.length, 1, 'one card on the full profile');
  assert.ok(cards[0].parentElement.className.startsWith('profileBody_s3DB6Y'), 'in the profile column, not among the tabs');
  assert.equal(cards[0].querySelector('.bdd-popecard-title'), null);

  // Rescans leave one card each, and stopping takes them all away
  mine.querySelector('[class*="body_"]').prepend(document.createElement('section'));
  await sleep(150);
  assert.equal(document.querySelectorAll('.bdd-popecard').length, 3);
  plugin.stop();
  assert.equal(document.querySelectorAll('.bdd-popecard').length, 0);
});

test('Chaos Speak: {chaos} goes out encoded or not at all, and comes back as plain text', async (t) => {
  const dom = new JSDOM(PAGE, { url: 'https://discord.com/channels/111/222', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  t.after(() => window.close());
  const { document } = window;
  window.matchMedia = () => ({ matches: false });
  // jsdom has neither of these, and only half of crypto. Discord (Chrome) has them all.
  window.TextEncoder = TextEncoder;
  window.TextDecoder = TextDecoder;
  Object.defineProperty(window, 'crypto', { value: globalThis.crypto, configurable: true });
  const errors = [];
  window.console.error = (...a) => errors.push(a.map(String).join(' '));
  const bd = fakeBd(window, {});
  bd.data.set('betterDiscordia:state', { welcomed: true, lookAnnounced: 'x' });
  window.BdApi = bd.api;
  // A message box that takes what it is handed, for the words a refused message gets back
  const box = document.createElement('div');
  box.setAttribute('role', 'textbox');
  box.setAttribute('contenteditable', 'true');
  box.tabIndex = 0;
  document.querySelector('form').prepend(box);
  // Like Discord's editor: every line of what it is given becomes a block of its own, so the line breaks
  // are not in its text. It takes typed input and pastes alike (jsdom has no ClipboardEvent; these stand in).
  const take = (e, text) => { e.preventDefault(); for (const line of text.split('\n')) { const block = document.createElement('div'); block.textContent = line || '\uFEFF'; box.append(block); } };
  window.DataTransfer = class { setData(type, value) { (this.items ??= {})[type] = value; } getData(type) { return this.items?.[type] ?? ''; } };
  window.ClipboardEvent = class extends window.Event { constructor(type, init) { super(type, init); this.clipboardData = init.clipboardData; } };
  box.addEventListener('beforeinput', (e) => take(e, e.data));
  box.addEventListener('paste', (e) => take(e, e.clipboardData.getData('text/plain')));
  const copied = [];
  window.DiscordNative = { clipboard: { copy: (text) => copied.push(text) } };
  const plugin = new (load(window))({});
  plugin.start();
  await sleep(60);
  const { app } = plugin;
  const standard = (sealed) => (sealed ? null : STANDARD_KEY);
  const yold = toErisian(new Date()).yold;

  // 1. Out: the macros inside are expanded first, then all of it is encoded. The words themselves are nowhere in what is sent.
  bd.MessageActions.sendMessage('222', { content: '{chaos} the password is swordfish, {yold}' });
  const first = bd.sent.at(-1);
  assert.match(first, /^-# ODD# III\(c\)\/5,v;\d\d:\d\d:\d\d fnord\n[A-Z][A-Za-z0-9 .-]+\.$/, 'small print, an ODD#, the mark, then sentences');
  assert.doesNotMatch(first, /swordfish|chaos\}|YOLD/); // not "password": that one is in the tongue's own word list, and turns up by chance
  assert.deepEqual(decode(first, standard), { ok: true, text: `the password is swordfish, ${yold} YOLD`, form: 'sentences', sealed: false, header: first.split('\n')[0].slice(3, -6) });
  // The same words again are written differently: a fresh nonce each time
  bd.MessageActions.sendMessage('222', { content: '{chaos} the password is swordfish, {yold}' });
  assert.notEqual(bd.sent.at(-1).split('\n')[1], first.split('\n')[1]);
  // Longer goes out in a shorter tongue
  bd.MessageActions.sendMessage('222', { content: `{chaos} ${words(40)}` });
  assert.equal(decode(bd.sent.at(-1), standard).form, 'salad');
  bd.MessageActions.sendMessage('222', { content: `{chaos}\n${words(100)}` });
  assert.equal(decode(bd.sent.at(-1), standard).form, 'fives');
  assert.equal(decode(bd.sent.at(-1), standard).text, words(100));
  // An edit is encoded the same way
  bd.MessageActions.editMessage('222', '1230', { content: '{chaos} edited in secret' });
  assert.match(bd.sent.at(-1), /^edit:-# ODD# /);
  assert.equal(decode(bd.sent.at(-1).slice(5), standard).text, 'edited in secret');
  // {chaos} anywhere but the start is not a request, and an ordinary message is left as it was
  bd.MessageActions.sendMessage('222', { content: 'say {chaos} later' });
  assert.equal(bd.sent.at(-1), 'say {chaos} later');
  bd.MessageActions.sendMessage('222', { content: 'plain words' });
  assert.equal(bd.sent.at(-1), 'plain words');

  // 2. Or not at all: too long is refused, nothing is sent, and the words are handed back
  const before = bd.sent.length;
  const tooLong = `{chaos} ${words(400)}`;
  const refused = bd.MessageActions.sendMessage('222', { content: tooLong });
  assert.ok(refused instanceof window.Promise || refused instanceof Promise, 'Discord still gets a promise back');
  assert.equal(bd.sent.length, before, 'nothing went out');
  assert.ok(bd.toasts.some(([m, type]) => /^Chaos Speak: Too long: it comes to \d+ characters even as five-letter groups, and Discord takes 2000\. Nothing was sent\.$/.test(m) && type === 'error'), JSON.stringify(bd.toasts.at(-1)));
  await sleep(700);
  assert.equal(box.textContent, tooLong, 'the words are back in the box');
  box.textContent = '';
  // Several paragraphs come back once. (The check that they arrived must not be fooled by the line breaks
  // the editor turns into blocks: thinking they had not arrived, it would hand them over a second time.)
  const paragraphs = `{chaos} ${words(400)}\n\nsecond paragraph, marker-zebra\n\n${words(200)}\nlast line`;
  bd.MessageActions.sendMessage('222', { content: paragraphs });
  assert.equal(bd.sent.length, before);
  await sleep(1500);
  assert.equal(box.textContent.split('marker-zebra').length - 1, 1, 'handed back once');
  assert.equal(box.querySelectorAll('div').length, 6, 'as the six lines it was');
  assert.deepEqual(copied, [], 'and not put on the clipboard as well');
  assert.ok(!bd.toasts.some(([m]) => /on the clipboard/.test(m)));
  box.textContent = '';
  bd.MessageActions.sendMessage('222', { content: '{chaos}   ' });
  assert.equal(bd.sent.length, before, 'nothing after {chaos}: nothing sent');
  // A tongue chosen by hand is not swapped for a shorter one
  app.updateSetting('chaos_form', 'sentences');
  bd.MessageActions.sendMessage('222', { content: `{chaos} ${words(40)}` });
  assert.equal(bd.sent.length, before);
  assert.ok(bd.toasts.some(([m]) => /in the tongue you chose/.test(m)));
  app.updateSetting('chaos_form', 'auto');
  // If encoding itself breaks, the words still do not go out in the clear
  const realOdd = app.odd.stamp;
  app.odd.stamp = () => { throw new Error('the bureau is closed'); };
  bd.MessageActions.sendMessage('222', { content: '{chaos} do not leak this' });
  assert.equal(bd.sent.length, before);
  app.odd.stamp = realOdd;
  await sleep(300);
  box.textContent = '';

  // 3. In: a message in Chaos Speak gets a Decode button, and nothing is decoded until it is pressed
  const show = (id, content, onScreen = content.replace('-# ', '').replace('\n', '')) => {
    bd.messages[id] = { id: String(id), channel_id: '222', content, author: { id: '5' }, timestamp: '2026-11-03T14:00:00.000Z' };
    const li = document.createElement('li');
    li.id = `chat-messages-222-${id}`;
    const div = document.createElement('div');
    div.id = `message-content-${id}`;
    div.className = 'markup_c1';
    div.textContent = onScreen;
    li.append(div);
    document.querySelector('ol').append(li);
    return li;
  };
  const nasty = '<img src=x onerror="window.pwned=1"> <b>bold</b> @everyone https://example.org\nsecond line';
  bd.MessageActions.sendMessage('222', { content: `{chaos} ${nasty}` });
  const li = show(7001, bd.sent.at(-1));
  await sleep(150);
  const button = li.querySelector('.bdd-chaos .bdd-chaos-button');
  assert.ok(button, 'a Decode button under the message');
  assert.equal(li.querySelector('.bdd-chaos-plain'), null);
  assert.equal(li.querySelector('#message-content-7001').nextElementSibling, li.querySelector('.bdd-chaos'), "beside Discord's own node, which is left as it was");
  button.click();
  const plain = li.querySelector('.bdd-chaos-plain');
  assert.equal(plain.textContent, nasty, 'the words, exactly');
  assert.equal(plain.childElementCount, 0, 'as text: no elements were made from them');
  assert.equal(li.querySelector('.bdd-chaos').querySelectorAll('img, b, a, script, iframe').length, 0);
  assert.equal(window.pwned, undefined);
  assert.match(li.querySelector('.bdd-chaos-note').textContent, /^Chaos Speak · standard key · ODD# /);
  await sleep(150);
  assert.equal(li.querySelectorAll('.bdd-chaos').length, 1, 'rescans leave the one box');
  assert.ok(li.querySelector('.bdd-chaos-plain'), 'and it stays read');
  // An ordinary message, and one that only quotes a header, get nothing
  const ordinary = show(7002, 'ODD# III(c)/5,v;11:03:26 is my favourite document');
  const quoting = show(7003, 'he wrote "ODD# III(c)/5,v;11:03:26 fnord" and nothing else');
  // One that was altered on the way says so instead of showing anything
  const altered = show(7004, first.replace(/ the (\w+) (?!.* the \w+ )/s, (m, w) => ` the ${w === 'sacred' ? 'golden' : 'sacred'} `)); // the last sentence's adjective
  // Discord's copy not to hand (a search result, say): read off the screen instead
  const offScreen = show(7005, first);
  delete bd.messages[7005];
  await sleep(150);
  assert.equal(ordinary.querySelector('.bdd-chaos'), null);
  assert.equal(quoting.querySelector('.bdd-chaos'), null);
  altered.querySelector('.bdd-chaos-button').click();
  assert.equal(altered.querySelector('.bdd-chaos-plain'), null);
  assert.match(altered.querySelector('.bdd-chaos-note').textContent, /not in any tongue|stamp does not match/);
  offScreen.querySelector('.bdd-chaos-button').click();
  assert.equal(offScreen.querySelector('.bdd-chaos-plain').textContent, `the password is swordfish, ${yold} YOLD`);

  // 4. See through: everything on screen is decoded as it appears
  app.updateSetting('chaos_see_through', true);
  await sleep(150);
  const seen = show(7006, bd.sent.find((m) => decode(m, standard).form === 'salad'));
  await sleep(150);
  assert.equal(seen.querySelector('.bdd-chaos-button'), null);
  assert.equal(seen.querySelector('.bdd-chaos-plain').textContent, words(40));
  // An edited message is read again
  bd.MessageActions.sendMessage('222', { content: '{chaos} after the edit' });
  bd.messages[7006].content = bd.sent.at(-1);
  seen.querySelector('#message-content-7006').textContent = bd.sent.at(-1).replace('-# ', '').replace('\n', '');
  await sleep(200);
  assert.equal(seen.querySelector('.bdd-chaos-plain').textContent, 'after the edit');
  assert.equal(seen.querySelectorAll('.bdd-chaos').length, 1);
  // ... and one edited back into ordinary words loses its box
  bd.messages[7006].content = 'never mind';
  seen.querySelector('#message-content-7006').textContent = 'never mind';
  await sleep(200);
  assert.equal(seen.querySelector('.bdd-chaos'), null);

  // 5. A private seed. Stretching it takes a moment, and until the key is there nothing sealed is sent or read.
  const sentBeforeSeed = bd.sent.length;
  app.updateSetting('chaos_seed', '  five tons of flax ');
  bd.MessageActions.sendMessage('222', { content: '{chaos} for the cabal only' });
  assert.equal(bd.sent.length, sentBeforeSeed, 'not sent under the standard key while the seed is being stretched');
  assert.ok(bd.toasts.some(([m]) => /still being stretched/.test(m)));
  for (let i = 0; i < 100 && !/private seed \(ready\)/.test(app.pinealScan()); i++) await sleep(50);
  assert.match(app.pinealScan(), /written under {6}a private seed \(ready\)/);
  assert.doesNotMatch(app.pinealScan(), /five tons of flax/, 'the scan never prints the seed');
  await sleep(300);
  box.textContent = '';
  bd.MessageActions.sendMessage('222', { content: '{chaos} for the cabal only' });
  const sealed = bd.sent.at(-1);
  assert.equal(bd.sent.length, sentBeforeSeed + 1);
  // The key is PBKDF2-HMAC-SHA-512 of the seed (trimmed), 523,523 rounds: anyone with the seed and the README can check
  const cabal = pbkdf2Sync('five tons of flax', 'betterDiscordia Chaos Speak v1 seed', 523523, 32, 'sha512');
  assert.equal(cabal.toString('hex'), SEED_KEY, 'frozen: the key 0.8.0 made from this seed');
  assert.deepEqual(decode(sealed, (s) => (s ? cabal : STANDARD_KEY)).text, 'for the cabal only');
  assert.deepEqual(decode(sealed, standard), { ok: false, reason: 'no_seed', sealed: true }, 'the standard key does not read it');
  const mine = show(7007, sealed);
  const older = show(7008, first);
  await sleep(150);
  assert.equal(mine.querySelector('.bdd-chaos-plain').textContent, 'for the cabal only');
  assert.match(mine.querySelector('.bdd-chaos-note').textContent, /· private seed ·/);
  assert.equal(older.querySelector('.bdd-chaos-plain').textContent, `the password is swordfish, ${yold} YOLD`, 'with a seed set, standard messages still read');
  // Another seed: sealed messages say so
  app.updateSetting('chaos_seed', 'a different seed');
  for (let i = 0; i < 100 && !/private seed \(ready\)/.test(app.pinealScan()); i++) await sleep(50);
  await sleep(150);
  assert.equal(mine.querySelector('.bdd-chaos-plain'), null);
  assert.match(mine.querySelector('.bdd-chaos-note').textContent, /Sealed with a different seed than yours/);
  // No seed: sealed messages ask for one
  app.updateSetting('chaos_seed', '');
  await sleep(150);
  assert.match(mine.querySelector('.bdd-chaos-note').textContent, /Sealed with a private seed\. Set the same seed/);
  assert.match(app.pinealScan(), /written under {6}the standard key/);

  // 6. Macros off: {chaos} is ordinary text again, like every other macro, and messages get no button
  app.updateSetting('composer_macros', false);
  await sleep(150);
  bd.MessageActions.sendMessage('222', { content: '{chaos} typed with macros off' });
  assert.equal(bd.sent.at(-1), '{chaos} typed with macros off');
  assert.equal(document.querySelectorAll('.bdd-chaos').length, 0);
  app.updateSetting('composer_macros', true);
  await sleep(150);
  assert.ok(document.querySelectorAll('.bdd-chaos').length >= 5);

  // 7. Stop: every box gone, sending as it was
  plugin.stop();
  assert.equal(document.querySelectorAll('.bdd-chaos, .bdd-chaos-plain, .bdd-chaos-button').length, 0);
  assert.equal(bd.MessageActions.sendMessage, bd.originalSend);
  bd.MessageActions.sendMessage('222', { content: '{chaos} after stop' });
  assert.equal(bd.sent.at(-1), '{chaos} after stop');
  assert.deepEqual(errors, ['[betterDiscordia] Chaos Speak: Error: the bureau is closed'], 'the one error is the one this test caused');
});
