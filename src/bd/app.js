/**
 * betterDiscordia — bd/app.js
 * Wires the core, the surfaces and the features together, and takes them all apart again on stop().
 */
import { createEnv, NAME } from './env.js';
import { SEL, THEME_SEL } from './selectors.js';
import { validSetting, validState } from './settings.js';
import { createTongue } from './tongue.js';
import { revelation } from './revelation.js';
import { lookById } from '../data/looks.js';
import { loadSettings, saveSettings, parseHotkey } from './settings.js';
import { ALL_SURFACES } from './surfaces.js';
import * as F from './features.js';
import { chaosSpeak } from './chaos.js';
import { isActive, FEATURES, INTENSITY_NAMES, FEATURE_COUNT } from '../core/intensity.js';
import { toErisian } from '../core/ddate.js';
import { formatDdate, DDATE_TODAY_FORMAT } from '../core/format.js';
import { observancesOn, nextObservance, validateWhollydays } from '../core/holydays.js';
import { WHOLLYDAYS } from '../data/whollydays.js';
import { css } from '../ui/styles.js';
import { showCard } from '../ui/card.js';
import { isOurs } from '../ui/dom.js';
import { buildPanel } from '../ui/panel.js';

const PERSISTED = ['greyface', 'appleDay', 'showerDay', 'earlyApple', 'popeTitle', 'stTibsDay', 'bannerDismissed', 'welcomed', 'lookAnnounced', 'revelation'];

export function createApp(api = globalThis.BdApi, { win = globalThis, now = () => Date.now() } = {}) {
  const env = createEnv(api, win);
  const doc = win.document;
  const app = { env, doc, win, now, renderKey: 0, catchUps: 0, NAME };

  app.settings = loadSettings(env);
  // Saved state is a JSON file anyone can edit, like the settings: anything of the wrong shape is dropped, not trusted.
  const raw = env.load('state', {});
  const saved = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  app.state = { greyface: false, overrides: {}, escalation: { guilds: {} }, ...Object.fromEntries(PERSISTED.filter((k) => k in saved && validState(k, saved[k])).map((k) => [k, saved[k]])) };
  app.persist = () => env.save('state', Object.fromEntries(PERSISTED.map((k) => [k, app.state[k]])));
  let hotkey = parseHotkey(app.settings.greyface_hotkey);
  app.hotkey = (e) => hotkey(e);

  // --- what is on --------------------------------------------------------
  app.active = (key) => {
    const t = now();
    const overrides = {};
    for (const [k, o] of Object.entries(app.state.overrides)) {
      if (o.until > t) overrides[k] = o.value; else delete app.state.overrides[k];
    }
    return isActive(app.settings, key, { greyface: app.state.greyface, boost: (app.state.boostUntil ?? 0) > t ? 5 : 0, overrides });
  };

  // --- the calendar, cached per day -------------------------------------
  const dayKey = (t = now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  let cache = { key: '' };
  const daily = () => {
    const key = `${dayKey()}|${app.renderKey}|${app.active('whollydays_active')}`;
    if (cache.key === key) return cache;
    const orthodoxy = app.settings.leap_year_orthodoxy;
    const wholly = app.active('whollydays_active') ? app.whollydays() : [];
    const today = toErisian(new Date(now()), { orthodoxy });
    cache = {
      key, today,
      observances: observancesOn(today, { whollydays: wholly }),
      next: nextObservance(new Date(now()), { orthodoxy, whollydays: wholly }),
    };
    return cache;
  };
  let customCache = { src: null, list: [] };
  app.whollydays = () => {
    const src = app.settings.custom_whollydays ?? '[]';
    if (customCache.src !== src) {
      let custom = [];
      try { custom = validateWhollydays(JSON.parse(src || '[]')).whollydays; } catch { custom = []; }
      customCache = { src, list: [...WHOLLYDAYS, ...custom] };
    }
    return customCache.list;
  };
  app.today = () => daily().today;
  app.observancesToday = () => daily().observances;
  app.todayActions = () => daily().observances.filter((o) => o.kind === 'whollyday').map((o) => o.action);
  app.nextObservance = () => daily().next;
  app.isUnderwearDay = () => { const d = daily().today; return d.seasonIndex === 3 && d.dayOfSeason === 3; };
  app.isToday = (ms) => dayKey(ms) === dayKey();
  app.stTibsToday = () => app.state.stTibsDay === dayKey() && app.active('st_tibs_mode');
  app.popeTitleToday = () => (app.state.popeTitle?.day === dayKey() ? app.state.popeTitle.title : null);

  // --- features ----------------------------------------------------------
  const fx = F.effects(app);
  app.enigma = F.enigma(app);
  app.odd = F.oddTools(app);
  app.apple = F.apple(app);
  app.composer = F.composer(app);
  app.chaos = chaosSpeak(app);
  const features = {
    fx, enigma: app.enigma, escalation: F.escalation(app), composer: app.composer, chaos: app.chaos, odd: app.odd, apple: app.apple,
    keys: F.keys(app), prover: F.prover(app), title: F.title(app), banner: F.banner(app), widget: F.widget(app),
    look: F.look(app),
  };
  // Standard build only. In the offline build this line, the module and its signature library are compiled out.
  if (__ALLOW_NET_UPDATER__) features.revelation = revelation(app);
  app.revelation = features.revelation ?? null;
  app.look = features.look;
  app.widget = features.widget;
  // Coalesced: a storm of deletions or Apple outcomes recomputes effects once per frame, not once per event.
  let fxQueued = false;
  app.refreshEffects = () => {
    if (fxQueued) return;
    fxQueued = true;
    // Queued before a stop, run after it: do nothing, or the classes and variables stop() just removed come back for good.
    (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(() => { fxQueued = false; if (app.started) env.safe('Effects', () => fx.tick()); });
  };

  // --- surfaces ----------------------------------------------------------
  app.tongue = createTongue();
  const surfaces = [...ALL_SURFACES, app.odd.surface, app.chaos.surface, app.tongue];
  const wasOn = new Map();
  const surfaceOn = (s) => s.keys.some((k) => app.active(k)) && (s.enabled ? s.enabled(app) : true);
  const scanAll = (root) => {
    for (const s of surfaces) if (wasOn.get(s)) env.safe(`Surface ${s.id}`, () => s.scan(root, app));
  };
  // True only between start() and stop(). A settings panel can outlive the app it was built for
  // (BetterDiscord reloads the plugin when its file changes; the console or another plugin manager
  // can open the panel of a disabled plugin), and nothing may paint Discord from a stopped app,
  // because no stop() would ever come to clean it up.
  app.started = false;
  app.reconcile = () => {
    if (!app.started) return;
    for (const s of surfaces) {
      const on = surfaceOn(s);
      if (!on && wasOn.get(s)) env.safe(`Surface ${s.id}`, () => s.clear(app));
      wasOn.set(s, on);
    }
    if (doc.body) scanAll(doc.body);
    env.safe('Effects', () => fx.tick());
    for (const f of [features.look, features.widget, features.title, features.banner, features.apple, features.chaos]) env.safe('Tick', () => f.tick?.());
  };
  app.rerender = () => { app.renderKey++; app.reconcile(); };

  // --- observer: one MutationObserver, batched per frame ----------------
  let observer = null;
  const pending = new Set();
  // Text nodes whose value we just wrote ourselves (badges, typing). Their characterData records are echoes.
  const selfWrites = new WeakSet();
  app.wrote = (textNode) => { selfWrites.add(textNode); win.setTimeout(() => selfWrites.delete(textNode), 0); };
  let scheduled = false;
  const clock = () => win.performance?.now?.() ?? Date.now();
  app.stats = { flushes: 0, totalMs: 0, maxMs: 0, deferred: 0, since: now() };
  const flush = () => {
    scheduled = false;
    if (!app.started) { pending.clear(); return; }
    const t0 = clock();
    let roots = Array.from(pending);
    pending.clear();
    if (roots.length > 150) {
      // A big render. Drop every root that sits inside another one; if that still leaves too many,
      // rescan the page once. catchUps tells a surface that skips repeat whole-page walks (the
      // tongue) that this one is no repeat: it holds nodes nobody has looked at yet.
      const set = new Set(roots);
      roots = roots.filter((r) => { for (let p = r.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true; });
      if (roots.length > 150) { roots = [doc.body]; app.catchUps++; }
    }
    for (let i = 0; i < roots.length; i++) {
      if (roots[i].isConnected) scanAll(roots[i]);
      if (clock() - t0 > 8 && i < roots.length - 1) { // stay under half a frame; finish next frame
        for (const r of roots.slice(i + 1)) pending.add(r);
        app.stats.deferred++;
        schedule();
        break;
      }
    }
    const ms = clock() - t0;
    app.stats.flushes++; app.stats.totalMs += ms; app.stats.maxMs = Math.max(app.stats.maxMs, ms);
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(flush);
  };
  // A change deep inside a divider, message or popout rescans that whole item, so labels never go stale.
  const ITEM = [SEL.divider, SEL.messageItem, SEL.popout, SEL.homeButton, SEL.typing].join(', ');
  const add = (node) => {
    const elmt = node?.nodeType === 1 ? node : node?.parentElement;
    if (!elmt || isOurs(elmt)) return;
    pending.add(elmt.closest?.(ITEM) ?? elmt);
  };
  const onMutations = (records) => {
    for (const m of records) {
      if (m.type === 'characterData' || m.type === 'attributes') {
        if (!selfWrites.has(m.target)) add(m.target);
        continue;
      }
      // Our own insertions and removals are not news: ignore records made only of our nodes,
      // or every decoration would trigger another rescan of the item it decorated.
      const theirs = (n) => !(n.nodeType === 1 && isOurs(n));
      const added = Array.from(m.addedNodes).filter(theirs);
      const removed = Array.from(m.removedNodes).filter(theirs);
      if (!added.length && !removed.length) continue;
      if (!isOurs(m.target)) add(m.target);
      for (const n of added) add(n);
    }
    if (pending.size) schedule();
  };

  // --- ticker: every second for the clock, every fifth for the rest -----
  let ticker = null;
  let beat = 0;
  let lastDay = dayKey();
  const tick = () => env.safe('Tick', () => {
    beat++;
    features.widget.tick();
    if (beat % 5 !== 0) return;
    if (dayKey() !== lastDay) { lastDay = dayKey(); app.renderKey++; }
    app.reconcile();
  });

  // --- Greyface ----------------------------------------------------------
  app.toggleGreyface = () => {
    if (!app.started) return;
    app.state.greyface = !app.state.greyface;
    app.persist();
    app.reconcile();
    if (app.state.greyface) {
      env.toast(`Greyface engaged. Order is restored, for now. ${app.settings.greyface_hotkey} to return to Chaos.`, 'info');
    } else {
      showCard(doc, { title: 'Hail Eris', body: 'Greyface disengaged. Chaos restored.', ms: 5000 });
    }
  };

  // --- settings ----------------------------------------------------------
  app.updateSetting = (id, value) => {
    if (!validSetting(id, value)) return false;
    app.settings = { ...app.settings, [id]: value };
    saveSettings(env, app.settings);
    if (id === 'greyface_hotkey') hotkey = parseHotkey(value);
    if (id === 'apple_of_discord_hue' && app.started) env.addStyle('main', css({ hue: value }));
    app.rerender();
    return true;
  };
  /** @param {{ live?: () => object|null }} [opts] live: the plugin's running app, looked up at each use */
  app.panel = (opts) => buildPanel(app, opts);

  // --- diagnostics: the Pineal Scan --------------------------------------
  app.pinealScan = () => {
    const lines = [];
    const dd = app.today();
    lines.push(formatDdate(dd, DDATE_TODAY_FORMAT));
    lines.push(`Intensity ${app.settings.eristic_intensity} (${INTENSITY_NAMES[app.settings.eristic_intensity] ?? '?'})${app.state.greyface ? ', GREYFACE ENGAGED' : ''}`);
    const on = Object.keys(FEATURES).filter((k) => app.active(k));
    lines.push(`Features running: ${on.length} of ${Object.keys(FEATURES).length}`);
    const st = app.stats; const mins = Math.max(1 / 60, (now() - st.since) / 60000);
    lines.push(`Cost: ${st.flushes} scans in ${mins.toFixed(1)} min, avg ${(st.totalMs / Math.max(1, st.flushes)).toFixed(2)} ms, worst ${st.maxMs.toFixed(1)} ms, ${st.deferred} deferred`);
    lines.push(`Memory: ${win.performance?.memory ? `${Math.round(win.performance.memory.usedJSHeapSize / 1048576)} MB used of ${Math.round(win.performance.memory.jsHeapSizeLimit / 1048576)} MB` : 'not reported'}`);
    lines.push('', 'Discord surfaces found on screen right now:');
    for (const [k, sel] of Object.entries(SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    lines.push('', 'Discord internals:');
    const check = (label, ok) => lines.push(`  ${label.padEnd(18)} ${ok ? 'found' : 'MISSING'}`);
    check('Dispatcher', env.dispatcher());
    check('MessageActions', env.messageActions());
    check('MessageStore', env.store('MessageStore'));
    check('UserStore', env.store('UserStore'));
    check('ChannelStore', env.store('ChannelStore'));
    check('ComponentDispatch', env.componentDispatch());
    check('BdApi.Patcher', api?.Patcher);
    check('BdApi.ContextMenu', api?.ContextMenu?.patch);
    check('BdApi.Data', api?.Data);
    lines.push('', 'The 23 Enigma:');
    const en = app.enigma.status();
    const still = Boolean(app.settings.respect_reduced_motion && win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    lines.push(`  watching messages  ${en.listening ? 'yes (this channel only)' : 'NO: Dispatcher missing, so only the button and the Apple can fire it'}`);
    lines.push(`  tilt               ${!app.active('enigma_23') ? 'off (feature off, or intensity below 4)' : still ? 'held still: the system asks for reduced motion (Chaos › Respect reduced motion)' : 'on'}`);
    lines.push(`  last fired         ${en.last ? `${Math.round((app.now() - en.last.at) / 60000)} min ago, by ${app.enigma.describe(en.last.reasons)}${en.last.tilted ? '' : ', without the tilt'}` : 'not this session'}`);
    lines.push('  fires on           a 23-word message, one sent at 23:23, or one whose ID ends in 23');
    lines.push('', 'Chaos Speak:');
    const cs = app.chaos.status();
    lines.push(`  {chaos} on send    ${!app.active('composer_macros') ? 'off (composer macros are off, or intensity is below 2)' : cs.sending ? 'on' : 'NO: MessageActions or Patcher.instead missing'}`);
    lines.push(`  written under      ${cs.key}`);
    lines.push(`  tongue             ${cs.tongue}`);
    lines.push(`  randomness         ${cs.randomness ? 'found' : 'MISSING: nothing can be sent'}`);
    lines.push('', 'The Look:');
    const lk = app.active('erisian_look') ? lookById(app.look.current()) : null;
    lines.push(`  ${lk ? `${lk.name} (${lk.season === null ? "St. Tib's" : lk.apostle}), mode "${app.settings.look_mode}"` : 'off'}`);
    for (const [k, sel] of Object.entries(THEME_SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    if (lk) {
      // Colours go through Discord's own variables; this shows whether Discord's sidebar actually took one.
      // The sidebar is often see-through, with the colour painted on something around it: report the first
      // background actually painted at or above it, and say whether it is the Look's.
      const side = doc.querySelector(THEME_SEL.sidebar);
      const clear = (c) => !c || c === 'transparent' || /^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/.test(c);
      let got = null;
      let painter = null;
      for (let n = side; n && !got; n = n.parentElement) { const c = win.getComputedStyle?.(n)?.backgroundColor; if (!clear(c)) { got = c; painter = n; } }
      const rgb = (hex) => (/^#[0-9a-f]{6}$/i.test(hex) ? `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})` : hex);
      const want = rgb(lk.palette.base);
      // Newer Discord leaves the sidebar see-through over the app frame, which the Look paints in its floor colour, not its base.
      const taken = ['base', 'floor', 'raised', 'chat'].find((k) => rgb(lk.palette[k]) === got);
      const named = (n) => `<${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${typeof n.className === 'string' && n.className.trim() ? `.${n.className.trim().split(/\s+/)[0]}` : ''}>`;
      // Which element the colour was read from matters: if it is the page itself, nothing nearer is painted
      // and the reading says little about the sidebar (its colour may sit on a child or a layer beside it).
      const where = !painter || painter === side ? '' : painter === doc.body || painter === doc.documentElement ? ', read from the page itself (nothing nearer is painted, so this says little)' : `, painted by ${named(painter)} around it`;
      lines.push(`  sidebar colour     ${!side ? 'no sidebar on screen' : !got ? 'nothing painted behind the sidebar' : `${got}${where}: ${taken ? `the Look's ${taken} colour, taken` : `not one of the Look's (its sidebar colour is ${want})`}`}`);
      // Do the Look's variables reach the sidebar at all? Set here but a different colour above = Discord paints it from a variable the Look doesn't set.
      if (side) {
        const cs = win.getComputedStyle?.(side);
        lines.push(`  its variables      ${['--background-base-lower', '--background-secondary', '--bg-base-secondary'].map((v) => `${v}: ${cs?.getPropertyValue?.(v)?.trim() || 'unset'}`).join(', ')}`);
      }
    }
    lines.push(`  Erisian tongue     ${app.active('erisian_tongue') ? `${app.tongue.stats.renamed} labels renamed this session` : 'off'}`);
    if (__ALLOW_NET_UPDATER__ && app.revelation) {
      const r = app.revelation.status();
      const when = (t) => (t ? `${Math.round((app.now() - t) / 60000)} min ago` : 'never');
      lines.push('', 'Revelations (updates):');
      lines.push(`  mode               ${r.mode}${r.mode === 'off' ? ' (nothing is fetched)' : ', at most every 5 hours'}`);
      lines.push(`  running            ${r.current} (standard build), from github.com/${r.repo}`);
      lines.push(`  release key        ${r.keyed ? 'compiled in: signed releases can be installed' : 'none: can tell you about releases, never install them'}`);
      lines.push(`  last check         ${when(r.lastCheck)}${r.last ? `: ${r.last.text}` : ''}`);
    } else {
      lines.push('', 'Revelations (updates): this build has no network code at all.');
    }
    if (app.safeStart) lines.push('', 'Started in Greyface: the previous start did not survive 23 seconds.');
    const show = (title, log) => {
      if (!log.length) return;
      lines.push('', title);
      for (const e of log.slice(0, 10)) lines.push(`  ${new Date(e.at).toLocaleString()} ${e.feature}: ${e.message}`, ...(e.stack ? e.stack.split('\n').slice(1, 3).map((l) => `      ${l.trim()}`) : []));
    };
    show('Pineal events this session:', env.pinealLog);
    show('Pineal events from the previous session:', env.previousPinealLog);
    return lines.join('\n');
  };

  // --- self-protection ---------------------------------------------------
  const engageGreyface = (title, body) => {
    if (!app.state.greyface) { app.state.greyface = true; app.persist(); app.reconcile(); }
    showCard(doc, { kind: 'warning', title, body, footer: `${app.settings.greyface_hotkey} to try Chaos again. Details in the Pineal Scan.`, ms: 0 });
  };
  env.onMeltdown = (feature) => engageGreyface('betterDiscordia returned to Greyface',
    `23 errors in 23 seconds (last: ${feature}). Everything is switched off so Discord stays usable.`);
  const ours = (x) => /betterDiscordia/i.test(String(x?.stack ?? x?.filename ?? x ?? ''));
  const onError = (e) => { if (ours(e.error) || ours(e.filename)) env.pineal('Uncaught', e.error ?? e.message, { quiet: true }); };
  const onRejection = (e) => { if (ours(e.reason)) env.pineal('Uncaught (async)', e.reason, { quiet: true }); };
  let bootTimer = null;
  let safeTimer = null;

  // --- lifecycle ---------------------------------------------------------
  app.start = () => {
    app.started = true;
    // The saved error log has been read by now (it is this session's "previous session"). Empty it, so the
    // next start reads what happened in this session, not an old entry that nothing has overwritten since.
    env.save('pinealLog', []);
    // Safe start: if the last start never reached 23 seconds (Discord crashed, froze or closed),
    // come up in Greyface rather than risk a crash loop.
    const booting = env.load('booting', null);
    app.safeStart = Boolean(booting && now() - booting < 24 * 3600_000);
    env.save('booting', now());
    bootTimer = win.setTimeout(() => env.save('booting', null), 23_000);
    if (app.safeStart && !app.state.greyface) {
      app.state.greyface = true;
      app.persist();
      safeTimer = win.setTimeout(() => app.started && showCard(doc, {
        kind: 'warning', title: 'betterDiscordia started in Greyface',
        body: "Discord didn't survive the plugin's last start, so everything is off for now.",
        footer: `${app.settings.greyface_hotkey} to try Chaos again. The Pineal Scan shows what went wrong.`, ms: 0,
      }), 1500);
    }
    win.addEventListener('error', onError);
    win.addEventListener('unhandledrejection', onRejection);
    env.addStyle('main', css({ hue: app.settings.apple_of_discord_hue }));
    for (const [name, f] of Object.entries(features)) env.safe(`Start ${name}`, () => f.start?.());
    if (win.MutationObserver && doc.body) {
      observer = new win.MutationObserver(onMutations);
      observer.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['datetime', 'aria-label', 'placeholder'] });
    }
    app.reconcile();
    ticker = win.setInterval(tick, 1000);
    if (!app.state.welcomed) {
      app.state.welcomed = true;
      app.persist();
      showCard(doc, {
        title: 'betterDiscordia is on. Hail Eris.',
        body: `${formatDdate(app.today(), DDATE_TODAY_FORMAT)}. ${FEATURE_COUNT} features are running, none of them necessary.${app.active('erisian_look') ? ` Today's Look: ${lookById(app.look.current())?.name}.` : ''}`,
        footer: `${app.settings.greyface_hotkey} returns you to Greyface. Settings are in BetterDiscord's plugin list.`,
        ms: 23000,
      });
    }
  };

  app.stop = () => {
    app.started = false;
    win.clearInterval(ticker); ticker = null;
    win.clearTimeout(bootTimer); bootTimer = null;
    win.clearTimeout(safeTimer); safeTimer = null;
    env.save('booting', null); // a clean stop is not a crash
    win.removeEventListener('error', onError);
    win.removeEventListener('unhandledrejection', onRejection);
    observer?.disconnect(); observer = null;
    pending.clear();
    for (const [name, f] of Object.entries(features)) env.safe(`Stop ${name}`, () => f.stop?.());
    for (const s of surfaces) env.safe(`Clear ${s.id}`, () => s.clear(app));
    wasOn.clear();
    env.safe('Patcher', () => api?.Patcher?.unpatchAll?.(NAME));
    env.removeStyle('main');
    for (const n of Array.from(doc.querySelectorAll('.bdd-root'))) n.remove();
  };

  return app;
}
