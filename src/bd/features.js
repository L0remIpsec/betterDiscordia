/**
 * betterDiscordia — bd/features.js
 * Everything that isn't a per-node decoration: global effects, daemons, hooks, the Apple,
 * hotkeys, the prover, the window title, the banner and the panel widget.
 * Each factory returns { start?, stop?, tick? } and gets the app context.
 */
import { SEL, currentLocation } from './selectors.js';
import { el, within, sweep } from '../ui/dom.js';
import { chaoSvg, appleSvg } from '../ui/chao.js';
import { showCard } from '../ui/card.js';
import { toErisian } from '../core/ddate.js';
import { formatDdate } from '../core/format.js';
import { buildODD } from '../core/odd.js';
import { expandMacros, MACROS, EXTRA_MACROS } from '../core/macros.js';
import { enigmaReasons, mentionsHotDogBun } from '../core/omens.js';
import { emptyEscalation, imposeOrder, chaosLevel, chaosEffects } from '../core/escalation.js';
import { rollApple, appleTimeOfDay, POPE_TITLES } from '../core/apple.js';
import { proveFive } from '../core/fives.js';
import { FEATURES } from '../core/intensity.js';
import { randomPassage, PENTABARF } from '../data/principia.js';
import { lookById, LOOK_IDS } from '../data/looks.js';
import { resolveLook, isFeast } from '../core/looks.js';
import { themeCss } from '../ui/theme.js';

// ---------------------------------------------------------------------------
// Global effects: body classes and CSS variables, recomputed every tick.
// ---------------------------------------------------------------------------
export function effects(app) {
  const CLASSES = ['bdd-see-fnords', 'bdd-fives', 'bdd-holyday', 'bdd-halo', 'bdd-center-text', 'bdd-defenestrate', 'bdd-underwear',
    'bdd-comic-sans', 'bdd-desaturate', 'bdd-transform', 'bdd-still', 'bdd-chao-spin'];
  const flag = (cls, on) => { if (app.doc.body.classList.contains(cls) !== Boolean(on)) app.doc.body.classList.toggle(cls, Boolean(on)); };
  const written = new Map();
  const setVar = (name, value) => {
    if (written.get(name) === value) return;
    written.set(name, value);
    app.doc.documentElement.style.setProperty(name, value);
  };
  return {
    tick() {
      const { settings, state } = app;
      const active = (k) => app.active(k);
      const actions = app.todayActions();
      const wholly = active('whollydays_active');
      const t = app.now();
      flag('bdd-still', settings.respect_reduced_motion && app.win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      flag('bdd-see-fnords', active('enable_fnords') && (settings.see_fnords || (state.seeFnordsUntil ?? 0) > t || (wholly && actions.includes('SEE_THE_FNORDS'))));
      flag('bdd-fives', active('law_of_fives'));
      flag('bdd-holyday', active('holyday_banners') && app.observancesToday().length > 0);
      flag('bdd-halo', wholly && actions.includes('HALO_SACRED_CHAO'));
      flag('bdd-center-text', wholly && actions.includes('CENTER_ALIGN_TEXT'));
      flag('bdd-defenestrate', wholly && actions.includes('DEFENESTRATE_MODALS'));
      flag('bdd-underwear', active('underwear_day') && (app.isUnderwearDay() || (wholly && actions.includes('EXPOSE_UNDERGARMENTS'))));
      flag('bdd-chao-spin', !state.greyface && (state.chaoSpinUntil ?? 0) > t);

      const level = active('eristic_escalation')
        ? chaosLevel(state.escalation, currentLocation(app.win.location).guildId, t, settings.escalation_decay_min) : 0;
      const fx = chaosEffects(level);
      const comic = fx.comicSans || (state.comicUntil ?? 0) > t || (wholly && actions.includes('COMIC_SANS'));
      flag('bdd-comic-sans', !state.greyface && comic);
      flag('bdd-desaturate', fx.desaturate > 0);
      // Write a variable only when it changes: a custom property on <html> restyles all of Discord.
      setVar('--bdd-skew', `${fx.skewDeg}deg`);
      setVar('--bdd-desat', String(fx.desaturate));
      setVar('--bdd-hue', settings.apple_of_discord_hue || '#ffd700');
      flag('bdd-skew', fx.skewDeg !== 0);
      flag('bdd-transform', Boolean(state.rotating));
      state.chaosLevel = level;
    },
    stop() {
      written.clear();
      for (const c of [...CLASSES, 'bdd-skew']) app.doc.body.classList.remove(c);
      const root = app.doc.documentElement.style;
      for (const v of ['--bdd-skew', '--bdd-desat', '--bdd-hue', '--bdd-rot']) root.removeProperty(v);
    },
  };
}

// ---------------------------------------------------------------------------
// 15. The 23 Enigma
// ---------------------------------------------------------------------------
const REASON_TEXT = Object.freeze({
  WORDS_23: 'a message of exactly 23 words',
  TIME_23_23: 'a message sent at 23:23',
  SNOWFLAKE_23: "a message whose ID ends in 23",
  BY_APPLE: 'the Golden Apple',
  BY_REQUEST: 'you asked',
});

export function enigma(app) {
  let unsub = null;
  let timer = null;
  let timer2 = null;
  let listening = false;
  const fire = (reasons = ['BY_APPLE'], { force = false } = {}) => {
    const t = app.now();
    const cooldown = Number(app.settings.enigma_cooldown_s ?? 23) * 1000;
    if (!force && t - (app.state.lastEnigma ?? -Infinity) < cooldown) return false;
    app.state.lastEnigma = t;
    const still = app.doc.body.classList.contains('bdd-still');
    const why = REASON_TEXT;
    app.doc.querySelector('.bdd-eris')?.remove();
    const badge = el(app.doc, 'div', { cls: ['bdd-root', 'bdd-eris'], attrs: { role: 'status' }, title: reasons.map((r) => why[r] ?? r).join('; ') });
    badge.innerHTML = `${appleSvg({ size: 23, title: 'Eris' })}<span>23 — Hail Eris${still ? ' (tilt held still: your system asks for reduced motion)' : ''}</span>`;
    app.doc.body.append(badge);
    app.state.lastEnigmaInfo = { at: t, reasons, tilted: !still };
    const root = app.doc.documentElement.style;
    app.win.clearTimeout(timer);
    app.win.clearTimeout(timer2);
    if (!still) {
      // Class first at 0deg, then the angle on the next frame, so the turn is animated rather than a jump.
      app.state.rotating = true;
      root.setProperty('--bdd-rot', '0deg');
      app.doc.body.classList.add('bdd-transform');
      app.win.requestAnimationFrame(() => app.win.requestAnimationFrame(() => { if (app.started && app.state.rotating) root.setProperty('--bdd-rot', '23deg'); }));
    }
    timer = app.win.setTimeout(() => {
      root.setProperty('--bdd-rot', '0deg'); // turn back (0.5 s transition) ...
      badge.remove();
      // ... and only then drop the class, or the way back is a snap.
      timer2 = app.win.setTimeout(() => { app.state.rotating = false; app.refreshEffects(); }, 550);
    }, 2300);
    return { tilted: !still };
  };
  return {
    fire,
    start() {
      const d = app.env.dispatcher();
      if (!d) return app.env.pineal('23 Enigma', new Error('Dispatcher not found'), { quiet: true });
      const handler = (action) => app.env.safe('23 Enigma', () => {
        if (!app.active('enigma_23')) return;
        const msg = action?.message;
        if (!msg) return;
        const here = currentLocation(app.win.location).channelId;
        if ((action.channelId ?? msg.channel_id) !== here) return;
        const reasons = enigmaReasons({ content: msg.content, id: msg.id, timestamp: msg.timestamp });
        if (reasons.length) fire(reasons);
      });
      d.subscribe('MESSAGE_CREATE', handler);
      listening = true;
      unsub = () => { d.unsubscribe('MESSAGE_CREATE', handler); listening = false; };
      return undefined;
    },
    /** For the Pineal Scan. */
    status: () => ({ listening, last: app.state.lastEnigmaInfo ?? null }),
    describe: (reasons) => reasons.map((r) => REASON_TEXT[r] ?? r).join('; '),
    stop() {
      unsub?.(); unsub = null;
      app.win.clearTimeout(timer);
      app.win.clearTimeout(timer2);
      // Removed, not zeroed: this runs after the effects have taken their variables off <html>, and must leave none behind.
      app.doc.documentElement.style.removeProperty('--bdd-rot');
      app.doc.querySelector('.bdd-eris')?.remove();
      app.state.rotating = false;
    },
  };
}

// ---------------------------------------------------------------------------
// 16. The Law of Eristic Escalation
// ---------------------------------------------------------------------------
export function escalation(app) {
  const unsubs = [];
  const guildOf = (action) => action.guildId
    ?? app.env.safe('Escalation', () => app.env.store('ChannelStore')?.getChannel?.(action.channelId)?.guild_id, null) ?? null;
  return {
    start() {
      app.state.escalation = emptyEscalation();
      const d = app.env.dispatcher();
      if (!d) return;
      for (const type of ['MESSAGE_DELETE', 'MESSAGE_DELETE_BULK', 'GUILD_BAN_ADD']) {
        const handler = (action) => app.env.safe('Escalation', () => {
          if (!app.active('eristic_escalation')) return;
          const count = type === 'MESSAGE_DELETE_BULK' ? (action.ids?.length ?? 1) : 1;
          app.state.escalation = imposeOrder(app.state.escalation, guildOf(action), type, app.now(), count, app.settings.escalation_decay_min);
          app.refreshEffects();
        });
        d.subscribe(type, handler);
        unsubs.push(() => d.unsubscribe(type, handler));
      }
    },
    stop() { while (unsubs.length) unsubs.pop()(); },
  };
}

// ---------------------------------------------------------------------------
// 8, 27, 32. Composer: macros and the hot dog bun warning, by patching sendMessage/editMessage.
// ---------------------------------------------------------------------------
export function composer(app) {
  const transform = (content) => {
    let text = content;
    const allowed = [
      ...(app.active('composer_macros') ? MACROS.filter((m) => !EXTRA_MACROS.includes(m)) : []),
      ...(app.active('extra_macros') ? EXTRA_MACROS : []),
    ];
    if (allowed.length) {
      const me = app.env.currentUser();
      text = expandMacros(text, {
        allowed, date: new Date(app.now()), orthodoxy: app.settings.leap_year_orthodoxy, format: app.settings.ddate_format,
        bureau: app.settings.odd_bureau, rank: app.settings.odd_rank, randomBureau: app.settings.odd_random_bureau,
        oddDateStyle: app.settings.odd_date_style, poeeTitle: app.settings.poee_title,
        userName: me?.globalName ?? me?.global_name ?? me?.username, whollydays: app.whollydays(),
      }).text;
    }
    if (app.active('hot_dog_warning') && mentionsHotDogBun(text)) {
      const friday = new Date(app.now()).getDay() === 5;
      showCard(app.doc, {
        kind: 'warning', title: 'Pentabarf IV', body: PENTABARF.IV,
        footer: friday ? `It is Friday. Pentabarf III: ${PENTABARF.III}` : 'Sent anyway. Eris forgives; She also remembers.',
      });
    }
    return text;
  };
  return {
    transform,
    start() {
      const actions = app.env.messageActions();
      const P = app.env.api?.Patcher;
      if (!actions || !P) return app.env.pineal('Composer macros', new Error('MessageActions or Patcher not found'), { quiet: true });
      P.before(app.env.NAME, actions, 'sendMessage', (_, args) => app.env.safe('Composer macros', () => {
        const msg = args[1];
        if (msg && typeof msg.content === 'string') msg.content = transform(msg.content);
      }));
      P.before(app.env.NAME, actions, 'editMessage', (_, args) => app.env.safe('Composer macros', () => {
        const msg = args[2];
        if (msg && typeof msg.content === 'string') msg.content = transform(msg.content);
      }));
    },
    // Patcher.unpatchAll(NAME) runs once, in the app's stop().
  };
}

// ---------------------------------------------------------------------------
// 7. ODD# button in the chat bar and "Copy as Official Discordian Document" in the message menu
// ---------------------------------------------------------------------------
export function oddTools(app) {
  let unpatchMenu = null;
  const stamp = (date = new Date(app.now())) => buildODD({
    bureau: app.settings.odd_bureau, rank: app.settings.odd_rank, randomBureau: app.settings.odd_random_bureau,
    dateStyle: app.settings.odd_date_style, orthodoxy: app.settings.leap_year_orthodoxy, date,
  });
  const surface = {
    id: 'oddButton',
    keys: ['odd_tools'],
    scan(root) {
      for (const bar of within(root, SEL.chatButtons)) {
        if (bar.querySelector('.bdd-odd-button')) continue;
        const b = el(app.doc, 'button', {
          cls: 'bdd-odd-button', text: 'ODD#', title: 'File an Official Discordian Document (Pentabarf II)',
          attrs: { type: 'button', 'aria-label': 'Insert ODD#' },
        });
        b.addEventListener('click', async (e) => {
          e.preventDefault();
          const r = await app.env.insertText(`${stamp()} `, { near: b });
          if (r === 'copied') app.env.toast('ODD# copied to your clipboard. Paste it with ceremony.');
        });
        bar.append(b);
      }
    },
    clear() { sweep(app.doc, '.bdd-odd-button'); },
  };
  return {
    stamp,
    surface,
    start() {
      const CM = app.env.api?.ContextMenu;
      if (!CM?.patch) return app.env.pineal('ODD# menu', new Error('ContextMenu API not found'), { quiet: true });
      unpatchMenu = CM.patch('message', (tree, props) => app.env.safe('ODD# menu', () => {
        if (!app.active('odd_tools')) return;
        const msg = props?.message;
        const channel = props?.channel;
        if (!msg) return;
        const link = `https://discord.com/channels/${channel?.guild_id ?? '@me'}/${msg.channel_id ?? channel?.id}/${msg.id}`;
        const item = CM.buildItem({
          type: 'text', id: 'bdd-odd', label: 'Copy as Official Discordian Document',
          action: async () => {
            const ok = await app.env.copy(`${stamp(new Date(Date.parse(msg.timestamp) || app.now()))} ${link}`);
            app.env.toast(ok ? 'Filed. Your document has been received and lost.' : 'Could not reach the clipboard. Consult your pineal gland.');
          },
        });
        const kids = tree?.props?.children;
        if (Array.isArray(kids)) kids.push(item);
        else if (kids) tree.props.children = [kids, item];
      }));
    },
    stop() { unpatchMenu?.(); unpatchMenu = null; surface.clear(); },
  };
}

// ---------------------------------------------------------------------------
// 20. The Golden Apple
// ---------------------------------------------------------------------------
export function apple(app) {
  const dayKey = (t = app.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const visibleMessages = () => Array.from(app.doc.querySelectorAll(SEL.messageItem)).filter((li) => {
    const r = li.getBoundingClientRect?.();
    return !r || r.height === 0 || (r.bottom > 0 && r.top < (app.win.innerHeight || 1e9));
  });
  const drop = (count = 1) => {
    const lis = visibleMessages().filter((li) => !li.querySelector('.bdd-apple'));
    let dropped = 0;
    for (let i = 0; i < count && lis.length; i++) {
      const li = lis.splice(Math.floor(Math.random() * lis.length), 1)[0];
      const anchor = li.querySelector('.bdd-ddate') ?? li.querySelector(SEL.messageTime) ?? li.querySelector(SEL.messageContent);
      const a = el(app.doc, 'span', {
        cls: 'bdd-apple', title: 'KALLISTI — To The Prettiest One. Click to roll the Apple Table.',
        html: appleSvg({ size: 18 }), attrs: { role: 'button', tabindex: '0' },
      });
      const go = (e) => { e.preventDefault(); e.stopPropagation(); a.remove(); outcome(rollApple()); };
      a.addEventListener('click', go);
      a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
      if (anchor) anchor.after(a); else li.append(a);
      dropped++;
    }
    return dropped;
  };
  const outcome = (row) => app.env.safe('Golden Apple', () => {
    const t = app.now();
    const today = dayKey(t);
    const s = app.state;
    switch (row.id) {
      case 'PRINCIPIA_PASSAGE': {
        const p = randomPassage();
        showCard(app.doc, { title: 'The Golden Apple says', body: p.text, footer: p.source, ms: 23000 });
        break;
      }
      case 'FILE_ODD': {
        const odd = app.odd.stamp();
        app.env.copy(odd);
        showCard(app.doc, { title: 'Filed', body: `${odd}\nYour document has been received and lost.`, footer: 'Also on your clipboard.' });
        break;
      }
      case 'CHAO_SPIN':
        s.chaoSpinUntil = t + 3000;
        showCard(app.doc, { title: 'The Sacred Chao spins', body: 'Five times. Hodge one way, Podge the other.', ms: 5000 });
        break;
      case 'NEW_LOOK': {
        const now = app.look.current();
        const others = LOOK_IDS.filter((id) => id !== now && id !== 'tibs');
        const id = others[Math.floor(Math.random() * others.length)];
        app.look.preview(id, 23 * 60_000);
        break;
      }
      case 'SEE_FNORDS':
        s.seeFnordsUntil = t + 23000;
        showCard(app.doc, { title: 'You can see the fnords', body: 'For 23 seconds. Do not panic.', ms: 23000 });
        break;
      case 'FLIP_FEATURE': {
        const keys = Object.keys(FEATURES).filter((k) => !['golden_apple', 'ddate_timestamps'].includes(k));
        const key = keys[Math.floor(Math.random() * keys.length)];
        const was = app.active(key);
        s.overrides[key] = { value: !was, until: t + 5 * 60_000 };
        showCard(app.doc, { title: 'A feature flipped', body: `Feature ${FEATURES[key].n} (${key}) is ${was ? 'off' : 'on'} for 5 minutes.` });
        app.reconcile();
        break;
      }
      case 'SPLIT_APPLE':
        drop(5);
        showCard(app.doc, { title: 'The apple splits', body: 'Five apples rolled onto five other messages. Each one is clickable.' });
        break;
      case 'POPE_TITLE': {
        const title = POPE_TITLES[Math.floor(Math.random() * POPE_TITLES.length)];
        s.popeTitle = { day: today, title };
        app.persist();
        app.rerender();
        showCard(app.doc, { title: 'Your new title, for today', body: title, footer: 'See your Pope Card.' });
        break;
      }
      case 'ENIGMA_NOW': app.enigma.fire(['BY_APPLE'], { force: true }); break;
      case 'NOTHING': showCard(app.doc, { title: 'Nothing happened', body: 'Are you sure?' }); break;
      case 'EARLY_APPLE':
        s.earlyApple = { day: dayKey(t + 86_400_000), minutes: (s.earlyApple?.minutes ?? 0) + 5 };
        app.persist();
        showCard(app.doc, { title: 'Noted', body: "Tomorrow's apple arrives 5 minutes earlier." });
        break;
      case 'ST_TIBS_MODE':
        s.stTibsDay = today;
        app.persist();
        app.rerender();
        showCard(app.doc, { title: "St. Tib's Day", body: 'Today is now outside time. Nothing counts.' });
        break;
      case 'COMIC_SANS':
        s.comicUntil = t + 23 * 60_000;
        showCard(app.doc, { title: 'Comic Sans', body: 'For 23 minutes. You were warned by nobody.' });
        break;
      default: break;
    }
    app.refreshEffects();
    return row.id;
  });
  return {
    drop, outcome, dayKey,
    tick() {
      if (!app.active('golden_apple')) { sweep(app.doc, '.bdd-apple'); return; }
      const t = app.now();
      const today = dayKey(t);
      const d = new Date(t);
      const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const early = app.state.earlyApple?.day === today ? app.state.earlyApple.minutes : 0;
      if (app.state.appleDay !== today && t >= midnight + appleTimeOfDay(today, early)) {
        if (drop(1)) { app.state.appleDay = today; app.persist(); }
      }
      if (app.active('whollydays_active') && app.todayActions().includes('GOLDEN_APPLE_SHOWER') && app.state.showerDay !== today) {
        if (drop(5)) { app.state.showerDay = today; app.persist(); }
      }
    },
    stop() { sweep(app.doc, '.bdd-apple'); },
  };
}

// ---------------------------------------------------------------------------
// Greyface hotkey and 30. the Kallisti code
// ---------------------------------------------------------------------------
export function keys(app) {
  let buffer = '';
  let boostTimer = null;
  const editable = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName ?? '')
    || t.closest?.('[contenteditable="true"], [role="textbox"]'));
  const onKey = (e) => app.env.safe('Hotkeys', () => {
    if (app.hotkey(e)) { e.preventDefault(); app.toggleGreyface(); return; }
    if (editable(e.target) || e.key?.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-8);
    if (buffer === 'kallisti' && app.active('kallisti_code')) {
      buffer = '';
      app.state.boostUntil = app.now() + 23_000;
      showCard(app.doc, { title: 'KALLISTI', body: 'Intensity 5 for 23 seconds. To the prettiest one.', ms: 23000 });
      app.reconcile();
      app.win.clearTimeout(boostTimer);
      boostTimer = app.win.setTimeout(() => app.reconcile(), 23_100);
    }
  });
  return {
    start() { app.doc.addEventListener('keydown', onKey, true); },
    stop() { app.doc.removeEventListener('keydown', onKey, true); app.win.clearTimeout(boostTimer); boostTimer = null; buffer = ''; },
  };
}

// ---------------------------------------------------------------------------
// 29. The Law of Fives prover: hover a number in a message.
// ---------------------------------------------------------------------------
export function prover(app) {
  let tip = null; let pending = null; let lastToken = ''; let last = 0;
  const hideTip = () => { app.win.clearTimeout(pending); pending = null; tip?.remove(); tip = null; lastToken = ''; };
  const tokenAt = (x, y) => {
    const r = app.doc.caretRangeFromPoint?.(x, y);
    const node = r?.startContainer;
    if (!node || node.nodeType !== 3 || !node.parentElement?.closest(SEL.messageContent) || node.parentElement.closest('.bdd')) return null;
    const s = node.nodeValue; const i = r.startOffset;
    const re = /-?\d+(?:\.\d+)?/g; let m;
    while ((m = re.exec(s))) if (i >= m.index && i <= m.index + m[0].length) return m[0];
    return null;
  };
  const onMove = (e) => {
    if (!app.active('fives_prover')) return hideTip();
    // caretRangeFromPoint forces a layout, so only ask over message text, never elsewhere.
    if (!e.target?.closest?.(SEL.messageContent)) { if (tip || pending) hideTip(); return; }
    const t = app.now(); if (t - last < 150) return; last = t;
    const token = tokenAt(e.clientX, e.clientY);
    if (!token) return hideTip();
    if (token === lastToken && tip) { tip.style.left = `${e.clientX + 15}px`; tip.style.top = `${e.clientY + 15}px`; return; }
    hideTip(); lastToken = token;
    pending = app.win.setTimeout(() => {
      tip = el(app.doc, 'div', { cls: ['bdd-root', 'bdd-proof'], text: proveFive(token) });
      tip.style.left = `${e.clientX + 15}px`; tip.style.top = `${e.clientY + 15}px`;
      app.doc.body.append(tip);
    }, 300);
  };
  return {
    start() { app.doc.addEventListener('mousemove', onMove, { passive: true }); },
    stop() { app.doc.removeEventListener('mousemove', onMove); hideTip(); },
  };
}

// ---------------------------------------------------------------------------
// 23. ddate in the window title
// ---------------------------------------------------------------------------
export function title(app) {
  let obs = null; let suffix = '';
  const base = () => (suffix && app.doc.title.endsWith(suffix) ? app.doc.title.slice(0, -suffix.length) : app.doc.title);
  const apply = () => app.env.safe('ddate title', () => {
    const b = base();
    if (!app.active('ddate_title')) { if (suffix) app.doc.title = b; suffix = ''; return; }
    const next = ` — ${formatDdate(toErisian(new Date(app.now()), { orthodoxy: app.settings.leap_year_orthodoxy }), '%{%A, %B %d%}')}`;
    if (app.doc.title !== b + next) { suffix = next; app.doc.title = b + next; }
  });
  return {
    tick: apply,
    // No observer on <title>: if Discord also reacts to title changes, the two would ping-pong.
    // The 5-second tick re-applies the suffix instead, at most once per tick.
    start() { apply(); },
    stop() { obs?.disconnect(); obs = null; const b = base(); if (suffix) app.doc.title = b; suffix = ''; },
  };
}

// ---------------------------------------------------------------------------
// 6. Holyday banner
// ---------------------------------------------------------------------------
export function banner(app) {
  const remove = () => app.doc.querySelector('.bdd-banner')?.remove();
  return {
    tick() {
      const obs = app.active('holyday_banners') ? app.observancesToday() : [];
      const today = app.apple.dayKey();
      if (!obs.length || app.state.bannerDismissed === today) return remove();
      const text = obs.map((o) => (o.kind === 'st-tibs' ? "Today is St. Tib's Day. It is outside time; nothing counts."
        : o.kind === 'whollyday' ? `Today is ${o.name}. ${o.description ?? ''}`.trim()
          : `Today is ${o.name}, ${o.kind === 'apostle' ? 'Apostle Holyday' : 'Season Holyday'} of ${o.patron}.`)).join(' ');
      const existing = app.doc.querySelector('.bdd-banner');
      if (existing?.dataset.bddKey === `${today}|${text}`) return undefined;
      remove();
      const b = el(app.doc, 'div', { cls: ['bdd-root', 'bdd-banner'], attrs: { role: 'status' } });
      b.dataset.bddKey = `${today}|${text}`;
      b.innerHTML = appleSvg({ size: 20 });
      b.append(el(app.doc, 'span', { text }));
      const x = el(app.doc, 'button', { text: '×', title: 'Dismiss until tomorrow', attrs: { type: 'button', 'aria-label': 'Dismiss' } });
      x.addEventListener('click', () => { app.state.bannerDismissed = today; app.persist(); remove(); });
      b.append(x);
      app.doc.body.append(b);
      return undefined;
    },
    stop: remove,
  };
}

// ---------------------------------------------------------------------------
// 21, 22, 31. Panel widget: Chao clock, Erisian Pomodoro, fnord census
// ---------------------------------------------------------------------------
export function widget(app) {
  const pomo = { phase: 'idle', endsAt: 0 };
  const FOCUS = 25 * 60_000; const BREAK = 5 * 60_000;
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const render = () => app.env.safe('Panel widget', () => {
    const want = ['chao_clock', 'pomodoro', 'fnord_census', 'erisian_look'].filter((k) => app.active(k));
    let w = app.doc.querySelector('.bdd-panel');
    if (!want.length) { w?.remove(); return; }
    const panels = app.doc.querySelector(SEL.panels);
    if (!panels) return;
    if (!w) { w = el(app.doc, 'div', { cls: ['bdd-root', 'bdd-panel'] }); panels.prepend(w); }
    const t = app.now();
    if (pomo.phase !== 'idle' && t >= pomo.endsAt) {
      if (pomo.phase === 'focus') {
        pomo.phase = 'break'; pomo.endsAt = t + BREAK;
        showCard(app.doc, { title: 'Hail Eris', body: 'Five minutes of chaos. You have earned them.', ms: 23000 });
      } else {
        pomo.phase = 'idle';
        showCard(app.doc, { title: 'Back to the grid', body: 'Twenty-five minutes, if you dare.', ms: 15000 });
      }
    }
    const dd = toErisian(new Date(t), { orthodoxy: app.settings.leap_year_orthodoxy });
    const next = app.nextObservance();
    const parts = [];
    if (want.includes('chao_clock')) {
      parts.push(['clock', `${formatDdate(dd, '%{%a, %b %d%}, %Y')} · ${new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
        next ? (next.daysUntil ? `${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? '' : 's'}` : `Today: ${next.name}`) : '']);
    }
    if (want.includes('pomodoro')) {
      parts.push(['pomodoro', pomo.phase === 'idle' ? '\u{1F34E} 25:00' : `${pomo.phase === 'focus' ? '\u{1F34E}' : '\u{1F32D}'} ${mmss(pomo.endsAt - t)}`,
        pomo.phase === 'idle' ? 'Start a 5 × 5 minute Erisian Pomodoro' : 'Click to stop']);
    }
    if (want.includes('fnord_census')) {
      const n = app.doc.querySelectorAll('.bdd-fnord').length;
      parts.push(['census', `Fnords on screen: ${n}`, "You still can't see them."]);
    }
    const look = want.includes('erisian_look') ? lookById(app.look?.current?.()) : null;
    if (look) parts.push(['look', `Look: ${look.name}`, look.season === null ? look.motto : `${look.apostle} presides. ${look.motto}`]);
    const sig = JSON.stringify(parts);
    if (w.dataset.bddKey === sig) return;
    w.dataset.bddKey = sig;
    w.textContent = '';
    for (const [kind, text, hint] of parts) {
      const row = el(app.doc, 'div', { cls: 'bdd-panel-row' });
      if (kind === 'clock') {
        row.insertAdjacentHTML('beforeend', chaoSvg({ size: 16 }));
        row.append(el(app.doc, 'span', { cls: 'bdd-panel-clock', text, title: hint }));
      }
      if (kind === 'pomodoro') {
        const b = el(app.doc, 'button', { cls: 'bdd-pomodoro', text, title: hint, attrs: { type: 'button' } });
        b.addEventListener('click', () => {
          if (pomo.phase === 'idle') { pomo.phase = 'focus'; pomo.endsAt = app.now() + FOCUS; } else pomo.phase = 'idle';
          w.dataset.bddKey = '';
          render();
        });
        row.append(b);
      }
      if (kind === 'census') row.append(el(app.doc, 'span', { cls: 'bdd-census', text, title: hint }));
      if (kind === 'look') row.append(el(app.doc, 'span', { cls: 'bdd-census', text, title: hint }));
      w.append(row);
    }
  });
  return { pomo, tick: render, stop() { app.doc.querySelector('.bdd-panel')?.remove(); } };
}

// ---------------------------------------------------------------------------
// 33, 35. The Looks: one stylesheet, swapped when the season (or weekday, or whim) turns.
// Everything is CSS: Discord's colour and font variables, plus ornaments. Nothing in the DOM.
// ---------------------------------------------------------------------------
export function look(app) {
  let applied = null; // `${id}|${ornaments}|${fonts}|${feast}`
  let shownId = null;
  const startSeed = `${app.now()}`;
  const html = () => app.doc.documentElement;
  const setClasses = (id) => {
    const cl = html().classList;
    for (const c of Array.from(cl)) if (c.startsWith('bdd-look-')) cl.remove(c);
    if (id) { cl.add('bdd-look', `bdd-look-${id}`); } else cl.remove('bdd-look');
  };
  const current = () => {
    const s = app.settings;
    return resolveLook({ mode: s.look_mode, today: app.today(), tibs: app.stTibsToday(), startSeed, preview: app.state.lookPreview, now: app.now() });
  };
  const remove = () => {
    if (!applied) return;
    app.env.removeStyle('look');
    setClasses(null);
    applied = null;
    shownId = null;
  };
  const tick = () => app.env.safe('Looks', () => {
    if (!app.active('erisian_look')) return remove();
    const s = app.settings;
    const id = current();
    const lk = lookById(id);
    if (!lk) return remove();
    const feast = app.active('holyday_feasts') && isFeast(app.today());
    const key = `${id}|${s.look_ornaments}|${s.look_fonts}|${feast}`;
    if (key === applied) return undefined;
    app.env.addStyle('look', themeCss(lk, { ornaments: s.look_ornaments !== false, fonts: s.look_fonts !== false, feast }));
    setClasses(id);
    applied = key;
    const previewing = (app.state.lookPreview?.until ?? 0) > app.now();
    // First install: the welcome card names the Look, so record it quietly.
    if (app.state.lookAnnounced == null && !app.state.welcomed) app.state.lookAnnounced = id;
    if (shownId !== id && !previewing && app.state.lookAnnounced !== id) {
      app.state.lookAnnounced = id;
      app.persist();
      showCard(app.doc, {
        title: lk.season === null ? 'Time stops' : `The Look turns: ${lk.name}`,
        body: lk.motto,
        footer: lk.season === null ? 'Outside Time, until tomorrow.' : `${lk.apostle} presides.`,
        ms: 15000,
      });
    }
    shownId = id;
    return undefined;
  });
  return {
    tick,
    current,
    /** Show another Look for a while (preview button, the Golden Apple). */
    preview(id, ms = 5 * 60_000) {
      if (!lookById(id)) return;
      if (!app.active('erisian_look')) {
        showCard(app.doc, { title: 'No Look to try on', body: 'Seasonal Looks are switched off, or Greyface is on, or the intensity is below 2.', ms: 8000 });
        return;
      }
      app.state.lookPreview = { id, until: app.now() + ms };
      tick();
      const lk = lookById(id);
      showCard(app.doc, { title: `Trying on: ${lk.name}`, body: lk.motto, footer: `For ${Math.round(ms / 60_000)} minutes. Then the season resumes.`, ms: 8000 });
      // No timer: the 5-second rescan notices when the preview runs out.
    },
    endPreview() { app.state.lookPreview = null; tick(); },
    start: tick,
    stop: remove,
  };
}
