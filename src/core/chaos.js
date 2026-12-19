/**
 * betterDiscordia — core/chaos.js
 * Chaos Speak: a message goes out as gibberish that another copy of the plugin can read.
 *
 * Three layers, each more than the job needs:
 *   1. The cipher. A duplex sponge on Keccak-p[1600, 23]: a 5 × 5 state, five steps to a round,
 *      23 rounds. Every message carries a random nonce and a tag (the stamp), and its ODD# header
 *      is covered by the stamp too.
 *   2. Groups. The bytes become numbers of 23 bits, each multiplied by 23 (mod 25⁵, for no reason
 *      except that every word then gets used) and written as five letters of a 25-letter alphabet.
 *   3. Tongues. Each group becomes one sentence, subject · verb · adjective · object
 *      (125 × 25 × 25 × 125 = 25⁵, so every group is exactly one sentence), or, when that is
 *      too long to send, three words of plain salad, or is left as its five letters.
 *
 * With the standard key this hides nothing from anyone who has the plugin: the key is the word
 * on the apple, and it is in every copy. A private seed makes it a secret between the people who
 * share it, as far as an unaudited cipher of the author's own choosing can be trusted with one.
 *
 * The format is frozen. Nothing here may depend on the date, the time zone or a setting, or two
 * copies would disagree. A changed format is a new version number, and this one keeps decoding.
 */
import { keccakP } from './keccak.js';
import { SUBJECTS, VERBS, ADJECTIVES, OBJECTS, SALAD } from '../data/tongues.js';

export const ROUNDS = 23;
export const NONCE_BYTES = 10;
export const TAG_BYTES = 10;
export const VERSION = 1;
/** Longest text taken, in UTF-8 bytes. Far more than any message Discord will carry. */
export const MAX_TEXT_BYTES = 5 * 5 * 5 * 23;

const RATE = 136;
const BLOCK = RATE - 1;
const DOMAIN = 'betterDiscordia Chaos Speak v1';
const utf8 = (text) => new TextEncoder().encode(text);

/** The standard key, the same in every copy: the word written on the golden apple. */
export const STANDARD_KEY = Uint8Array.of(75, 65, 76, 76, 73, 83, 84, 73); // KALLISTI

// ---------------------------------------------------------------------------
// 1. The cipher
// ---------------------------------------------------------------------------
/** Byte strings one after another, each behind its length (two bytes, high byte first). */
function framed(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + 2 + p.length, 0));
  let at = 0;
  for (const p of parts) {
    if (p.length > 0xffff) throw new RangeError('too long to frame');
    out[at++] = p.length >> 8;
    out[at++] = p.length & 0xff;
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** A fresh state that has taken in the key, the nonce and whatever else the stamp must cover. */
function begin(key, nonce, covered) {
  const S = new Uint8Array(200);
  const input = framed(utf8(DOMAIN), key, nonce, covered);
  let at = 0;
  for (; input.length - at >= RATE; at += RATE) {
    for (let j = 0; j < RATE; j++) S[j] ^= input[at + j];
    keccakP(S, ROUNDS);
  }
  const rest = input.length - at;
  for (let j = 0; j < rest; j++) S[j] ^= input[at + j];
  S[rest] ^= 0x23;
  S[RATE - 1] ^= 0x80;
  keccakP(S, ROUNDS);
  return S;
}

/**
 * The duplex: each block is XORed with the state, the ciphertext takes the block's place in the
 * state, and the state is permuted. The last block is marked differently from the ones before it.
 */
function duplex(S, data, unsealing) {
  const out = new Uint8Array(data.length);
  const blocks = Math.max(1, Math.ceil(data.length / BLOCK));
  for (let i = 0; i < blocks; i++) {
    const start = i * BLOCK;
    const size = Math.min(BLOCK, data.length - start);
    for (let j = 0; j < size; j++) {
      const mixed = data[start + j] ^ S[j];
      out[start + j] = mixed;
      S[j] = unsealing ? data[start + j] : mixed;
    }
    S[size] ^= i === blocks - 1 ? 0x17 : 0x05;
    S[RATE - 1] ^= 0x80;
    keccakP(S, ROUNDS);
  }
  return out;
}

/** What the stamp covers besides the text: the flags and the header line. */
const coveredBy = (flags, header) => { const h = utf8(header); const out = new Uint8Array(1 + h.length); out[0] = flags; out.set(h, 1); return out; };

/**
 * @param {{ key: Uint8Array, nonce: Uint8Array, header: string, text: Uint8Array, sealed?: boolean }} o
 *        sealed: written under a private seed (the standard key otherwise)
 * @returns {Uint8Array} flags (1) · nonce (10) · ciphertext · stamp (10)
 */
export function seal({ key, nonce, header, text, sealed = false }) {
  if (nonce.length !== NONCE_BYTES) throw new RangeError(`the nonce is ${NONCE_BYTES} bytes`);
  const flags = (VERSION << 4) | (sealed ? 1 : 0);
  const S = begin(key, nonce, coveredBy(flags, header));
  const body = duplex(S, text, false);
  const out = new Uint8Array(1 + NONCE_BYTES + body.length + TAG_BYTES);
  out[0] = flags;
  out.set(nonce, 1);
  out.set(body, 1 + NONCE_BYTES);
  out.set(S.subarray(0, TAG_BYTES), 1 + NONCE_BYTES + body.length);
  return out;
}

/**
 * @param {{ payload: Uint8Array, header: string, keyFor: (sealed: boolean) => (Uint8Array|null) }} o
 * @returns {{ ok: true, text: Uint8Array, sealed: boolean } | { ok: false, reason: 'garbled'|'version'|'no_seed'|'stamp', sealed?: boolean }}
 */
export function unseal({ payload, header, keyFor }) {
  if (payload.length < 1 + NONCE_BYTES + TAG_BYTES) return { ok: false, reason: 'garbled' };
  const flags = payload[0];
  if (flags >> 4 !== VERSION || (flags & 0x0e) !== 0) return { ok: false, reason: 'version' };
  const sealed = (flags & 1) === 1;
  const key = keyFor(sealed);
  if (!key) return { ok: false, reason: 'no_seed', sealed };
  const nonce = payload.subarray(1, 1 + NONCE_BYTES);
  const body = payload.subarray(1 + NONCE_BYTES, payload.length - TAG_BYTES);
  const stamp = payload.subarray(payload.length - TAG_BYTES);
  const S = begin(key, nonce, coveredBy(flags, header));
  const text = duplex(S, body, true);
  let differs = 0;
  for (let j = 0; j < TAG_BYTES; j++) differs |= S[j] ^ stamp[j];
  if (differs !== 0) return { ok: false, reason: 'stamp', sealed };
  return { ok: true, text, sealed };
}

// ---------------------------------------------------------------------------
// 2. Groups: 23 bits at a time, times 23
// ---------------------------------------------------------------------------
export const GROUP_BITS = 23;
export const GROUP_VALUES = 25 ** 5; // 9,765,625, just over 2²³
const TWIST = 23;
/** What undoes multiplying by 23, mod 25⁵. */
const UNTWIST = (() => { for (let k = 1; ; k++) if ((k * GROUP_VALUES + 1) % TWIST === 0) return (k * GROUP_VALUES + 1) / TWIST; })();

/** Bytes → groups. A single 1 bit ends the data, and zeros fill the last group. */
export function toGroups(bytes) {
  const groups = [];
  let held = 0;
  let bits = 0;
  const push = (value, width) => {
    held = held * 2 ** width + value;
    bits += width;
    while (bits >= GROUP_BITS) {
      const spare = 2 ** (bits - GROUP_BITS);
      const group = Math.floor(held / spare);
      groups.push((group * TWIST) % GROUP_VALUES);
      held -= group * spare;
      bits -= GROUP_BITS;
    }
  };
  for (const b of bytes) push(b, 8);
  push(1, 1);
  if (bits) push(0, GROUP_BITS - bits);
  return groups;
}

/** Groups → bytes, or null if they are not something toGroups wrote. */
export function fromGroups(groups) {
  if (!groups.length) return null;
  const all = new Uint8Array(groups.length * GROUP_BITS);
  for (let g = 0; g < groups.length; g++) {
    const numeral = groups[g];
    if (!Number.isInteger(numeral) || numeral < 0 || numeral >= GROUP_VALUES) return null;
    const value = (numeral * UNTWIST) % GROUP_VALUES;
    if (value >= 2 ** GROUP_BITS) return null;
    for (let b = 0; b < GROUP_BITS; b++) all[g * GROUP_BITS + b] = Math.floor(value / 2 ** (GROUP_BITS - 1 - b)) % 2;
  }
  let end = all.length - 1;
  while (end >= 0 && all[end] === 0) end--;
  // The closing 1 is in the last group, and what comes before it is whole bytes.
  if (end < all.length - GROUP_BITS || end % 8 !== 0) return null;
  const bytes = new Uint8Array(end / 8);
  for (let i = 0; i < bytes.length; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = byte * 2 + all[i * 8 + b];
    bytes[i] = byte;
  }
  return bytes;
}

// ---------------------------------------------------------------------------
// 3. Tongues: three ways to write the same groups
// ---------------------------------------------------------------------------
/** The 25 letters of a Polybius square: the alphabet without J. */
export const LETTERS = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';

const writeFives = (groups) => groups.map((numeral) => {
  let word = '';
  for (let left = numeral, i = 0; i < 5; i++, left = Math.floor(left / 25)) word = LETTERS[left % 25] + word;
  return word;
}).join(' ');

function readFives(body) {
  const groups = [];
  for (const word of body.split(/\s+/)) {
    if (word.length !== 5) return null;
    let numeral = 0;
    for (const letter of word) {
      const digit = LETTERS.indexOf(letter);
      if (digit === -1) return null;
      numeral = numeral * 25 + digit;
    }
    groups.push(numeral);
  }
  return groups;
}

const low = (words) => words.toLowerCase();
/** "subject verb" → its number, and "adjective object" → its number: 3,125 of each. */
const LEFT = new Map(SUBJECTS.flatMap((s, i) => VERBS.map((v, j) => [low(`${s} ${v}`), i * VERBS.length + j])));
const RIGHT = new Map(ADJECTIVES.flatMap((a, i) => OBJECTS.map((o, j) => [low(`${a} ${o}`), i * OBJECTS.length + j])));
const HALF = VERBS.length * SUBJECTS.length; // 3,125; and 3,125 × 3,125 = 25⁵

const writeSentences = (groups) => groups.map((numeral) => {
  const left = Math.floor(numeral / HALF);
  const right = numeral % HALF;
  const subject = SUBJECTS[Math.floor(left / VERBS.length)];
  return `${subject[0].toUpperCase()}${subject.slice(1)} ${VERBS[left % VERBS.length]} the ${ADJECTIVES[Math.floor(right / OBJECTS.length)]} ${OBJECTS[right % OBJECTS.length]}.`;
}).join(' ');

function readSentences(body) {
  const groups = [];
  for (const raw of body.split('.')) {
    const sentence = low(raw).replace(/\s+/g, ' ').trim();
    if (!sentence) continue;
    // Split on the " the " that has a known half on each side. Subjects may say "the"; adjectives and objects never do.
    let numeral = null;
    for (let at = sentence.indexOf(' the '); at !== -1 && numeral === null; at = sentence.indexOf(' the ', at + 1)) {
      const left = LEFT.get(sentence.slice(0, at));
      const right = RIGHT.get(sentence.slice(at + 5));
      if (left !== undefined && right !== undefined) numeral = left * HALF + right;
    }
    if (numeral === null) return null;
    groups.push(numeral);
  }
  return groups;
}

const SALAD_AT = new Map(SALAD.map((word, i) => [word, i]));

/** Ten base-5 digits to a group, three digits to a word; zeros fill the last word. */
function writeSalad(groups) {
  const digits = [];
  for (const numeral of groups) for (let i = 9; i >= 0; i--) digits.push(Math.floor(numeral / 5 ** i) % 5);
  while (digits.length % 3) digits.push(0);
  const words = [];
  for (let i = 0; i < digits.length; i += 3) words.push(SALAD[digits[i] * 25 + digits[i + 1] * 5 + digits[i + 2]]);
  return words.join(' ');
}

function readSalad(body) {
  const digits = [];
  for (const word of low(body).split(/\s+/)) {
    const n = SALAD_AT.get(word);
    if (n === undefined) return null;
    digits.push(Math.floor(n / 25), Math.floor(n / 5) % 5, n % 5);
  }
  const count = Math.floor(digits.length / 10);
  // Only the zeros that filled the last word may be left over.
  if (digits.length - count * 10 > 2 || digits.slice(count * 10).some((d) => d !== 0)) return null;
  const groups = [];
  for (let g = 0; g < count; g++) {
    let numeral = 0;
    for (let i = 0; i < 10; i++) numeral = numeral * 5 + digits[g * 10 + i];
    groups.push(numeral);
  }
  return groups;
}

/** The three tongues, from the most words to the fewest. */
export const FORMS = Object.freeze(['sentences', 'salad', 'fives']);
const WRITE = { sentences: writeSentences, salad: writeSalad, fives: writeFives };
const READ = { sentences: readSentences, salad: readSalad, fives: readFives };

export const writeGroups = (form, groups) => WRITE[form](groups);
export const readGroups = (form, body) => READ[form](body.trim());

// ---------------------------------------------------------------------------
// The message as it is sent
// ---------------------------------------------------------------------------
/** Ends the header line. Every Chaos Speak document is filed with one. */
export const MARK = 'fnord';
// "-# ODD# … fnord", then the body. Read from Discord's own copy of the message there is a line
// break after the mark; read off the screen there may be nothing between the two at all.
const WHOLE = /^\s*(?:-#\s*)?(ODD#[ \t]+\S[^\n]*?)\s+fnord\s*([\s\S]*)$/;

/** The header and the body of a Chaos Speak message, or null. */
export function parts(content) {
  const m = WHOLE.exec(String(content ?? ''));
  if (!m) return null;
  const body = m[2].trim();
  if (!body) return null;
  const form = /^[A-IK-Z]{5}(?:\s+[A-IK-Z]{5})*$/.test(body) ? 'fives' : body.includes('.') ? 'sentences' : 'salad';
  return { header: m[1].replace(/\s+/g, ' ').trim(), body, form };
}

/** Cheap: is this worth trying to decode? */
export const looksChaotic = (content) => typeof content === 'string' && content.length < 9000 && content.includes('ODD#') && parts(content) !== null;

/**
 * Text → a message to send.
 * @param {{ text: string, key: Uint8Array, sealed?: boolean, nonce: Uint8Array, odd: string,
 *           form?: 'auto'|'sentences'|'salad'|'fives', limit?: number }} o
 *        odd: the ODD# for the header. limit: the longest message Discord will take.
 * @returns {{ ok: true, content: string, form: string } | { ok: false, reason: 'empty'|'too_long', shortest?: number, limit?: number }}
 */
export function encode({ text, key, sealed = false, nonce, odd, form = 'auto', limit = 2000 }) {
  const bytes = utf8(String(text));
  if (!bytes.length) return { ok: false, reason: 'empty' };
  if (bytes.length > MAX_TEXT_BYTES) return { ok: false, reason: 'too_long', limit };
  const header = String(odd).replace(/\s+/g, ' ').trim();
  const groups = toGroups(seal({ key, nonce, header, text: bytes, sealed }));
  let shortest = Infinity;
  for (const f of form === 'auto' ? FORMS : [form]) {
    const content = `-# ${header} ${MARK}\n${WRITE[f](groups)}`;
    if (content.length <= limit) return { ok: true, content, form: f };
    shortest = Math.min(shortest, content.length);
  }
  return { ok: false, reason: 'too_long', shortest, limit };
}

/**
 * A message → its text.
 * @param {string} content
 * @param {(sealed: boolean) => (Uint8Array|null)} keyFor the key for a standard message, or for one under a private seed (null: no seed here)
 * @returns {{ ok: true, text: string, form: string, sealed: boolean, header: string }
 *         | { ok: false, reason: 'not_chaos'|'garbled'|'version'|'no_seed'|'stamp', sealed?: boolean }}
 */
export function decode(content, keyFor) {
  const p = parts(content);
  if (!p) return { ok: false, reason: 'not_chaos' };
  const groups = READ[p.form](p.body);
  const payload = groups && fromGroups(groups);
  if (!payload) return { ok: false, reason: 'garbled' };
  const r = unseal({ payload, header: p.header, keyFor });
  if (!r.ok) return r;
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(r.text), form: p.form, sealed: r.sealed, header: p.header };
  } catch { return { ok: false, reason: 'garbled' }; }
}
