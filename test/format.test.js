import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ddate, formatDdate, formatRelative, DDATE_TODAY_FORMAT, DDATE_DATE_FORMAT, EXCLAMATIONS } from '../src/core/format.js';
import { toErisian } from '../src/core/ddate.js';

const today = { year: 2026, month: 11, day: 3 };
const tibs = { year: 2028, month: 2, day: 29 };
const mungday = { year: 2026, month: 1, day: 5 };

test('ddate defaults', () => {
  assert.equal(ddate(today), 'Boomtime, The Aftermath 15, 3192 YOLD');
  assert.equal(ddate(today, DDATE_TODAY_FORMAT), 'Today is Boomtime, the 15th day of The Aftermath in the YOLD 3192');
  assert.equal(ddate(mungday, DDATE_TODAY_FORMAT), 'Today is Setting Orange, the 5th day of Chaos in the YOLD 3192\nCelebrate Mungday');
});

test('St. Tib\'s braces', () => {
  assert.equal(ddate(tibs), "St. Tib's Day, 3194 YOLD");
  assert.equal(ddate(tibs, DDATE_TODAY_FORMAT), "Today is St. Tib's Day in the YOLD 3194", 'as in ddate(1): %N stops, there is nothing to celebrate outside time');
  assert.equal(ddate(tibs, '[%H]'), '[]', '%H names no holyday on St. Tib\'s');
  assert.equal(ddate(tibs, '%{x%}%N and %H', { holydays: ['Thraxx Day'] }), "St. Tib's Day and Thraxx Day", 'a holyday handed in by name still prints');
  assert.equal(ddate(tibs, '%A|%B|%d|%e'), '|||', 'fields outside braces are empty on St. Tib\'s');
});

test('every specifier', () => {
  assert.equal(ddate(today, '%a %b %d %e %Y %t%n%%'), 'BT Afm 15 15th 3192 \t\n%');
  assert.equal(ddate(today, 'x%Qy'), 'x%Qy', 'unknown specifiers print as-is');
  assert.equal(ddate(today, 'trailing %'), 'trailing %');
  assert.equal(ddate(today, 'a%Nb'), 'a', '%N stops on ordinary days');
  assert.equal(ddate(mungday, 'a%Nb %H'), 'ab Mungday');
});

test('%. is pinnable', () => {
  const dd = toErisian(today);
  assert.equal(formatDdate(dd, '%.', { random: () => 0 }), EXCLAMATIONS[0]);
  assert.equal(formatDdate(dd, '%.', { random: () => 0.999999 }), EXCLAMATIONS.at(-1));
  assert.ok(EXCLAMATIONS.length % 5 === 0, 'Law of Fives');
});

test('holyday override for whollydays', () => {
  const dd = toErisian({ year: 2026, month: 8, day: 10 });
  assert.equal(formatDdate(dd, '%H%N!', { holydays: ['Multiversal Underwear Day'] }), 'Multiversal Underwear Day!');
  assert.equal(formatDdate(dd, '%H%N!'), '');
});

test('Discordian relative time', () => {
  const t = Date.UTC(2026, 10, 3);
  const s = (sec) => formatRelative(t + sec * 1000, t);
  assert.equal(s(30), 'just now');
  assert.equal(s(-60), '1 minute ago');
  assert.equal(s(3 * 3600), 'in 3 hours');
  assert.equal(s(86400), 'in 1 day');
  assert.equal(s(5 * 86400), 'in 1 Erisian week');
  assert.equal(s(13 * 86400), 'in 2 Erisian weeks and 3 days');
  assert.equal(s(-73 * 86400), '1 season ago');
  assert.equal(s(-80 * 86400), '1 season and 1 Erisian week ago');
  assert.equal(s(365 * 86400 + 74 * 86400), 'in 1 year and 1 season');
  assert.equal(s(365 * 86400 + 6 * 86400), 'in 1 year', 'only adjacent units');
});

test('ddate date format is the plugin default', () => {
  assert.equal(DDATE_DATE_FORMAT, '%{%A, %B %d%}, %Y YOLD');
});
