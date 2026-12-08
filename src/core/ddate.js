/**
 * betterDiscordia — core/ddate.js
 * The Erisian Chronological Engine. Pure functions, no DOM, no Date subtraction.
 *
 * Why no Date subtraction: `date - new Date(year, 0, 1)` measures elapsed
 * milliseconds, and a daylight-saving year has a 23-hour day in it. Floor that
 * and every timestamp between 00:00 and 00:59 lands on yesterday for half the
 * year. Greyface would approve. We read the civil date (year, month, day) and do
 * integer arithmetic on it instead.
 */

export const SEASONS = Object.freeze(['Chaos', 'Discord', 'Confusion', 'Bureaucracy', 'The Aftermath']);
export const SEASONS_SHORT = Object.freeze(['Chs', 'Dsc', 'Cfn', 'Bcy', 'Afm']);
export const WEEKDAYS = Object.freeze(['Sweetmorn', 'Boomtime', 'Pungenday', 'Prickle-Prickle', 'Setting Orange']);
export const WEEKDAYS_SHORT = Object.freeze(['SM', 'BT', 'PD', 'PP', 'SO']);
export const APOSTLES = Object.freeze(['Hung Mung', 'Dr. Van Van Mojo', 'Sri Syadasti', 'Zarathud', 'The Elder Malaclypse']);
export const APOSTLE_HOLYDAYS = Object.freeze(['Mungday', 'Mojoday', 'Syaday', 'Zaraday', 'Maladay']); // day 5
export const FLUX_HOLYDAYS = Object.freeze(['Chaoflux', 'Discoflux', 'Confuflux', 'Bureflux', 'Afflux']); // day 50

export const ST_TIBS = "St. Tib's Day";
export const YOLD_OFFSET = 1166;
export const SEASON_LENGTH = 73;
export const WEEK_LENGTH = 5;
/** Gregorian day of year (1-indexed) on which St. Tib's Day falls in an orthodox leap year. */
export const ST_TIBS_GREGORIAN_DOY = 60;

export const ORTHODOXIES = Object.freeze(['gregorian', 'julian']);

// Days before each Gregorian month in a common year. Five of them end in 0 or 1; coincidence is a Greyface concept.
const DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Is `year` a leap year on the host's (Gregorian) calendar? */
export function isGregorianLeap(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Does St. Tib's Day occur in `year` under the chosen orthodoxy?
 * Julian (Principia, page 00034): every 4th year, no exceptions.
 * Gregorian: the Pope Gregory edition, skipping centuries not divisible by 400.
 */
export function isLeapYear(year, orthodoxy = 'gregorian') {
  assertOrthodoxy(orthodoxy);
  return orthodoxy === 'julian' ? mod(year, 4) === 0 : isGregorianLeap(year);
}

/** Days in a Gregorian month (month is 1-12). */
export function daysInMonth(year, month) {
  return month === 2 && isGregorianLeap(year) ? 29 : DAYS_IN_MONTH[month - 1];
}

/** 1-indexed Gregorian day of year from a civil date. Pure integer arithmetic. */
export function gregorianDayOfYear(year, month, day) {
  return DAYS_BEFORE_MONTH[month - 1] + day + (month > 2 && isGregorianLeap(year) ? 1 : 0);
}

/**
 * Days since 1970-01-01 for a proleptic Gregorian civil date (Howard Hinnant's
 * days_from_civil). Lets us walk the calendar day by day without touching Date.
 */
export function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12; // March = 0
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Inverse of daysFromCivil. Returns { year, month (1-12), day }. */
export function civilFromDays(days) {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day };
}

/**
 * Normalise any reasonable input to a civil date { year, month, day }.
 * - Date: read in local time (what the user sees), or UTC with { utc: true }.
 * - number: milliseconds since the epoch (Discord snowflake times, <t:unix> * 1000).
 * - { year, month, day }: month is 1-12, already civil, no time zone involved.
 */
export function toCivil(input = new Date(), { utc = false } = {}) {
  if (input instanceof Date || typeof input === 'number') {
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) throw new RangeError('Invalid date. For further information, consult your pineal gland.');
    return utc
      ? { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
      : { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
  if (input && typeof input === 'object') {
    const { year, month, day } = input;
    if (![year, month, day].every(Number.isInteger) || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
      throw new RangeError(`No such Gregorian date ${year}-${month}-${day}. For further information, consult your pineal gland.`);
    }
    return { year, month, day };
  }
  throw new TypeError('toCivil expects a Date, a millisecond timestamp or { year, month, day }.');
}

/** Canonical holyday name for an Erisian season index and day, or null. */
export function canonicalHolyday(seasonIndex, dayOfSeason) {
  if (dayOfSeason === 5) return APOSTLE_HOLYDAYS[seasonIndex];
  if (dayOfSeason === 50) return FLUX_HOLYDAYS[seasonIndex];
  return null;
}

/**
 * Convert to the Erisian calendar.
 *
 * The one rule that covers every case, including the 2100 Julian anomaly:
 * in an orthodox leap year, Gregorian day-of-year 60 is St. Tib's Day and every
 * later day is shifted back by one. In a Gregorian leap year day 60 is Feb 29.
 * In a Julian-only leap year (1900, 2100, 2200, 2300) day 60 is March 1, and the
 * year ends on Aftermath 72: Aftermath 73 vanishes.
 *
 * @returns {Readonly<ErisianDate>}
 */
export function toErisian(input = new Date(), { orthodoxy = 'gregorian', utc = false } = {}) {
  assertOrthodoxy(orthodoxy);
  const greg = toCivil(input, { utc });
  const gDoy = gregorianDayOfYear(greg.year, greg.month, greg.day);
  const leap = isLeapYear(greg.year, orthodoxy);
  const base = { yold: greg.year + YOLD_OFFSET, gregorian: greg, orthodoxy, isLeapYear: leap };

  if (leap && gDoy === ST_TIBS_GREGORIAN_DOY) {
    return Object.freeze({
      ...base,
      isStTibs: true,
      dayOfYear: null,
      seasonIndex: null, season: null, seasonShort: null, apostle: null,
      dayOfSeason: null,
      weekdayIndex: null, weekday: null, weekdayShort: null,
      holyday: ST_TIBS,
    });
  }

  const dayOfYear = leap && gDoy > ST_TIBS_GREGORIAN_DOY ? gDoy - 1 : gDoy;
  // Replaces v2's silent Math.min clamp: if this ever fires, the math is wrong and we want to know.
  if (dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError(`Erisian day ${dayOfYear} escaped the 365-day grid. Greyface has been at the code.`);
  }
  const seasonIndex = Math.floor((dayOfYear - 1) / SEASON_LENGTH);
  const dayOfSeason = ((dayOfYear - 1) % SEASON_LENGTH) + 1;
  const weekdayIndex = (dayOfYear - 1) % WEEK_LENGTH;

  return Object.freeze({
    ...base,
    isStTibs: false,
    dayOfYear,
    seasonIndex,
    season: SEASONS[seasonIndex],
    seasonShort: SEASONS_SHORT[seasonIndex],
    apostle: APOSTLES[seasonIndex],
    dayOfSeason,
    weekdayIndex,
    weekday: WEEKDAYS[weekdayIndex],
    weekdayShort: WEEKDAYS_SHORT[weekdayIndex],
    holyday: canonicalHolyday(seasonIndex, dayOfSeason),
  });
}

/**
 * Erisian → Gregorian. Accepts { yold, season, day } (season as index 0-4 or name)
 * or { yold, stTibs: true }. Returns { year, month, day }, or null when the day does
 * not exist that year: St. Tib's in a non-leap year, or Aftermath 73 in a Julian-only
 * leap year (the Vanishing).
 */
export function fromErisian({ yold, season, day, stTibs = false }, { orthodoxy = 'gregorian' } = {}) {
  assertOrthodoxy(orthodoxy);
  const year = yold - YOLD_OFFSET;
  const leap = isLeapYear(year, orthodoxy);
  let gDoy;
  if (stTibs) {
    if (!leap) return null;
    gDoy = ST_TIBS_GREGORIAN_DOY;
  } else {
    const s = typeof season === 'string' ? SEASONS.findIndex((n) => n.toLowerCase() === season.toLowerCase().replace(/^aftermath$/, 'the aftermath')) : season;
    if (!Number.isInteger(s) || s < 0 || s > 4 || !Number.isInteger(day) || day < 1 || day > SEASON_LENGTH) {
      throw new RangeError(`No such Erisian date: ${season} ${day}.`);
    }
    const eDoy = s * SEASON_LENGTH + day;
    gDoy = leap && eDoy >= ST_TIBS_GREGORIAN_DOY ? eDoy + 1 : eDoy;
  }
  const yearLength = isGregorianLeap(year) ? 366 : 365;
  if (gDoy > yearLength) return null; // vanished into the schism
  return civilFromDays(daysFromCivil(year, 1, 1) + gDoy - 1);
}

/** English ordinal, ddate style: 1st 2nd 3rd 4th … 11th 12th 13th … 21st 22nd 23rd. */
export function ordinal(n) {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return n + (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
}

function mod(a, n) {
  return ((a % n) + n) % n;
}

function assertOrthodoxy(o) {
  if (!ORTHODOXIES.includes(o)) throw new RangeError(`Unknown orthodoxy "${o}". Schisms available: ${ORTHODOXIES.join(', ')}.`);
}

/**
 * @typedef {object} ErisianDate
 * @property {number} yold
 * @property {{year:number, month:number, day:number}} gregorian
 * @property {'gregorian'|'julian'} orthodoxy
 * @property {boolean} isLeapYear   St. Tib's Day occurs this year under the orthodoxy
 * @property {boolean} isStTibs
 * @property {number|null} dayOfYear   1-365, null on St. Tib's
 * @property {number|null} seasonIndex 0-4
 * @property {string|null} season
 * @property {string|null} seasonShort
 * @property {string|null} apostle
 * @property {number|null} dayOfSeason 1-73
 * @property {number|null} weekdayIndex 0-4
 * @property {string|null} weekday
 * @property {string|null} weekdayShort
 * @property {string|null} holyday     canonical holyday or "St. Tib's Day"
 */
