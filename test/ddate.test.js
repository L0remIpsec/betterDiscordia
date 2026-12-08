import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toErisian, fromErisian, ordinal, isLeapYear, daysFromCivil, civilFromDays, gregorianDayOfYear,
  isGregorianLeap, WEEKDAYS, SEASONS,
} from '../src/core/ddate.js';

const civ = (year, month, day) => ({ year, month, day });
const brief = (dd) => (dd.isStTibs ? `St. Tib's ${dd.yold}` : `${dd.weekday}, ${dd.season} ${dd.dayOfSeason}, ${dd.yold}`);

test('known dates', () => {
  const cases = [
    [civ(2026, 1, 1), 'Sweetmorn, Chaos 1, 3192'],
    [civ(2026, 11, 3), 'Boomtime, The Aftermath 15, 3192'],
    [civ(2026, 12, 31), 'Setting Orange, The Aftermath 73, 3192'],
    [civ(2028, 2, 28), 'Prickle-Prickle, Chaos 59, 3194'],
    [civ(2028, 2, 29), "St. Tib's 3194"],
    [civ(2028, 3, 1), 'Setting Orange, Chaos 60, 3194'],
    [civ(2028, 12, 31), 'Setting Orange, The Aftermath 73, 3194'],
    [civ(1970, 1, 1), 'Sweetmorn, Chaos 1, 3136'],
  ];
  for (const [c, want] of cases) assert.equal(brief(toErisian(c)), want, JSON.stringify(c));
});

test('canonical holydays land on their Gregorian dates, leap year or not', () => {
  const table = [
    [1, 5, 'Mungday'], [2, 19, 'Chaoflux'], [3, 19, 'Mojoday'], [5, 3, 'Discoflux'], [5, 31, 'Syaday'],
    [7, 15, 'Confuflux'], [8, 12, 'Zaraday'], [9, 26, 'Bureflux'], [10, 24, 'Maladay'], [12, 8, 'Afflux'],
  ];
  for (const year of [2026, 2028, 2100]) {
    for (const orthodoxy of ['gregorian', 'julian']) {
      if (year === 2100 && orthodoxy === 'julian') continue; // the shifted year, below
      for (const [m, d, name] of table) assert.equal(toErisian(civ(year, m, d), { orthodoxy }).holyday, name, `${year}-${m}-${d} ${orthodoxy}`);
    }
  }
  // Julian 2100: everything after St. Tib's (March 1) arrives one Gregorian day late.
  const j = { orthodoxy: 'julian' };
  assert.equal(toErisian(civ(2100, 2, 19), j).holyday, 'Chaoflux');
  assert.equal(toErisian(civ(2100, 3, 20), j).holyday, 'Mojoday');
  assert.equal(toErisian(civ(2100, 12, 9), j).holyday, 'Afflux');
});

test('the 2100 schism: Julian St. Tib\'s on March 1 and the Vanishing of Aftermath 73', () => {
  const j = { orthodoxy: 'julian' };
  assert.equal(isLeapYear(2100, 'julian'), true);
  assert.equal(isLeapYear(2100, 'gregorian'), false);
  assert.equal(brief(toErisian(civ(2100, 2, 28), j)), 'Prickle-Prickle, Chaos 59, 3266');
  assert.equal(brief(toErisian(civ(2100, 3, 1), j)), "St. Tib's 3266");
  assert.equal(brief(toErisian(civ(2100, 3, 2), j)), 'Setting Orange, Chaos 60, 3266');
  assert.equal(brief(toErisian(civ(2100, 12, 31), j)), 'Prickle-Prickle, The Aftermath 72, 3266');
  assert.equal(brief(toErisian(civ(2100, 3, 1))), 'Setting Orange, Chaos 60, 3266');
  assert.equal(brief(toErisian(civ(2100, 12, 31))), 'Setting Orange, The Aftermath 73, 3266');
  assert.equal(fromErisian({ yold: 3266, season: 4, day: 73 }, j), null, 'Aftermath 73 vanishes');
  assert.deepEqual(fromErisian({ yold: 3266, season: 4, day: 73 }), civ(2100, 12, 31));
  assert.deepEqual(fromErisian({ yold: 3266, stTibs: true }, j), civ(2100, 3, 1));
  assert.equal(fromErisian({ yold: 3266, stTibs: true }), null);
  assert.equal(brief(toErisian(civ(1900, 3, 1), j)), "St. Tib's 3066", '1900 too');
});

test('orthodoxies agree whenever the Gregorian calendar is also leap or neither is', () => {
  for (const year of [2000, 2024, 2026, 2028, 2400]) {
    for (let m = 1; m <= 12; m++) {
      for (const d of [1, 15, 28]) {
        assert.deepEqual(toErisian(civ(year, m, d), { orthodoxy: 'julian' }).dayOfYear, toErisian(civ(year, m, d)).dayOfYear);
      }
    }
  }
});

test('invariants for every day 1900-2400 in both orthodoxies, with round trips', () => {
  for (const orthodoxy of ['gregorian', 'julian']) {
    let day = daysFromCivil(1900, 1, 1);
    const end = daysFromCivil(2400, 12, 31);
    let year = 1900, tibs = 0, prev = 0, last = 0;
    const closeYear = () => {
      assert.equal(tibs, isLeapYear(year, orthodoxy) ? 1 : 0, `${year} ${orthodoxy} St. Tib's count`);
      const vanishing = isLeapYear(year, orthodoxy) && !isGregorianLeap(year);
      assert.equal(last, vanishing ? 364 : 365, `${year} ${orthodoxy} final Erisian day`);
    };
    for (; day <= end; day++) {
      const c = civilFromDays(day);
      if (c.year !== year) { closeYear(); year = c.year; tibs = 0; prev = 0; }
      const dd = toErisian(c, { orthodoxy });
      if (dd.isStTibs) {
        tibs++;
        assert.equal(dd.weekday, null);
        assert.deepEqual(fromErisian({ yold: dd.yold, stTibs: true }, { orthodoxy }), c);
        continue;
      }
      assert.equal(dd.dayOfYear, prev + 1, `${JSON.stringify(c)} ${orthodoxy} contiguous`);
      prev = last = dd.dayOfYear;
      assert.equal(dd.weekday, WEEKDAYS[(dd.dayOfYear - 1) % 5]);
      assert.equal(dd.season, SEASONS[Math.floor((dd.dayOfYear - 1) / 73)]);
      // 73 is not a multiple of 5, so seasons drift against the week. Only the year's ends are fixed.
      if (dd.dayOfYear === 1) assert.equal(dd.weekday, 'Sweetmorn');
      if (dd.dayOfYear === 365) assert.equal(dd.weekday, 'Setting Orange');
      assert.deepEqual(fromErisian({ yold: dd.yold, season: dd.seasonIndex, day: dd.dayOfSeason }, { orthodoxy }), c, `round trip ${JSON.stringify(c)}`);
    }
    closeYear();
  }
});

test('daylight saving cannot move a timestamp to yesterday (the v1/v2 reference bug)', () => {
  // Every half hour of 2026, in whatever time zone this runs in.
  for (let m = 0; m < 12; m++) {
    for (let d = 1; d <= 31; d++) {
      for (let h = 0; h < 24; h++) {
        const date = new Date(2026, m, d, h, 30);
        if (date.getMonth() !== m) continue; // day 31 of a 30-day month
        const want = gregorianDayOfYear(date.getFullYear(), date.getMonth() + 1, date.getDate());
        assert.equal(toErisian(date).dayOfYear, want, date.toString());
      }
    }
  }
  assert.equal(toErisian(new Date(2026, 2, 10, 0, 30)).dayOfSeason, 69, '00:30 on March 10 is Chaos 69');
});

test('timestamps, UTC mode and input validation', () => {
  const t = Date.UTC(2026, 10, 3, 23, 30);
  assert.equal(toErisian(t, { utc: true }).dayOfSeason, 15);
  assert.equal(toErisian(new Date(t), { utc: true }).weekday, 'Boomtime');
  assert.throws(() => toErisian(civ(2026, 2, 29)), RangeError);
  assert.throws(() => toErisian(new Date('fnord')), /pineal/);
  assert.throws(() => toErisian(civ(2026, 1, 1), { orthodoxy: 'aneristic' }), /Schisms/);
  assert.throws(() => fromErisian({ yold: 3192, season: 'Chaos', day: 74 }), RangeError);
  assert.deepEqual(fromErisian({ yold: 3192, season: 'Aftermath', day: 15 }), civ(2026, 11, 3));
  assert.deepEqual(fromErisian({ yold: 3192, season: 'the aftermath', day: 15 }), civ(2026, 11, 3));
  assert.ok(Object.isFrozen(toErisian()), 'results are immutable, unlike everything else');
});

test('seasons drift against the week (correcting the reference doc)', () => {
  const firsts = [0, 1, 2, 3, 4].map((s) => toErisian(fromErisian({ yold: 3192, season: s, day: 1 })).weekday);
  assert.deepEqual(firsts, ['Sweetmorn', 'Prickle-Prickle', 'Boomtime', 'Setting Orange', 'Pungenday']);
});

test('ordinals', () => {
  const want = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 11: '11th', 12: '12th', 13: '13th', 21: '21st', 22: '22nd', 23: '23rd', 73: '73rd', 101: '101st', 111: '111th' };
  for (const [n, s] of Object.entries(want)) assert.equal(ordinal(Number(n)), s);
});
