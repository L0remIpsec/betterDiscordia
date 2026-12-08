/**
 * betterDiscordia — bd/tongue.js
 * Feature 34, the Erisian tongue: renames Discord's interface labels in place.
 *
 * Same rules as the typing heresy (feature 25): a text node is changed in place, its original kept,
 * and put back on stop or Greyface if Discord hasn't changed it since. React doesn't mind: it only
 * writes a text node when its own props change, and then the observer translates the new value.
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

/** Is this element (and everything under it) off limits? Property checks only: this runs per element. */
export function offLimits(n) {
  if (SKIP_TAGS.has(n.tagName)) return true;
  const id = n.id;
  if (id && (id.startsWith('message-content-') || id.startsWith('message-accessories-') || id.startsWith('message-reply-context-'))) return true;
  const cl = n.classList;
  if (cl && (cl.contains('bdd') || cl.contains('bdd-root'))) return true;
  if (n.getAttribute('contenteditable') === 'true' || n.hasAttribute('data-slate-editor')) return true;
  return false;
}

const OFF_LIMITS_ANCESTOR = '[id^="message-content-"], [id^="message-accessories-"], [id^="message-reply-context-"], [contenteditable="true"], [data-slate-editor], article, code, pre, .bdd, .bdd-root';

export function createTongue() {
  const texts = new WeakMap(); // text node → { original, shown }
  const touchedTexts = new Set();
  const attrs = new Map(); // element → Map(attr → { original, shown })
  let walkedKey = null;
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
        const key = `${ctx.renderKey}|${ctx.settings.tongue_aria}`;
        if (walkedKey === key) return; // the observer covers everything since the last whole walk
        // Screen-reader labels switched off: put the plain ones back before walking again.
        if (walkedKey && !ctx.settings.tongue_aria && walkedKey.endsWith('|true')) surface.clear();
        walkedKey = key;
      } else if (root.tagName === 'INPUT' || root.tagName === 'TEXTAREA') {
        doAttrs(root, PLACEHOLDER_ONLY, ctx); // the observer reports a changed placeholder on the input itself
        return;
      } else if (offLimits(root) || root.parentElement?.closest(OFF_LIMITS_ANCESTOR)) {
        return;
      }
      const names = ctx.settings.tongue_aria ? ['placeholder', 'aria-label'] : ['placeholder'];
      doAttrs(root, names, ctx);
      const walker = doc.createTreeWalker(root, SHOW_ELEMENT | SHOW_TEXT, {
        acceptNode(n) {
          if (n.nodeType === 3) return FILTER_ACCEPT;
          if (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') { doAttrs(n, PLACEHOLDER_ONLY, ctx); return FILTER_REJECT; }
          if (offLimits(n)) return FILTER_REJECT;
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
    },
  };
  return surface;
}
