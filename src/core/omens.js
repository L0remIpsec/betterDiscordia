/**
 * betterDiscordia — core/omens.js
 * Small pure detectors: 23 Enigma, snowflake numerology, Greyface phrases, hot dog buns, typing heresy.
 */
export function wordCount(text = '') {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

/** Which 23 omens does a message carry? Uses the message's own time, not the time we saw it. */
export function enigmaReasons({ content = '', id = '', timestamp } = {}) {
  const reasons = [];
  if (wordCount(content) === 23) reasons.push('WORDS_23');
  if (timestamp != null) {
    const t = new Date(timestamp);
    if (t.getHours() === 23 && t.getMinutes() === 23) reasons.push('TIME_23_23');
  }
  if (String(id).endsWith('23')) reasons.push('SNOWFLAKE_23');
  return reasons;
}

/** Snowflake numerology marks for a message ID. */
export function snowflakeMarks(id = '') {
  const s = String(id);
  if (!/^\d+$/.test(s)) return [];
  const marks = [];
  const sum = s.split('').reduce((a, d) => a + Number(d), 0);
  if (sum % 5 === 0) marks.push({ mark: 'PENTAGON', why: `Digits sum to ${sum}, a multiple of 5.` });
  if (s.includes('23')) marks.push({ mark: 'APPLE', why: 'Contains 23.' });
  return marks;
}

export const GREYFACE_PHRASES = Object.freeze([
  'per my last email', 'circle back', 'synergy', 'synergize', 'action item', 'touch base', 'low-hanging fruit',
  'moving forward', 'going forward', 'per our policy', 'as per policy', 'deliverables', 'leverage our', 'bandwidth',
  'take this offline', 'quick sync', 'best practices', 'paradigm shift', 'win-win', 'value-add',
  'deep dive', 'move the needle', 'stakeholder alignment', 'please advise', 'kind reminder',
]);

/** Greyface phrases found in text (lowercased matches). */
export function greyfaceHits(text = '') {
  const t = String(text).toLowerCase();
  return GREYFACE_PHRASES.filter((p) => t.includes(p));
}

export function mentionsHotDogBun(text = '') {
  return /hot\s*-?\s*dog\s*-?\s*buns?\b/i.test(String(text));
}

export const TYPING_HERESIES = Object.freeze([
  'is consulting their pineal gland…', 'is filing an ODD…', 'is committing an act of Discord…',
  'is weighing five tons of flax…', 'is not under the authority of the authorities…',
]);
export const TYPING_HERESIES_PLURAL = Object.freeze([
  'are consulting their pineal glands…', 'are filing ODDs in triplicate…', 'are committing acts of Discord…',
  'are arguing about the apple…', 'are forming a cabal…',
]);

/** Pick a heresy for "is typing…" / "are typing…" text; stable within a 5-second window. */
export function typingHeresy(original, now = Date.now()) {
  const plural = /\bare typing/i.test(original);
  const list = plural ? TYPING_HERESIES_PLURAL : TYPING_HERESIES;
  const i = Math.floor(now / 5000) % list.length;
  return original.replace(/\b(is|are) typing(\.\.\.|…)?/i, list[i]);
}
