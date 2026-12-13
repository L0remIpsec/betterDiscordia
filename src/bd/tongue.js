/**
 * betterDiscordia — bd/tongue.js
 * Feature 34, the Erisian tongue: renames Discord's interface labels in place.
 *
 * Same rules as the typing heresy (feature 25): a text node is changed in place, its original kept,
 * and put back on stop or Greyface if Discord hasn't changed it since. React doesn't mind: it only
 * writes a text node when its own props change, and then the observer translates the new value.
 *
 * One thing inside an editor is Discord's own label: the grey placeholder an empty box shows
 * ("Search <server>"). Discord's editor (Slate) keeps it in a span marked data-slate-placeholder,
 * which is not editable and is not part of what you type; that span alone is renamed.
 *
 * Never touched: message content, embeds and attachments, anything editable, inputs, code, SVG,
 * and the plugin's own nodes. Labels longer than 80 characters are skipped without a lookup.
 *
 * Cost: the walk visits only subtrees the MutationObserver reports. The whole page is walked once
 * when the feature turns on (and on a re-render), not on every 5-second rescan.
 */
import { translate } from '../core/lexicon.js';

const SKIP_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'ARTICLE', 'svg', 'SVG', 'NOSCRIPT']);
const PLACEHOLDER_ONLY = ['placeholder'];
const SHOW_ELEMENT = 1;
const SHOW_TEXT = 4;
const FILTER_ACCEPT = 1;
const FILTER_REJECT = 2;
const FILTER_SKIP = 3;

/**
 * Names people chose, not labels Discord wrote: user, nick and display names, role, channel, thread
 * and server names, statuses, topics and bios. A user called "Friends" or a role called "Members"
 * keeps its name. Matched on the stable start of Discord's hashed class names (username_a1b2c3).
 * Like everything in selectors.js these are guesses about Discord's DOM; a miss costs one rename.
 */
const USER_TEXT = /(?:^|\s)(?:username|nickname|displayName|globalName|userTag|roleName|channelName|threadName|guildName|customStatus|activityText|topic|bio|pronouns)[_-]/;
/** Rows of the channel, DM and member lists are named for a snowflake ID (channels___123…): a person or a channel, not a menu entry. */
const USER_ROW = /___\d{5,}$/;

/**
 * The exception among those rows: the two category names Discord itself gives every new server.
 * A row that says exactly that (or what the tongue made of it) is Discord's label until someone renames it.
 */
const ROW_LABELS = new Set(['Text Channels', 'Voice Channels'].flatMap((label) => [label, translate(label)]));

/** Is this element (and everything under it) off limits? Property checks only: this runs per element. */
export function offLimits(n) {
  if (SKIP_TAGS.has(n.tagName)) return true;
  const cls = typeof n.className === 'string' ? n.className : '';
  if (cls && USER_TEXT.test(cls)) return true;
  const row = n.getAttribute('data-list-item-id');
  if (row && USER_ROW.test(row) && !ROW_LABELS.has(n.textContent.trim())) return true;
  const id = n.id;
  if (id && (id.startsWith('message-content-') || id.startsWith('message-accessories-') || id.startsWith('message-reply-context-'))) return true;
  const cl = n.classList;
  if (cl && (cl.contains('bdd') || cl.contains('bdd-root'))) return true;
  if (n.getAttribute('contenteditable') === 'true' || n.hasAttribute('data-slate-editor')) return true;
  return false;
}

/** Is this element inside something off limits? The observer reports nodes at any depth, so a scan can start there. */
function insideOffLimits(el) {
  for (let p = el.parentElement; p; p = p.parentElement) if (offLimits(p)) return true;
  return false;
}

export function createTongue() {
  const texts = new WeakMap(); // text node → { original, shown }
  const touchedTexts = new Set();
  const attrs = new Map(); // element → Map(attr → { original, shown })
  let walkedKey = null;
  let walkedAria = false;
  const stats = { renamed: 0 };

  const prune = () => {
    for (const tn of touchedTexts) if (!tn.isConnected) { touchedTexts.delete(tn); texts.delete(tn); }
    for (const e of attrs.keys()) if (!e.isConnected) attrs.delete(e);
  };

  const doText = (tn, ctx) => {
    const v = tn.nodeValue;
    const rec = texts.get(tn);
    if (rec && v === rec.shown) return;
    const t = translate(v);
    if (t == null) return;
    texts.set(tn, { original: v, shown: t });
    touchedTexts.add(tn);
    ctx.wrote?.(tn);
    tn.nodeValue = t;
    stats.renamed++;
  };

  /** An editor is off limits, except for the placeholder it shows while empty. */
  const doPlaceholders = (editor, ctx) => {
    for (const holder of editor.querySelectorAll('[data-slate-placeholder]')) {
      const walker = ctx.doc.createTreeWalker(holder, SHOW_TEXT);
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) doText(tn, ctx);
    }
  };

  const doAttrs = (e, names, ctx) => {
    for (const name of names) {
      const v = e.getAttribute(name);
      if (!v) continue;
      let map = attrs.get(e);
      const rec = map?.get(name);
      if (rec && v === rec.shown) continue;
      const t = translate(v);
      if (t == null) continue;
      if (!map) attrs.set(e, (map = new Map()));
      map.set(name, { original: v, shown: t });
      ctx.wrote?.(e);
      e.setAttribute(name, t);
      stats.renamed++;
    }
  };

  const surface = {
    id: 'tongue',
    keys: ['erisian_tongue'],
    stats,
    scan(root, ctx) {
      const doc = ctx.doc;
      if (!root || root.nodeType !== 1) return;
      const whole = root === doc.body;
      if (whole) {
        prune();
        // catchUps: the app counts the renders too big to scan root by root; each of those is rescanned as
        // a whole page, and has nodes in it that no walk has seen. Without it they would stay untranslated.
        const key = `${ctx.renderKey}|${ctx.settings.tongue_aria}|${ctx.catchUps ?? 0}`;
        if (walkedKey === key) return; // the observer covers everything since the last whole walk
        // Screen-reader labels switched off: put the plain ones back before walking again.
        if (walkedAria && !ctx.settings.tongue_aria) surface.clear();
        walkedKey = key;
        walkedAria = Boolean(ctx.settings.tongue_aria);
      } else if (root.tagName === 'INPUT' || root.tagName === 'TEXTAREA') {
        doAttrs(root, PLACEHOLDER_ONLY, ctx); // the observer reports a changed placeholder on the input itself
        return;
      } else if (offLimits(root) || insideOffLimits(root)) {
        // Slate takes the placeholder out when you type and puts it back when the box is empty again:
        // the observer then reports a node inside the editor.
        const editor = root.closest?.('[data-slate-editor]');
        if (editor) doPlaceholders(editor, ctx);
        return;
      }
      const names = ctx.settings.tongue_aria ? ['placeholder', 'aria-label'] : ['placeholder'];
      doAttrs(root, names, ctx);
      const walker = doc.createTreeWalker(root, SHOW_ELEMENT | SHOW_TEXT, {
        acceptNode(n) {
          if (n.nodeType === 3) return FILTER_ACCEPT;
          if (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') { doAttrs(n, PLACEHOLDER_ONLY, ctx); return FILTER_REJECT; }
          if (offLimits(n)) {
            if (n.hasAttribute('data-slate-editor')) doPlaceholders(n, ctx);
            return FILTER_REJECT;
          }
          doAttrs(n, names, ctx);
          return FILTER_SKIP;
        },
      });
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) doText(tn, ctx);
    },
    clear() {
      for (const tn of touchedTexts) {
        const rec = texts.get(tn);
        if (rec && tn.isConnected && tn.nodeValue === rec.shown) tn.nodeValue = rec.original;
        texts.delete(tn);
      }
      touchedTexts.clear();
      for (const [e, map] of attrs) {
        for (const [name, rec] of map) if (e.isConnected && e.getAttribute(name) === rec.shown) e.setAttribute(name, rec.original);
      }
      attrs.clear();
      walkedKey = null;
      walkedAria = false;
    },
  };
  return surface;
}
