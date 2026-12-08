/**
 * betterDiscordia — core/looks.js
 * Which Look is showing right now. Pure: no DOM.
 */
import { SEASON_LOOKS, LOOK_IDS } from '../data/looks.js';
import { seeded } from './apple.js';

export const LOOK_MODES = Object.freeze(['season', 'weekday', 'start']);

/**
 * @param {object} o
 * @param {string} o.mode 'season' | 'weekday' | 'start' | a Look id (always that one)
 * @param {object} o.today toErisian() for today
 * @param {boolean} [o.tibs] the St. Tib's anomaly is in force today (Golden Apple outcome)
 * @param {string|number} [o.startSeed] differs per Discord start; used by 'start'
 * @param {{ id: string, until: number }} [o.preview] a temporary Look (preview button, Golden Apple)
 * @param {number} [o.now]
 * @returns {string} a Look id
 */
export function resolveLook({ mode = 'season', today, tibs = false, startSeed = 0, preview = null, now = Date.now() }) {
  if (preview && preview.until > now && LOOK_IDS.includes(preview.id)) return preview.id;
  if (LOOK_IDS.includes(mode)) return mode; // "Always: …" wins, even on St. Tib's Day
  if (today?.isStTibs || tibs) return 'tibs';
  switch (mode) {
    case 'weekday':
      return SEASON_LOOKS[today.weekdayIndex];
    case 'start':
      return SEASON_LOOKS[Math.floor(seeded(`look:${startSeed}`)() * 5) % 5];
    case 'season':
    default:
      return SEASON_LOOKS[today.seasonIndex];
  }
}

/** Apostle and Flux holydays are feasts. */
export function isFeast(today) {
  return !today?.isStTibs && (today?.dayOfSeason === 5 || today?.dayOfSeason === 50);
}

/** The next Look in the cycle, for the preview button. */
export function nextLook(id) {
  const i = LOOK_IDS.indexOf(id);
  return LOOK_IDS[(i + 1) % LOOK_IDS.length];
}
