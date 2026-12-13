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

    /** Insert text into the chat box, or fall back to the clipboard. */
    async insertText(text) {
      const cd = env.componentDispatch();
      try {
        if (cd?.dispatchToLastSubscribed) { cd.dispatchToLastSubscribed('INSERT_TEXT', { plainText: text, rawText: text }); return 'inserted'; }
      } catch { /* fall through */ }
      return (await env.copy(text)) ? 'copied' : 'failed';
    },
  };
  return env;
}
