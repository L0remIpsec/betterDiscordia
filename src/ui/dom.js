/**
 * betterDiscordia — ui/dom.js
 * Small DOM helpers. Rule: we never edit or remove Discord's own nodes. We hide them with an
 * attribute and put our node beside them, so React never finds a stranger where it left its child.
 */
export const HIDE = 'data-bdd-hidden';

export function el(doc, tag, { cls, text, title, attrs, html } = {}) {
  const e = doc.createElement(tag);
  e.classList.add('bdd');
  if (cls) for (const c of [].concat(cls)) e.classList.add(c);
  if (text != null) e.textContent = text;
  if (html != null) e.innerHTML = html; // only ever our own static SVG strings
  if (title) e.title = title;
  if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

/** Elements matching sel inside root, including root itself. */
export function within(root, sel) {
  if (!root || root.nodeType !== 1) return [];
  const out = root.matches?.(sel) ? [root] : [];
  return out.concat(Array.from(root.querySelectorAll(sel)));
}

export const isOurs = (n) => n?.nodeType === 1 && (n.classList?.contains('bdd') || n.closest?.('.bdd-root'));

/** Text of an element ignoring our own nodes. */
export function theirText(node) {
  let t = '';
  for (const c of node.childNodes) {
    if (c.nodeType === 3) t += c.nodeValue;
    else if (c.nodeType === 1 && !c.classList.contains('bdd')) t += theirText(c);
  }
  return t;
}

/** Hide one of Discord's nodes on behalf of a surface (the owner), so clearing one surface never unhides another's. */
export function hide(node, owner) { node.setAttribute(HIDE, owner); }

/** Remove every node of ours matching sel and unhide what `unhide` (an owner id) hid, under root. */
export function sweep(root, sel, { unhide = false } = {}) {
  for (const n of Array.from(root.querySelectorAll(sel))) n.remove();
  if (unhide) for (const n of Array.from(root.querySelectorAll(`[${HIDE}="${unhide}"]`))) n.removeAttribute(HIDE);
}
