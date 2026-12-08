/**
 * betterDiscordia — core/macros.js
 * Composer macros, expanded when you press Enter. Text inside `code` and ```blocks``` is left alone.
 */
import { toErisian } from './ddate.js';
import { formatDdate, DEFAULT_FORMAT } from './format.js';
import { buildODD } from './odd.js';
import { observancesOn } from './holydays.js';

export const MACROS = Object.freeze(['ddate', 'yold', 'odd', 'holyday', 'hail', 'd5', 'fnord']);
const PATTERN = /\{(ddate|yold|odd|holyday|hail|d5|fnord)\}/g;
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
  const out = segments.map(({ code, s }) => code ? s : s.replace(PATTERN, (_, name) => {
    if (!allowed.includes(name)) return _;
    expanded.push(name);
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
      default: return _;
    }
  }));
  return { text: out.join(''), expanded };
}

/** Split into code and non-code runs: ```fenced``` first, then `inline`. */
function splitCode(text) {
  const parts = [];
  const re = /```[\s\S]*?```|`[^`\n]*`/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ code: false, s: text.slice(last, m.index) });
    parts.push({ code: true, s: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ code: false, s: text.slice(last) });
  return parts;
}
