/**
 * betterDiscordia — bd/settings.js
 * The settings schema: five categories (Law of Fives). One source of truth for defaults and the panel.
 */
import { DEFAULT_FORMAT } from '../core/format.js';
import { BUREAUS, RANKS, DEFAULT_BUREAU, DEFAULT_RANK } from '../core/odd.js';
import { INTENSITY_NAMES } from '../core/intensity.js';
import { LOOKS } from '../data/looks.js';

const LOOK_OPTIONS = Object.freeze([
  { label: 'Follow the season (Chaos → The Aftermath)', value: 'season' },
  { label: 'A new Look every Erisian weekday', value: 'weekday' },
  { label: 'Surprise me every time Discord starts', value: 'start' },
  ...LOOKS.map((l) => ({ label: `Always: ${l.name} (${l.season === null ? "St. Tib's" : l.apostle})`, value: l.id })),
]);

export const SCHEMA = Object.freeze([
  { id: 'chaos', name: 'Chaos', settings: [
    { id: 'eristic_intensity', type: 'slider', min: 0, max: 5, step: 1, value: 5, name: 'Eristic Intensity', note: 'Five levels of unnecessary. 0 is Greyface.', labels: INTENSITY_NAMES },
    { id: 'greyface_hotkey', type: 'keybind', value: 'Ctrl+Shift+5', name: 'Return to Greyface hotkey', note: 'Turns every effect off at once. Press again to return.' },
    { id: 'respect_reduced_motion', type: 'switch', value: true, name: 'Respect reduced motion', note: 'If your OS asks for less motion, spins and rotations become still versions.' },
    // Standard build only: the offline build is compiled without this setting or anything behind it.
    ...(__ALLOW_NET_UPDATER__ ? [{
      id: 'revelations', type: 'dropdown', value: 'off', name: 'Revelations (updates)',
      note: 'Off: nothing is ever fetched. Otherwise betterDiscordia asks GitHub for new releases at most every 5 hours. "Install" only installs releases signed with Thraxx\'s key.',
      options: [
        { label: 'Off', value: 'off' },
        { label: 'Tell me when one is out', value: 'notify' },
        { label: 'Install them automatically (signed releases only)', value: 'install' },
      ],
    }] : []),
  ] },
  { id: 'time', name: 'Time', settings: [
    { id: 'ddate_timestamps', type: 'switch', value: true, name: 'ddate timestamps, dividers and <t:> tags', note: 'Features 1-3.' },
    { id: 'ddate_format', type: 'text', value: DEFAULT_FORMAT, name: 'ddate format', note: '%A %a %B %b %d %e %Y %H %N %n %t %{ %} %. — see README.' },
    { id: 'leap_year_orthodoxy', type: 'dropdown', value: 'gregorian', name: 'Leap-year orthodoxy', options: [{ label: 'Gregorian (modern ddate)', value: 'gregorian' }, { label: 'Julian (Principia, page 00034)', value: 'julian' }] },
    { id: 'show_gregorian_tooltip', type: 'switch', value: true, name: 'Gregorian date on hover', note: 'So you can still find a deadline.' },
    { id: 'discordian_relative_time', type: 'switch', value: true, name: 'Relative times in Erisian weeks and seasons' },
    { id: 'holyday_banners', type: 'switch', value: true, name: 'Holyday banners' },
    { id: 'st_tibs_mode', type: 'switch', value: true, name: "St. Tib's anomaly mode" },
  ] },
  { id: 'bureaucracy', name: 'Bureaucracy', settings: [
    { id: 'odd_tools', type: 'switch', value: true, name: 'ODD# button and context menu' },
    { id: 'odd_bureau', type: 'dropdown', value: DEFAULT_BUREAU, name: 'Bureau', options: BUREAUS.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.code })) },
    { id: 'odd_rank', type: 'dropdown', value: DEFAULT_RANK, name: 'Rank', options: RANKS.map((r) => ({ label: r.label, value: r.code })) },
    { id: 'odd_random_bureau', type: 'switch', value: false, name: 'Random bureau on every stamp' },
    { id: 'odd_date_style', type: 'dropdown', value: 'colon', name: 'ODD# date style', options: [{ label: 'Colon (11:03:26)', value: 'colon' }, { label: "Principia's own (15Aft3192)", value: 'erisian' }] },
    { id: 'poee_title', type: 'text', value: 'Pope', name: 'Your title', note: 'Goes before your name on your Pope Card and in {hail}.' },
    { id: 'composer_macros', type: 'switch', value: true, name: 'Composer macros', note: '{ddate} {yold} {odd} {holyday} {hail} {pope} {quote}, and {chaos} at the start of a message to send it in Chaos Speak.' },
    { id: 'chaos_see_through', type: 'switch', value: false, name: 'See through Chaos Speak', note: 'Decodes Chaos Speak as it appears. Off: each such message gets a Decode button.' },
    { id: 'chaos_form', type: 'dropdown', value: 'auto', name: 'Chaos Speak tongue', note: 'Sentences hold about 19 words of yours, word salad about 42, five-letter groups about 164. Twice that with Nitro.', options: [
      { label: 'The most words that fit', value: 'auto' },
      { label: 'Sentences only', value: 'sentences' },
      { label: 'Word salad only', value: 'salad' },
      { label: 'Five-letter groups only', value: 'fives' },
    ] },
    { id: 'chaos_seed', type: 'text', value: '', name: 'Chaos Speak private seed', note: 'Empty: the standard key, which every copy of the plugin has. Filled in: only people who set the same seed can read what you send. It is kept as plain text in BetterDiscord\'s data file.' },
    { id: 'pope_cards', type: 'switch', value: true, name: 'Pope Cards on profiles' },
  ] },
  { id: 'symbols', name: 'Symbols', settings: [
    { id: 'sacred_chao', type: 'switch', value: true, name: 'Sacred Chao icons' },
    { id: 'apple_of_discord_hue', type: 'color', value: '#ffd700', name: 'Apple of Discord hue' },
    { id: 'enable_fnords', type: 'switch', value: true, name: 'Fnords' },
    { id: 'see_fnords', type: 'switch', value: false, name: 'See the fnords' },
    { id: 'fnord_rate', type: 'slider', min: 0, max: 0.25, step: 0.01, value: 0.05, name: 'Fnords per word' },
    { id: 'law_of_fives', type: 'switch', value: true, name: 'Law of Fives highlights' },
    { id: 'erisian_look', type: 'switch', value: true, name: 'Seasonal Looks (the whole theme)', note: 'Five Looks, one per season and its apostle, and a sixth for St. Tib\'s Day.' },
    { id: 'look_mode', type: 'dropdown', value: 'season', name: 'Which Look', options: LOOK_OPTIONS },
    { id: 'look_ornaments', type: 'switch', value: true, name: 'Textures and ornaments', note: 'Off leaves just the colours and fonts.' },
    { id: 'look_fonts', type: 'switch', value: true, name: 'Themed fonts', note: 'Fonts that ship with Windows, with fallbacks. Nothing is downloaded.' },
    { id: 'holyday_feasts', type: 'switch', value: true, name: 'Feasts on holydays', note: 'Golden apples rain on the server rail on Apostle and Flux holydays.' },
    { id: 'erisian_tongue', type: 'switch', value: true, name: 'The Erisian tongue', note: 'Renames Discord\'s buttons, menus and labels. Message text is never touched. Ctrl+Shift+5 shows the plain words.' },
    { id: 'tongue_aria', type: 'switch', value: false, name: 'Rename screen-reader labels too', note: 'Off keeps Discord\'s aria-labels plain, so a screen reader still says what a button does.' },
  ] },
  { id: 'mindfuck', name: 'Mindfuck', settings: [
    { id: 'whollydays_active', type: 'switch', value: true, name: 'Whollyday effects' },
    { id: 'custom_whollydays', type: 'textarea', value: '[]', name: 'Custom whollydays (JSON)', note: '[{"name":"Thraxx Day","season":"Aftermath","day":15,"action":"GOLDEN_APPLE_SHOWER"}]' },
    { id: 'enigma_23', type: 'switch', value: true, name: '23 Enigma' },
    { id: 'enigma_cooldown_s', type: 'number', min: 0, max: 2323, value: 23, name: '23 Enigma cooldown (seconds)' },
    { id: 'eristic_escalation', type: 'switch', value: true, name: 'Law of Eristic Escalation' },
    { id: 'escalation_decay_min', type: 'number', min: 1, max: 525, value: 5, name: 'Chaos decay (minutes per level)' },
    { id: 'underwear_day', type: 'switch', value: true, name: 'Multiversal Underwear Day' },
    { id: 'snowflake_numerology', type: 'switch', value: true, name: 'Snowflake numerology' },
    { id: 'golden_apple', type: 'switch', value: true, name: 'The Golden Apple' },
    { id: 'nobody_asked', type: 'switch', value: true, name: 'Things nobody asked for', note: 'You know what you did.' },
  ] },
]);

export const DEFAULTS = Object.freeze(Object.fromEntries(SCHEMA.flatMap((c) => c.settings.map((s) => [s.id, s.value]))));

const BY_ID = new Map(SCHEMA.flatMap((c) => c.settings.map((s) => [s.id, s])));

/**
 * Is this a value the setting can hold? Saved settings are a JSON file anyone can edit, and one of
 * them (the hue) ends up inside a stylesheet, so nothing is trusted just for having been saved.
 * Ids not in the schema are passed through untouched.
 */
export function validSetting(id, value) {
  const s = BY_ID.get(id);
  if (!s) return true;
  switch (s.type) {
    case 'switch': return typeof value === 'boolean';
    case 'slider':
    case 'number': return typeof value === 'number' && Number.isFinite(value) && value >= (s.min ?? -Infinity) && value <= (s.max ?? Infinity);
    case 'color': return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
    case 'dropdown': return s.options.some((o) => o.value === value);
    case 'keybind': return validHotkey(value);
    default: return typeof value === 'string' && value.length <= 23_000;
  }
}

/** Values saved by an older version that mean something else now. 0.7.0 renumbered two rank codes (3rd Degree was 5,iv; 4th was 4,iii). */
const RENAMED = Object.freeze({ odd_rank: Object.freeze({ '5,iv': '3,iii', '4,iii': '4,iv' }) });

/** Saved settings over the defaults; anything that isn't a valid value for its setting falls back to the default. */
export function loadSettings(env) {
  const saved = env.load('settings', {});
  const out = { ...DEFAULTS };
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    for (const [k, was] of Object.entries(saved)) {
      const v = typeof was === 'string' && Object.hasOwn(RENAMED, k) && Object.hasOwn(RENAMED[k], was) ? RENAMED[k][was] : was;
      if (validSetting(k, v)) out[k] = v;
    }
  }
  return out;
}

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
/** A day as app.js writes it: year-month-day in local time, no padding. */
const isDay = (v) => typeof v === 'string' && /^\d{1,6}-\d{1,2}-\d{1,2}$/.test(v);
const optional = (v, ok) => v === undefined || ok(v);
const STATE_SHAPES = Object.freeze({
  greyface: (v) => typeof v === 'boolean',
  welcomed: (v) => typeof v === 'boolean',
  appleDay: isDay,
  showerDay: isDay,
  stTibsDay: isDay,
  bannerDismissed: isDay,
  lookAnnounced: (v) => typeof v === 'string' && v.length <= 40,
  earlyApple: (v) => isObject(v) && isDay(v.day) && Number.isFinite(v.minutes) && v.minutes >= 0 && v.minutes <= 1440,
  popeTitle: (v) => isObject(v) && isDay(v.day) && typeof v.title === 'string' && v.title.length <= 200,
  revelation: (v) => isObject(v) && optional(v.lastCheck, Number.isFinite)
    && ['notified', 'installed'].every((k) => optional(v[k], (s) => typeof s === 'string' && s.length <= 40)),
});

/**
 * Is this a value the saved state can hold under that key? Same reason as validSetting: the state is
 * a JSON file too. Unknown keys and wrong shapes are dropped on load, so a damaged file costs a
 * dismissed banner or today's apple, never the plugin's start.
 */
export function validState(key, value) {
  return Object.hasOwn(STATE_SHAPES, key) && STATE_SHAPES[key](value) === true;
}

const MODIFIERS = new Set(['ctrl', 'control', 'shift', 'alt', 'meta', 'cmd']);
const NAMED_KEYS = new Set(['escape', 'enter', 'tab', 'backspace', 'delete', 'insert', 'home', 'end', 'pageup', 'pagedown', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'pause']);

/**
 * Is this a hotkey the plugin will accept? Modifiers, then one key: "Ctrl+Shift+5", "Alt+G", "F9".
 * It must hold Ctrl, Alt or Meta, or be a function key on its own. Shift alone doesn't count (it only
 * changes which character a key types), and nor does no modifier at all: the handler listens on the
 * whole window and swallows the key, so "g" or "5" would toggle Greyface on every keystroke and could
 * never be typed again, not even into the box that changes the hotkey.
 */
export function validHotkey(str) {
  if (typeof str !== 'string' || str.length > 40) return false;
  const parts = str.split('+').map((p) => p.trim().toLowerCase());
  if (parts.some((p) => !p)) return false; // "", "Ctrl+", "Ctrl++5"
  const key = parts.pop();
  if (!parts.every((p) => MODIFIERS.has(p)) || new Set(parts).size !== parts.length) return false;
  const functionKey = /^f([1-9]|1\d|2[0-4])$/.test(key);
  if (!functionKey && !/^[a-z0-9]$/.test(key) && !NAMED_KEYS.has(key) && !/^[^\sa-z0-9+]$/.test(key)) return false;
  return functionKey || parts.some((p) => p !== 'shift');
}

export function saveSettings(env, settings) {
  env.save('settings', settings);
}

/** Parse "Ctrl+Shift+5" into a matcher for KeyboardEvent. */
export function parseHotkey(str = 'Ctrl+Shift+5') {
  const parts = String(str).split('+').map((p) => p.trim().toLowerCase()).filter(Boolean);
  const key = parts.pop() ?? '5';
  const want = { ctrl: parts.includes('ctrl') || parts.includes('control'), shift: parts.includes('shift'), alt: parts.includes('alt'), meta: parts.includes('meta') || parts.includes('cmd') };
  const code = /^\d$/.test(key) ? `Digit${key}` : /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : null;
  return (e) => e.ctrlKey === want.ctrl && e.shiftKey === want.shift && e.altKey === want.alt && e.metaKey === want.meta
    && (code ? e.code === code : String(e.key).toLowerCase() === key);
}
