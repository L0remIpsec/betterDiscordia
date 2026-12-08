/**
 * betterDiscordia — core/intensity.js
 * Which features run, given the settings, the intensity slider and Greyface.
 */
export const INTENSITY_NAMES = Object.freeze(['Greyface', 'Sweetmorn', 'Boomtime', 'Pungenday', 'Prickle-Prickle', 'Setting Orange']);

/** Setting key → minimum intensity, and whether it is one of the smuggled extras (21-32). */
export const FEATURES = Object.freeze({
  ddate_timestamps: { level: 1, n: '1-3' },
  holyday_banners: { level: 2, n: 6 },
  odd_tools: { level: 2, n: 7 },
  composer_macros: { level: 2, n: 8 },
  pope_cards: { level: 2, n: 9 },
  sacred_chao: { level: 3, n: 10 },
  enable_fnords: { level: 3, n: 11 },
  law_of_fives: { level: 3, n: 12 },
  whollydays_active: { level: 4, n: 14 },
  enigma_23: { level: 4, n: 15 },
  eristic_escalation: { level: 5, n: 16 },
  underwear_day: { level: 5, n: 17 },
  st_tibs_mode: { level: 5, n: 18 },
  snowflake_numerology: { level: 5, n: 19 },
  golden_apple: { level: 5, n: 20 },
  // Features nobody asked for. Gated by nobody_asked as well.
  pomodoro: { level: 3, n: 21, extra: true },
  chao_clock: { level: 3, n: 22, extra: true },
  ddate_title: { level: 3, n: 23, extra: true },
  quinary_badges: { level: 3, n: 24, extra: true },
  typing_heresy: { level: 3, n: 25, extra: true },
  pentabarf_disclaimer: { level: 3, n: 26, extra: true },
  hot_dog_warning: { level: 3, n: 27, extra: true },
  greyface_detector: { level: 3, n: 28, extra: true },
  fives_prover: { level: 3, n: 29, extra: true },
  kallisti_code: { level: 0, n: 30, extra: true }, // works at any intensity; only Greyface stops it
  fnord_census: { level: 3, n: 31, extra: true },
  extra_macros: { level: 3, n: 32, extra: true },
  // The total conversion: a Look per season, the Erisian tongue, and feasts on holydays.
  erisian_look: { level: 2, n: 33 },
  erisian_tongue: { level: 3, n: 34 },
  holyday_feasts: { level: 2, n: 35 },
});

/** Numbered features, 1-35. A multiple of five, as the Law requires. */
export const FEATURE_COUNT = 35;

/**
 * @param {object} s settings
 * @param {string} key feature key
 * @param {{ greyface?: boolean, boost?: number, overrides?: Record<string, boolean> }} state
 *   boost: temporary intensity floor (Kallisti code). overrides: Golden Apple feature flips.
 */
export function isActive(s, key, { greyface = false, boost = 0, overrides = {} } = {}) {
  if (greyface) return false;
  const f = FEATURES[key];
  if (!f) return Boolean(s[key]);
  if (key in overrides) return overrides[key];
  const level = Math.max(Number(s.eristic_intensity ?? 5), boost);
  if (level < f.level) return false;
  if (f.extra) return Boolean(s.nobody_asked) && s[key] !== false;
  return s[key] !== false;
}
