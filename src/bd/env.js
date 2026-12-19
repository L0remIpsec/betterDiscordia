/**
 * betterDiscordia — bd/env.js
 * Everything that touches BdApi or Discord's webpack goes through here, wrapped so a
 * missing API turns one feature off instead of the whole plugin.
 */
export const NAME = 'betterDiscordia';
export const PINEAL = 'For further information, consult your pineal gland.';

export function createEnv(api = globalThis.BdApi, win = globalThis) {
  const doc = win.document;
  const pinealLog = [];
  const lastToast = new Map();
  const moduleCache = new Map();
  const cached = (key, find) => {
    const hit = moduleCache.get(key);
    if (hit && (hit.value || Date.now() - hit.at < 300_000)) return hit.value;
    let value = null;
    try { value = find() ?? null; } catch { value = null; }
    moduleCache.set(key, { value, at: Date.now() });
    return value;
  };
  const recent = [];
  const lastLogged = new Map();
  let lastSave = 0;
  let saveTimer = null;

  const previous = (() => { try { return api?.Data?.load?.(NAME, 'pinealLog') ?? []; } catch { return []; } })();
  const env = {
    api, win, doc, NAME, pinealLog, previousPinealLog: Array.isArray(previous) ? previous : [],

    log: (...a) => win.console?.log?.(`%c[${NAME}]`, 'color:#ffd700;font-weight:bold', ...a),

    load(key, fallback) {
      try { const v = api?.Data?.load?.(NAME, key); return v === undefined || v === null ? fallback : v; } catch { return fallback; }
    },
    save(key, value) {
      try { api?.Data?.save?.(NAME, key, value); } catch (e) { env.pineal('settings', e, { quiet: true }); }
    },

    addStyle(id, css) {
      const full = `${NAME}-${id}`;
      if (api?.DOM?.addStyle) return api.DOM.addStyle(full, css);
      let el = doc.getElementById(full);
      if (!el) { el = doc.createElement('style'); el.id = full; doc.head.appendChild(el); }
      el.textContent = css;
    },
    removeStyle(id) {
      const full = `${NAME}-${id}`;
      if (api?.DOM?.removeStyle) return api.DOM.removeStyle(full);
      doc.getElementById(full)?.remove();
    },

    toast(message, type = 'info') {
      try { api?.UI?.showToast?.(message, { type }); } catch { /* the pineal gland will understand */ }
    },

    /** Record a failure, log the real error, toast the pineal directive at most once per 5 s per feature. */
    pineal(feature, error, { quiet = false } = {}) {
      const entry = { feature, message: String(error?.message ?? error), stack: String(error?.stack ?? '').split('\n').slice(0, 5).join('\n'), at: Date.now() };
      pinealLog.unshift(entry);
      pinealLog.length = Math.min(pinealLog.length, 25);
      // Log at most once per 5 s per feature: DevTools keeps every logged Error (and its stack) in memory.
      const lastLog = lastLogged.get(feature) ?? 0;
      if (entry.at - lastLog > 5000) { lastLogged.set(feature, entry.at); win.console?.error?.(`[${NAME}] ${feature}:`, error); }
      // Persist the log (at most every 5 s) so it survives a Discord crash and shows in the next Pineal Scan.
      const persist = () => { lastSave = Date.now(); saveTimer = null; try { api?.Data?.save?.(NAME, 'pinealLog', pinealLog); } catch { /* */ } };
      if (Date.now() - lastSave > 5000) persist(); else if (!saveTimer) saveTimer = win.setTimeout(persist, 5000);
      // Circuit breaker: 23 events in 23 seconds means something is badly wrong. Return to Greyface.
      recent.push(entry.at);
      while (recent.length && entry.at - recent[0] > 23_000) recent.shift();
      if (recent.length >= 23) { recent.length = 0; try { env.onMeltdown?.(feature); } catch { /* */ } }
      const last = lastToast.get(feature) ?? 0;
      if (!quiet && entry.at - last > 5000) {
        lastToast.set(feature, entry.at);
        env.toast(`${feature}: ${PINEAL}`, 'error');
      }
    },

    /** Run fn; on error, report it and return fallback. */
    safe(feature, fn, fallback) {
      try { return fn(); } catch (e) { env.pineal(feature, e); return fallback; }
    },

    /**
     * Webpack lookups, cached, misses included (re-tried after 5 minutes, Law of Fives).
     * Only BdApi's own getByKeys/getStore: no export-wide searches, which touch every lazy
     * module getter in Discord and are a known way to destabilise it.
     */
    byKeys(...keys) { return cached(`keys:${keys.join(',')}`, () => api?.Webpack?.getByKeys?.(...keys)); },
    store(name) { return cached(`store:${name}`, () => api?.Webpack?.getStore?.(name)); },
    /**
     * Discord's Flux Dispatcher. Discord no longer exports it where a plain key lookup finds it
     * (BetterDiscord itself needs an export-wide search for it now), but every Flux store carries a
     * reference to the Dispatcher it is registered with. So: the key lookup first, then the one a
     * store we already have points at. Still no export-wide search.
     */
    dispatcher() {
      const usable = (d) => (d && typeof d.dispatch === 'function' && typeof d.subscribe === 'function' && typeof d.unsubscribe === 'function' ? d : null);
      const fromStore = (name) => { try { return usable(env.store(name)?._dispatcher); } catch { return null; } };
      return usable(env.byKeys('dispatch', 'subscribe', 'unsubscribe')) ?? fromStore('UserStore') ?? fromStore('MessageStore') ?? fromStore('ChannelStore');
    },
    messageActions() { return env.byKeys('sendMessage', 'editMessage'); },
    componentDispatch() {
      const m = env.byKeys('ComponentDispatch');
      return m?.ComponentDispatch ?? env.byKeys('dispatchToLastSubscribed', 'emitter');
    },
    currentUser() { try { return env.store('UserStore')?.getCurrentUser?.() ?? null; } catch { return null; } },
    message(channelId, messageId) {
      try { return env.store('MessageStore')?.getMessage?.(channelId, messageId) ?? null; } catch { return null; }
    },

    async copy(text) {
      try { if (win.DiscordNative?.clipboard?.copy) { win.DiscordNative.clipboard.copy(text); return true; } } catch { /* fall through */ }
      try { await win.navigator.clipboard.writeText(text); return true; } catch { return false; }
    },

    /**
     * Put text into the chat box, and make sure it got there. In order: Discord's own INSERT_TEXT (if
     * its ComponentDispatch can still be found by key; lately it can't), the text handed to the box as
     * typed input, the text handed to it as a paste, and last the clipboard. Each try is checked: the
     * text has to show up in the box, or the next way is tried.
     *
     * Nothing here writes into the box's DOM. Discord's editor keeps its own copy of what is in the box,
     * and text put in behind its back (execCommand does that) shows but is never sent. The two events
     * are what the editor itself listens for, so it does the inserting, where the cursor was.
     * @param {{ near?: Element }} [opts] near: something in the same form as the box, such as the button that was pressed
     */
    async insertText(text, { near } = {}) {
      const box = (near?.closest?.('form') ?? doc).querySelector?.('[role="textbox"][contenteditable="true"]') ?? null;
      // Compared without white space: an editor makes a block of every line, so the line breaks of what it
      // was handed are not in its text, and an empty line is a zero-width character. Looking for the text
      // as typed would miss it, and the next way would then hand the same words over a second time.
      const squeeze = (t) => String(t).replace(/[\s\uFEFF\u200B]+/g, '');
      const want = squeeze(text);
      const held = () => (box?.isConnected && want ? squeeze(box.textContent) : null);
      const count = (now = held()) => (now === null ? -1 : now.split(want).length - 1);
      const start = held();
      const before = count(start);
      // There if the text is found once more than before, or, should the editor have reshaped some of it
      // (an emoji, a mention), if the box has grown by nearly that much.
      const there = () => { const now = held(); return now !== null && (count(now) > before || now.length - start.length >= want.length * 0.8); };
      const arrived = async () => {
        // A long text takes an editor longer to draw: up to a second for the longest.
        const looks = 8 + Math.min(32, Math.floor(want.length / 100));
        for (let i = 0; i < looks; i++) {
          if (there()) return true;
          await new Promise((done) => win.setTimeout(done, 25));
        }
        return there();
      };
      const ways = [
        () => {
          const cd = env.componentDispatch();
          if (!cd?.dispatchToLastSubscribed) return false;
          cd.dispatchToLastSubscribed('INSERT_TEXT', { plainText: text, rawText: text });
          return true;
        },
        () => env.typeInto(box, text),
        () => env.pasteInto(box, text),
      ];
      for (const way of ways) {
        let tried = false;
        try { tried = way(); } catch { /* the next way */ }
        if (!tried) continue;
        if (before < 0) return 'inserted'; // no box to look in (only INSERT_TEXT gets this far): taken on trust
        if (await arrived()) return 'inserted';
      }
      return (await env.copy(text)) ? 'copied' : 'failed';
    },

    /** Hand an editor text as typed input: the beforeinput event a keyboard's insertText makes. */
    typeInto(editor, text) {
      if (!editor?.isConnected || typeof win.InputEvent !== 'function') return false;
      editor.focus();
      editor.dispatchEvent(new win.InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }));
      return true;
    },

    /** Hand an editor text as a paste. The clipboard itself is not touched: the event carries the text. */
    pasteInto(editor, text) {
      if (!editor?.isConnected || typeof win.ClipboardEvent !== 'function' || typeof win.DataTransfer !== 'function') return false;
      const data = new win.DataTransfer();
      data.setData('text/plain', text);
      editor.focus();
      editor.dispatchEvent(new win.ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
      return true;
    },
  };
  return env;
}
