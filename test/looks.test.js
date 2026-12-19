import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { LOOKS, LOOK_IDS, SEASON_LOOKS, lookById } from '../src/data/looks.js';
import { resolveLook, isFeast, nextLook } from '../src/core/looks.js';
import { themeCss, expandSelector, expandCss, splitSelectors, VAR_MAP } from '../src/ui/theme.js';
import { toErisian } from '../src/core/ddate.js';
import { translate, OUTPUTS } from '../src/core/lexicon.js';
import { EXACT, PATTERNS } from '../src/data/lexicon.js';
import { createTongue } from '../src/bd/tongue.js';
import { ownProfile } from '../src/bd/surfaces.js';
import { css } from '../src/ui/styles.js';

// ---- colour maths for the contrast checks (WCAG 2.x) ----
const rgb = (c) => {
  const h = /^#([0-9a-f]{6})$/i.exec(c);
  if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16));
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  return m.slice(1)[0].split(',').slice(0, 3).map(Number);
};
const lum = (c) => {
  const [r, g, b] = rgb(c).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('every Look is complete', () => {
  assert.deepEqual(SEASON_LOOKS, ['chaos', 'discord', 'confusion', 'bureaucracy', 'aftermath']);
  assert.equal(LOOKS.length, 6);
  const needed = new Set(Object.values(VAR_MAP));
  for (const l of LOOKS) {
    for (const k of needed) assert.ok(l.palette[k], `${l.id} palette.${k}`);
    assert.ok(['dark', 'light'].includes(l.palette.scheme));
    assert.ok(l.fonts.display && l.fonts.code, `${l.id} fonts`);
    assert.ok(l.name && l.apostle && l.motto, `${l.id} words`);
  }
});

test('every Look stays readable (WCAG contrast)', () => {
  for (const l of LOOKS) {
    const p = l.palette;
    for (const bg of ['chat', 'base', 'raised', 'float', 'input']) {
      assert.ok(contrast(p.text, p[bg]) >= 7, `${l.id}: text on ${bg} is ${contrast(p.text, p[bg]).toFixed(1)}:1`);
      assert.ok(contrast(p.muted, p[bg]) >= 4.5, `${l.id}: muted on ${bg} is ${contrast(p.muted, p[bg]).toFixed(1)}:1`);
    }
    assert.ok(contrast(p.strong, p.chat) >= 4.5, `${l.id}: headers`);
    assert.ok(contrast(p.link, p.chat) >= 4.5, `${l.id}: links ${contrast(p.link, p.chat).toFixed(1)}:1`);
    assert.ok(contrast('#ffffff', p.brand) >= 4.5, `${l.id}: Discord's white text on brand buttons ${contrast('#ffffff', p.brand).toFixed(1)}:1`);
  }
});

test('theme CSS expands every token and has no stray braces', () => {
  for (const l of LOOKS) {
    for (const feast of [false, true]) {
      const css = themeCss(l, { feast });
      assert.doesNotMatch(css.replace(/\{[^{}]*\}/g, ''), /[{}⟦⟧]/, `${l.id}: leftover token`);
      assert.match(css, /--background-primary: #|--background-primary: rgba/);
      assert.equal((css.match(/\{/g) ?? []).length, (css.match(/\}/g) ?? []).length, `${l.id}: balanced`);
    }
    assert.doesNotMatch(themeCss(l, { ornaments: false }), /nav\[class\*="guilds"\]/, 'ornaments off');
    assert.doesNotMatch(themeCss(l, { fonts: false }), /--font-display/, 'fonts off');
  }
  // and the CSS parses in a real CSS engine
  const dom = new JSDOM('<!doctype html><style id="s"></style>');
  for (const l of LOOKS) {
    dom.window.document.getElementById('s').textContent = themeCss(l, { feast: true });
    assert.ok(dom.window.document.getElementById('s').sheet.cssRules.length > 10, `${l.id} parses`);
  }
  dom.window.close();
});

test('selector expansion', () => {
  assert.deepEqual(splitSelectors('a, b:is(c, d), e'), ['a', 'b:is(c, d)', 'e']);
  assert.deepEqual(expandSelector('{a} x {b}', { a: 'p, q', b: 'r' }), ['p x r', 'q x r']);
  assert.throws(() => expandSelector('{nope}', {}), /Unknown theme token/);
  assert.equal(expandCss('{a}:hover, z { color: red }', { a: 'p, q' }), 'p:hover,\nq:hover,\nz { color: red }');
});

test('which Look, when', () => {
  const day = (iso) => toErisian({ year: +iso.slice(0, 4), month: +iso.slice(5, 7), day: +iso.slice(8, 10) });
  assert.equal(resolveLook({ today: day('2026-01-01') }), 'chaos');
  assert.equal(resolveLook({ today: day('2026-03-15') }), 'discord'); // Discord 1 is March 15
  assert.equal(resolveLook({ today: day('2026-05-27') }), 'confusion');
  assert.equal(resolveLook({ today: day('2026-08-08') }), 'bureaucracy');
  assert.equal(resolveLook({ today: day('2026-11-15') }), 'aftermath');
  assert.equal(resolveLook({ today: day('2028-02-29') }), 'tibs', "St. Tib's Day is outside time");
  assert.equal(resolveLook({ today: day('2026-11-15'), tibs: true }), 'tibs', 'the Apple can make any day St. Tib\'s');
  assert.equal(resolveLook({ mode: 'bureaucracy', today: day('2028-02-29') }), 'bureaucracy', '"Always" means always');
  // weekday: Sweetmorn → Chaos ... Setting Orange → Aftermath
  for (let d = 1; d <= 10; d++) {
    const t = day(`2026-01-${String(d).padStart(2, '0')}`);
    assert.equal(resolveLook({ mode: 'weekday', today: t }), SEASON_LOOKS[t.weekdayIndex]);
  }
  // start: fixed per seed, always one of the five, and the five all turn up
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const a = resolveLook({ mode: 'start', today: day('2026-11-15'), startSeed: i });
    assert.equal(a, resolveLook({ mode: 'start', today: day('2026-11-15'), startSeed: i }));
    assert.ok(SEASON_LOOKS.includes(a));
    seen.add(a);
  }
  assert.equal(seen.size, 5);
  // preview wins until it runs out
  const preview = { id: 'confusion', until: 1000 };
  assert.equal(resolveLook({ today: day('2026-11-15'), preview, now: 999 }), 'confusion');
  assert.equal(resolveLook({ today: day('2026-11-15'), preview, now: 1000 }), 'aftermath');
  assert.equal(resolveLook({ mode: 'nonsense', today: day('2026-11-15') }), 'aftermath', 'unknown mode falls back to the season');
  assert.equal(nextLook('aftermath'), 'tibs');
  assert.equal(nextLook('tibs'), 'chaos');
  assert.ok(LOOK_IDS.every((id) => lookById(id)));
});

test('feasts are the Apostle and Flux holydays', () => {
  const day = (y, m, d) => toErisian({ year: y, month: m, day: d });
  assert.equal(isFeast(day(2026, 1, 5)), true, 'Mungday');
  assert.equal(isFeast(day(2026, 2, 19)), true, 'Chaoflux');
  assert.equal(isFeast(day(2026, 10, 24)), true, 'Maladay');
  assert.equal(isFeast(day(2026, 1, 6)), false);
  assert.equal(isFeast(day(2028, 2, 29)), false, "St. Tib's is no feast; nothing counts");
});

test('the Erisian tongue: words', () => {
  assert.equal(translate('Direct Messages'), 'Private Revelations');
  assert.equal(translate('  Mute '), '  Hush ', 'whitespace kept');
  assert.equal(translate('Message #general'), 'Commit an act of Discord in #general');
  assert.equal(translate('Online — 23'), 'Eristic — 23');
  assert.equal(translate('1 new message since 4:00 PM'), '1 new scripture since 4:00 PM');
  assert.equal(translate('5 new messages'), '5 new scriptures');
  assert.equal(translate('mute'), null, 'case matters: only Discord’s own labels');
  assert.equal(translate('Hush'), null, 'already Erisian');
  assert.equal(translate('hello world'), null);
  assert.equal(translate(''), null);
  assert.equal(translate('x'.repeat(81)), null);
  // Nothing translates twice
  for (const out of OUTPUTS) assert.equal(translate(out), null, `"${out}" would be translated again`);
  for (const [k] of Object.entries(EXACT)) {
    const once = translate(k);
    assert.equal(translate(once), null, `"${k}" → "${once}" → again`);
  }
  for (const [re] of PATTERNS) assert.ok(re.source.startsWith('^') && re.source.endsWith('$'), `${re} is anchored`);
  // ... and neither do the labels with a name or number in them
  for (const label of ['Message #general', 'Message @Hung Mung', 'Online — 5', 'Offline — 23', 'Mute @Zarathud', 'Mute #general', 'Mute Cabal',
    'Welcome to #general!', 'This is the start of the #general channel.', 'Search Cabal', '1 new message', '5 new messages since 4:00 PM']) {
    const once = translate(label);
    assert.ok(once, `"${label}" is translated`);
    assert.equal(translate(once), null, `"${label}" → "${once}" → again`);
  }
  assert.equal(translate('Welcome to #general!'), 'Welcome to #general! Hail Eris!');
  assert.equal(translate('Nitro Home'), 'Five Tons of Flax (Nitro Home)');
  assert.equal(translate('new'), 'fnord', 'the sidebar pill: Discord writes "new" and its stylesheet capitalises it');
  assert.equal(translate('New'), null, 'a label that only says "New" is left alone');
  assert.equal(translate('NEW'), 'FNORD');
});

test('the Erisian tongue keeps Discord’s word on anything that matters', () => {
  const serious = ['Delete Message', 'Delete', 'Block', 'Unblock', 'Report Message', 'Report', 'Log Out', 'Leave Server', 'Billing', 'Billing Settings',
    'Subscriptions', 'Nitro', 'Remove Friend', 'Disconnect', 'Privacy & Safety', 'Switch Accounts', 'Do Not Disturb', 'Invisible', 'Idle',
    'Reset', 'Remove', 'Send a gift', 'Streamer Mode', 'Shop', 'Blocked', 'Copy Text',
    'My Account', 'Authorized Apps', 'Devices', 'Privacy Settings', 'Activity Privacy', 'Gift Inventory', 'Server Boost', 'Cancel', 'Confirm'];
  for (const k of serious) {
    const word = k.replace(/ Message$/, '');
    assert.ok(EXACT[k], `${k} is in the dictionary`);
    assert.ok(EXACT[k].includes(`(${k})`) || EXACT[k].includes(`(${word})`), `"${k}" → "${EXACT[k]}" must keep the original in brackets`);
  }
  for (const k of ['Accessibility', 'Family Center']) assert.equal(EXACT[k], undefined, `${k} stays plain`);
  // The rule itself, not just that list: any label about deleting, leaving, money, the account, privacy or
  // saying yes or no to a dialog must show Discord's word in brackets. A new entry that forgets fails here.
  const SERIOUS = /delet|remov|block|report|\bban\b|kick|timeout|leave|log out|sign out|billing|subscri|nitro|gift|boost|shop|pay|purchase|refund|account|password|privacy|safety|authoriz|devices|reset|disconnect|cancel|confirm/i;
  for (const [k, v] of Object.entries(EXACT)) {
    if (!SERIOUS.test(k)) continue;
    const kept = /\(([^)]+)\)/.exec(v)?.[1];
    assert.ok(kept, `"${k}" → "${v}" must keep Discord's word in brackets`);
    for (const word of kept.split(/\s+/)) assert.ok(k.toLowerCase().includes(word.toLowerCase()), `"${k}" → "${v}": the bracket must hold Discord's own word, not "${word}"`);
  }
});

test('the Erisian tongue leaves the names people chose alone', () => {
  const dom = new JSDOM(`<!doctype html><body>
    <ul><li data-list-item-id="private-channels-uid_1___friends"><div class="name_a">Friends</div></li>
      <li data-list-item-id="private-channels-uid_1___1234567890123"><div class="name_a">Friends</div></li>
      <li data-list-item-id="channels___9876543210987"><div class="name_b">Events</div></li>
      <li data-list-item-id="members-1___5556667778889"><span>Members</span></li>
      <li data-list-item-id="channels___1111111111111"><h3 class="name_c"><svg></svg>Text Channels</h3></li>
      <li data-list-item-id="channels___2222222222222"><h3 class="name_c">Voice Channels 2</h3></li></ul>
    <ol><li id="chat-messages-1-2"><h3><span class="username_u1">Friends</span><span class="label_l1">Reply</span></h3></li></ol>
    <div class="roles_r"><span class="roleName_r1">Members</span></div>
    <section class="title_t"><h1 class="channelName_c1 extra">Help</h1><div class="topic_t1">Search</div></section>
    <div class="customStatus_s1"><span>Idle</span></div>
    <div class="usernames_but_not_that_class">Friends</div>
  </body>`);
  const { document } = dom.window;
  const ctx = { doc: document, renderKey: 0, settings: { tongue_aria: false }, wrote: () => {} };
  const t = createTongue();
  t.scan(document.body, ctx);
  const text = (s) => document.querySelector(s).textContent;
  assert.equal(text('[data-list-item-id$="___friends"]'), 'Fellow Popes', "Discord's own Friends entry is a label");
  assert.equal(text('[data-list-item-id$="___1234567890123"]'), 'Friends', 'a DM with someone called Friends is not');
  assert.equal(text('[data-list-item-id^="channels___"]'), 'Events', 'a channel called Events');
  assert.equal(text('[data-list-item-id^="members-"]'), 'Members', 'a member called Members');
  assert.equal(text('[data-list-item-id$="___1111111111111"]'), 'Epistolary Channels', "the category name Discord gives every new server is Discord's label");
  assert.equal(text('[data-list-item-id$="___2222222222222"]'), 'Voice Channels 2', 'a category someone named is not');
  // Discord re-renders the default category: translated again, once; and a catch-up walk leaves it be
  const category = document.querySelector('[data-list-item-id$="___1111111111111"] h3');
  ctx.catchUps = 1;
  t.scan(document.body, ctx);
  assert.equal(category.textContent, 'Epistolary Channels');
  category.lastChild.nodeValue = 'Text Channels';
  t.scan(category, ctx);
  assert.equal(category.textContent, 'Epistolary Channels');
  assert.equal(text('.username_u1'), 'Friends', 'an author called Friends');
  assert.equal(text('.label_l1'), 'Retort', 'the label beside the author is still renamed');
  assert.equal(text('.roleName_r1'), 'Members', 'a role called Members');
  assert.equal(text('.channelName_c1'), 'Help', 'a channel title');
  assert.equal(text('.topic_t1'), 'Search', 'a channel topic');
  assert.equal(text('.customStatus_s1'), 'Idle', 'a custom status that says Idle');
  assert.equal(text('.usernames_but_not_that_class'), 'Fellow Popes', 'only the class names themselves, not anything that starts like one');
  // The observer hands over a node inside a name: still refused
  const late = document.createElement('b');
  late.textContent = 'Friends';
  document.querySelector('.username_u1').append(late);
  t.scan(late, ctx);
  assert.equal(late.textContent, 'Friends');
  dom.window.close();
});

test('the Erisian tongue walks the page again when the app says a big render went by', () => {
  const dom = new JSDOM('<!doctype html><body><div id="a">Friends</div></body>');
  const { document } = dom.window;
  const ctx = { doc: document, renderKey: 0, catchUps: 0, settings: { tongue_aria: false }, wrote: () => {} };
  const t = createTongue();
  t.scan(document.body, ctx);
  const late = document.createElement('div');
  late.textContent = 'Mute';
  document.body.append(late);
  t.scan(document.body, ctx);
  assert.equal(late.textContent, 'Mute', 'a repeat whole-page scan is skipped: the observer normally covers what is new');
  ctx.catchUps++; // what app.js does when it rescans the page instead of 150+ separate roots
  t.scan(document.body, ctx);
  assert.equal(late.textContent, 'Hush');
  assert.equal(document.querySelector('#a').textContent, 'Fellow Popes', 'and nothing is translated twice');
  dom.window.close();
});

test('the Erisian tongue: DOM', () => {
  const dom = new JSDOM(`<!doctype html><body>
    <nav aria-label="Servers sidebar"><div data-list-item-id="guildsnav___home" aria-label="Direct Messages"><span>Direct Messages</span></div></nav>
    <div class="sidebar_x"><div class="name_y">Friends</div><button aria-label="Mute"><div>Mute</div></button></div>
    <ol><li id="chat-messages-1-2"><div id="message-content-2">Mute Friends Reply</div><span>Reply</span>
      <article class="embed_e"><div>Reply</div></article></li></ol>
    <div contenteditable="true" data-slate-editor="true"><span>Reply</span></div>
    <input placeholder="Search"><textarea>Mute</textarea><code>Mute</code>
    <div class="bdd"><span>Mute</span></div>
    <div id="placeholder">Message #general</div>
  </body>`);
  const { document } = dom.window;
  const wrote = [];
  const ctx = { doc: document, renderKey: 0, settings: { tongue_aria: false }, wrote: (n) => wrote.push(n) };
  const t = createTongue();
  t.scan(document.body, ctx);
  const q = (s) => document.querySelector(s);
  assert.equal(q('[data-list-item-id] span').textContent, 'Private Revelations');
  assert.equal(q('.name_y').textContent, 'Fellow Popes');
  assert.equal(q('button div').textContent, 'Hush');
  assert.equal(q('button').getAttribute('aria-label'), 'Mute', 'screen-reader labels stay plain by default');
  assert.equal(q('li > span').textContent, 'Retort', 'labels in the message list are renamed');
  assert.equal(q('#message-content-2').textContent, 'Mute Friends Reply', 'message text is never touched');
  assert.equal(q('article div').textContent, 'Reply', 'embeds are never touched');
  assert.equal(q('[contenteditable] span').textContent, 'Reply', 'the editor is never touched');
  assert.equal(q('textarea').value, 'Mute');
  assert.equal(q('code').textContent, 'Mute');
  assert.equal(q('.bdd span').textContent, 'Mute', 'our own nodes');
  assert.equal(q('input').getAttribute('placeholder'), 'Seek', 'placeholders are renamed');
  assert.equal(q('#placeholder').textContent, 'Commit an act of Discord in #general');
  assert.ok(wrote.length >= 6, 'every write is reported to the observer guard');

  // A second whole-page scan with the same key does nothing; a subtree from the observer is still handled.
  const n = t.stats.renamed;
  t.scan(document.body, ctx);
  assert.equal(t.stats.renamed, n);
  const fresh = document.createElement('div');
  fresh.innerHTML = '<span>Pin Message</span>';
  document.body.append(fresh);
  t.scan(fresh, ctx);
  assert.equal(fresh.textContent, 'Canonize Message');
  // Discord changes an input's placeholder later: the observer hands over the input itself.
  q('input').setAttribute('placeholder', 'Search Cabal');
  t.scan(q('input'), ctx);
  assert.equal(q('input').getAttribute('placeholder'), 'Seek within Cabal');
  // A subtree inside message content is refused even if handed over directly.
  const inside = document.createElement('b');
  inside.textContent = 'Reply';
  q('#message-content-2').append(inside);
  t.scan(inside, ctx);
  assert.equal(inside.textContent, 'Reply');

  // React changes a label we renamed: the new value gets translated, the record follows.
  q('.name_y').firstChild.nodeValue = 'Nitro';
  t.scan(q('.name_y'), ctx);
  assert.equal(q('.name_y').textContent, 'Five Tons of Flax (Nitro)');

  // Screen-reader labels on, then off again: the plain ones come back.
  ctx.settings.tongue_aria = true;
  t.scan(document.body, ctx);
  assert.equal(q('button').getAttribute('aria-label'), 'Hush');
  assert.equal(q('nav').getAttribute('aria-label'), 'Cabals sidebar');
  ctx.settings.tongue_aria = false;
  t.scan(document.body, ctx);
  assert.equal(q('button').getAttribute('aria-label'), 'Mute');
  assert.equal(q('button div').textContent, 'Hush', 'visible labels renamed again after the reset');

  // clear(): everything back, exactly
  t.clear();
  assert.equal(q('[data-list-item-id] span').textContent, 'Direct Messages');
  assert.equal(q('.name_y').textContent, 'Nitro', 'restored to what Discord last wrote');
  assert.equal(q('li > span').textContent, 'Reply');
  assert.equal(q('input').getAttribute('placeholder'), 'Search Cabal');
  assert.equal(fresh.textContent, 'Pin Message');
  assert.equal(q('#placeholder').textContent, 'Message #general');
  dom.window.close();
});

test('the tongue puts a default category name back on clear()', () => {
  const dom = new JSDOM('<!doctype html><body><ul><li data-list-item-id="channels___1111111111111"><h3>Voice Channels</h3></li></ul></body>');
  const { document } = dom.window;
  const t = createTongue();
  t.scan(document.body, { doc: document, renderKey: 0, settings: { tongue_aria: false }, wrote: () => {} });
  assert.equal(document.querySelector('h3').textContent, 'Oracular Channels');
  t.clear();
  assert.equal(document.querySelector('h3').textContent, 'Voice Channels');
  dom.window.close();
});

test('the tongue renames an empty editor’s placeholder and nothing else in it', () => {
  // The search box as Discord builds it (from a live server, 0.7.0): a Slate editor with its placeholder inside.
  const dom = new JSDOM(`<!doctype html><body><div class="searchBar_i1">
    <div role="combobox" class="editor_u1" aria-label="Search Cabal" data-slate-editor="true" data-slate-node="value" contenteditable="true">
      <div data-slate-node="element"><span data-slate-node="text"><span data-slate-leaf="true"><span data-slate-placeholder="true" contenteditable="false">Search Cabal</span><span data-slate-zero-width="n">﻿</span></span></span></div>
    </div></div>
    <div id="typing" data-slate-editor="true" contenteditable="true"><div data-slate-node="element"><span data-slate-node="text"><span data-slate-leaf="true"><span data-slate-string="true">Search Cabal</span></span></span></div></div>
  </body>`);
  const { document } = dom.window;
  const ctx = { doc: document, renderKey: 0, settings: { tongue_aria: true }, wrote: () => {} };
  const t = createTongue();
  t.scan(document.body, ctx);
  const holder = () => document.querySelector('.searchBar_i1 [data-slate-placeholder]');
  assert.equal(holder().textContent, 'Seek within Cabal');
  assert.equal(document.querySelector('#typing').textContent, 'Search Cabal', 'the same words, typed by you, are yours');
  assert.equal(document.querySelector('.editor_u1').getAttribute('aria-label'), 'Search Cabal', 'the editor itself is left alone, its label included');
  // You type (Slate removes the placeholder), then clear the box (Slate puts a new one back): the observer reports the leaf
  const leaf = document.querySelector('.searchBar_i1 [data-slate-leaf]');
  holder().remove();
  const again = document.createElement('span');
  again.setAttribute('data-slate-placeholder', 'true');
  again.setAttribute('contenteditable', 'false');
  again.textContent = 'Search Cabal';
  leaf.prepend(again);
  t.scan(leaf, ctx);
  assert.equal(holder().textContent, 'Seek within Cabal');
  t.scan(again, ctx);
  assert.equal(holder().textContent, 'Seek within Cabal', 'and only once');
  t.clear();
  assert.equal(holder().textContent, 'Search Cabal', 'put back on stop or Greyface');
  dom.window.close();
});

test('a Pope Card knows whose profile is open', () => {
  const me = { id: '123456789012345678', username: 'thraxx', globalName: 'Dr. Thraxx' };
  const other = '876543210987654321';
  const dom = new JSDOM('<!doctype html><body></body>');
  const { document } = dom.window;
  const profile = (html) => { const d = document.createElement('div'); d.innerHTML = html; document.body.append(d); return d; };
  const avatar = (id) => `<img src="https://cdn.discordapp.com/avatars/${id}/a1b2c3.webp?size=80">`;
  const plain = '<img src="https://cdn.discordapp.com/embed/avatars/3.png">';
  // Your own profile, with an avatar of your own
  assert.equal(ownProfile(profile(`${avatar(me.id)}<span>Dr. Thraxx</span><span>thraxx</span>`), me), true);
  // ... with a server avatar
  assert.equal(ownProfile(profile(`<img src="https://cdn.discordapp.com/guilds/111222333444555666/users/${me.id}/avatars/ff00.webp">`), me), true);
  // ... with a default avatar: there is no ID in it, so your username decides
  assert.equal(ownProfile(profile(`${plain}<h2>Dr. Thraxx</h2><span class="userTag_x">thraxx</span>`), me), true);
  assert.equal(ownProfile(profile(`${plain}<span>@Thraxx</span>`), me), true, 'with an @, in any case');
  // Somebody else's profile that shows your avatar further down (you share a voice channel): theirs, not yours
  assert.equal(ownProfile(profile(`${avatar(other)}<span>Hung Mung</span><div class="voice_v">${avatar(me.id)}<span>Dr. Thraxx</span></div>`), me), false);
  // ... or names you: their main avatar has already said whose profile it is
  assert.equal(ownProfile(profile(`${avatar(other)}<span>thraxx</span>`), me), false);
  // Somebody else with a default avatar, whose bio talks about you
  assert.equal(ownProfile(profile(`${plain}<span>hungmung</span><p>thraxx owes me five tons of flax</p>`), me), false);
  // The plugin's own nodes don't count, and nothing breaks without a user
  assert.equal(ownProfile(profile(`${plain}<div class="bdd"><span>thraxx</span>${avatar(me.id)}</div>`), me), false);
  assert.equal(ownProfile(profile(avatar(me.id)), null), false);
  assert.equal(ownProfile(profile(plain), { id: me.id }), false);
  dom.window.close();
});

test('the hue is checked where it becomes CSS', () => {
  assert.match(css({ hue: '#ff0055' }), /--bdd-hue: #ff0055;/);
  for (const bad of ['red; } body { display: none', '#fff', 'url(//example.org/x)', '', null, 5, '#ffd70g']) {
    const sheet = css({ hue: bad });
    assert.match(sheet, /--bdd-hue: #ffd700;/, `${JSON.stringify(bad)} falls back to gold`);
    assert.doesNotMatch(sheet, /display: none(?! !important)|example\.org/, JSON.stringify(bad));
  }
  assert.match(css(), /--bdd-hue: #ffd700;/);
});

test('Chaos Speak names its own text colours: it sits beside the message text and inherits none of it', () => {
  const sheet = css();
  const rule = (sel) => new RegExp(`\\${sel} \\{([^}]*)\\}`).exec(sheet)?.[1] ?? '';
  for (const sel of ['.bdd-chaos-plain', '.bdd-chaos-button']) assert.match(rule(sel), /(?:^|; )color: var\(--text-default, var\(--text-normal, #dbdee1\)\);/, `${sel} is the colour of message text`);
  assert.match(rule('.bdd-chaos-note'), /(?:^|; )color: var\(--text-muted, var\(--text-subtle, #949ba4\)\);/);
  for (const sel of ['.bdd-chaos-plain', '.bdd-chaos-note', '.bdd-chaos-button']) assert.doesNotMatch(rule(sel), /opacity/, `${sel} is not dimmed any further`);
  // Two of the Looks are light. Gold on cream cannot be seen, so the edges are gold mixed with the text colour, and hovering never turns text gold.
  assert.match(rule('.bdd-chaos'), /--bdd-chaos-edge: color-mix\(in srgb, var\(--bdd-hue\) 50%, var\(--text-default, var\(--text-normal, #dbdee1\)\)\);/);
  assert.match(rule('.bdd-chaos-plain'), /border-left: 5px solid var\(--bdd-chaos-edge\);/);
  assert.match(rule('.bdd-chaos-button'), /border: 1px solid var\(--bdd-chaos-edge\);/);
  assert.doesNotMatch(rule('.bdd-chaos-button:hover'), /(?:^|[; ])color:/);
});
