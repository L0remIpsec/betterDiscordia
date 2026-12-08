/**
 * betterDiscordia — data/looks.js
 * The five Looks, one per season and its apostle, plus St. Tib's Day, which is outside time.
 *
 * A Look is data: a palette (mapped onto Discord's own colour variables by ui/theme.js),
 * three font stacks, and ornament CSS. Fonts are ones that ship with Windows 10/11, each with
 * fallbacks, so nothing is downloaded and nothing phones home.
 *
 * Ornament CSS is written against tokens, not Discord's class names. ui/theme.js swaps each
 * {token} for the matching selector in bd/selectors.js (THEME_SEL), so a Discord update means
 * editing one file, as before. Ornaments never filter, blur or animate a large surface
 * (the 0.5.1 performance rules): only static backgrounds, borders and small transforms.
 */

/** Tiny SVGs as CSS url()s. Rasterised once by Chrome and tiled; no layout cost. */
const svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, ' ').trim())}")`;

const PENTA = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

/** Photocopier toner / marble grain: one 150 px tile of fractal noise. */
const grain = (opacity, freq = 0.9) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${opacity} 0"/></filter>
  <rect width="150" height="150" filter="url(#n)"/></svg>`);

const marble = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">
  <filter id="m"><feTurbulence type="turbulence" baseFrequency="0.004 0.018" numOctaves="4" seed="23" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0.91  0 0 0 0 0.72  0 0 0 0 0.14  0 0 0 0.7 -0.52"/></filter>
  <rect width="300" height="300" filter="url(#m)"/></svg>`);

/** Greek key (meander), 25 px repeat, for the Banquet of the Gods. */
const meander = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="25" height="10" viewBox="0 0 25 10">
  <path d="M0 9.5h20V1.5h-15v5h10v-2.5h-5" fill="none" stroke="${c}" stroke-width="1.5"/></svg>`);

const kallistiWatermark = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120">
  <text x="460" y="100" text-anchor="end" font-family="Constantia, Georgia, serif" font-size="72" letter-spacing="10"
    fill="${c}" fill-opacity="0.05">ΚΑΛΛΙΣΤΙ</text></svg>`);

const starfield = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="230" height="230">
  ${[[12, 40, 0.9], [80, 15, 0.6], [150, 70, 1.2], [200, 20, 0.7], [35, 150, 0.8], [120, 190, 1], [190, 140, 0.6],
    [60, 95, 0.5], [215, 210, 0.9], [100, 125, 0.4], [170, 105, 0.5], [5, 215, 0.6], [140, 5, 0.5]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff4c2" fill-opacity="${(0.25 + r / 3).toFixed(2)}"/>`).join('')}
  <polygon points="${PENTA(160, 160, 3)}" fill="#ffd700" fill-opacity="0.35"/></svg>`);

const opArt = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460">
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="230" cy="230" r="${10 + i * 10}" fill="none" stroke="#00d4ff" stroke-opacity="${i % 2 ? 0.035 : 0.06}" stroke-width="5"/>`).join('')}
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="300" cy="185" r="${10 + i * 10}" fill="none" stroke="#ff6a00" stroke-opacity="0.03" stroke-width="5"/>`).join('')}</svg>`);

const checker = (a, b) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">
  <rect width="20" height="20" fill="${a}"/><rect width="10" height="10" fill="${b}"/><rect x="10" y="10" width="10" height="10" fill="${b}"/></svg>`);

const halftone = (c, o) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"><circle cx="2.5" cy="2.5" r="0.9" fill="${c}" fill-opacity="${o}"/></svg>`);

const punchHoles = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="230">
  <circle cx="9" cy="115" r="6" fill="#c9b98f" stroke="#a8996f" stroke-width="1"/></svg>`);

const stamp = (text, c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120">
  <g transform="rotate(-12 150 60)" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="5">
  <rect x="25" y="25" width="250" height="70" rx="5"/>
  <text x="150" y="75" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="36" fill="${c}" fill-opacity="0.13" stroke="none">${text}</text></g></svg>`);

const appleSprinkle = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="115">
  <g fill="#ffd700" fill-opacity="0.22"><path d="M36 30c-5-4-12-1-11 7s6 12 11 10c5 2 10-3 11-10s-6-11-11-7z"/>
  <path d="M12 85c-3-3-8-1-7 5s4 8 7 7c3 1 6-2 7-7s-4-8-7-5z"/></g></svg>`);

/** Shared by every Look: the bits of Discord chrome that have to go see-through for a background to show. */
export const SEE_THROUGH = '{chatScroller}, {chatWrapper} { background: transparent !important; }';

export const LOOKS = Object.freeze([
  {
    id: 'chaos',
    season: 0,
    name: 'The Primordial Soup',
    apostle: 'Hung Mung',
    motto: 'Before the grid there was the soup, and the soup was delicious.',
    palette: {
      floor: '#07030f', base: '#120826', chat: '#0f0620', raised: '#1d0e3a', float: '#160a2e', input: '#1f1040',
      hover: 'rgba(255, 60, 172, 0.08)', selected: 'rgba(255, 215, 0, 0.13)',
      text: '#eadcff', strong: '#fff4c2', muted: '#a48ccf', faint: '#6f5a96',
      brand: '#b0127a', accent: '#ff3cac', accent2: '#ffd700', link: '#6ff3ff', border: 'rgba(164, 140, 207, 0.18)', scroll: '#ff3cac',
      selection: 'rgba(255, 60, 172, 0.35)', scheme: 'dark',
    },
    fonts: {
      display: 'Gabriola, "Segoe Script", "Palatino Linotype", "Book Antiqua", Palatino, serif',
      primary: null, // Discord's own; Chaos needs no help being unreadable
      code: 'Consolas, "Courier New", monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: radial-gradient(ellipse 60% 45% at 85% 15%, rgba(255, 60, 172, 0.13), transparent 70%),
    radial-gradient(ellipse 55% 50% at 10% 85%, rgba(111, 243, 255, 0.08), transparent 70%),
    radial-gradient(ellipse 35% 30% at 55% 55%, rgba(255, 215, 0, 0.05), transparent 70%), ${starfield} !important;
  background-attachment: local, local, local, local !important; }
${SEE_THROUGH}
{rail} { background: linear-gradient(180deg, #2a0b3d 0%, #07030f 45%, #1a0526 100%) !important; }
{sidebar} { background-image: radial-gradient(ellipse 120% 35% at 50% 0%, rgba(255, 60, 172, 0.12), transparent 70%) !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-size: 1.25em !important; letter-spacing: 0.5px; color: var(--bdd-l-accent2) !important; }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; font-size: 1.2em !important; }
{textArea} { box-shadow: 0 0 0 1px rgba(255, 60, 172, 0.35), 0 0 15px rgba(255, 60, 172, 0.15) !important; border-radius: 10px !important; }
{messageRow}:hover { box-shadow: inset 3px 0 0 var(--bdd-l-accent); }
{menu}, {dialog} { border: 1px solid rgba(255, 60, 172, 0.35) !important; }
`,
  },
  {
    id: 'discord',
    season: 1,
    name: 'The Banquet of the Gods',
    apostle: 'Dr. Van Van Mojo',
    motto: 'KALLISTI. To the prettiest one. Fight about it.',
    palette: {
      floor: '#170812', base: '#22101f', chat: '#1b0c19', raised: '#2e1529', float: '#26111f', input: '#321a2e',
      hover: 'rgba(232, 185, 35, 0.07)', selected: 'rgba(232, 185, 35, 0.16)',
      text: '#f3e6d8', strong: '#f5c542', muted: '#bfa58f', faint: '#7d6656',
      brand: '#8a6400', accent: '#e8b923', accent2: '#7fb069', link: '#f5c542', border: 'rgba(232, 185, 35, 0.22)', scroll: '#e8b923',
      selection: 'rgba(232, 185, 35, 0.35)', scheme: 'dark',
    },
    fonts: {
      display: 'Constantia, "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: ${kallistiWatermark('#e8b923')}, ${marble} !important;
  background-position: right 25px bottom 75px, 0 0 !important; background-repeat: no-repeat, repeat !important;
  background-attachment: scroll, local !important; }
${SEE_THROUGH}
{chatTitle} { border-bottom: 10px solid transparent !important; border-image: ${meander('#e8b923')} 0 0 10 0 / 0 0 10px 0 round !important; }
{sidebarHeader} { border-bottom: 10px solid transparent !important; border-image: ${meander('#e8b923')} 0 0 10 0 / 0 0 10px 0 round !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"], {chatTitle} h1, {chatTitle} [class*="title_"] {
  font-family: var(--bdd-l-display) !important; font-variant: small-caps; letter-spacing: 1.5px; color: var(--bdd-l-strong) !important; }
{channelName} { font-variant: small-caps; letter-spacing: 0.5px; }
{rail} { background: linear-gradient(90deg, #170812 0%, #2a1224 100%) !important; box-shadow: inset -2px 0 0 rgba(232, 185, 35, 0.35) !important; }
{textArea} { border: 1px solid rgba(232, 185, 35, 0.4) !important; border-radius: 5px !important; }
{messageRow}:hover { box-shadow: inset 2px 0 0 var(--bdd-l-accent), inset -2px 0 0 var(--bdd-l-accent); }
{menu}, {dialog} { border: 1px solid rgba(232, 185, 35, 0.45) !important; box-shadow: 0 0 0 5px rgba(232, 185, 35, 0.06), 0 10px 30px rgba(0, 0, 0, 0.5) !important; }
`,
  },
  {
    id: 'confusion',
    season: 2,
    name: 'The House of Maybe',
    apostle: 'Sri Syadasti',
    motto: 'It may be so. It may not be so. It may be so and not so. Click anyway.',
    palette: {
      floor: '#0c0420', base: '#1a0b3d', chat: '#140733', raised: '#261257', float: '#1f0e48', input: '#2a1460',
      hover: 'rgba(182, 255, 0, 0.08)', selected: 'rgba(0, 212, 255, 0.16)',
      text: '#f0ecff', strong: '#b6ff00', muted: '#b9a7ff', faint: '#7b68c4',
      brand: '#c2410c', accent: '#ff6a00', accent2: '#00d4ff', link: '#b6ff00', border: 'rgba(255, 106, 0, 0.3)', scroll: '#00d4ff',
      selection: 'rgba(182, 255, 0, 0.35)', scheme: 'dark',
    },
    fonts: {
      display: 'Bahnschrift, Impact, "Arial Narrow", "Arial Black", sans-serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important; background-image: ${opArt} !important; background-attachment: local !important; }
${SEE_THROUGH}
{rail} { background: ${checker('#0c0420', '#1a0b3d')} !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; text-transform: uppercase; letter-spacing: 2px; color: var(--bdd-l-accent) !important; transform: rotate(-1deg); }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; color: var(--bdd-l-strong) !important; transform: rotate(0.7deg); }
/* Five fonts, round and round. Which one is the real channel name? It may be so. */
{channelItem}:nth-child(5n+1) {channelName} { font-family: Bahnschrift, Impact, sans-serif; }
{channelItem}:nth-child(5n+2) {channelName} { font-family: Georgia, serif; font-style: italic; }
{channelItem}:nth-child(5n+3) {channelName} { font-family: Consolas, "Courier New", monospace; }
{channelItem}:nth-child(5n+4) {channelName} { font-family: "Segoe Print", "Comic Sans MS", cursive; }
{channelItem}:nth-child(5n+5) {channelName} { font-family: "Palatino Linotype", Palatino, serif; font-variant: small-caps; }
{messageList} > {messageRow}:nth-child(even) { background: linear-gradient(90deg, rgba(0, 212, 255, 0.045), transparent 60%); }
{messageList} > {messageRow}:nth-child(odd) { background: linear-gradient(270deg, rgba(255, 106, 0, 0.04), transparent 60%); }
{textArea} { border-radius: 5px 25px 5px 25px !important; box-shadow: 3px 3px 0 var(--bdd-l-accent), -3px -3px 0 var(--bdd-l-accent2) !important; }
{menu}, {dialog} { box-shadow: 5px 5px 0 var(--bdd-l-accent), -5px -5px 0 var(--bdd-l-accent2) !important; }
`,
  },
  {
    id: 'bureaucracy',
    season: 3,
    name: 'The Office of Zarathud',
    apostle: 'Zarathud',
    motto: 'Your document has been received and lost. Please take a number. The number is 23.',
    palette: {
      floor: '#c9b98f', base: '#e3d4a8', chat: '#f6f1e1', raised: '#fffaf0', float: '#fbf6e8', input: '#fffdf6',
      hover: 'rgba(31, 58, 147, 0.06)', selected: 'rgba(255, 230, 0, 0.38)',
      text: '#2a2418', strong: '#1a1a1a', muted: '#5c533f', faint: '#8a7f66',
      brand: '#b3001b', accent: '#b3001b', accent2: '#1f3a93', link: '#1f3a93', border: 'rgba(42, 36, 24, 0.25)', scroll: '#8a7f66',
      selection: 'rgba(255, 230, 0, 0.55)', scheme: 'light',
    },
    fonts: {
      display: '"Courier New", Courier, monospace',
      primary: 'Consolas, "Lucida Console", "Courier New", monospace',
      code: '"Courier New", Courier, monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: ${stamp('RECEIVED', '#b3001b')},
    linear-gradient(90deg, transparent 62px, rgba(179, 0, 27, 0.35) 62px, rgba(179, 0, 27, 0.35) 64px, transparent 64px),
    ${punchHoles},
    repeating-linear-gradient(180deg, transparent 0, transparent 24px, rgba(31, 58, 147, 0.12) 24px, rgba(31, 58, 147, 0.12) 25px) !important;
  background-position: right 25px bottom 90px, 0 0, 0 0, 0 0 !important;
  background-repeat: no-repeat, no-repeat, repeat-y, repeat !important;
  background-attachment: scroll, local, local, local !important; }
${SEE_THROUGH}
{rail} { background: repeating-linear-gradient(180deg, #c9b98f 0, #c9b98f 5px, #bfae82 5px, #bfae82 6px) !important; }
{sidebar} { background-image: linear-gradient(180deg, #d8c690 0, #d8c690 5px, transparent 5px) !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-weight: 700 !important; text-transform: uppercase; letter-spacing: 1px; }
{sidebarHeader}::after { content: "FORM 23-B · IN TRIPLICATE"; position: absolute; right: 10px; bottom: 2px; font: 700 9px/1 "Courier New", monospace; color: #b3001b; opacity: 0.6; pointer-events: none; }
{sidebarHeader} { position: relative; }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; font-weight: 700 !important; text-transform: uppercase; }
{messageRow}:hover { background: rgba(255, 230, 0, 0.22) !important; }
{textArea} { border: 1px solid #2a2418 !important; border-radius: 0 !important; box-shadow: 3px 3px 0 rgba(42, 36, 24, 0.25) !important; }
{menu}, {dialog} { border: 1px solid #2a2418 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 rgba(42, 36, 24, 0.3) !important; }
`,
  },
  {
    id: 'aftermath',
    season: 4,
    name: 'The Photocopied Principia',
    apostle: 'The Elder Malaclypse',
    motto: 'All Rites Reversed. Reprint what you like. Toner not included.',
    palette: {
      floor: '#000000', base: '#0e0e0e', chat: '#141414', raised: '#1c1c1c', float: '#111111', input: '#1e1e1e',
      hover: 'rgba(255, 255, 255, 0.05)', selected: 'rgba(255, 215, 0, 0.13)',
      text: '#e9e5da', strong: '#ffffff', muted: '#9c978b', faint: '#66625a',
      brand: '#4a4a4a', accent: '#f2efe6', accent2: '#ffd700', link: '#ffd700', border: 'rgba(233, 229, 218, 0.22)', scroll: '#e9e5da',
      selection: 'rgba(255, 255, 255, 0.3)', scheme: 'dark',
    },
    fonts: {
      display: '"Ink Free", "Segoe Print", "Comic Sans MS", cursive',
      primary: null,
      code: '"Courier New", Courier, monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: radial-gradient(ellipse 80% 60% at 100% 0%, rgba(255, 255, 255, 0.05), transparent 70%), ${halftone('#e9e5da', 0.06)}, ${grain(0.55)} !important;
  background-attachment: local, local, local !important; }
${SEE_THROUGH}
{rail} { background: #000 ${grain(0.6)} !important; box-shadow: inset -1px 0 0 rgba(233, 229, 218, 0.35) !important; }
{sidebar} { background-image: ${grain(0.45)} !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-size: 1.15em !important; transform: rotate(-1.5deg); }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; transform: rotate(1deg); background: #f2efe6; color: #000 !important; padding: 0 5px; }
{channelItem}:nth-child(odd) {channelName} { transform: rotate(-0.4deg); }
{channelItem}:nth-child(even) {channelName} { transform: rotate(0.4deg); }
{textArea} { border: 2px dashed rgba(233, 229, 218, 0.45) !important; border-radius: 0 !important; }
{menu}, {dialog} { border: 2px solid #e9e5da !important; border-radius: 0 !important; box-shadow: 5px 5px 0 #000, 6px 6px 0 #e9e5da !important; }
{messageRow}:hover { box-shadow: inset 3px 0 0 #e9e5da; }
`,
  },
  {
    id: 'tibs',
    season: null,
    name: 'Outside Time',
    apostle: 'nobody, because nothing counts today',
    motto: "St. Tib's Day. It doesn't count. Neither does anything you say.",
    palette: {
      floor: '#d9dde3', base: '#e8ebef', chat: '#f7f8fa', raised: '#ffffff', float: '#ffffff', input: '#ffffff',
      hover: 'rgba(138, 125, 255, 0.08)', selected: 'rgba(255, 138, 216, 0.2)',
      text: '#2b2f36', strong: '#000000', muted: '#585e6b', faint: '#8b93a1',
      brand: '#5a4dff', accent: '#8a7dff', accent2: '#ff8ad8', link: '#5a4dff', border: 'rgba(43, 47, 54, 0.15)', scroll: '#8a7dff',
      selection: 'rgba(138, 125, 255, 0.3)', scheme: 'light',
    },
    fonts: {
      display: '"Segoe UI Light", "Segoe UI", Helvetica, Arial, sans-serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace',
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: linear-gradient(115deg, rgba(138, 125, 255, 0.07), rgba(255, 138, 216, 0.07) 40%, rgba(111, 243, 255, 0.07) 70%, rgba(255, 215, 0, 0.06)) !important;
  background-attachment: scroll !important; }
${SEE_THROUGH}
{rail} { background: linear-gradient(180deg, #e6e0ff, #ffe0f4 50%, #dff9ff) !important; }
.bdd-ddate, .bdd-ddate-divider { text-decoration: line-through; text-decoration-color: var(--bdd-l-accent2); opacity: 0.6; }
{messageRow} { opacity: 0.9; }
`,
  },
]);

export const LOOK_IDS = Object.freeze(LOOKS.map((l) => l.id));
export const SEASON_LOOKS = Object.freeze(LOOKS.filter((l) => l.season !== null).sort((a, b) => a.season - b.season).map((l) => l.id));
export const lookById = (id) => LOOKS.find((l) => l.id === id) ?? null;

/** Gold apples rain on the server rail on Apostle and Flux holydays, whatever the Look. */
export const FEAST_CSS = `
{rail} { position: relative; }
{rail}::after { content: ""; position: absolute; inset: 0; background: ${appleSprinkle}; pointer-events: none; z-index: 5; }
/* A gilded frame round the whole window. Drawn on a fixed overlay, since Discord's panels cover #app-mount's own edges. */
#app-mount::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 1004;
  box-shadow: inset 0 0 0 2px var(--bdd-hue), inset 0 0 0 5px color-mix(in srgb, var(--bdd-hue) 25%, transparent); }
`;
