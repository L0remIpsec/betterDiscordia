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
  assert.deepEqual(expanded, [...MACROS]);
  assert.equal(expandMacros('`{odd}` and ```\n{ddate}\n``` stay', ctx).text, '`{odd}` and ```\n{ddate}\n``` stay');
  assert.equal(expandMacros('{holyday}', { date: new Date(2026, 0, 5) }).text, 'Mungday');
  assert.equal(expandMacros('{nope} {ODD}', ctx).text, '{nope} {ODD}');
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
