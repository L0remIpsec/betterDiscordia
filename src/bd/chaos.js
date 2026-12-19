/**
 * betterDiscordia — bd/chaos.js
 * Chaos Speak inside Discord: {chaos} on the way out, a Decode button on the way in, and the private seed.
 * The cipher and the tongues are in core/chaos.js; nothing here knows how they work.
 *
 * Two promises this file keeps:
 *   - A message that starts with {chaos} goes out encoded or not at all. If it can't be encoded
 *     (too long, no key yet, anything unexpected), the send is refused and the words are handed back.
 *   - What a decoded message says is shown as plain text and nothing else: no markup, no links, no pings.
 */
import { SEL, idsFromMessageItem, idFromContent, currentLocation } from './selectors.js';
import { ourNext } from './surfaces.js';
import { el, within, theirText, sweep } from '../ui/dom.js';
import { appleSvg } from '../ui/chao.js';
import { encode, decode, looksChaotic, STANDARD_KEY, NONCE_BYTES } from '../core/chaos.js';

/** A message that asks for Chaos Speak: {chaos} is the first thing in it. */
export const wantsChaos = (content) => typeof content === 'string' && /^\s*\{chaos\}/.test(content);

/** PBKDF2-HMAC-SHA-512 rounds that turn a seed into a key. Five, twenty-three, five, twenty-three. */
export const STRETCH = 523_523;
const SALT = 'betterDiscordia Chaos Speak v1 seed';
const utf8 = (text) => new TextEncoder().encode(text);

const WHY_NOT = Object.freeze({
  garbled: 'This looks like Chaos Speak, but some of it is not in any tongue this copy knows. Consult your pineal gland.',
  version: 'Written in a newer Chaos Speak than this copy reads.',
  stamp: 'The stamp does not match: this document was altered on the way, or was never official.',
  stamp_sealed: 'Sealed with a different seed than yours, or altered on the way.',
  no_seed: 'Sealed with a private seed. Set the same seed (Settings › Bureaucracy) to read it.',
  no_seed_stretching: 'Still stretching your seed into a key. One moment.',
  no_seed_failed: 'Your seed could not be made into a key here. Consult your pineal gland.',
});

export function chaosSpeak(app) {
  // The private seed, stretched into a key. state: none (no seed set) | stretching | ready | failed
  let seed = { text: '', key: null, state: 'none' };
  let run = 0;
  let timer = null;
  let patched = false;
  const revealed = new Set(); // messages you pressed Decode on, so a re-render doesn't fold them up again

  const wanted = () => String(app.settings.chaos_seed ?? '').normalize('NFKC').trim();

  /** Bring the key in line with the setting. Stretching takes a moment and happens off to the side. */
  const sync = () => {
    const text = wanted();
    if (text === seed.text) return;
    const mine = ++run;
    if (!text) { seed = { text: '', key: null, state: 'none' }; return; }
    const subtle = app.win.crypto?.subtle;
    if (!subtle) { seed = { text, key: null, state: 'failed' }; return; }
    seed = { text, key: null, state: 'stretching' };
    (async () => {
      const material = await subtle.importKey('raw', utf8(text), 'PBKDF2', false, ['deriveBits']);
      const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: utf8(SALT), iterations: STRETCH }, material, 256);
      if (mine !== run) return; // the seed changed, or the plugin stopped, while this was running
      seed = { text, key: new Uint8Array(bits), state: 'ready' };
      if (app.started) app.rerender();
    })().catch((e) => {
      if (mine !== run) return;
      seed = { text, key: null, state: 'failed' };
      app.env.pineal('Chaos Speak', e, { quiet: true });
    });
  };

  const keyFor = (sealed) => (sealed ? (seed.state === 'ready' ? seed.key : null) : STANDARD_KEY);

  /** What you typed after {chaos} → what gets sent, or why it can't be. */
  const outgoing = (content) => {
    const text = content.replace(/^\s*\{chaos\}\s*/, '').trimEnd();
    if (!text) return { ok: false, why: 'There was nothing after {chaos} to say.' };
    const random = app.win.crypto;
    if (typeof random?.getRandomValues !== 'function') return { ok: false, why: 'This Discord has no source of randomness to draw a nonce from.' };
    sync();
    const sealed = seed.text !== '';
    if (sealed && seed.state === 'stretching') return { ok: false, why: 'Your seed is still being stretched into a key. Try again in a moment.' };
    if (sealed && seed.state !== 'ready') return { ok: false, why: 'Your seed could not be made into a key here.' };
    const limit = app.env.currentUser()?.premiumType === 2 ? 4000 : 2000;
    const r = encode({
      text, key: sealed ? seed.key : STANDARD_KEY, sealed, nonce: random.getRandomValues(new Uint8Array(NONCE_BYTES)),
      odd: app.odd.stamp(), form: app.settings.chaos_form, limit,
    });
    if (r.ok) return r;
    if (r.reason === 'too_long') {
      const tongue = app.settings.chaos_form === 'auto' ? 'even as five-letter groups' : 'in the tongue you chose';
      return { ok: false, why: `Too long: ${r.shortest ? `it comes to ${r.shortest} characters ${tongue}` : `far too long ${tongue}`}, and Discord takes ${limit}.` };
    }
    return { ok: false, why: 'It could not be encoded.' };
  };

  /** Not sent. Say why, and give the words back: Discord has emptied the box by now. */
  const refuse = (content, why, edit) => {
    app.env.toast(`Chaos Speak: ${why} Nothing was sent.`, 'error');
    app.win.clearTimeout(timer);
    timer = app.win.setTimeout(async () => {
      if (!app.started) return;
      const r = edit ? ((await app.env.copy(content)) ? 'copied' : 'failed') : await app.env.insertText(content);
      if (r === 'copied') app.env.toast('Your words are on the clipboard.');
    }, 230);
  };

  const guard = (at, edit) => (self, args, original) => {
    const msg = args[at];
    if (!app.started || !msg || !wantsChaos(msg.content) || !app.active('composer_macros')) return original.apply(self, args);
    // From here on the text was meant to be hidden: it goes out encoded, or it does not go out.
    let result = null;
    try { result = outgoing(msg.content); } catch (e) { app.env.pineal('Chaos Speak', e, { quiet: true }); }
    if (result?.ok && looksChaotic(result.content)) {
      msg.content = result.content;
      return original.apply(self, args);
    }
    refuse(msg.content, result?.why ?? 'Something went wrong while encoding it.', edit);
    return Promise.resolve();
  };

  /** Discord's own copy of the message if it has one (the text as it was sent), else what is on screen. */
  const rawOf = (node) => {
    const id = idFromContent(node);
    const channelId = idsFromMessageItem(node.closest(SEL.messageItem))?.channelId ?? currentLocation(app.win.location).channelId;
    const stored = id && channelId ? app.env.message(channelId, id)?.content : null;
    return { id, raw: typeof stored === 'string' ? stored : theirText(node) };
  };

  const note = (text) => el(app.doc, 'div', { cls: 'bdd-chaos-note', text });

  const fill = (box, raw) => {
    const r = decode(raw, keyFor);
    box.textContent = '';
    if (r.ok) {
      // textContent, always: whatever the sender wrote is shown as characters, never as markup.
      box.append(el(app.doc, 'div', { cls: 'bdd-chaos-plain', text: r.text }));
      box.append(note(`Chaos Speak · ${r.sealed ? 'private seed' : 'standard key'} · ${r.header}`));
      return;
    }
    const reason = r.reason === 'no_seed' && seed.state !== 'none' ? `no_seed_${seed.state}` : r.reason === 'stamp' && r.sealed ? 'stamp_sealed' : r.reason;
    box.append(note(WHY_NOT[reason] ?? WHY_NOT.garbled));
  };

  const surface = {
    id: 'chaosSpeak',
    keys: ['composer_macros'],
    scan(root) {
      sync(); // a changed seed is noticed here, not a scan later
      for (const node of within(root, SEL.messageContent)) {
        const { id, raw } = rawOf(node);
        let box = ourNext(node, 'bdd-chaos');
        if (!looksChaotic(raw)) { box?.remove(); continue; }
        const show = Boolean(app.settings.chaos_see_through) || revealed.has(id);
        // Which seed (run counts every change of it) and how far along its key is: a new seed re-reads everything.
        const key = (shown) => `${shown ? 1 : 0}|${run}:${seed.state}|${raw.length}|${raw.slice(-60)}`;
        if (box?.dataset.bddKey === key(show)) continue;
        box?.remove();
        box = el(app.doc, 'div', { cls: 'bdd-chaos' });
        box.dataset.bddKey = key(show);
        if (show) fill(box, raw);
        else {
          const button = el(app.doc, 'button', { cls: 'bdd-chaos-button', title: 'Chaos Speak: read it', attrs: { type: 'button' }, html: appleSvg({ size: 12, title: 'Chaos Speak' }) });
          button.append(el(app.doc, 'span', { text: 'Decode' }));
          const mine = box;
          button.addEventListener('click', (e) => {
            e.preventDefault();
            if (id) { revealed.add(id); if (revealed.size > 523) revealed.delete(revealed.values().next().value); }
            mine.dataset.bddKey = key(true);
            fill(mine, raw);
          });
          box.append(button);
        }
        node.after(box);
      }
    },
    clear() { sweep(app.doc, '.bdd-chaos'); },
  };

  return {
    surface,
    outgoing,
    /** For the Pineal Scan. Never the seed itself. */
    status: () => ({
      randomness: typeof app.win.crypto?.getRandomValues === 'function',
      key: seed.text ? `a private seed (${seed.state})` : 'the standard key',
      tongue: app.settings.chaos_form,
      sending: patched,
    }),
    start() {
      sync();
      const actions = app.env.messageActions();
      const P = app.env.api?.Patcher;
      if (!actions || typeof P?.instead !== 'function') return app.env.pineal('Chaos Speak', new Error('MessageActions or Patcher.instead not found'), { quiet: true });
      // BetterDiscord runs "before" patches first, so the macros have been expanded by the time these see the text.
      P.instead(app.env.NAME, actions, 'sendMessage', guard(1, false));
      P.instead(app.env.NAME, actions, 'editMessage', guard(2, true));
      patched = true;
      return undefined;
    },
    tick: sync,
    stop() {
      run++; // a stretch still running finishes into nothing
      app.win.clearTimeout(timer);
      timer = null;
      seed = { text: '', key: null, state: 'none' };
      revealed.clear();
      patched = false;
      surface.clear();
    },
    // Patcher.unpatchAll(NAME) runs once, in the app's stop().
  };
}
