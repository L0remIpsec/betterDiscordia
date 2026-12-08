import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observancesOn, nextObservance, validateWhollydays } from '../src/core/holydays.js';
import { toErisian } from '../src/core/ddate.js';

const civ = (year, month, day) => ({ year, month, day });
const names = (c) => observancesOn(toErisian(c)).map((o) => o.name);

test('observances', () => {
  assert.deepEqual(names(civ(2026, 1, 5)), ['Mungday']);
  assert.deepEqual(names(civ(2026, 2, 18)), ['The Mary Day']);
  assert.deepEqual(names(civ(2026, 4, 6)), ['Jake Day']);
  assert.deepEqual(names(civ(2026, 5, 23)), ['Defenestration of Prague Day']);
  assert.deepEqual(names(civ(2026, 7, 2)), ["Mid Year's Day"]);
  assert.deepEqual(names(civ(2026, 8, 10)), ['Multiversal Underwear Day']);
  assert.deepEqual(names(civ(2028, 2, 29)), ["St. Tib's Day"]);
  assert.deepEqual(names(civ(2026, 11, 3)), []);
  assert.equal(observancesOn(toErisian(civ(2026, 10, 24)))[0].patron, 'The Elder Malaclypse');
});

test('next observance countdown', () => {
  const n = nextObservance(civ(2026, 11, 3));
  assert.equal(n.name, 'Afflux');
  assert.equal(n.daysUntil, 35);
  assert.deepEqual(n.gregorian, civ(2026, 12, 8));

  const m = nextObservance(civ(2026, 12, 9));
  assert.equal(m.name, 'Mungday');
  assert.equal(m.daysUntil, 27);
  assert.deepEqual(m.gregorian, civ(2027, 1, 5));

  assert.equal(nextObservance(civ(2026, 1, 5)).daysUntil, 0);
  assert.equal(nextObservance(civ(2026, 1, 5), { includeToday: false }).name, 'The Mary Day');
  assert.equal(nextObservance(civ(2026, 1, 5), { includeToday: false, kinds: ['flux'] }).name, 'Chaoflux');

  const t = nextObservance(civ(2028, 2, 20));
  assert.equal(t.name, "St. Tib's Day");
  assert.equal(t.daysUntil, 9);
  assert.equal(nextObservance(civ(2100, 2, 20), { orthodoxy: 'julian' }).gregorian.month, 3, 'Julian 2100 St. Tib\'s is in March');
});

test('custom whollydays are validated, not trusted', () => {
  const { whollydays, errors } = validateWhollydays([
    { name: 'Thraxx Day', season: 'Aftermath', day: 15, action: 'GOLDEN_APPLE_SHOWER' },
    { name: 'Bad Season', season: 'Winter', day: 1 },
    { name: '', season: 0, day: 1 },
    { name: 'Too Long', season: 0, day: 74 },
    { name: 'Rogue', season: 0, day: 1, action: 'DELETE_ACCOUNT' },
    'fnord',
  ]);
  assert.equal(whollydays.length, 1);
  assert.equal(whollydays[0].season, 4);
  assert.equal(errors.length, 5);
  assert.deepEqual(observancesOn(toErisian(civ(2026, 11, 3)), { whollydays }).map((o) => o.name), ['Thraxx Day']);
  assert.deepEqual(validateWhollydays({}).errors.length, 1);
});
