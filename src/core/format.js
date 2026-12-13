/**
 * betterDiscordia — core/format.js
 * ddate(1)-compatible format strings and Discordian relative time.
 *
 * Specifiers (as in the classic ddate man page):
 *   %A weekday            %a short weekday (SM, BT, PD, PP, SO)
 *   %B season             %b short season (Chs, Dsc, Cfn, Bcy, Afm)
 *   %d day of season (23) %e ordinal day of season (23rd)
 *   %Y YOLD               %H holyday name, if any
 *   %N stop here unless today is a holyday
 *   %n newline            %t tab
 *   %{ … %}  replaced by "St. Tib's Day" on St. Tib's Day
 *   %.  try it and see
 *   %%  a percent sign
 * Not supported: %X (days until X-Day). That one needs the SubGenius build and
 * an opinion about which X-Day; we decline to have one. Unknown specifiers print as-is.
 */
import { toErisian, ordinal, ST_TIBS } from './ddate.js';

/** ddate's own default when given no date. */
export const DDATE_TODAY_FORMAT = 'Today is %{%A, the %e day of %B%} in the YOLD %Y%N%nCelebrate %H';
/** ddate's own default when given a date. Also the plugin's default timestamp format. */
export const DDATE_DATE_FORMAT = '%{%A, %B %d%}, %Y YOLD';
export const DEFAULT_FORMAT = DDATE_DATE_FORMAT;

/** What %. may say. */
export const EXCLAMATIONS = Object.freeze([
  'Hail Eris!', 'All Hail Discordia!', 'Kallisti!', 'Fnord.', 'Or not.', 'Five tons of flax!',
  'Consult your pineal gland.', 'This statement is false.', 'Pzat!', 'Wibble.', 'Or is it?',
  'Hot dogs, no buns.', 'Every man, woman and child is a Pope.', 'Greyface wept.', 'Hodge! Podge!',
  'The Law of Fives is never wrong.', 'Think for yourself, schmuck!', 'We Discordians must stick apart.',
  'Nothing is true; everything is permissible.', 'Did you remember the apple?', 'Pope says hi.',
  'Bureaucracy is coming.', '23 skidoo!', '5 tons of flax again!', 'Fnord!',
]);

/**
 * Format an ErisianDate (from toErisian) with a ddate format string.
 * @param {object} dd ErisianDate
 * @param {string} [fmt]
 * @param {{ holydays?: string[], random?: () => number }} [opts]
 *   holydays: override the names %H prints and %N tests (e.g. canonical + whollydays).
 *   random: injectable RNG for %. so tests can pin it.
 */
export function formatDdate(dd, fmt = DEFAULT_FORMAT, { holydays, random = Math.random } = {}) {
  // St. Tib's Day is outside the calendar, holydays included: as in ddate(1), %N stops there and %H
  // prints nothing, so the default format says what day it is and no more.
  const hol = holydays ?? (dd.holyday && !dd.isStTibs ? [dd.holyday] : []);
  const tibs = dd.isStTibs;
  let out = '';
  let inBraces = false;

  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c !== '%') {
      if (!(inBraces && tibs)) out += c;
      continue;
    }
    const s = fmt[++i];
    if (s === '{') { inBraces = true; if (tibs) out += ST_TIBS; continue; }
    if (s === '}') { inBraces = false; continue; }
    if (inBraces && tibs) continue;

    switch (s) {
      case 'A': out += dd.weekday ?? ''; break;
      case 'a': out += dd.weekdayShort ?? ''; break;
      case 'B': out += dd.season ?? ''; break;
      case 'b': out += dd.seasonShort ?? ''; break;
      case 'd': out += dd.dayOfSeason ?? ''; break;
      case 'e': out += dd.dayOfSeason == null ? '' : ordinal(dd.dayOfSeason); break;
      case 'Y': out += dd.yold; break;
      case 'H': out += hol.join(' and '); break;
      case 'N': if (hol.length === 0) return out; break;
      case 'n': out += '\n'; break;
      case 't': out += '\t'; break;
      case '.': out += EXCLAMATIONS[Math.floor(random() * EXCLAMATIONS.length) % EXCLAMATIONS.length]; break;
      case '%': out += '%'; break;
      case undefined: out += '%'; break; // trailing lone %
      default: out += '%' + s;
    }
  }
  return out;
}

/** Convenience: convert and format in one go. Options are passed to both. */
export function ddate(input = new Date(), fmt = DEFAULT_FORMAT, opts = {}) {
  return formatDdate(toErisian(input, opts), fmt, opts);
}

// ---------------------------------------------------------------------------
// Discordian relative time: what <t:unix:R> renders as.
// ---------------------------------------------------------------------------

const DAY = 86400;
const UNITS = [
  { s: 365 * DAY, one: 'year', many: 'years' },
  { s: 73 * DAY, one: 'season', many: 'seasons' },
  { s: 5 * DAY, one: 'Erisian week', many: 'Erisian weeks' },
  { s: DAY, one: 'day', many: 'days' },
];

/**
 * "in 2 Erisian weeks and 3 days", "1 season ago", "just now".
 * Under a day it falls back to hours and minutes, because Eris abolished weeks, not clocks.
 * @param {number} thenMs
 * @param {number} [nowMs]
 */
export function formatRelative(thenMs, nowMs = Date.now()) {
  const diff = Math.round((thenMs - nowMs) / 1000);
  const future = diff > 0;
  const abs = Math.abs(diff);
  const wrap = (txt) => (future ? `in ${txt}` : `${txt} ago`);
  const n = (v, one, many) => `${v} ${v === 1 ? one : many}`;

  if (abs < 45) return 'just now';
  if (abs < 3600) return wrap(n(Math.max(1, Math.round(abs / 60)), 'minute', 'minutes'));
  if (abs < DAY) return wrap(n(Math.round(abs / 3600), 'hour', 'hours'));

  let rest = Math.floor(abs / DAY) * DAY;
  const parts = [];
  for (const u of UNITS) {
    const v = Math.floor(rest / u.s);
    if (v > 0) { parts.push(n(v, u.one, u.many)); rest -= v * u.s; }
    else if (parts.length) break; // keep the two largest *adjacent* units
    if (parts.length === 2) break;
  }
  return wrap(parts.join(' and '));
}
