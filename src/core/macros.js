/**
 * betterDiscordia — core/macros.js
 * Composer macros, expanded when you press Enter. Text inside `code` and ```blocks``` is left alone.
 */
import { toErisian } from './ddate.js';
import { formatDdate, DEFAULT_FORMAT } from './format.js';
import { buildODD } from './odd.js';
import { observancesOn } from './holydays.js';
import { POPE_CARD, PASSAGES } from '../data/principia.js';

export const MACROS = Object.freeze(['ddate', 'yold', 'odd', 'holyday', 'hail', 'd5', 'fnord', 'pope', 'quote']);
const PATTERN = /\{(ddate|yold|odd|holyday|hail|d5|fnord|pope|quote)\}/g;
export const EXTRA_MACROS = Object.freeze(['d5', 'fnord']);

/**
 * @param {string} text
 * @param {{date?:Date, orthodoxy?:string, format?:string, bureau?:string, rank?:string, oddDateStyle?:string,
 *          randomBureau?:boolean, poeeTitle?:string, userName?:string, whollydays?:object[], random?:()=>number}} ctx
 * @returns {{ text: string, expanded: string[] }}
 */
export function expandMacros(text, ctx = {}) {
  const { date = new Date(), orthodoxy = 'gregorian', format = DEFAULT_FORMAT, random = Math.random, allowed = MACROS } = ctx;
  const expanded = [];
  const segments = splitCode(text);
  const out = segments.map(({ code, s }) => code ? s : s.replace(PATTERN, (_, name, at, whole) => {
    if (!allowed.includes(name)) return _;
    expanded.push(name);
    return defang(expandOne(_, name, at, whole));
  }));
  function expandOne(_, name, at, whole) {
    const dd = toErisian(date, { orthodoxy });
    switch (name) {
      case 'ddate': return formatDdate(dd, format);
      case 'yold': return `${dd.yold} YOLD`;
      case 'odd': return buildODD({ bureau: ctx.bureau, rank: ctx.rank, date, randomBureau: ctx.randomBureau, dateStyle: ctx.oddDateStyle, orthodoxy, random });
      case 'holyday': {
        const obs = observancesOn(dd, { whollydays: ctx.whollydays });
        return obs.length ? obs.map((o) => o.name).join(' and ') : 'no holyday today, which is itself suspicious';
      }
      case 'hail': {
        const who = [ctx.poeeTitle ?? 'Pope', ctx.userName].filter(Boolean).join(' ');
        return `Hail Eris! All Hail Discordia!${who ? ` — ${who}` : ''}`;
      }
      case 'd5': return `\u{1F3B2} ${1 + Math.floor(random() * 5) % 5}`;
      case 'fnord': return 'fnord';
      case 'pope': {
        const card = popeCard({
          title: ctx.poeeTitle ?? 'Pope', name: ctx.userName, when: formatDdate(dd, format),
          odd: buildODD({ bureau: ctx.bureau, rank: ctx.rank, date, randomBureau: ctx.randomBureau, dateStyle: ctx.oddDateStyle, orthodoxy, random }),
        });
        return ownLines(card, _, at, whole);
      }
      case 'quote': return ownLines(quoteBlock(PASSAGES[Math.floor(random() * PASSAGES.length) % PASSAGES.length]), _, at, whole);
      default: return _;
    }
  }
  /** A quote block only works from the start of a line, so a block gets lines of its own. */
  function ownLines(block, macro, at, whole) {
    const lineStart = whole.lastIndexOf('\n', at - 1) + 1;
    const nextBreak = whole.indexOf('\n', at + macro.length);
    const before = whole.slice(lineStart, at).trim() ? '\n' : '';
    const after = whole.slice(at + macro.length, nextBreak === -1 ? undefined : nextBreak).trim() ? '\n' : '';
    // Marked so the spaces that held its place on the line can be trimmed once everything is expanded.
    return `${before}${CARD_START}${block}${CARD_END}${after}`;
  }
  const joined = out.join('')
    .replace(/[ \t]+\n\u0001/g, '\n').replace(/\u0001/g, '')
    .replace(/\u0002\n[ \t]+/g, '\n').replace(/\u0002/g, '');
  return { text: joined, expanded };
}

const CARD_START = '\u0001';
const CARD_END = '\u0002';

/**
 * Expansions never ping. A whollyday name, a title or a format string that says @everyone (your own,
 * or one pasted in with somebody else's JSON) goes out as text: a zero-width space after the @ keeps
 * Discord from reading a mention. Only the expansion is touched, never what you typed yourself.
 */
const defang = (t) => String(t).replace(/@/g, '@​');

/** Discord markdown that would bend a name: * _ ~ ` | \\ */
const escapeMd = (t) => String(t).replace(/([\\*_~`|])/g, '\\$1');

/**
 * The Pope Card from the Principia (page 00036), as a Discord message: a quote block with a
 * heading, the bearer's title and name, today's ddate, and a fresh ODD# as its serial number.
 */
export function popeCard({ title = 'Pope', name, when, odd }) {
  const bearer = [title, name].filter(Boolean).map(escapeMd).join(' ');
  return [
    `> ${POPE_CARD.lines[0]} ${POPE_CARD.lines[1]}`,
    `> # ${POPE_CARD.lines[2]}`,
    `> ${POPE_CARD.lines[3]} • ${POPE_CARD.lines[4]}`,
    `> **${bearer}** · ${when}`,
    `> -# ${POPE_CARD.footer} · ${odd}`,
  ].join('\n');
}

/**
 * A passage from the Principia as a quote block, with where it is from in small print under it.
 * The passages mark their line breaks with " / ".
 */
export function quoteBlock({ text, source }) {
  return [...String(text).split(' / ').map((line) => `> ${escapeMd(line)}`), `> -# ${escapeMd(source)}`].join('\n');
}

/**
 * Split into code and non-code runs, the way Discord reads backticks: a run of n backticks opens
 * code that the next run of exactly n closes (`one`, ``two, with a ` inside``, ```fences```).
 * A run that nothing closes is just backticks, and what follows it is ordinary text.
 */
function splitCode(text) {
  const parts = [];
  let last = 0;
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '`') { i++; continue; }
    const n = runLength(text, i);
    const close = closingRun(text, i + n, n);
    if (close === -1) { i += n; continue; }
    if (i > last) parts.push({ code: false, s: text.slice(last, i) });
    parts.push({ code: true, s: text.slice(i, close + n) });
    i = close + n;
    last = i;
  }
  if (last < text.length) parts.push({ code: false, s: text.slice(last) });
  return parts;
}

const runLength = (text, at) => { let n = 1; while (text[at + n] === '`') n++; return n; };

/** Where the next run of exactly n backticks starts, after at least one character, or -1. */
function closingRun(text, from, n) {
  for (let j = from; j < text.length;) {
    if (text[j] !== '`') { j++; continue; }
    const m = runLength(text, j);
    if (m === n && j > from) return j;
    j += m;
  }
  return -1;
}
