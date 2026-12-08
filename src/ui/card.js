/**
 * betterDiscordia — ui/card.js
 * Floating cards for passages, warnings and Apple results. Bigger than a toast, smaller than a sermon.
 */
import { el } from './dom.js';

export function showCard(doc, { title, body, footer, ms = 15000, kind = 'info' } = {}) {
  let host = doc.querySelector('.bdd-cards');
  if (!host) { host = el(doc, 'div', { cls: ['bdd-root', 'bdd-cards'] }); doc.body.appendChild(host); }
  while (host.children.length >= 3) host.firstElementChild.remove();
  const card = el(doc, 'div', { cls: ['bdd-card', `bdd-card-${kind}`], attrs: { role: 'status' } });
  const close = el(doc, 'button', { cls: 'bdd-card-close', text: '×', title: 'Dismiss', attrs: { type: 'button', 'aria-label': 'Dismiss' } });
  close.addEventListener('click', () => card.remove());
  card.append(close);
  if (title) card.append(el(doc, 'div', { cls: 'bdd-card-title', text: title }));
  if (body) card.append(el(doc, 'div', { cls: 'bdd-card-body', text: body }));
  if (footer) card.append(el(doc, 'div', { cls: 'bdd-card-footer', text: footer }));
  host.append(card);
  if (ms > 0) doc.defaultView?.setTimeout(() => card.remove(), ms);
  return card;
}
