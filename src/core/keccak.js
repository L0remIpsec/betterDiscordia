/**
 * betterDiscordia — core/keccak.js
 * Keccak-p[1600, n]: the permutation inside SHA-3, with the number of rounds left open (FIPS 202, 3.3).
 * A 5 × 5 state of 64-bit lanes, and five steps to a round: θ ρ π χ ι. SHA-3 runs 24 rounds.
 * Chaos Speak runs 23 (the last 23, which is how the standard defines fewer rounds).
 *
 * The round constants and the rotation offsets are computed the way the standard defines them,
 * not typed in, and the tests hold the 24-round version to SHA3-256 itself.
 */
const MASK = (1n << 64n) - 1n;
const rol = (lane, by) => (by === 0n ? lane : ((lane << by) | (lane >> (64n - by))) & MASK);

/** ι's round constants, from the standard's eight-bit shift register. */
const ROUND_CONSTANTS = (() => {
  const out = [];
  let register = 1;
  for (let round = 0; round < 24; round++) {
    let constant = 0n;
    for (let j = 0; j < 7; j++) {
      const bit = register & 1;
      register = register & 0x80 ? ((register << 1) ^ 0x71) & 0xff : (register << 1) & 0xff;
      if (bit) constant ^= 1n << BigInt((1 << j) - 1);
    }
    out.push(constant);
  }
  return out;
})();

/**
 * Permute a 200-byte state in place.
 * @param {Uint8Array} state 200 bytes: 25 lanes of 8 bytes, little-endian, lane (x, y) at x + 5y
 * @param {number} rounds 1 to 24; fewer than 24 means the last ones
 */
export function keccakP(state, rounds = 24) {
  const A = new Array(25);
  for (let i = 0; i < 25; i++) {
    let lane = 0n;
    for (let b = 7; b >= 0; b--) lane = (lane << 8n) | BigInt(state[i * 8 + b]);
    A[i] = lane;
  }
  for (let round = 24 - rounds; round < 24; round++) {
    // θ: every column is mixed into its two neighbours
    const C = [0, 1, 2, 3, 4].map((x) => A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20]);
    for (let x = 0; x < 5; x++) {
      const D = C[(x + 4) % 5] ^ rol(C[(x + 1) % 5], 1n);
      for (let y = 0; y < 25; y += 5) A[x + y] ^= D;
    }
    // ρ and π: every lane is rotated by its own amount and moved somewhere else
    let px = 1;
    let py = 0;
    let carried = A[1];
    for (let t = 0; t < 24; t++) {
      const by = BigInt(((t + 1) * (t + 2) / 2) % 64);
      const ny = (2 * px + 3 * py) % 5;
      px = py;
      py = ny;
      const next = A[px + 5 * py];
      A[px + 5 * py] = rol(carried, by);
      carried = next;
    }
    // χ: the only step that isn't linear; each bit changes depending on two neighbours in its row
    for (let row = 0; row < 25; row += 5) {
      const T = A.slice(row, row + 5);
      for (let x = 0; x < 5; x++) A[row + x] = T[x] ^ (~T[(x + 1) % 5] & MASK & T[(x + 2) % 5]);
    }
    // ι: the round's constant goes onto one lane
    A[0] ^= ROUND_CONSTANTS[round];
  }
  for (let i = 0; i < 25; i++) {
    let lane = A[i];
    for (let b = 0; b < 8; b++) { state[i * 8 + b] = Number(lane & 0xffn); lane >>= 8n; }
  }
  return state;
}

/**
 * A plain sponge over keccakP: absorb, pad, squeeze. With rounds 24, rate 136 and suffix 0x06
 * this is SHA3-256, which is what the tests check it against.
 */
export function sponge(input, { rounds = 24, rate = 136, suffix = 0x06, length = 32 } = {}) {
  const S = new Uint8Array(200);
  let at = 0;
  for (; input.length - at >= rate; at += rate) {
    for (let j = 0; j < rate; j++) S[j] ^= input[at + j];
    keccakP(S, rounds);
  }
  const rest = input.length - at;
  for (let j = 0; j < rest; j++) S[j] ^= input[at + j];
  S[rest] ^= suffix;
  S[rate - 1] ^= 0x80;
  keccakP(S, rounds);
  const out = new Uint8Array(length);
  for (let done = 0; done < length;) {
    const take = Math.min(rate, length - done);
    out.set(S.subarray(0, take), done);
    done += take;
    if (done < length) keccakP(S, rounds);
  }
  return out;
}
