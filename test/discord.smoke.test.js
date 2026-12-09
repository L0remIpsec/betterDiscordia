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
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dd = (iso, fmt) => formatDdate(toErisian(new Date(iso)), fmt);

const CODE = readFileSync(new URL('../dist/betterDiscordia.plugin.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
        <h3><span class="timestamp_t1"><time id="message-timestamp-1230" datetime="2026-11-03T12:00:00.000Z" aria-label="Today at 12:00 PM">Today at 12:00 PM</time></span></h3>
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
    Patcher: {
      before(name, obj, method, cb) {
        const orig = obj[method];
        obj[method] = function patched(...args) { cb(this, args); return orig.apply(this, args); };
        patches.push(() => { obj[method] = orig; });
      },
      unpatchAll() { while (patches.length) patches.pop()(); },
    },
    ContextMenu: {
      patch(navId, cb) { menus.set(navId, cb); return () => menus.delete(navId); },
      buildItem: (props) => ({ type: 'item', props }),
    },
  };
  return { api, data, styles, toasts, subs, dispatcher, sent, MessageActions, originalSend, menus, patches };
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
  assert.match($('li#chat-messages-222-1230 .bdd-odd-stamp')?.textContent ?? '', /^ODD# III\(c\)\/5,v;\d\d:\d\d:\d\d$/);
  assert.equal($('li#chat-messages-222-2300 .bdd-odd-stamp'), null, 'not on other people\u2019s messages');
  // 6. banner for the custom whollyday
  assert.match($('.bdd-banner')?.textContent ?? '', /Test Day/);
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
  assert.match($('.panels_q1 > .bdd-panel')?.textContent ?? '', /3192.*25:00.*Fnords on screen: \d+/s);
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
  li.innerHTML = '<span class="timestamp_t1"><time datetime="2028-02-29T10:00:00.000Z">x</time></span><div id="message-content-4444">tib</div>';
  $('ol').append(li);
  await sleep(60);
  assert.match(li.querySelector('.bdd-ddate').textContent, /^St\. Tib's Day, 3194 YOLD \u00b7 .* \u00b7 outside time$/);

  // 8, 27, 32. composer macros and the hot dog bun warning, via the patched sendMessage
  bd.MessageActions.sendMessage('222', { content: '{yold} {odd} {d5} `{odd}` one hot dog bun' });
  assert.match(bd.sent[0], new RegExp(`^${toErisian(new Date()).yold} YOLD ODD# III\\(c\\)/5,v;${esc(colonDate(new Date()))} \u{1F3B2} [1-5] \`\\{odd\\}\` one hot dog bun$`, 'u'));
  assert.ok(Array.from($$('.bdd-card-title')).some((n) => n.textContent === 'Pentabarf IV'));
  bd.MessageActions.editMessage('222', '1', { content: '{fnord}' });
  assert.equal(bd.sent[1], 'edit:fnord');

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
  }
  // FLIP_FEATURE switched a random feature for 5 minutes; undo it, or 1 run in ~25 it flips the very thing checked next.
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

  // A new message after stop() is left alone
  const late = document.createElement('li');
  late.id = 'chat-messages-222-5555';
  late.innerHTML = '<time datetime="2026-11-03T10:00:00.000Z">x</time>';
  $('ol').append(late);
  await sleep(60);
  assert.equal(late.querySelector('.bdd'), null);
  window.close();
});
