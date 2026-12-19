/**
 * Chaos Speak: the permutation, the cipher, the three tongues and the format they are frozen in.
 * The vectors in FROZEN were written by 0.8.0. If one of them changes, messages already sent
 * stop decoding: that is a new format, and it needs a new version number, not a new vector.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { keccakP, sponge } from '../src/core/keccak.js';
import {
  encode, decode, seal, unseal, toGroups, fromGroups, writeGroups, readGroups, parts, looksChaotic,
  FORMS, STANDARD_KEY, GROUP_VALUES, GROUP_BITS, LETTERS, ROUNDS, NONCE_BYTES, TAG_BYTES, MAX_TEXT_BYTES,
} from '../src/core/chaos.js';
import { SUBJECTS, VERBS, ADJECTIVES, OBJECTS, SALAD } from '../src/data/tongues.js';

const FROZEN = Object.freeze({
  abc23: "f841106c601ce9be9bc38525e90d4178d47f21dd8eb9f238fc55ffaa4ca94506",
  sentences: "-# ODD# III(c)/5,v;60Aft3192 fnord\nThe House of the Rising Podge stamps the chaotic nonsense. Emperor Norton rubberstamps the pentagonal principle. The Elder Malaclypse outranks the primordial catma. The Sacred Chao mislabels the forbidden lens. Eris ordains the genuine hodge. The Pentagon snubs the forbidden number. A Chaplin enlightens the eristic hand. The Sacred Chao notarizes the authorized deacon. Setting Orange contradicts the chaotic confusion. The Pebbles of Starbuck excommunicates the golden disorganization. Aphrodite snubs the genuine password. The Paratheo-Anametamystikhood countersigns the invisible disorganization. The Five Apostles mislabels the genuine hand. Emperor Norton blesses the redundant mustard. The Five Apostles defenestrates the aneristic paradox. The House of the Rising Hodge photocopies the holy mustard. Nobody in particular defenestrates the bureaucratic mirror. An Episkopos defenestrates the erisian secret. The Turkey Curse perplexes the invisible memo. Discord enlightens the primordial schism.",
  salad: "-# ODD# III(c)/5,v;60Aft3192 fnord\nflux sacred nonsense five mungday hand orange prickle syadasti cabal pope confusion syaday secret omar omen norton troy thud feast void afflux footnote paradox hodge gibber syadasti cart gulik koan riddle discord orange order feast void chaos mung grid aneristic eye confusion footnote paradox ewige mungday sacred curse koan pungenday afflux tib riddle ewige hera koan thud discord gibber athena enigma void door schism heresy heresy secret",
  fives: "-# ODD# III(c)/5,v;60Aft3192 fnord\nFWYOR CXTGH BKSGS CENYD ADHLD TZCYV NWFPN CAHUS IYDND OFVHA XUCPE FNESA RENPN CZZOK RALRI GBMOK ZVNDC VVOZD PCPQN HMHGQ",
  sealed: "-# ODD# III(c)/5,v;60Aft3192 fnord\nHVELF CXTGH BKSGS CENZB MUIAO ISERG UDSVR CPMUA SALUP VMAPO",
});
const utf8 = (s) => new TextEncoder().encode(s);
const hex = (b) => Buffer.from(b).toString('hex');
const ODD = 'ODD# III(c)/5,v;60Aft3192';
const NONCE = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const TEXT = 'Hail Eris! All hail Discordia. \u{1F34E}';
const standard = (sealed) => (sealed ? null : STANDARD_KEY);

test('the permutation is Keccak: at 24 rounds it is SHA-3 itself', () => {
  for (const n of [0, 1, 5, 23, 135, 136, 137, 271, 272, 273, 1000, 2323]) {
    const m = randomBytes(n);
    assert.equal(hex(sponge(m)), createHash('sha3-256').update(m).digest('hex'), `SHA3-256 of ${n} bytes`);
    assert.equal(hex(sponge(m, { rate: 72, length: 64 })), createHash('sha3-512').update(m).digest('hex'), `SHA3-512 of ${n} bytes`);
    assert.equal(hex(sponge(m, { suffix: 0x1f, length: 323 })), createHash('shake256', { outputLength: 323 }).update(m).digest('hex'), `SHAKE256 of ${n} bytes`);
  }
  assert.equal(hex(sponge(utf8('abc'))), '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532', 'the published SHA3-256("abc")');
});

test('Chaos Speak runs it for 23 rounds', () => {
  assert.equal(ROUNDS, 23);
  assert.equal(hex(sponge(utf8('abc'), { rounds: 23 })), FROZEN.abc23, 'frozen: the 23-round answer 0.8.0 gave');
  assert.notEqual(FROZEN.abc23, hex(sponge(utf8('abc'))), 'and it is not SHA-3');
  const a = Uint8Array.from({ length: 200 }, (_, i) => (i * 23) % 256);
  const b = a.slice();
  assert.deepEqual(keccakP(a, 23), keccakP(b, 23));
  assert.notDeepEqual(keccakP(a.slice(), 23), keccakP(a.slice(), 24));
  assert.notDeepEqual(keccakP(a.slice(), 23), keccakP(a.slice(), 22));
});

test('the word lists keep to the rules the format depends on', () => {
  assert.deepEqual([SUBJECTS.length, VERBS.length, ADJECTIVES.length, OBJECTS.length, SALAD.length], [125, 25, 25, 125, 125]);
  assert.equal(SUBJECTS.length * VERBS.length * ADJECTIVES.length * OBJECTS.length, GROUP_VALUES, 'every group is exactly one sentence');
  assert.equal(GROUP_VALUES, 25 ** 5);
  assert.ok(2 ** GROUP_BITS < GROUP_VALUES && GROUP_VALUES < 2 ** (GROUP_BITS + 1), 'five letters of 25 hold 23 whole bits');
  assert.equal(LETTERS.length, 25);
  assert.ok(!LETTERS.includes('J'));
  for (const [name, list] of Object.entries({ SUBJECTS, VERBS, ADJECTIVES, OBJECTS, SALAD })) {
    assert.equal(new Set(list.map((w) => w.toLowerCase())).size, list.length, `${name}: no word twice`);
    for (const w of list) assert.match(w, /^[A-Za-z0-9][A-Za-z0-9 -]*[A-Za-z0-9]$/, `${name}: "${w}" is letters, digits, spaces and hyphens`);
    for (const w of list) assert.doesNotMatch(w, / {2}/, `${name}: "${w}" has single spaces`);
  }
  for (const w of [...VERBS, ...ADJECTIVES, ...SALAD]) assert.doesNotMatch(w, /[ -]/, `"${w}" is one word`);
  for (const w of SALAD) assert.equal(w, w.toLowerCase());
  for (const w of [...ADJECTIVES, ...OBJECTS]) assert.doesNotMatch(w, /\bthe\b/i, `"${w}" must not say "the": sentences are split on it`);
  // The two halves of a sentence are unambiguous
  assert.equal(new Set(SUBJECTS.flatMap((s) => VERBS.map((v) => `${s} ${v}`.toLowerCase()))).size, 3125);
  assert.equal(new Set(ADJECTIVES.flatMap((a) => OBJECTS.map((o) => `${a} ${o}`.toLowerCase()))).size, 3125);
});

test('the format is frozen: these exact messages, in every tongue', () => {
  for (const form of FORMS) {
    const made = encode({ text: TEXT, key: STANDARD_KEY, nonce: NONCE, odd: ODD, form });
    assert.equal(made.ok, true);
    assert.equal(made.content, FROZEN[form], `${form}: written as 0.8.0 wrote it`);
    const read = decode(FROZEN[form], standard);
    assert.deepEqual(read, { ok: true, text: TEXT, form, sealed: false, header: ODD }, `${form}: read as 0.8.0 read it`);
  }
  const key = Uint8Array.from({ length: 32 }, (_, i) => i);
  assert.equal(encode({ text: 'fnord', key, sealed: true, nonce: NONCE, odd: ODD, form: 'fives' }).content, FROZEN.sealed);
  assert.deepEqual(decode(FROZEN.sealed, (sealed) => (sealed ? key : STANDARD_KEY)), { ok: true, text: 'fnord', form: 'fives', sealed: true, header: ODD });
  assert.equal(FROZEN.sentences.split('\n')[0], `-# ${ODD} fnord`, 'the header: small print, the ODD#, and the mark');
});

test('every length survives every tongue', () => {
  for (let n = 0; n < 323; n++) {
    const bytes = randomBytes(n);
    const groups = toGroups(bytes);
    assert.equal(groups.length, Math.ceil((n * 8 + 1) / GROUP_BITS));
    assert.deepEqual(Buffer.from(fromGroups(groups)), bytes, `${n} bytes through groups`);
    for (const form of FORMS) assert.deepEqual(readGroups(form, writeGroups(form, groups)), groups, `${n} bytes through ${form}`);
  }
  // Every group is a number below 25⁵, and times 23 spreads them over every subject
  const subjects = new Set();
  for (let i = 0; i < 2323; i++) for (const g of toGroups(randomBytes(23))) { assert.ok(g >= 0 && g < GROUP_VALUES); subjects.add(Math.floor(g / 78125)); }
  assert.equal(subjects.size, 125, 'no subject is left out');
});

test('what is not Chaos Speak is not read as it', () => {
  assert.equal(fromGroups([]), null);
  assert.equal(fromGroups([GROUP_VALUES]), null, 'a number no five letters can spell');
  assert.equal(fromGroups([-1]), null);
  assert.equal(fromGroups([1.5]), null);
  assert.equal(fromGroups([0]), null, 'no closing bit');
  // About one group in seven is a number that 23 bits times 23 can never give: a changed word is often caught before the stamp is even looked at
  const whole = toGroups(randomBytes(23));
  let impossible = 0;
  for (let g = 0; g < 2323; g++) if (fromGroups([(g * 4201 + 5) % GROUP_VALUES, ...whole.slice(1)]) === null) impossible++;
  assert.ok(impossible > 232 && impossible < 464, `${impossible} of 2323`);
  assert.equal(readGroups('fives', 'FNORJ'), null, 'there is no J');
  assert.equal(readGroups('fives', 'FNOR'), null);
  assert.equal(readGroups('fives', 'fnord'), null, 'groups are capitals');
  assert.equal(readGroups('salad', 'fnord hodge lasagna'), null);
  assert.equal(readGroups('salad', 'fnord hodge podge chao'), null, 'left-over digits that are not padding');
  assert.equal(readGroups('sentences', 'Eris audits the sacred lasagna.'), null);
  assert.equal(readGroups('sentences', 'Eris audits sacred chao.'), null);
  for (const not of [null, undefined, 5, '', 'hello', 'ODD# III(c)/5,v;60Aft3192', 'ODD# III(c)/5,v;60Aft3192 fnord', 'fnord hodge podge', 'x'.repeat(10_000)]) {
    assert.equal(looksChaotic(not), false, JSON.stringify(String(not).slice(0, 40)));
    assert.equal(decode(not, standard).ok, false);
  }
  assert.equal(decode('hello there', standard).reason, 'not_chaos');
  assert.equal(decode(`-# ${ODD} fnord\nEris audits the sacred lasagna.`, standard).reason, 'garbled');
  assert.equal(decode(`-# ${ODD} fnord\nfnord fnord fnord fnord`, standard).reason, 'garbled');
});

test('the stamp covers everything: one changed letter, word or digit and it does not open', () => {
  const made = encode({ text: TEXT, key: STANDARD_KEY, nonce: NONCE, odd: ODD, form: 'fives' }).content;
  const [head, body] = made.split('\n');
  const groups = body.split(' ');
  for (let g = 0; g < groups.length; g++) {
    for (const at of [0, 4]) {
      const letter = LETTERS[(LETTERS.indexOf(groups[g][at]) + 1) % 25];
      const changed = [...groups];
      changed[g] = groups[g].slice(0, at) + letter + groups[g].slice(at + 1);
      const r = decode(`${head}\n${changed.join(' ')}`, standard);
      assert.equal(r.ok, false, `group ${g}, letter ${at}`);
    }
  }
  // The header is stamped too: another rank, another date, another bureau
  for (const other of ['ODD# III(c)/5,v;61Aft3192', 'ODD# III(c)/4,iv;60Aft3192', 'ODD# II(a)/5,v;60Aft3192']) {
    assert.deepEqual(decode(`-# ${other} fnord\n${body}`, standard), { ok: false, reason: 'stamp', sealed: false });
  }
  // Swapping two sentences, dropping one, saying one twice
  const said = FROZEN.sentences.split('\n')[1].split('. ');
  assert.equal(decode(`-# ${ODD} fnord\n${[said[1], said[0], ...said.slice(2)].join('. ')}`, standard).ok, false);
  assert.equal(decode(`-# ${ODD} fnord\n${said.slice(1).join('. ')}`, standard).ok, false);
  assert.equal(decode(`-# ${ODD} fnord\n${[said[0], ...said].join('. ')}`, standard).ok, false);
});

test('keys: the standard one, a private one, the wrong one, none', () => {
  const mine = randomBytes(32);
  const theirs = randomBytes(32);
  const sealed = encode({ text: 'for the cabal', key: mine, sealed: true, nonce: NONCE, odd: ODD }).content;
  assert.deepEqual(decode(sealed, (s) => (s ? mine : STANDARD_KEY)), { ok: true, text: 'for the cabal', form: 'sentences', sealed: true, header: ODD });
  assert.deepEqual(decode(sealed, (s) => (s ? theirs : STANDARD_KEY)), { ok: false, reason: 'stamp', sealed: true }, 'another seed');
  assert.deepEqual(decode(sealed, standard), { ok: false, reason: 'no_seed', sealed: true }, 'no seed at all: it says so, without trying');
  // A copy with a seed still reads what was written under the standard key
  const open = encode({ text: 'for everyone', key: STANDARD_KEY, nonce: NONCE, odd: ODD }).content;
  assert.equal(decode(open, (s) => (s ? mine : STANDARD_KEY)).text, 'for everyone');
  // The same words under the two keys share nothing but the nonce
  const a = encode({ text: 'same words', key: STANDARD_KEY, nonce: NONCE, odd: ODD, form: 'fives' }).content;
  const b = encode({ text: 'same words', key: mine, sealed: true, nonce: NONCE, odd: ODD, form: 'fives' }).content;
  assert.notEqual(a, b);
  // A message that claims to be sealed but was written under the standard key does not open with it
  const payload = seal({ key: STANDARD_KEY, nonce: NONCE, header: ODD, text: utf8('x'), sealed: false });
  payload[0] |= 1;
  assert.equal(unseal({ payload, header: ODD, keyFor: () => STANDARD_KEY }).reason, 'stamp', 'the flag is stamped as well');
  // A later version is recognised, not guessed at
  const later = seal({ key: STANDARD_KEY, nonce: NONCE, header: ODD, text: utf8('x') });
  later[0] = 0x20;
  assert.equal(unseal({ payload: later, header: ODD, keyFor: standard }).reason, 'version');
  later[0] = 0x12;
  assert.equal(unseal({ payload: later, header: ODD, keyFor: standard }).reason, 'version', 'a flag this version does not know');
  assert.equal(unseal({ payload: new Uint8Array(1 + NONCE_BYTES + TAG_BYTES - 1), header: ODD, keyFor: standard }).reason, 'garbled');
  assert.throws(() => seal({ key: STANDARD_KEY, nonce: new Uint8Array(9), header: ODD, text: utf8('x') }), /nonce/);
});

test('a fresh nonce makes the same words look different every time', () => {
  const seen = new Set();
  for (let i = 0; i < 23; i++) seen.add(encode({ text: 'again', key: STANDARD_KEY, nonce: randomBytes(NONCE_BYTES), odd: ODD, form: 'fives' }).content);
  assert.equal(seen.size, 23);
});

test('text of every kind comes back as it went in', () => {
  const key = randomBytes(32);
  for (const text of ['a', 'fnord', 'two\nlines', '  leading and trailing  ', 'emoji \u{1F34F}\u{1F9D9}\u200D\u2642\uFE0F', 'ÆØÅ ñ 日本語 עברית', '<img src=x onerror=alert(1)> @everyone [link](https://example.org)', 'x'.repeat(135), 'y'.repeat(136), 'z'.repeat(271), 'w'.repeat(500)]) {
    for (const form of FORMS) {
      const made = encode({ text, key, sealed: true, nonce: randomBytes(NONCE_BYTES), odd: ODD, form, limit: 1e6 });
      assert.equal(made.ok, true);
      assert.equal(decode(made.content, () => key).text, text, `${JSON.stringify(text.slice(0, 20))} in ${form}`);
      assert.match(made.content, /^-# ODD# [^\n]+ fnord\n[A-Za-z0-9 .-]+$/, 'what is sent is letters, digits, spaces, hyphens and full stops: nothing Discord reads as markup or a mention');
    }
  }
  assert.deepEqual(encode({ text: '', key, nonce: NONCE, odd: ODD }), { ok: false, reason: 'empty' });
});

test('read back from the screen: no small print, no line break, odd spacing, any case', () => {
  for (const form of ['sentences', 'salad']) {
    const sent = FROZEN[form];
    assert.equal(decode(sent.replace('-# ', ''), standard).text, TEXT);
    assert.equal(decode(sent.replace('-# ', '').replace('\n', ''), standard).text, TEXT, 'header and body run together');
    assert.equal(decode(sent.replace(/ /g, '   ').replace('-#   ', '-# '), standard).text, TEXT);
    assert.equal(decode(`  ${sent}\n\n`, standard).text, TEXT);
    assert.equal(decode(`${sent.split('\n')[0]}\n${sent.split('\n')[1].toUpperCase()}`, standard).text, TEXT, 'in capitals');
  }
  assert.equal(decode(FROZEN.fives.replace('-# ', '').replace('\n', ' '), standard).text, TEXT);
  assert.equal(parts(FROZEN.salad).form, 'salad');
  assert.equal(parts(FROZEN.sentences).form, 'sentences');
  assert.equal(parts(FROZEN.fives).form, 'fives');
  assert.equal(parts(FROZEN.fives).header, ODD);
});

test('the longest tongue that fits is the one used, and too long is refused', () => {
  const key = STANDARD_KEY;
  const words = (n) => Array.from({ length: n }, (_, i) => ['hail', 'eris', 'all', 'hail', 'discordia'][i % 5]).join(' ');
  const formOf = (n, limit = 2000) => encode({ text: words(n), key, nonce: NONCE, odd: ODD, limit });
  assert.equal(formOf(5).form, 'sentences');
  assert.equal(formOf(15).form, 'sentences');
  assert.equal(formOf(30).form, 'salad');
  assert.equal(formOf(100).form, 'fives');
  assert.equal(formOf(150).form, 'fives');
  const refused = formOf(400);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, 'too_long');
  assert.ok(refused.shortest > 2000 && refused.limit === 2000);
  assert.equal(formOf(300, 4000).form, 'fives', 'Nitro takes twice as much');
  assert.equal(formOf(30, 4000).form, 'sentences');
  for (const n of [5, 15, 30, 100, 150]) assert.ok(formOf(n).content.length <= 2000);
  // A tongue chosen by hand is never swapped for another
  assert.deepEqual(encode({ text: words(30), key, nonce: NONCE, odd: ODD, form: 'sentences' }).reason, 'too_long');
  assert.equal(encode({ text: words(30), key, nonce: NONCE, odd: ODD, form: 'salad' }).form, 'salad');
  assert.equal(encode({ text: 'x'.repeat(MAX_TEXT_BYTES + 1), key, nonce: NONCE, odd: ODD, limit: 1e9 }).reason, 'too_long');
});
