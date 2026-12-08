/**
 * betterDiscordia — core/holydays.js
 * Holyday + whollyday lookup and the "next observance" countdown shown in tooltips.
 */
import { toErisian, toCivil, daysFromCivil, civilFromDays, SEASONS, SEASON_LENGTH, APOSTLES, ST_TIBS } from './ddate.js';
import { WHOLLYDAYS } from '../data/whollydays.js';

/** Effects a whollyday may trigger. BANNER_ONLY is the safe default for custom entries. */
export const EFFECTS = Object.freeze([
  'BANNER_ONLY', 'HALO_SACRED_CHAO', 'STAMP_ODD_SIGNATURES', 'DEFENESTRATE_MODALS',
  'CENTER_ALIGN_TEXT', 'EXPOSE_UNDERGARMENTS', 'COMIC_SANS', 'ROTATE_23', 'SEE_THE_FNORDS', 'GOLDEN_APPLE_SHOWER',
]);

/**
 * Validate user-supplied whollydays (the custom_whollydays JSON setting).
 * Returns cleaned entries plus a human-readable error per rejected entry, so one bad
 * entry does not take down the rest of the calendar.
 */
export function validateWhollydays(list) {
  const errors = [];
  const whollydays = [];
  if (!Array.isArray(list)) return { whollydays, errors: ['custom_whollydays must be a JSON array.'] };
  list.forEach((w, i) => {
    const where = `Whollyday #${i + 1}`;
    if (!w || typeof w !== 'object') return errors.push(`${where}: not an object.`);
    const name = typeof w.name === 'string' ? w.name.trim().slice(0, 100) : '';
    if (!name) return errors.push(`${where}: needs a name.`);
    const season = typeof w.season === 'string' ? seasonIndexFromName(w.season) : w.season;
    if (!Number.isInteger(season) || season < 0 || season > 4) return errors.push(`${where} (${name}): unknown season "${w.season}".`);
    if (!Number.isInteger(w.day) || w.day < 1 || w.day > SEASON_LENGTH) return errors.push(`${where} (${name}): day must be 1-73.`);
    const action = w.action ?? 'BANNER_ONLY';
    if (!EFFECTS.includes(action)) return errors.push(`${where} (${name}): unknown action "${action}". Try one of ${EFFECTS.join(', ')}.`);
    whollydays.push(Object.freeze({ name, season, day: w.day, action, description: typeof w.description === 'string' ? w.description.slice(0, 280) : '' }));
  });
  return { whollydays, errors };
}

/**
 * Everything observed on a given Erisian date: canonical holydays first, then whollydays.
 * @returns {Array<{name:string, kind:'st-tibs'|'apostle'|'flux'|'whollyday', patron?:string, action?:string, description?:string}>}
 */
export function observancesOn(dd, { whollydays = WHOLLYDAYS } = {}) {
  if (dd.isStTibs) return [{ name: ST_TIBS, kind: 'st-tibs' }];
  const out = [];
  if (dd.dayOfSeason === 5) out.push({ name: dd.holyday, kind: 'apostle', patron: APOSTLES[dd.seasonIndex] });
  if (dd.dayOfSeason === 50) out.push({ name: dd.holyday, kind: 'flux', patron: APOSTLES[dd.seasonIndex] });
  for (const w of whollydays) {
    if (w.season === dd.seasonIndex && w.day === dd.dayOfSeason) {
      out.push({ name: w.name, kind: 'whollyday', action: w.action, description: w.description });
    }
  }
  return out;
}

/**
 * The next observance on or after `from` (today counts, with daysUntil 0).
 * Walks at most 367 civil days, which always reaches the next Mungday.
 */
export function nextObservance(from = new Date(), { orthodoxy = 'gregorian', utc = false, whollydays = WHOLLYDAYS, includeToday = true, kinds } = {}) {
  const start = daysFromCivil(...Object.values(toCivil(from, { utc })));
  for (let k = includeToday ? 0 : 1; k <= 367; k++) {
    const civil = civilFromDays(start + k);
    const dd = toErisian(civil, { orthodoxy });
    const found = observancesOn(dd, { whollydays }).filter((o) => !kinds || kinds.includes(o.kind));
    if (found.length) return { ...found[0], also: found.slice(1), daysUntil: k, gregorian: civil, erisian: dd };
  }
  return null; // unreachable unless someone filters every kind away
}

function seasonIndexFromName(s) {
  const t = s.trim().toLowerCase().replace(/^the\s+/, '');
  return SEASONS.findIndex((n) => n.toLowerCase().replace(/^the\s+/, '') === t);
}
