import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildODD, parseODD, colonDate, BUREAUS, RANKS, DEFAULT_RANK } from '../src/core/odd.js';

const today = { year: 2026, month: 11, day: 3 };

test('canonical ODD#', () => {
  assert.equal(buildODD({ rank: '5,iv', date: today }), 'ODD# III(c)/5,iv;11:03:26');
  assert.equal(buildODD({ date: today }), 'ODD# III(c)/5,v;11:03:26');
  assert.equal(DEFAULT_RANK, RANKS.find((r) => r.degree === 5).code);
  assert.deepEqual(RANKS.map((r) => r.code), ['1,i', '2,ii', '3,iii', '4,iv', '5,v'], 'each degree carries its own number');
});

test('colon dates', () => {
  assert.equal(colonDate({ year: 2000, month: 1, day: 5 }), '01:05:00');
  assert.equal(colonDate({ year: 2100, month: 3, day: 1 }), '03:01:00');
  assert.equal(colonDate(Date.UTC(2026, 10, 3, 23), { utc: true }), '11:03:26');
});

test('random bureau and self-designation', () => {
  assert.equal(buildODD({ date: today, randomBureau: true, random: () => 0 }), `ODD# ${BUREAUS[0].code}/5,v;11:03:26`);
  assert.equal(buildODD({ date: today, bureau: 'XXIII(fnord)', rank: '23,xxiii' }), 'ODD# XXIII(fnord)/23,xxiii;11:03:26');
  assert.throws(() => buildODD({ bureau: 'III/(c)' }), /pineal/);
  assert.throws(() => buildODD({ rank: '5;v' }), /pineal/);
  assert.throws(() => buildODD({ rank: '' }), /pineal/);
});

test('parseODD', () => {
  const p = parseODD('filed under ODD# III(c)/3,iii;11:03:26, obviously');
  assert.equal(p.bureauName, 'The Bureau of Symbols, Emblems, Certificates and Such');
  assert.equal(p.rankLabel, '3rd Degree - Ordained Priest');
  assert.deepEqual([p.month, p.day, p.yy], [11, 3, 26]);
  const old = parseODD('ODD# III(c)/5,iv;11:03:26');
  assert.deepEqual([old.rank, old.rankLabel], ['5,iv', null], "the Principia's own example still parses, as a self-designated rank");
  assert.equal(parseODD('ODD# nope'), null);
  // Everything buildODD can write, parseODD can read back, St. Tib's Day included
  for (const date of [{ year: 2026, month: 11, day: 3 }, { year: 2028, month: 2, day: 29 }]) {
    for (const dateStyle of ['colon', 'erisian']) {
      for (const r of RANKS) {
        const back = parseODD(buildODD({ date, dateStyle, rank: r.code }));
        assert.equal(back?.rankLabel, r.label, `${dateStyle} ${JSON.stringify(date)} ${r.code}`);
      }
    }
  }
  const tib = parseODD('ODD# III(c)/5,v;Tib3194');
  assert.deepEqual([tib.stTibs, tib.yold, tib.day, tib.season, tib.style], [true, 3194, null, null, 'erisian']);
});
