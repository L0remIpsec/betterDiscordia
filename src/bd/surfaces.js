/**
 * betterDiscordia — bd/surfaces.js
 * The parts of Discord's screen we decorate. Each surface is idempotent: scanning the same
 * node twice changes nothing, so the observer can call it as often as Discord re-renders.
 *
 * Interface: { id, keys: [feature keys], scan(root, ctx), clear(ctx) }
 */
import { SEL, idsFromMessageItem, idFromContent } from './selectors.js';
import { el, within, theirText, sweep, hide, HIDE } from '../ui/dom.js';
import { chaoSvg, appleSvg, pentagonSvg } from '../ui/chao.js';
import { toErisian, ST_TIBS } from '../core/ddate.js';
import { formatDdate, formatRelative, DDATE_DATE_FORMAT } from '../core/format.js';
import { buildODD } from '../core/odd.js';
import { planFnords } from '../core/fnords.js';
import { wordCount, greyfaceHits, snowflakeMarks, typingHeresy } from '../core/omens.js';
import { quinary } from '../core/fives.js';
import { POPE_CARD, PENTABARF } from '../data/principia.js';

const FULL = '%{%A, the %e day of %B%} in the YOLD %Y';
const timeOf = (ms, seconds = false) => new Date(ms).toLocaleTimeString([], seconds ? { hour: 'numeric', minute: '2-digit', second: '2-digit' } : { hour: 'numeric', minute: '2-digit' });

/** An ErisianDate for a moment, honouring the Apple's "St. Tib's for the day" outcome. */
function erisianFor(ms, ctx) {
  const dd = toErisian(new Date(ms), { orthodoxy: ctx.settings.leap_year_orthodoxy });
  if (ctx.stTibsToday() && ctx.isToday(ms)) {
    return { ...dd, isStTibs: true, weekday: null, weekdayShort: null, season: null, seasonShort: null, dayOfSeason: null, holyday: ST_TIBS };
  }
  return dd;
}

function tooltip(ms, dd, ctx) {
  if (!ctx.settings.show_gregorian_tooltip) return formatDdate(dd, FULL);
  const lines = [formatDdate(dd, FULL), new Date(ms).toLocaleString()];
  if (dd.holyday) lines.push(`Celebrate ${dd.holyday}`);
  const next = ctx.nextObservance();
  if (next) lines.push(next.daysUntil === 0 ? `Today: ${next.name}` : `Next: ${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? '' : 's'}`);
  return lines.join('\n');
}

/** Our node of class `cls` following anchor, looking past any of our other nodes (fnords, apples, marks). */
export function ourNext(anchor, cls) {
  for (let n = anchor.nextSibling; n && n.nodeType === 1 && n.classList.contains('bdd'); n = n.nextSibling) {
    if (n.classList.contains(cls)) return n;
  }
  return null;
}

function placeAfter(doc, anchor, cls, key, build, owner = 'ts') {
  let ours = ourNext(anchor, cls);
  if (ours && ours.dataset.bddKey === key && anchor.hasAttribute(HIDE)) return ours;
  if (!ours) { ours = el(doc, 'span', { cls }); anchor.after(ours); }
  build(ours);
  ours.dataset.bddKey = key;
  hide(anchor, owner);
  return ours;
}

// ---------------------------------------------------------------------------
// 1-3. ddate on message timestamps, date dividers and <t:> markdown timestamps
// ---------------------------------------------------------------------------
export const timestamps = {
  id: 'timestamps',
  keys: ['ddate_timestamps'],
  scan(root, ctx) {
    const { doc, settings } = ctx;
    // 1. message header timestamps
    for (const time of within(root, SEL.messageTime)) {
      if (time.closest('.bdd') || time.closest('[class*="edited"]')) continue;
      const ms = Date.parse(time.getAttribute('datetime'));
      if (Number.isNaN(ms)) continue;
      const compact = Boolean(time.closest('[class*="compact"]'));
      const key = `${ms}|${compact}|${ctx.renderKey}`;
      placeAfter(doc, time, 'bdd-ddate', key, (ours) => {
        const dd = erisianFor(ms, ctx);
        const date = formatDdate(dd, compact ? '%{%a %b %d%}' : settings.ddate_format || DDATE_DATE_FORMAT);
        const outside = dd.isStTibs && ctx.active('st_tibs_mode') ? ' · outside time' : '';
        ours.textContent = `${date} · ${timeOf(ms)}${outside}`;
        ours.title = tooltip(ms, dd, ctx);
      });
    }
    // 2. date dividers
    for (const sep of within(root, SEL.divider)) {
      const content = Array.from(sep.querySelectorAll(SEL.dividerContent)).find((n) => !n.classList.contains('bdd'));
      if (!content) continue;
      const ms = Date.parse(sep.getAttribute('aria-label') || content.textContent);
      if (Number.isNaN(ms)) continue;
      placeAfter(doc, content, 'bdd-ddate-divider', `${ms}|${ctx.renderKey}`, (ours) => {
        const dd = erisianFor(ms, ctx);
        ours.textContent = `~ ${formatDdate(dd, '%{%A, the %e day of %B%}, %Y YOLD')} ~`;
        ours.title = tooltip(ms, dd, ctx);
      });
    }
    // 3. <t:unix:style> markdown timestamps inside message content
    for (const content of within(root, SEL.messageContent)) {
      const spans = Array.from(content.querySelectorAll(SEL.markdownTimestamp)).filter((s) => !s.classList.contains('bdd') && !s.querySelector('time'));
      if (!spans.length) continue;
      const li = content.closest(SEL.messageItem);
      const ids = idsFromMessageItem(li);
      const raw = ids ? ctx.env.message(ids.channelId, ids.messageId)?.content : null;
      const tags = raw ? Array.from(raw.matchAll(/<t:(-?\d+)(?::([tTdDfFR]))?>/g)) : [];
      spans.forEach((span, i) => {
        let ms; let style;
        if (tags.length === spans.length) { ms = Number(tags[i][1]) * 1000; style = tags[i][2] ?? 'f'; }
        else { ms = Date.parse(span.getAttribute('aria-label') || span.textContent); style = 'f'; }
        if (!Number.isFinite(ms)) return;
        if (style === 'R' && !settings.discordian_relative_time) return;
        const minute = style === 'R' ? Math.floor(ctx.now() / 60000) : 0;
        placeAfter(doc, span, 'bdd-ddate', `${ms}|${style}|${minute}|${ctx.renderKey}`, (ours) => {
          const dd = erisianFor(ms, ctx);
          ours.textContent = renderStyle(ms, style, dd, ctx);
          ours.title = tooltip(ms, dd, ctx);
        });
      });
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-ddate, .bdd-ddate-divider', { unhide: 'ts' }); },
};

function renderStyle(ms, style, dd, ctx) {
  switch (style) {
    case 't': return timeOf(ms);
    case 'T': return timeOf(ms, true);
    case 'd': return formatDdate(dd, '%{%a, %b %d%}, %Y');
    case 'D': return formatDdate(dd, DDATE_DATE_FORMAT);
    case 'F': return `${formatDdate(dd, FULL)}, ${timeOf(ms)}`;
    case 'R': return formatRelative(ms, ctx.now());
    case 'f':
    default: return `${formatDdate(dd, DDATE_DATE_FORMAT)} ${timeOf(ms)}`;
  }
}

// ---------------------------------------------------------------------------
// 11. Fnords, at the seams between Discord's own nodes, never inside them.
// ---------------------------------------------------------------------------
export const fnords = {
  id: 'fnords',
  keys: ['enable_fnords'],
  scan(root, ctx) {
    const rate = Number(ctx.settings.fnord_rate) || 0;
    for (const content of within(root, SEL.messageContent)) {
      const id = idFromContent(content);
      if (!id) continue;
      const text = theirText(content);
      const key = `${id}:${text.length}:${rate}`;
      if (content.dataset.bddFnords === key) continue;
      content.querySelectorAll(':scope > .bdd-fnord').forEach((n) => n.remove());
      const theirs = Array.from(content.childNodes).filter((n) => !(n.nodeType === 1 && n.classList.contains('bdd')));
      if (!theirs.length) { content.dataset.bddFnords = key; continue; }
      for (const seam of planFnords(id, wordCount(text), theirs.length, rate)) {
        theirs[seam].after(el(ctx.doc, 'span', { cls: 'bdd-fnord', text: 'fnord', attrs: { 'aria-hidden': 'true' } }));
      }
      content.dataset.bddFnords = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, '.bdd-fnord', { unhide: false });
    ctx.doc.querySelectorAll('[data-bdd-fnords]').forEach((n) => delete n.dataset.bddFnords);
  },
};

// ---------------------------------------------------------------------------
// 28. Greyface detector
// ---------------------------------------------------------------------------
export const greyface = {
  id: 'greyface',
  keys: ['greyface_detector'],
  scan(root, ctx) {
    for (const content of within(root, SEL.messageContent)) {
      const text = theirText(content);
      const key = String(text.length);
      if (content.dataset.bddGrey === key) continue;
      content.querySelectorAll(':scope > .bdd-greyface').forEach((n) => n.remove());
      const hits = greyfaceHits(text);
      if (hits.length) content.append(el(ctx.doc, 'span', { cls: 'bdd-greyface', text: '☹', title: `Greyface detected: ${hits.join(', ')}` }));
      content.dataset.bddGrey = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, '.bdd-greyface', { unhide: false });
    ctx.doc.querySelectorAll('[data-bdd-grey]').forEach((n) => delete n.dataset.bddGrey);
  },
};

// ---------------------------------------------------------------------------
// 19. Snowflake numerology and 14. Jake Day ODD stamps (both per message item)
// ---------------------------------------------------------------------------
export const snowflakes = {
  id: 'snowflakes',
  keys: ['snowflake_numerology'],
  scan(root, ctx) {
    for (const li of within(root, SEL.messageItem)) {
      const ids = idsFromMessageItem(li);
      if (!ids || li.querySelector('.bdd-snowflake')) continue;
      const anchor = li.querySelector('.bdd-ddate') ?? li.querySelector(SEL.messageTime);
      if (!anchor) continue;
      for (const m of snowflakeMarks(ids.messageId).reverse()) {
        anchor.after(el(ctx.doc, 'span', { cls: 'bdd-snowflake', title: `Snowflake ${ids.messageId}: ${m.why}`, html: m.mark === 'APPLE' ? appleSvg({ size: 12, title: m.why }) : pentagonSvg(12) }));
      }
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-snowflake', { unhide: false }); },
};

export const jakeDay = {
  id: 'jakeDay',
  keys: ['whollydays_active'],
  enabled: (ctx) => ctx.todayActions().includes('STAMP_ODD_SIGNATURES'),
  scan(root, ctx) {
    const me = ctx.env.currentUser();
    if (!me) return;
    for (const li of within(root, SEL.messageItem)) {
      const ids = idsFromMessageItem(li);
      if (!ids || li.querySelector('.bdd-odd-stamp')) continue;
      const msg = ctx.env.message(ids.channelId, ids.messageId);
      if (msg?.author?.id !== me.id) continue;
      const content = li.querySelector(SEL.messageContent);
      const ms = Date.parse(msg.timestamp ?? '') || ctx.now();
      content?.after(el(ctx.doc, 'span', { cls: 'bdd-odd-stamp', text: buildODD({ bureau: ctx.settings.odd_bureau, rank: ctx.settings.odd_rank, date: new Date(ms), dateStyle: ctx.settings.odd_date_style }) }));
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-odd-stamp', { unhide: false }); },
};

// ---------------------------------------------------------------------------
// 24. Quinary unread badges. Discord owns the text node; we only change its value and restore it.
// ---------------------------------------------------------------------------
export const badges = {
  id: 'badges',
  keys: ['quinary_badges'],
  scan(root, ctx) {
    for (const badge of within(root, SEL.numberBadge)) {
      const tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      if (!tn) continue;
      const m = /^(\d+)(\+?)$/.exec(tn.nodeValue.trim());
      if (!m) continue; // already quinary, or not a number
      const dec = Number(m[1]);
      badge.dataset.bddDec = tn.nodeValue;
      ctx.wrote?.(tn);
      tn.nodeValue = quinary(dec) + m[2];
      badge.title = `${dec}${m[2]} unread, in decimal, if you must`;
    }
  },
  clear(ctx) {
    for (const badge of ctx.doc.querySelectorAll('[data-bdd-dec]')) {
      const tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      if (tn) tn.nodeValue = badge.dataset.bddDec;
      delete badge.dataset.bddDec;
      badge.removeAttribute('title');
    }
  },
};

// ---------------------------------------------------------------------------
// 25. Typing heresy
// ---------------------------------------------------------------------------
const heresies = new WeakMap(); // text node -> { original, shown }
const touched = new Set();
export const typing = {
  id: 'typing',
  keys: ['typing_heresy'],
  scan(root, ctx) {
    for (const tn of touched) if (!tn.isConnected) { touched.delete(tn); heresies.delete(tn); } // no leak
    for (const box of within(root, SEL.typing)) {
      const walker = ctx.doc.createTreeWalker(box, 4 /* SHOW_TEXT */);
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
        const rec = heresies.get(tn);
        if (rec && tn.nodeValue === rec.shown) { // ours; rotate
          const next = typingHeresy(rec.original, ctx.now());
          if (next !== rec.shown) { rec.shown = next; ctx.wrote?.(tn); tn.nodeValue = next; }
          continue;
        }
        if (!/\b(is|are) typing/i.test(tn.nodeValue)) continue;
        const shown = typingHeresy(tn.nodeValue, ctx.now());
        heresies.set(tn, { original: tn.nodeValue, shown });
        touched.add(tn);
        ctx.wrote?.(tn);
        tn.nodeValue = shown;
      }
    }
  },
  clear() {
    for (const tn of touched) {
      const rec = heresies.get(tn);
      if (rec && tn.isConnected && tn.nodeValue === rec.shown) tn.nodeValue = rec.original;
      heresies.delete(tn);
    }
    touched.clear();
  },
};

// ---------------------------------------------------------------------------
// 26. Pentabarf V under every link embed
// ---------------------------------------------------------------------------
export const embeds = {
  id: 'embeds',
  keys: ['pentabarf_disclaimer'],
  scan(root, ctx) {
    for (const embed of within(root, SEL.embed)) {
      if (embed.querySelector(':scope > .bdd-pentabarf')) continue;
      embed.append(el(ctx.doc, 'div', { cls: 'bdd-pentabarf', text: `Pentabarf V: ${PENTABARF.V}` }));
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-pentabarf', { unhide: false }); },
};

// ---------------------------------------------------------------------------
// 9. Pope Cards
// ---------------------------------------------------------------------------
/**
 * Is this profile the current user's own?
 * The profile's main avatar says whose it is when it is a custom one: its address holds the owner's
 * ID. Only the first avatar counts. Others further down (friends, people in the same voice channel)
 * can be anyone's, yours included, on somebody else's profile. A default avatar has no ID in it;
 * then the profile is yours if your username, which is unique, is written out in it on its own.
 */
export function ownProfile(pop, me) {
  if (!pop || !me?.id) return false;
  const avatar = Array.from(pop.querySelectorAll('img[src*="/avatars/"]')).find((img) => !img.closest('.bdd'));
  const owner = /\/(?:users|avatars)\/(\d+)\//.exec(avatar?.getAttribute('src') ?? '')?.[1];
  if (owner) return owner === String(me.id);
  const username = String(me.username ?? '').trim().toLowerCase();
  if (!username) return false;
  const walker = pop.ownerDocument.createTreeWalker(pop, 4 /* SHOW_TEXT */);
  for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
    if (tn.parentElement?.closest('.bdd')) continue;
    if (tn.nodeValue.trim().toLowerCase().replace(/^@/, '') === username) return true;
  }
  return false;
}

export const popeCards = {
  id: 'popeCards',
  keys: ['pope_cards'],
  scan(root, ctx) {
    for (const pop of within(root, SEL.popout)) {
      if (pop.querySelector('.bdd-popecard') || pop.closest('.bdd-popecard')) continue;
      if (pop.parentElement?.closest(SEL.popout)) continue; // only the outermost match
      const me = ctx.env.currentUser();
      const mine = ownProfile(pop, me);
      const card = el(ctx.doc, 'div', { cls: 'bdd-popecard', attrs: { 'aria-label': 'Pope Card' } });
      card.append(el(ctx.doc, 'div', { text: `${POPE_CARD.lines[0]} ${POPE_CARD.lines[1]}` }));
      card.append(el(ctx.doc, 'div', { cls: 'bdd-popecard-pope', text: POPE_CARD.lines[2] }));
      card.append(el(ctx.doc, 'div', { text: `${POPE_CARD.lines[3]} • ${POPE_CARD.lines[4]}` }));
      if (mine) {
        const name = me.globalName ?? me.global_name ?? me.username ?? '';
        card.append(el(ctx.doc, 'div', { cls: 'bdd-popecard-title', text: `${ctx.settings.poee_title || 'Pope'} ${name}`.trim() }));
        const t = ctx.popeTitleToday();
        if (t) card.append(el(ctx.doc, 'div', { cls: 'bdd-popecard-title', text: `Today: ${t}` }));
      }
      card.append(el(ctx.doc, 'div', { cls: 'bdd-popecard-fine', text: `${POPE_CARD.footer}. ${POPE_CARD.fine}` }));
      // The part of a profile that scrolls: "body_…" in the popout, "profileBody_…" in the full profile.
      const body = pop.querySelector('[class*="profileBody"], [class*="body_"][class*="scroller"]') ?? pop.querySelector('[class*="scroller"]') ?? pop;
      body.append(card);
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-popecard', { unhide: false }); },
};

// ---------------------------------------------------------------------------
// 10. Sacred Chao on the Home button and loading spinners
// ---------------------------------------------------------------------------
export const chao = {
  id: 'chao',
  keys: ['sacred_chao'],
  scan(root, ctx) {
    for (const home of within(root, SEL.homeButton)) {
      if (home.querySelector('.bdd-chao-home')) continue;
      const svg = Array.from(home.querySelectorAll('svg')).find((s) => !s.closest('.bdd'));
      if (!svg) continue;
      hide(svg, 'chao');
      svg.after(el(ctx.doc, 'div', { cls: 'bdd-chao-home', html: chaoSvg({ size: 30, title: 'Sacred Chao (Home)' }) }));
    }
    for (const sp of within(root, SEL.spinner)) {
      if (sp.closest('.bdd') || sp.querySelector(':scope > .bdd-chao-spinner')) continue;
      for (const c of sp.children) hide(c, 'chao');
      sp.append(el(ctx.doc, 'span', { cls: 'bdd-chao-spinner', html: chaoSvg({ size: 32, title: 'Loading, eristically' }) }));
    }
  },
  clear(ctx) { sweep(ctx.doc, '.bdd-chao-home, .bdd-chao-spinner', { unhide: 'chao' }); },
};

export const ALL_SURFACES = [timestamps, snowflakes, fnords, greyface, jakeDay, badges, typing, embeds, popeCards, chao];
