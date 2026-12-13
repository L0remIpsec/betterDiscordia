/**
 * betterDiscordia — core/odd.js
 * Pentabarf Commandment II: "A Discordian Shall Always use the Official Discordian
 * Document Numbering System." This module is that system.
 *
 *   ODD# [Bureau]/[Rank code];[MM:DD:YY]
 *   ODD# III(c)/5,iv;11:03:26
 *
 * The POEE degree is the label people see; the ODD code is what gets written.
 */
import { toCivil, toErisian } from './ddate.js';

export const BUREAUS = Object.freeze([
  { code: 'I', name: 'The House of the Apostles of ERIS' },
  { code: 'II', name: 'The Administry for The Unenlightened Eristic Horde' },
  { code: 'III(a)', name: 'The Bureau of Epistles' },
  { code: 'III(b)', name: 'The Bureau of Eristic Affairs' },
  { code: 'III(c)', name: 'The Bureau of Symbols, Emblems, Certificates and Such' },
  { code: 'III(d)', name: 'The Bureau of Aneristic Affairs' },
  { code: 'III(e)', name: 'The Bureau of Dogmas' },
  { code: 'IV', name: 'The House of the Rising Podge' },
  { code: 'V', name: 'The House of the Rising Collapse' },
]);

export const RANKS = Object.freeze([
  { degree: 1, label: '1st Degree - Legionnaire Disciple', code: '1,i' },
  { degree: 2, label: '2nd Degree - Legionnaire Deacon', code: '2,ii' },
  // Until 0.7.0 these two were 5,iv (the Principia's own example) and 4,iii. Self-designation is canon,
  // so either still works as a custom rank string; settings saved with the old codes are carried over.
  { degree: 3, label: '3rd Degree - Ordained Priest', code: '3,iii' },
  { degree: 4, label: '4th Degree - High Priest (Polyfather)', code: '4,iv' }, // self-designated
  { degree: 5, label: '5th Degree - Pope (Default)', code: '5,v' }, // self-designated
]);

export const DEFAULT_BUREAU = 'III(c)';
export const DEFAULT_RANK = '5,v';

const RESERVED = /[\/;\n\r]/; // these would break the syntax, and Greyface would never let us hear the end of it

/** MM:DD:YY, colons to obscure the Gregorian nature of the date. */
export function colonDate(input = new Date(), { utc = false } = {}) {
  const { year, month, day } = toCivil(input, { utc });
  const p = (n) => String(n).padStart(2, '0');
  return `${p(month)}:${p(day)}:${p(((year % 100) + 100) % 100)}`;
}

/** Erisian-style ODD dates, as the Principia itself writes them: 68Chs3136, 18Aft3135. */
const ODD_SEASONS = ['Chs', 'Dsc', 'Cfn', 'Bcy', 'Aft'];
export function erisianOddDate(input = new Date(), { utc = false, orthodoxy = 'gregorian' } = {}) {
  const dd = toErisian(input, { utc, orthodoxy });
  return dd.isStTibs ? `Tib${dd.yold}` : `${dd.dayOfSeason}${ODD_SEASONS[dd.seasonIndex]}${dd.yold}`;
}

/**
 * Build an ODD#. dateStyle 'colon' gives MM:DD:YY (the colon matrix); 'erisian' gives the
 * Principia's own style (ODD# III(b)/4,i;18Aft3135). Custom bureau and rank strings are allowed (self-designation is
 * canon), as long as they don't contain / ; or newlines.
 */
export function buildODD({ bureau = DEFAULT_BUREAU, rank = DEFAULT_RANK, date = new Date(), utc = false, randomBureau = false, random = Math.random, dateStyle = 'colon', orthodoxy = 'gregorian' } = {}) {
  const b = randomBureau ? BUREAUS[Math.floor(random() * BUREAUS.length) % BUREAUS.length].code : String(bureau).trim();
  const r = String(rank).trim();
  if (!b || !r || RESERVED.test(b) || RESERVED.test(r)) {
    throw new RangeError('Bureau and rank may not be empty or contain "/", ";" or newlines. For further information, consult your pineal gland.');
  }
  const d = dateStyle === 'erisian' ? erisianOddDate(date, { utc, orthodoxy }) : colonDate(date, { utc });
  return `ODD# ${b}/${r};${d}`;
}

/** Parse an ODD# back into its parts, or null if it isn't one. Useful for spotting them in chat. */
export function parseODD(text) {
  // St. Tib's Day has no day and no season: buildODD writes it as Tib3194.
  const t = /ODD#\s*([^\/;\s]+)\/\s*([^;]+?)\s*;\s*Tib(\d{3,5})/.exec(text);
  if (t) {
    const [, bureau, rank, yold] = t;
    return { bureau, rank, style: 'erisian', stTibs: true, day: null, season: null, yold: Number(yold),
      bureauName: BUREAUS.find((x) => x.code === bureau)?.name ?? null, rankLabel: RANKS.find((x) => x.code === rank)?.label ?? null };
  }
  const e = /ODD#\s*([^\/;\s]+)\/\s*([^;]+?)\s*;\s*(\d{1,2})(Chs|Dsc|Cfn|Bcy|Aft|Afm)(\d{3,5})/.exec(text);
  if (e) {
    const [, bureau, rank, day, season, yold] = e;
    return { bureau, rank, style: 'erisian', day: Number(day), season, yold: Number(yold),
      bureauName: BUREAUS.find((x) => x.code === bureau)?.name ?? null, rankLabel: RANKS.find((x) => x.code === rank)?.label ?? null };
  }
  const m = /ODD#\s*([^\/;\s]+)\/([^;\s]+);(\d{2}):(\d{2}):(\d{2})/.exec(text);
  if (!m) return null;
  const [, bureau, rank, mm, dd, yy] = m;
  return {
    bureau, rank, style: 'colon', month: Number(mm), day: Number(dd), yy: Number(yy),
    bureauName: BUREAUS.find((x) => x.code === bureau)?.name ?? null,
    rankLabel: RANKS.find((x) => x.code === rank)?.label ?? null,
  };
}
