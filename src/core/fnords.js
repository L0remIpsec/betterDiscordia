/**
 * betterDiscordia — core/fnords.js
 * Where the fnords go. Deterministic per message ID, so re-renders don't move them.
 */
import { seeded } from './apple.js';

/**
 * @param {string} messageId seed
 * @param {number} words words in the message
 * @param {number} seams number of safe insertion points (>= 1)
 * @param {number} rate fnords per word (0-0.25)
 * @returns {number[]} seam index for each fnord, sorted
 */
export function planFnords(messageId, words, seams, rate = 0.05) {
  if (!seams || words <= 0 || rate <= 0) return [];
  const rnd = seeded(`fnord:${messageId}`);
  const expected = words * Math.min(rate, 0.25);
  // Whole part always, fractional part by chance: a 10-word message at 0.05 has a 50% chance of one fnord.
  const n = Math.floor(expected) + (rnd() < expected % 1 ? 1 : 0);
  const out = [];
  for (let i = 0; i < Math.min(n, 23); i++) out.push(Math.floor(rnd() * seams) % seams);
  return out.sort((a, b) => a - b);
}
