/**
 * betterDiscordia — ui/theme.js
 * Turns a Look (data/looks.js) into one stylesheet.
 *
 * Colours: Discord paints almost everything from its own CSS custom properties, so a Look mostly
 * re-points those. The list covers the classic names (--background-primary…) and the 2024-25
 * visual-refresh names (--background-base-lower, --bg-surface-raised…). Names this Discord build
 * doesn't use simply do nothing. They are declared !important on every element Discord declares
 * them on (.theme-dark, .theme-light, .visual-refresh…), so nested theme blocks get them too.
 *
 * Ornaments: CSS written against {tokens}, expanded here into real selectors from THEME_SEL.
 */
import { THEME_SEL } from '../bd/selectors.js';
import { FEAST_CSS } from '../data/looks.js';

const VAR_HOSTS = ':root, html, body, .theme-dark, .theme-light, .theme-darker, .theme-midnight, .visual-refresh';

/** Discord variable → palette key. */
export const VAR_MAP = Object.freeze({
  // classic
  '--background-primary': 'chat',
  '--background-secondary': 'base',
  '--background-secondary-alt': 'raised',
  '--background-tertiary': 'floor',
  '--background-accent': 'faint',
  '--background-floating': 'float',
  '--background-nested-floating': 'raised',
  '--background-modifier-hover': 'hover',
  '--background-modifier-active': 'selected',
  '--background-modifier-selected': 'selected',
  '--background-modifier-accent': 'border',
  '--background-message-hover': 'hover',
  '--channeltextarea-background': 'input',
  '--modal-background': 'raised',
  '--modal-footer-background': 'base',
  '--home-background': 'chat',
  '--deprecated-card-bg': 'raised',
  '--input-background': 'input',
  '--activity-card-background': 'raised',
  '--text-normal': 'text',
  '--text-muted': 'muted',
  '--text-link': 'link',
  '--header-primary': 'strong',
  '--header-secondary': 'muted',
  '--channels-default': 'muted',
  '--channel-icon': 'faint',
  '--interactive-normal': 'muted',
  '--interactive-hover': 'text',
  '--interactive-active': 'strong',
  '--interactive-muted': 'faint',
  // Discord puts white text on its brand colour (buttons, selected server), so brand is its own, darker key.
  '--brand-experiment': 'brand',
  '--brand-500': 'brand',
  '--brand-560': 'brand',
  '--brand-experiment-560': 'brand',
  '--button-filled-brand-background': 'brand',
  '--scrollbar-thin-thumb': 'scroll',
  '--scrollbar-auto-thumb': 'scroll',
  '--scrollbar-auto-track': 'floor',
  // visual refresh
  '--app-frame-background': 'floor',
  '--background-base-lowest': 'floor',
  '--background-base-lower': 'base',
  '--background-base-low': 'chat',
  '--background-surface-high': 'raised',
  '--background-surface-higher': 'float',
  '--background-surface-highest': 'raised',
  '--chat-background-default': 'chat',
  '--bg-base-primary': 'chat',
  '--bg-base-secondary': 'base',
  '--bg-base-tertiary': 'floor',
  '--bg-surface-raised': 'raised',
  '--bg-surface-overlay': 'float',
  '--bg-mod-faint': 'hover',
  '--bg-mod-subtle': 'hover',
  '--bg-mod-strong': 'selected',
  '--input-background-default': 'input',
  '--text-default': 'text',
  '--text-strong': 'strong',
  '--text-subtle': 'muted',
  '--text-primary': 'text',
  '--text-secondary': 'muted',
  '--text-tertiary': 'faint',
  '--text-brand': 'accent',
  '--interactive-text-default': 'muted',
  '--interactive-text-hover': 'text',
  '--interactive-text-active': 'strong',
  '--interactive-icon-default': 'muted',
  '--interactive-icon-hover': 'text',
  '--interactive-icon-active': 'strong',
  '--icon-default': 'muted',
  '--icon-strong': 'strong',
  '--icon-subtle': 'faint',
  '--icon-muted': 'faint',
  '--border-subtle': 'border',
  '--border-normal': 'border',
  '--border-strong': 'border',
  '--border-faint': 'border',
  '--control-brand-foreground': 'accent',
});

/** Discord's font variables → Look font key. */
const FONT_MAP = Object.freeze({ '--font-primary': 'primary', '--font-display': 'display', '--font-headline': 'display', '--font-code': 'code' });

/** Split a selector list on top-level commas (ignores commas inside parentheses). */
export function splitSelectors(list) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of list) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * Replace {tokens} in one selector with every combination of their selector lists.
 * '{a} x' with a = 'p, q' → ['p x', 'q x'].
 */
export function expandSelector(selector, tokens = THEME_SEL) {
  const m = /[{\u27e6](\w+)[}\u27e7]/.exec(selector);
  if (!m) return [selector];
  const alts = tokens[m[1]];
  if (alts == null) throw new RangeError(`Unknown theme token {${m[1]}}. Add it to THEME_SEL.`);
  return splitSelectors(alts).flatMap((alt) => expandSelector(selector.slice(0, m.index) + alt + selector.slice(m.index + m[0].length), tokens));
}

/** Expand every rule of a token stylesheet. Bodies are left untouched (data: URIs have no raw braces). */
export function expandCss(css, tokens = THEME_SEL) {
  // Tokens look like {chat}; park them as ⟦chat⟧ so the rule parser only sees real braces.
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{(\w+)\}/g, '\u27e6$1\u27e7');
  const rules = [];
  for (const [, sel, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = splitSelectors(sel).flatMap((s) => expandSelector(s, tokens));
    rules.push(`${selectors.join(',\n')} {${body}}`);
  }
  return rules.join('\n');
}

/** Themed display fonts are wider than Discord's: keep header names on one line. */
const TIDY = '{sidebarHeader} h2, {chatTitle} h1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }';

/** The variables block for one palette (and fonts). */
export function varsCss(look, { fonts = true } = {}) {
  const p = look.palette;
  const lines = Object.entries(VAR_MAP).map(([v, k]) => `  ${v}: ${p[k]} !important;`);
  for (const [k, v] of Object.entries(p)) if (k !== 'scheme') lines.push(`  --bdd-l-${k}: ${v};`);
  if (fonts) {
    for (const [v, k] of Object.entries(FONT_MAP)) if (look.fonts[k]) lines.push(`  ${v}: ${look.fonts[k]} !important;`);
  }
  lines.push(`  --bdd-l-display: ${look.fonts.display};`);
  return `${VAR_HOSTS} {\n${lines.join('\n')}\n}
html { color-scheme: ${p.scheme}; }
::selection { background: ${p.selection}; }
[contenteditable="true"], input, textarea { caret-color: ${p.accent}; }`;
}

/**
 * The whole stylesheet for a Look.
 * @param {object} look from data/looks.js
 * @param {{ ornaments?: boolean, fonts?: boolean, feast?: boolean, tokens?: object }} opts
 */
export function themeCss(look, { ornaments = true, fonts = true, feast = false, tokens = THEME_SEL } = {}) {
  const parts = [`/* betterDiscordia Look: ${look.name} (${look.apostle}) */`, varsCss(look, { fonts })];
  if (ornaments) parts.push(expandCss(`${look.ornaments}\n${TIDY}`, tokens));
  if (feast) parts.push(expandCss(FEAST_CSS, tokens));
  return parts.join('\n');
}
