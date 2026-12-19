import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSAGES, randomPassage, POPE_CARD, PENTABARF } from '../src/data/principia.js';
import { APPLE_TABLE, rollApple, seeded, appleTimeOfDay } from '../src/core/apple.js';
import { quinary, proveFive } from '../src/core/fives.js';
import { expandMacros, MACROS } from '../src/core/macros.js';
import { enigmaReasons, snowflakeMarks, greyfaceHits, mentionsHotDogBun, typingHeresy, wordCount, GREYFACE_PHRASES } from '../src/core/omens.js';
import { emptyEscalation, imposeOrder, chaosLevel, chaosEffects } from '../src/core/escalation.js';
import { planFnords } from '../src/core/fnords.js';
import { isActive, FEATURES } from '../src/core/intensity.js';
import { buildODD, parseODD, erisianOddDate } from '../src/core/odd.js';
import { validSetting, validHotkey, validState, loadSettings, parseHotkey, DEFAULTS } from '../src/bd/settings.js';

test('saved settings and state are checked, not trusted', () => {
  // Hotkeys: modifiers then one key, and never a bare keystroke (it would be swallowed everywhere you type)
  for (const ok of ['Ctrl+Shift+5', 'ctrl+shift+5', 'Alt+G', 'Meta+K', 'Cmd+Shift+P', 'Control+Alt+Delete', 'Ctrl+`', 'Ctrl+/', 'F9', 'Shift+F5', ' Ctrl + Shift + 5 ']) assert.equal(validHotkey(ok), true, ok);
  for (const bad of ['', ' ', 'g', '5', 'Shift+G', 'Shift+5', 'Ctrl', 'Ctrl+', '+5', 'Ctrl++5', 'Ctrl+Ctrl+5', 'Strg+5', 'Ctrl+Shift', 'Ctrl+banana', 'Escape', 'Enter', 'F25',
    'x'.repeat(41), 5, null, undefined, {}]) assert.equal(validHotkey(bad), false, JSON.stringify(bad));
  assert.equal(validSetting('greyface_hotkey', 'g'), false);
  assert.equal(validSetting('greyface_hotkey', 'Alt+G'), true);
  const press = (init) => ({ ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...init });
  assert.equal(parseHotkey('Alt+G')(press({ altKey: true, code: 'KeyG', key: 'g' })), true);
  assert.equal(parseHotkey('Alt+G')(press({ code: 'KeyG', key: 'g' })), false);
  // Loading: a bad value falls back to the default; rank codes from before 0.7.0 are carried over
  const env = (saved) => ({ load: () => saved });
  assert.equal(loadSettings(env({ greyface_hotkey: 'g' })).greyface_hotkey, DEFAULTS.greyface_hotkey);
  assert.equal(loadSettings(env({ greyface_hotkey: '' })).greyface_hotkey, DEFAULTS.greyface_hotkey);
  assert.equal(loadSettings(env({ greyface_hotkey: 'Alt+G' })).greyface_hotkey, 'Alt+G');
  assert.equal(loadSettings(env({ odd_rank: '5,iv' })).odd_rank, '3,iii', 'a 0.6 Ordained Priest stays one');
  assert.equal(loadSettings(env({ odd_rank: '4,iii' })).odd_rank, '4,iv', 'and a High Priest');
  assert.equal(loadSettings(env({ odd_rank: '5,v' })).odd_rank, '5,v');
  assert.equal(loadSettings(env({ odd_rank: '23,xxiii' })).odd_rank, DEFAULTS.odd_rank, 'not a rank in the list');
  for (const junk of ['oops', 5, null, [], [['odd_rank', '1,i']]]) assert.deepEqual(loadSettings(env(junk)), DEFAULTS, JSON.stringify(junk));
  // State: the right shape or nothing
  const good = { greyface: true, welcomed: true, appleDay: '2026-12-13', showerDay: '2026-1-5', stTibsDay: '2028-2-29', bannerDismissed: '2026-12-13',
    lookAnnounced: 'aftermath', earlyApple: { day: '2026-12-14', minutes: 5 }, popeTitle: { day: '2026-12-13', title: 'Pope of the Pineal Gland' },
    revelation: { lastCheck: 1.8e12, notified: '0.7.1', installed: '0.7.1' } };
  for (const [k, v] of Object.entries(good)) assert.equal(validState(k, v), true, k);
  assert.equal(validState('revelation', {}), true);
  const bad = { greyface: 'yes', welcomed: 1, appleDay: 20261213, showerDay: 'today', stTibsDay: null, bannerDismissed: { day: 1 }, lookAnnounced: 'x'.repeat(41),
    earlyApple: { day: '2026-12-14', minutes: '5' }, popeTitle: 'Pope', revelation: { lastCheck: 'never' } };
  for (const [k, v] of Object.entries(bad)) assert.equal(validState(k, v), false, k);
  for (const k of ['overrides', 'escalation', '__proto__', 'constructor', 'toString', 'nonsense']) assert.equal(validState(k, {}), false, `${k} is not saved state`);
  assert.equal(validState('earlyApple', { day: '2026-12-14', minutes: 1e9 }), false);
  assert.equal(validState('revelation', []), false);
});

test('Principia data obeys the Law of Fives', () => {
  assert.equal(PASSAGES.length, 25);
  assert.equal(GREYFACE_PHRASES.length % 5, 0);
  assert.ok(PASSAGES.every((p) => p.text && p.source));
  assert.equal(randomPassage(() => 0), PASSAGES[0]);
  assert.equal(POPE_CARD.lines[2], 'POPE');
  assert.match(PENTABARF.V, /Prohibited of Believing What he Reads/);
});

test('Apple Table', () => {
  assert.equal(APPLE_TABLE.reduce((a, r) => a + r.weight, 0), 100);
  assert.equal(rollApple(() => 0).id, 'PRINCIPIA_PASSAGE');
  assert.equal(rollApple(() => 0.229).id, 'PRINCIPIA_PASSAGE');
  assert.equal(rollApple(() => 0.23).id, 'FILE_ODD');
  assert.equal(rollApple(() => 0.985).id, 'ST_TIBS_MODE');
  assert.equal(rollApple(() => 0.999).id, 'COMIC_SANS');
  const counts = {};
  const r = seeded('law of large numbers');
  for (let i = 0; i < 100_000; i++) { const id = rollApple(r).id; counts[id] = (counts[id] ?? 0) + 1; }
  for (const row of APPLE_TABLE) assert.ok(Math.abs(counts[row.id] / 1000 - row.weight) < 1, `${row.id} ~ ${row.weight}%`);
  assert.equal(appleTimeOfDay('2026-11-03'), appleTimeOfDay('2026-11-03'), 'stable per day');
  assert.ok(appleTimeOfDay('2026-11-03', 5) <= appleTimeOfDay('2026-11-03'));
});

test('quinary and the Law of Fives prover', () => {
  assert.equal(quinary(23), '43₅');
  assert.equal(quinary(0), '0₅');
  assert.equal(proveFive(23), '23 is 2 + 3, which is 5.');
  assert.equal(proveFive(1000), '1000 is 5 × 200.');
  assert.equal(proveFive(7), '7 is 5 plus the two of you reading this.');
  assert.match(proveFive(-12), /^-12 is −1 × 12/);
  for (let n = -50; n <= 500; n++) assert.ok(/5|fnord|flax|Five/.test(proveFive(n)), `never wrong for ${n}: ${proveFive(n)}`);
  for (const x of [0.2, 1.4, 2.71828, NaN, 'fnord']) assert.equal(typeof proveFive(x), 'string');
});

test('macros', () => {
  const ctx = { date: new Date(2026, 10, 3, 12), userName: 'Thraxx', random: () => 0 };
  const { text, expanded } = expandMacros('{ddate} | {yold} | {odd} | {holyday} | {hail} | {d5} | {fnord}', ctx);
  assert.equal(text, 'Boomtime, The Aftermath 15, 3192 YOLD | 3192 YOLD | ODD# III(c)/5,v;11:03:26 | no holyday today, which is itself suspicious | Hail Eris! All Hail Discordia! — Pope Thraxx | \u{1F3B2} 1 | fnord');
  assert.deepEqual(expanded, MACROS.filter((m) => m !== 'pope' && m !== 'quote'));
  // {pope}: the Principia's card as a quote block, on lines of its own
  const card = expandMacros('{pope}', { ...ctx, poeeTitle: 'Pope' }).text;
  assert.equal(card, [
    '> THE BEARER OF THIS CARD IS A GENUINE AND AUTHORIZED',
    '> # POPE',
    '> So please Treat Him Right • GOOD FOREVER',
    '> **Pope Thraxx** · Boomtime, The Aftermath 15, 3192 YOLD',
    '> -# Genuine and authorized by The HOUSE of APOSTLES of ERIS · ODD# III(c)/5,v;11:03:26',
  ].join('\n'));
  assert.equal(expandMacros('behold {pope} amen', ctx).text, `behold\n${card}\namen`, 'mid-line: moved onto its own lines');
  assert.equal(expandMacros('behold\n{pope}\namen', ctx).text, `behold\n${card}\namen`, 'already on its own line: no extra blank lines');
  assert.match(expandMacros('{pope}', { ...ctx, userName: '*star*_x_', poeeTitle: 'High Priest' }).text, /\*\*High Priest \\\*star\\\*\\_x\\_\*\*/, 'markdown in names is escaped');
  assert.match(expandMacros('{pope}', { date: ctx.date }).text, /\*\*Pope\*\* · /, 'no name: just the title');
  assert.equal(expandMacros('`{pope}`', ctx).text, '`{pope}`', 'code stays');
  assert.equal(expandMacros('`{odd}` and ```\n{ddate}\n``` stay', ctx).text, '`{odd}` and ```\n{ddate}\n``` stay');
  assert.equal(expandMacros('{holyday}', { date: new Date(2026, 0, 5) }).text, 'Mungday');
  // {quote}: a passage from the Principia as a quote block, its source in small print, on lines of its own
  const first = expandMacros('{quote}', ctx).text;
  assert.equal(first, `> ${PASSAGES[0].text}\n> -# ${PASSAGES[0].source}`);
  assert.equal(expandMacros('as it is written {quote} amen', ctx).text, `as it is written\n${first}\namen`);
  assert.equal(expandMacros('`{quote}`', ctx).text, '`{quote}`', 'code stays');
  PASSAGES.forEach((p, i) => {
    const block = expandMacros('{quote}', { ...ctx, random: () => (i + 0.5) / PASSAGES.length }).text;
    const lines = block.split('\n');
    assert.equal(lines.length, p.text.split(' / ').length + 1, `passage ${i}: one line for each of its lines, and one for where it is from`);
    for (const line of lines) assert.match(line, /^> \S/, `passage ${i}: every line is in the quote`);
    assert.ok(lines.at(-1).startsWith('> -# '), `passage ${i}: the source is the small print`);
    assert.doesNotMatch(block, /@(?!\u200b)/, 'and nothing in it can ping');
    assert.ok(block.length < 2000);
  });
  assert.equal(expandMacros('{nope} {ODD}', ctx).text, '{nope} {ODD}');
  // Code is whatever Discord shows as code: a run of n backticks, closed by the next run of exactly n
  for (const code of ['``{yold}``', '``a `{yold}` b``', '`two\nlines {yold}`', '```js\n{yold}```', '````{yold}````']) {
    assert.equal(expandMacros(`x ${code} y`, ctx).text, `x ${code} y`, `${JSON.stringify(code)} is code and stays`);
  }
  assert.equal(expandMacros('`a` {yold} `b`', ctx).text, '`a` 3192 YOLD `b`', 'between two code spans is not code');
  assert.equal(expandMacros("it's 5 o`clock {yold}", ctx).text, "it's 5 o`clock 3192 YOLD", 'a backtick nothing closes is just a backtick');
  assert.equal(expandMacros('```\n{yold}', ctx).text, '```\n3192 YOLD', 'a fence nothing closes is not a code block in Discord either');
  assert.equal(expandMacros('`` {yold} `', ctx).text, '`` 3192 YOLD `', 'runs of different lengths do not close each other');
  // Expansions never ping, whatever a whollyday, title or format was called. What you typed yourself is yours.
  const loud = { ...ctx, poeeTitle: '@everyone', format: '%A @here', whollydays: [{ name: '<@&123> @everyone Day', season: 4, day: 15, action: 'BANNER_ONLY' }] };
  const out = expandMacros('@here {holyday} | {hail} | {ddate} | {pope}', loud).text;
  assert.ok(out.startsWith('@here '), 'typed text is left alone');
  assert.doesNotMatch(out.slice(5), /@(everyone|here|&)/, `no live mention in: ${out}`);
  assert.match(out, /<@​&123> @​everyone Day \| Hail Eris! All Hail Discordia! — @​everyone Thraxx \| Boomtime @​here/);
});

test('omens', () => {
  const words23 = Array.from({ length: 23 }, (_, i) => `w${i}`).join(' ');
  assert.deepEqual(enigmaReasons({ content: words23, id: '1', timestamp: new Date(2026, 10, 3, 12, 0) }), ['WORDS_23']);
  assert.deepEqual(enigmaReasons({ content: 'hi', id: '99923', timestamp: new Date(2026, 10, 3, 23, 23) }), ['TIME_23_23', 'SNOWFLAKE_23']);
  assert.equal(wordCount('  a  b\nc '), 3);
  assert.deepEqual(snowflakeMarks('1230').map((m) => m.mark), ['APPLE']);
  assert.deepEqual(snowflakeMarks('2300').map((m) => m.mark), ['PENTAGON', 'APPLE']);
  assert.deepEqual(snowflakeMarks('nope'), []);
  assert.deepEqual(greyfaceHits('Per my last email, let’s CIRCLE BACK'), ['per my last email', 'circle back']);
  assert.ok(mentionsHotDogBun('one hot-dog bun please'));
  assert.ok(!mentionsHotDogBun('hot dogs, no bread'));
  assert.equal(typingHeresy('Thraxx is typing...', 0), 'Thraxx is consulting their pineal gland…');
  assert.equal(typingHeresy('A and B are typing…', 5000), 'A and B are filing ODDs in triplicate…');
});

test('Eristic Escalation decays and is per server', () => {
  let s = emptyEscalation();
  const t0 = 1_000_000_000_000;
  for (let i = 0; i < 25; i++) s = imposeOrder(s, 'g1', 'MESSAGE_DELETE', t0);
  assert.equal(chaosLevel(s, 'g1', t0), 5);
  assert.equal(chaosLevel(s, 'g2', t0), 0, 'other servers untouched');
  assert.equal(chaosLevel(s, 'g1', t0 + 5 * 60_000), 4);
  assert.equal(chaosLevel(s, 'g1', t0 + 60 * 60_000), 0);
  for (let i = 0; i < 99; i++) s = imposeOrder(s, 'g1', 'GUILD_BAN_ADD', t0);
  assert.equal(chaosLevel(s, 'g1', t0), 10, 'capped');
  assert.deepEqual(chaosEffects(0), { skewDeg: 0, comicSans: false, desaturate: 0 });
  assert.equal(chaosEffects(5).comicSans, true);
  assert.equal(chaosEffects(10).desaturate, 0.75);
});

test('fnord planning is deterministic and bounded', () => {
  assert.deepEqual(planFnords('123', 40, 3, 0.05), planFnords('123', 40, 3, 0.05));
  assert.equal(planFnords('123', 40, 3, 0.05).length, 2);
  assert.ok(planFnords('x', 10_000, 4, 0.25).length <= 23);
  assert.deepEqual(planFnords('123', 40, 0), []);
  assert.ok(planFnords('123', 40, 3, 0.05).every((i) => i >= 0 && i < 3));
  let some = 0;
  for (let i = 0; i < 1000; i++) some += planFnords(String(i), 10, 1, 0.05).length;
  assert.ok(some > 400 && some < 600, `about half of 10-word messages get one (${some})`);
});

test('intensity gating', () => {
  const s = { eristic_intensity: 5, nobody_asked: true };
  assert.equal(isActive(s, 'ddate_timestamps'), true);
  assert.equal(isActive({ ...s, eristic_intensity: 0 }, 'ddate_timestamps'), false);
  assert.equal(isActive({ ...s, eristic_intensity: 2 }, 'enable_fnords'), false);
  assert.equal(isActive({ ...s, eristic_intensity: 2 }, 'enable_fnords', { boost: 5 }), true, 'Kallisti boost');
  assert.equal(isActive(s, 'golden_apple', { greyface: true }), false, 'Greyface wins');
  assert.equal(isActive({ ...s, nobody_asked: false }, 'pomodoro'), false);
  assert.equal(isActive({ ...s, enable_fnords: false }, 'enable_fnords'), false);
  assert.equal(isActive(s, 'enable_fnords', { overrides: { enable_fnords: false } }), false, 'apple flips');
  assert.equal(Object.keys(FEATURES).length, 30);
});

test('ODD#s in the Principia’s own style', () => {
  assert.equal(erisianOddDate({ year: 2026, month: 11, day: 3 }), '15Aft3192');
  assert.equal(erisianOddDate({ year: 2028, month: 2, day: 29 }), 'Tib3194');
  assert.equal(buildODD({ date: { year: 2026, month: 11, day: 3 }, dateStyle: 'erisian' }), 'ODD# III(c)/5,v;15Aft3192');
  const a = parseODD('FOURTH EDITION ODD# II/2, xii; 68Chs3136');
  assert.deepEqual([a.bureau, a.rank, a.day, a.season, a.yold], ['II', '2, xii', 68, 'Chs', 3136]);
  const b = parseODD('OFFICIAL PROCLAMATION -- ODD# III(b)/4,i; 18Aft3135');
  assert.equal(b.bureauName, 'The Bureau of Eristic Affairs');
});
