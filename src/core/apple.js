/**
 * betterDiscordia — core/apple.js
 * The Apple Table: what a click on the Golden Apple does. Weights sum to 100.
 */
export const APPLE_TABLE = Object.freeze([
  { id: 'PRINCIPIA_PASSAGE', weight: 23, label: 'A Principia passage' },
  { id: 'FILE_ODD', weight: 20, label: 'A fresh ODD#, filed to your clipboard' },
  { id: 'CHAO_SPIN', weight: 10, label: 'The Sacred Chao spins 5 times' },
  { id: 'NEW_LOOK', weight: 5, label: 'A different Look for 23 minutes' },
  { id: 'SEE_FNORDS', weight: 10, label: 'You see the fnords for 23 seconds' },
  { id: 'FLIP_FEATURE', weight: 10, label: 'A random feature flips for 5 minutes' },
  { id: 'SPLIT_APPLE', weight: 5, label: 'The apple splits into 5 apples' },
  { id: 'POPE_TITLE', weight: 5, label: 'A new Pope title for the day' },
  { id: 'ENIGMA_NOW', weight: 5, label: 'The 23 Enigma fires now' },
  { id: 'NOTHING', weight: 3, label: 'Nothing. Are you sure?' },
  { id: 'EARLY_APPLE', weight: 2, label: "Tomorrow's apple comes 5 minutes earlier" },
  { id: 'ST_TIBS_MODE', weight: 1, label: "St. Tib's anomaly mode for the day" },
  { id: 'COMIC_SANS', weight: 1, label: 'Comic Sans for 23 minutes' },
]);

export const POPE_TITLES = Object.freeze([
  'Pope of the Unrequested', 'Pope of Five Tons of Flax', 'Antipope of Wednesday', 'Pope of the Hot Dog (No Bun)',
  'Pope Emeritus of the Golden Apple', 'Pope Who Is Not Under the Authority of the Authorities', 'Pope of Apparent Disorder',
  'Pope of the Grid (Disapproving)', 'Pope of St. Gulik', 'Pope of the Pineal Gland',
]);

/** Roll the table. `random` returns [0, 1). Returns an APPLE_TABLE entry. */
export function rollApple(random = Math.random) {
  let r = Math.floor(random() * 100) % 100;
  for (const row of APPLE_TABLE) {
    if (r < row.weight) return row;
    r -= row.weight;
  }
  return APPLE_TABLE[APPLE_TABLE.length - 1];
}

/** Milliseconds into a day at which the apple lands, seeded per day so it's stable across restarts. */
export function appleTimeOfDay(dayKey, earlyMinutes = 0, randomFor = seeded) {
  const minutes = Math.floor(randomFor(`apple:${dayKey}`)() * 24 * 60);
  return Math.max(0, minutes - earlyMinutes) * 60_000;
}

/** Tiny seeded RNG (mulberry32 over a string hash). Shared by apples and fnords. */
export function seeded(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i++) {
    h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return function mulberry32() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
