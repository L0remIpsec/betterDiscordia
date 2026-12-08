/**
 * betterDiscordia — core/lexicon.js
 * Translate one interface label into the Erisian tongue. Pure: no DOM.
 */
import { EXACT, PATTERNS } from '../data/lexicon.js';

const EXACT_MAP = new Map(Object.entries(EXACT));

/** Every word the tongue can produce, so a label already in Erisian is left alone. */
export const OUTPUTS = new Set(EXACT_MAP.values());

/** Labels longer than this are prose, not buttons, and are skipped without a lookup. */
export const MAX_LABEL = 80;

/**
 * @param {string} value a text node's value or an attribute
 * @returns {string|null} the Erisian label, keeping the original's surrounding whitespace, or null
 */
export function translate(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LABEL) return null;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
  const core = m[2];
  if (!core || OUTPUTS.has(core)) return null;
  let out = EXACT_MAP.get(core) ?? null;
  if (out == null) {
    for (const [re, rep] of PATTERNS) {
      if (re.test(core)) {
        out = core.replace(re, rep);
        break;
      }
    }
  }
  return out == null || out === core ? null : m[1] + out + m[3];
}
