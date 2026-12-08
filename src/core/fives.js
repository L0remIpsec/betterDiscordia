/**
 * betterDiscordia — core/fives.js
 * The Law of Fives prover and quinary numerals. The Law of Fives is never wrong;
 * this module merely finds out how.
 */
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

/** 23 → "43₅". Non-integers and negatives are returned as-is (Eris has limits; we pretend). */
export function quinary(n) {
  if (!Number.isSafeInteger(n) || n < 0) return String(n);
  return `${n.toString(5)}${SUB[5]}`;
}

const digitSum = (n) => String(Math.abs(n)).replace(/\D/g, '').split('').reduce((a, d) => a + Number(d), 0);

/**
 * Prove that n relates to 5. Returns one sentence. Tries honest proofs first,
 * then increasingly Erisian ones, and never fails.
 */
export function proveFive(input) {
  const n = Number(input);
  if (!Number.isFinite(n)) return `${input} is not a number, which is exactly the kind of thing a 5 would say.`;
  if (n < 0) return `${n} is \u22121 \u00d7 ${-n}, and ${proveFive(-n).replace(/^\S+?(:| is)/, (m0, sep) => (sep === ':' ? `${-n}:` : `${-n} is`))}`;
  if (n === 5) return '5 is 5. The Law of Fives rests.';
  if (n === 0) return '0 is 5 × 0. Even nothing obeys.';
  if (Number.isInteger(n) && n % 5 === 0) return `${n} is 5 × ${n / 5}.`;
  if (n === 23) return '23 is 2 + 3, which is 5.';
  if (Number.isInteger(n)) {
    const s = digitSum(n);
    if (s === 5) return `${n}: its digits add up to 5.`;
    if (s % 5 === 0) return `${n}: its digits add up to ${s}, which is 5 × ${s / 5}.`;
    const q = Math.abs(n).toString(5);
    if (q.endsWith('0')) return `${n} is ${q} in base 5, which ends in 0. Obviously.`;
    if (String(Math.abs(n)).includes('5')) return `${n} has a 5 in it. You looked right past it.`;
    if (String(Math.abs(n)).includes('23')) return `${n} contains 23, and 2 + 3 is 5.`;
    const diff = 5 - (Math.abs(n) % 5);
    const near = Math.abs(n) + diff;
    if (diff <= 2) return `${n} is ${diff} short of ${near}, and ${near} is 5 × ${near / 5}.`;
    return `${n} is 5 plus the ${Math.abs(n) - 5 === 2 ? 'two of you reading this' : `${Math.abs(n) - 5} fnords you can't see`}.`;
  }
  const whole = Math.round(n * 5) / 5;
  if (Math.abs(whole - n) < 1e-9) return `${n} is ${Math.round(n * 5)} fifths.`;
  return `${n} rounds to ${Math.round(n)}, and ${proveFive(Math.round(n)).replace(/^\S+/, 'that')}`;
}
