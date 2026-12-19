/**
 * @name betterDiscordia
 * @author Thraxx
 * @description A comprehensive and unnecessary Discordian total conversion: five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple and 29 other things nobody needed. Revelations (updates from GitHub) are off until you turn them on. Hail Eris.
 * @version 0.8.0
 * @flavor standard
 * @source https://github.com/L0remIpsec/betterDiscordia
 * @license Kopyleft (All Rites Reversed)
 */
/* Built from src/ by build.mjs. Edit the source, not this file. Fnord. */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: !0 });
}, __copyProps = (to, from, except, desc) => {
  if (from && typeof from == "object" || typeof from == "function")
    for (let key of __getOwnPropNames(from))
      !__hasOwnProp.call(to, key) && key !== except && __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  return to;
};
var __toCommonJS = (mod3) => __copyProps(__defProp({}, "__esModule", { value: !0 }), mod3);

// src/plugin.js
var plugin_exports = {};
__export(plugin_exports, {
  default: () => BetterDiscordia
});
module.exports = __toCommonJS(plugin_exports);

// src/bd/env.js
var NAME = "betterDiscordia", PINEAL = "For further information, consult your pineal gland.";
function createEnv(api = globalThis.BdApi, win = globalThis) {
  let doc = win.document, pinealLog = [], lastToast = /* @__PURE__ */ new Map(), moduleCache = /* @__PURE__ */ new Map(), cached = (key, find) => {
    let hit = moduleCache.get(key);
    if (hit && (hit.value || Date.now() - hit.at < 3e5)) return hit.value;
    let value = null;
    try {
      value = find() ?? null;
    } catch {
      value = null;
    }
    return moduleCache.set(key, { value, at: Date.now() }), value;
  }, recent = [], lastLogged = /* @__PURE__ */ new Map(), lastSave = 0, saveTimer = null, previous = (() => {
    try {
      return api?.Data?.load?.(NAME, "pinealLog") ?? [];
    } catch {
      return [];
    }
  })(), env = {
    api,
    win,
    doc,
    NAME,
    pinealLog,
    previousPinealLog: Array.isArray(previous) ? previous : [],
    log: (...a) => win.console?.log?.(`%c[${NAME}]`, "color:#ffd700;font-weight:bold", ...a),
    load(key, fallback) {
      try {
        let v = api?.Data?.load?.(NAME, key);
        return v ?? fallback;
      } catch {
        return fallback;
      }
    },
    save(key, value) {
      try {
        api?.Data?.save?.(NAME, key, value);
      } catch (e) {
        env.pineal("settings", e, { quiet: !0 });
      }
    },
    addStyle(id, css2) {
      let full = `${NAME}-${id}`;
      if (api?.DOM?.addStyle) return api.DOM.addStyle(full, css2);
      let el2 = doc.getElementById(full);
      el2 || (el2 = doc.createElement("style"), el2.id = full, doc.head.appendChild(el2)), el2.textContent = css2;
    },
    removeStyle(id) {
      let full = `${NAME}-${id}`;
      if (api?.DOM?.removeStyle) return api.DOM.removeStyle(full);
      doc.getElementById(full)?.remove();
    },
    toast(message, type = "info") {
      try {
        api?.UI?.showToast?.(message, { type });
      } catch {
      }
    },
    /** Record a failure, log the real error, toast the pineal directive at most once per 5 s per feature. */
    pineal(feature, error, { quiet = !1 } = {}) {
      let entry = { feature, message: String(error?.message ?? error), stack: String(error?.stack ?? "").split(`
`).slice(0, 5).join(`
`), at: Date.now() };
      pinealLog.unshift(entry), pinealLog.length = Math.min(pinealLog.length, 25);
      let lastLog = lastLogged.get(feature) ?? 0;
      entry.at - lastLog > 5e3 && (lastLogged.set(feature, entry.at), win.console?.error?.(`[${NAME}] ${feature}:`, error));
      let persist = () => {
        lastSave = Date.now(), saveTimer = null;
        try {
          api?.Data?.save?.(NAME, "pinealLog", pinealLog);
        } catch {
        }
      };
      for (Date.now() - lastSave > 5e3 ? persist() : saveTimer || (saveTimer = win.setTimeout(persist, 5e3)), recent.push(entry.at); recent.length && entry.at - recent[0] > 23e3; ) recent.shift();
      if (recent.length >= 23) {
        recent.length = 0;
        try {
          env.onMeltdown?.(feature);
        } catch {
        }
      }
      let last = lastToast.get(feature) ?? 0;
      !quiet && entry.at - last > 5e3 && (lastToast.set(feature, entry.at), env.toast(`${feature}: ${PINEAL}`, "error"));
    },
    /** Run fn; on error, report it and return fallback. */
    safe(feature, fn, fallback) {
      try {
        return fn();
      } catch (e) {
        return env.pineal(feature, e), fallback;
      }
    },
    /**
     * Webpack lookups, cached, misses included (re-tried after 5 minutes, Law of Fives).
     * Only BdApi's own getByKeys/getStore: no export-wide searches, which touch every lazy
     * module getter in Discord and are a known way to destabilise it.
     */
    byKeys(...keys2) {
      return cached(`keys:${keys2.join(",")}`, () => api?.Webpack?.getByKeys?.(...keys2));
    },
    store(name) {
      return cached(`store:${name}`, () => api?.Webpack?.getStore?.(name));
    },
    /**
     * Discord's Flux Dispatcher. Discord no longer exports it where a plain key lookup finds it
     * (BetterDiscord itself needs an export-wide search for it now), but every Flux store carries a
     * reference to the Dispatcher it is registered with. So: the key lookup first, then the one a
     * store we already have points at. Still no export-wide search.
     */
    dispatcher() {
      let usable = (d) => d && typeof d.dispatch == "function" && typeof d.subscribe == "function" && typeof d.unsubscribe == "function" ? d : null, fromStore = (name) => {
        try {
          return usable(env.store(name)?._dispatcher);
        } catch {
          return null;
        }
      };
      return usable(env.byKeys("dispatch", "subscribe", "unsubscribe")) ?? fromStore("UserStore") ?? fromStore("MessageStore") ?? fromStore("ChannelStore");
    },
    messageActions() {
      return env.byKeys("sendMessage", "editMessage");
    },
    componentDispatch() {
      return env.byKeys("ComponentDispatch")?.ComponentDispatch ?? env.byKeys("dispatchToLastSubscribed", "emitter");
    },
    currentUser() {
      try {
        return env.store("UserStore")?.getCurrentUser?.() ?? null;
      } catch {
        return null;
      }
    },
    message(channelId, messageId) {
      try {
        return env.store("MessageStore")?.getMessage?.(channelId, messageId) ?? null;
      } catch {
        return null;
      }
    },
    async copy(text) {
      try {
        if (win.DiscordNative?.clipboard?.copy)
          return win.DiscordNative.clipboard.copy(text), !0;
      } catch {
      }
      try {
        return await win.navigator.clipboard.writeText(text), !0;
      } catch {
        return !1;
      }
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
      let box = (near?.closest?.("form") ?? doc).querySelector?.('[role="textbox"][contenteditable="true"]') ?? null, squeeze = (t) => String(t).replace(/[\s\uFEFF\u200B]+/g, ""), want = squeeze(text), held = () => box?.isConnected && want ? squeeze(box.textContent) : null, count = (now = held()) => now === null ? -1 : now.split(want).length - 1, start = held(), before = count(start), there = () => {
        let now = held();
        return now !== null && (count(now) > before || now.length - start.length >= want.length * 0.8);
      }, arrived = async () => {
        let looks = 8 + Math.min(32, Math.floor(want.length / 100));
        for (let i = 0; i < looks; i++) {
          if (there()) return !0;
          await new Promise((done) => win.setTimeout(done, 25));
        }
        return there();
      }, ways = [
        () => {
          let cd = env.componentDispatch();
          return cd?.dispatchToLastSubscribed ? (cd.dispatchToLastSubscribed("INSERT_TEXT", { plainText: text, rawText: text }), !0) : !1;
        },
        () => env.typeInto(box, text),
        () => env.pasteInto(box, text)
      ];
      for (let way of ways) {
        let tried = !1;
        try {
          tried = way();
        } catch {
        }
        if (tried && (before < 0 || await arrived()))
          return "inserted";
      }
      return await env.copy(text) ? "copied" : "failed";
    },
    /** Hand an editor text as typed input: the beforeinput event a keyboard's insertText makes. */
    typeInto(editor, text) {
      return !editor?.isConnected || typeof win.InputEvent != "function" ? !1 : (editor.focus(), editor.dispatchEvent(new win.InputEvent("beforeinput", { inputType: "insertText", data: text, bubbles: !0, cancelable: !0 })), !0);
    },
    /** Hand an editor text as a paste. The clipboard itself is not touched: the event carries the text. */
    pasteInto(editor, text) {
      if (!editor?.isConnected || typeof win.ClipboardEvent != "function" || typeof win.DataTransfer != "function") return !1;
      let data = new win.DataTransfer();
      return data.setData("text/plain", text), editor.focus(), editor.dispatchEvent(new win.ClipboardEvent("paste", { clipboardData: data, bubbles: !0, cancelable: !0 })), !0;
    }
  };
  return env;
}

// src/bd/selectors.js
var SEL = Object.freeze({
  appMount: "#app-mount",
  messageItem: 'li[id^="chat-messages-"]',
  messageContent: '[id^="message-content-"]',
  messageTime: "time[datetime]",
  divider: '[role="separator"][class*="divider"]',
  dividerContent: '[class*="content"]',
  markdownTimestamp: 'span[class*="timestamp"]',
  numberBadge: '[class*="numberBadge"]',
  typing: '[class*="typing_"], [class*="typingDots"], [class*="typing-"]',
  embed: 'article[class*="embed"]',
  // Profiles: the popout and the full profile. Discord gives these two plain, unhashed class names
  // (user-profile-popout, user-profile-modal-v2) for themes to hold on to; the hashed names after
  // them are the ones it used before, and match nothing now.
  popout: '[class*="user-profile-popout"], [class*="user-profile-modal"], [class*="userPopoutOuter"], [class*="userProfileOuter"], [class*="userPopout_"], [class*="biteSize"]',
  homeButton: '[data-list-item-id="guildsnav___home"]',
  spinner: '[class*="spinner_"]',
  panels: 'section[class*="panels"]',
  chatButtons: 'form [class*="buttons_"]',
  memberItem: '[class*="member_"]',
  dialog: '[role="dialog"]'
}), THEME_SEL = Object.freeze({
  rail: 'nav[class*="guilds"]',
  sidebar: 'div[class^="sidebar_"], div[class*=" sidebar_"]',
  sidebarHeader: 'div[class*="sidebar_"] header',
  chat: 'main[class*="chatContent"]',
  chatWrapper: 'main[class*="chatContent"] [class*="messagesWrapper"]',
  chatScroller: 'main[class*="chatContent"] [class*="scroller"]',
  chatTitle: 'section[class*="title_"]',
  messageList: 'ol[data-list-id="chat-messages"]',
  messageRow: 'li[id^="chat-messages-"]',
  textArea: 'div[class*="channelTextArea_"]',
  channelItem: 'li[class*="containerDefault"]',
  channelName: '[class*="name_"]',
  menu: '[role="menu"]',
  dialog: '[role="dialog"]'
});
function idsFromMessageItem(li) {
  let m = /^chat-messages-(\d+)-(\d+)$/.exec(li?.id ?? "");
  return m ? { channelId: m[1], messageId: m[2] } : null;
}
function idFromContent(el2) {
  let m = /^message-content-(\d+)$/.exec(el2?.id ?? "");
  return m ? m[1] : null;
}
function currentLocation(loc = globalThis.location) {
  let m = /^\/channels\/(@me|\d+)\/?(\d+)?/.exec(loc?.pathname ?? "");
  return m ? { guildId: m[1] === "@me" ? null : m[1], channelId: m[2] ?? null } : { guildId: null, channelId: null };
}

// src/core/ddate.js
var SEASONS = Object.freeze(["Chaos", "Discord", "Confusion", "Bureaucracy", "The Aftermath"]), SEASONS_SHORT = Object.freeze(["Chs", "Dsc", "Cfn", "Bcy", "Afm"]), WEEKDAYS = Object.freeze(["Sweetmorn", "Boomtime", "Pungenday", "Prickle-Prickle", "Setting Orange"]), WEEKDAYS_SHORT = Object.freeze(["SM", "BT", "PD", "PP", "SO"]), APOSTLES = Object.freeze(["Hung Mung", "Dr. Van Van Mojo", "Sri Syadasti", "Zarathud", "The Elder Malaclypse"]), APOSTLE_HOLYDAYS = Object.freeze(["Mungday", "Mojoday", "Syaday", "Zaraday", "Maladay"]), FLUX_HOLYDAYS = Object.freeze(["Chaoflux", "Discoflux", "Confuflux", "Bureflux", "Afflux"]), ST_TIBS = "St. Tib's Day", YOLD_OFFSET = 1166, SEASON_LENGTH = 73, WEEK_LENGTH = 5, ST_TIBS_GREGORIAN_DOY = 60, ORTHODOXIES = Object.freeze(["gregorian", "julian"]), DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function isGregorianLeap(year) {
  return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
function isLeapYear(year, orthodoxy = "gregorian") {
  return assertOrthodoxy(orthodoxy), orthodoxy === "julian" ? mod(year, 4) === 0 : isGregorianLeap(year);
}
function daysInMonth(year, month) {
  return month === 2 && isGregorianLeap(year) ? 29 : DAYS_IN_MONTH[month - 1];
}
function gregorianDayOfYear(year, month, day) {
  return DAYS_BEFORE_MONTH[month - 1] + day + (month > 2 && isGregorianLeap(year) ? 1 : 0);
}
function daysFromCivil(year, month, day) {
  let y = month <= 2 ? year - 1 : year, era = Math.floor(y / 400), yoe = y - era * 400, mp = (month + 9) % 12, doy = Math.floor((153 * mp + 2) / 5) + day - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function civilFromDays(days) {
  let z = days + 719468, era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365), doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), day = doy - Math.floor((153 * mp + 2) / 5) + 1, month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day };
}
function toCivil(input = /* @__PURE__ */ new Date(), { utc = !1 } = {}) {
  if (input instanceof Date || typeof input == "number") {
    let d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) throw new RangeError("Invalid date. For further information, consult your pineal gland.");
    return utc ? { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() } : { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
  if (input && typeof input == "object") {
    let { year, month, day } = input;
    if (![year, month, day].every(Number.isInteger) || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month))
      throw new RangeError(`No such Gregorian date ${year}-${month}-${day}. For further information, consult your pineal gland.`);
    return { year, month, day };
  }
  throw new TypeError("toCivil expects a Date, a millisecond timestamp or { year, month, day }.");
}
function canonicalHolyday(seasonIndex, dayOfSeason) {
  return dayOfSeason === 5 ? APOSTLE_HOLYDAYS[seasonIndex] : dayOfSeason === 50 ? FLUX_HOLYDAYS[seasonIndex] : null;
}
function toErisian(input = /* @__PURE__ */ new Date(), { orthodoxy = "gregorian", utc = !1 } = {}) {
  assertOrthodoxy(orthodoxy);
  let greg = toCivil(input, { utc }), gDoy = gregorianDayOfYear(greg.year, greg.month, greg.day), leap = isLeapYear(greg.year, orthodoxy), base = { yold: greg.year + YOLD_OFFSET, gregorian: greg, orthodoxy, isLeapYear: leap };
  if (leap && gDoy === ST_TIBS_GREGORIAN_DOY)
    return Object.freeze({
      ...base,
      isStTibs: !0,
      dayOfYear: null,
      seasonIndex: null,
      season: null,
      seasonShort: null,
      apostle: null,
      dayOfSeason: null,
      weekdayIndex: null,
      weekday: null,
      weekdayShort: null,
      holyday: ST_TIBS
    });
  let dayOfYear = leap && gDoy > ST_TIBS_GREGORIAN_DOY ? gDoy - 1 : gDoy;
  if (dayOfYear < 1 || dayOfYear > 365)
    throw new RangeError(`Erisian day ${dayOfYear} escaped the 365-day grid. Greyface has been at the code.`);
  let seasonIndex = Math.floor((dayOfYear - 1) / SEASON_LENGTH), dayOfSeason = (dayOfYear - 1) % SEASON_LENGTH + 1, weekdayIndex = (dayOfYear - 1) % WEEK_LENGTH;
  return Object.freeze({
    ...base,
    isStTibs: !1,
    dayOfYear,
    seasonIndex,
    season: SEASONS[seasonIndex],
    seasonShort: SEASONS_SHORT[seasonIndex],
    apostle: APOSTLES[seasonIndex],
    dayOfSeason,
    weekdayIndex,
    weekday: WEEKDAYS[weekdayIndex],
    weekdayShort: WEEKDAYS_SHORT[weekdayIndex],
    holyday: canonicalHolyday(seasonIndex, dayOfSeason)
  });
}
function ordinal(n) {
  let v = n % 100;
  return v >= 11 && v <= 13 ? `${n}th` : n + (["th", "st", "nd", "rd"][n % 10] ?? "th");
}
function mod(a, n) {
  return (a % n + n) % n;
}
function assertOrthodoxy(o) {
  if (!ORTHODOXIES.includes(o)) throw new RangeError(`Unknown orthodoxy "${o}". Schisms available: ${ORTHODOXIES.join(", ")}.`);
}

// src/core/format.js
var DDATE_TODAY_FORMAT = "Today is %{%A, the %e day of %B%} in the YOLD %Y%N%nCelebrate %H", DDATE_DATE_FORMAT = "%{%A, %B %d%}, %Y YOLD", DEFAULT_FORMAT = DDATE_DATE_FORMAT, EXCLAMATIONS = Object.freeze([
  "Hail Eris!",
  "All Hail Discordia!",
  "Kallisti!",
  "Fnord.",
  "Or not.",
  "Five tons of flax!",
  "Consult your pineal gland.",
  "This statement is false.",
  "Pzat!",
  "Wibble.",
  "Or is it?",
  "Hot dogs, no buns.",
  "Every man, woman and child is a Pope.",
  "Greyface wept.",
  "Hodge! Podge!",
  "The Law of Fives is never wrong.",
  "Think for yourself, schmuck!",
  "We Discordians must stick apart.",
  "Nothing is true; everything is permissible.",
  "Did you remember the apple?",
  "Pope says hi.",
  "Bureaucracy is coming.",
  "23 skidoo!",
  "5 tons of flax again!",
  "Fnord!"
]);
function formatDdate(dd, fmt = DEFAULT_FORMAT, { holydays, random = Math.random } = {}) {
  let hol = holydays ?? (dd.holyday && !dd.isStTibs ? [dd.holyday] : []), tibs = dd.isStTibs, out = "", inBraces = !1;
  for (let i = 0; i < fmt.length; i++) {
    let c = fmt[i];
    if (c !== "%") {
      inBraces && tibs || (out += c);
      continue;
    }
    let s = fmt[++i];
    if (s === "{") {
      inBraces = !0, tibs && (out += ST_TIBS);
      continue;
    }
    if (s === "}") {
      inBraces = !1;
      continue;
    }
    if (!(inBraces && tibs))
      switch (s) {
        case "A":
          out += dd.weekday ?? "";
          break;
        case "a":
          out += dd.weekdayShort ?? "";
          break;
        case "B":
          out += dd.season ?? "";
          break;
        case "b":
          out += dd.seasonShort ?? "";
          break;
        case "d":
          out += dd.dayOfSeason ?? "";
          break;
        case "e":
          out += dd.dayOfSeason == null ? "" : ordinal(dd.dayOfSeason);
          break;
        case "Y":
          out += dd.yold;
          break;
        case "H":
          out += hol.join(" and ");
          break;
        case "N":
          if (hol.length === 0) return out;
          break;
        case "n":
          out += `
`;
          break;
        case "t":
          out += "	";
          break;
        case ".":
          out += EXCLAMATIONS[Math.floor(random() * EXCLAMATIONS.length) % EXCLAMATIONS.length];
          break;
        case "%":
          out += "%";
          break;
        case void 0:
          out += "%";
          break;
        // trailing lone %
        default:
          out += "%" + s;
      }
  }
  return out;
}
var DAY = 86400, UNITS = [
  { s: 365 * DAY, one: "year", many: "years" },
  { s: 73 * DAY, one: "season", many: "seasons" },
  { s: 5 * DAY, one: "Erisian week", many: "Erisian weeks" },
  { s: DAY, one: "day", many: "days" }
];
function formatRelative(thenMs, nowMs = Date.now()) {
  let diff = Math.round((thenMs - nowMs) / 1e3), future = diff > 0, abs = Math.abs(diff), wrap = (txt) => future ? `in ${txt}` : `${txt} ago`, n = (v, one, many) => `${v} ${v === 1 ? one : many}`;
  if (abs < 45) return "just now";
  if (abs < 3600) return wrap(n(Math.max(1, Math.round(abs / 60)), "minute", "minutes"));
  if (abs < DAY) return wrap(n(Math.round(abs / 3600), "hour", "hours"));
  let rest = Math.floor(abs / DAY) * DAY, parts2 = [];
  for (let u of UNITS) {
    let v = Math.floor(rest / u.s);
    if (v > 0)
      parts2.push(n(v, u.one, u.many)), rest -= v * u.s;
    else if (parts2.length) break;
    if (parts2.length === 2) break;
  }
  return wrap(parts2.join(" and "));
}

// src/core/odd.js
var BUREAUS = Object.freeze([
  { code: "I", name: "The House of the Apostles of ERIS" },
  { code: "II", name: "The Administry for The Unenlightened Eristic Horde" },
  { code: "III(a)", name: "The Bureau of Epistles" },
  { code: "III(b)", name: "The Bureau of Eristic Affairs" },
  { code: "III(c)", name: "The Bureau of Symbols, Emblems, Certificates and Such" },
  { code: "III(d)", name: "The Bureau of Aneristic Affairs" },
  { code: "III(e)", name: "The Bureau of Dogmas" },
  { code: "IV", name: "The House of the Rising Podge" },
  { code: "V", name: "The House of the Rising Collapse" }
]), RANKS = Object.freeze([
  { degree: 1, label: "1st Degree - Legionnaire Disciple", code: "1,i" },
  { degree: 2, label: "2nd Degree - Legionnaire Deacon", code: "2,ii" },
  // Until 0.7.0 these two were 5,iv (the Principia's own example) and 4,iii. Self-designation is canon,
  // so either still works as a custom rank string; settings saved with the old codes are carried over.
  { degree: 3, label: "3rd Degree - Ordained Priest", code: "3,iii" },
  { degree: 4, label: "4th Degree - High Priest (Polyfather)", code: "4,iv" },
  // self-designated
  { degree: 5, label: "5th Degree - Pope (Default)", code: "5,v" }
  // self-designated
]), DEFAULT_BUREAU = "III(c)", DEFAULT_RANK = "5,v", RESERVED = /[\/;\n\r]/;
function colonDate(input = /* @__PURE__ */ new Date(), { utc = !1 } = {}) {
  let { year, month, day } = toCivil(input, { utc }), p = (n) => String(n).padStart(2, "0");
  return `${p(month)}:${p(day)}:${p((year % 100 + 100) % 100)}`;
}
var ODD_SEASONS = ["Chs", "Dsc", "Cfn", "Bcy", "Aft"];
function erisianOddDate(input = /* @__PURE__ */ new Date(), { utc = !1, orthodoxy = "gregorian" } = {}) {
  let dd = toErisian(input, { utc, orthodoxy });
  return dd.isStTibs ? `Tib${dd.yold}` : `${dd.dayOfSeason}${ODD_SEASONS[dd.seasonIndex]}${dd.yold}`;
}
function buildODD({ bureau = DEFAULT_BUREAU, rank = DEFAULT_RANK, date = /* @__PURE__ */ new Date(), utc = !1, randomBureau = !1, random = Math.random, dateStyle = "colon", orthodoxy = "gregorian" } = {}) {
  let b = randomBureau ? BUREAUS[Math.floor(random() * BUREAUS.length) % BUREAUS.length].code : String(bureau).trim(), r = String(rank).trim();
  if (!b || !r || RESERVED.test(b) || RESERVED.test(r))
    throw new RangeError('Bureau and rank may not be empty or contain "/", ";" or newlines. For further information, consult your pineal gland.');
  let d = dateStyle === "erisian" ? erisianOddDate(date, { utc, orthodoxy }) : colonDate(date, { utc });
  return `ODD# ${b}/${r};${d}`;
}

// src/core/intensity.js
var INTENSITY_NAMES = Object.freeze(["Greyface", "Sweetmorn", "Boomtime", "Pungenday", "Prickle-Prickle", "Setting Orange"]), FEATURES = Object.freeze({
  ddate_timestamps: { level: 1, n: "1-3" },
  holyday_banners: { level: 2, n: 6 },
  odd_tools: { level: 2, n: 7 },
  composer_macros: { level: 2, n: 8 },
  pope_cards: { level: 2, n: 9 },
  sacred_chao: { level: 3, n: 10 },
  enable_fnords: { level: 3, n: 11 },
  law_of_fives: { level: 3, n: 12 },
  whollydays_active: { level: 4, n: 14 },
  enigma_23: { level: 4, n: 15 },
  eristic_escalation: { level: 5, n: 16 },
  underwear_day: { level: 5, n: 17 },
  st_tibs_mode: { level: 5, n: 18 },
  snowflake_numerology: { level: 5, n: 19 },
  golden_apple: { level: 5, n: 20 },
  // Features nobody asked for. Gated by nobody_asked as well.
  pomodoro: { level: 3, n: 21, extra: !0 },
  chao_clock: { level: 3, n: 22, extra: !0 },
  ddate_title: { level: 3, n: 23, extra: !0 },
  quinary_badges: { level: 3, n: 24, extra: !0 },
  typing_heresy: { level: 3, n: 25, extra: !0 },
  pentabarf_disclaimer: { level: 3, n: 26, extra: !0 },
  hot_dog_warning: { level: 3, n: 27, extra: !0 },
  greyface_detector: { level: 3, n: 28, extra: !0 },
  fives_prover: { level: 3, n: 29, extra: !0 },
  kallisti_code: { level: 0, n: 30, extra: !0 },
  // works at any intensity; only Greyface stops it
  fnord_census: { level: 3, n: 31, extra: !0 },
  extra_macros: { level: 3, n: 32, extra: !0 },
  // The total conversion: a Look per season, the Erisian tongue, and feasts on holydays.
  erisian_look: { level: 2, n: 33 },
  erisian_tongue: { level: 3, n: 34 },
  holyday_feasts: { level: 2, n: 35 }
}), FEATURE_COUNT = 35;
function isActive(s, key, { greyface: greyface2 = !1, boost = 0, overrides = {} } = {}) {
  if (greyface2) return !1;
  let f = FEATURES[key];
  return f ? key in overrides ? overrides[key] : Math.max(Number(s.eristic_intensity ?? 5), boost) < f.level ? !1 : f.extra ? !!s.nobody_asked && s[key] !== !1 : s[key] !== !1 : !!s[key];
}

// src/data/looks.js
var svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, " ").trim())}")`, PENTA = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  let a = -Math.PI / 2 + i * 2 * Math.PI / 5;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(" "), grain = (opacity, freq = 0.9) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${opacity} 0"/></filter>
  <rect width="150" height="150" filter="url(#n)"/></svg>`), marble = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">
  <filter id="m"><feTurbulence type="turbulence" baseFrequency="0.004 0.018" numOctaves="4" seed="23" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0.91  0 0 0 0 0.72  0 0 0 0 0.14  0 0 0 0.7 -0.52"/></filter>
  <rect width="300" height="300" filter="url(#m)"/></svg>`), meander = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="25" height="10" viewBox="0 0 25 10">
  <path d="M0 9.5h20V1.5h-15v5h10v-2.5h-5" fill="none" stroke="${c}" stroke-width="1.5"/></svg>`), kallistiWatermark = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120">
  <text x="460" y="100" text-anchor="end" font-family="Constantia, Georgia, serif" font-size="72" letter-spacing="10"
    fill="${c}" fill-opacity="0.05">ΚΑΛΛΙΣΤΙ</text></svg>`), starfield = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="230" height="230">
  ${[
  [12, 40, 0.9],
  [80, 15, 0.6],
  [150, 70, 1.2],
  [200, 20, 0.7],
  [35, 150, 0.8],
  [120, 190, 1],
  [190, 140, 0.6],
  [60, 95, 0.5],
  [215, 210, 0.9],
  [100, 125, 0.4],
  [170, 105, 0.5],
  [5, 215, 0.6],
  [140, 5, 0.5]
].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff4c2" fill-opacity="${(0.25 + r / 3).toFixed(2)}"/>`).join("")}
  <polygon points="${PENTA(160, 160, 3)}" fill="#ffd700" fill-opacity="0.35"/></svg>`), opArt = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460">
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="230" cy="230" r="${10 + i * 10}" fill="none" stroke="#00d4ff" stroke-opacity="${i % 2 ? 0.035 : 0.06}" stroke-width="5"/>`).join("")}
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="300" cy="185" r="${10 + i * 10}" fill="none" stroke="#ff6a00" stroke-opacity="0.03" stroke-width="5"/>`).join("")}</svg>`), checker = (a, b) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">
  <rect width="20" height="20" fill="${a}"/><rect width="10" height="10" fill="${b}"/><rect x="10" y="10" width="10" height="10" fill="${b}"/></svg>`), halftone = (c, o) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"><circle cx="2.5" cy="2.5" r="0.9" fill="${c}" fill-opacity="${o}"/></svg>`), punchHoles = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="230">
  <circle cx="9" cy="115" r="6" fill="#c9b98f" stroke="#a8996f" stroke-width="1"/></svg>`), stamp = (text, c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120">
  <g transform="rotate(-12 150 60)" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="5">
  <rect x="25" y="25" width="250" height="70" rx="5"/>
  <text x="150" y="75" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="36" fill="${c}" fill-opacity="0.13" stroke="none">${text}</text></g></svg>`), appleSprinkle = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="115">
  <g fill="#ffd700" fill-opacity="0.22"><path d="M36 30c-5-4-12-1-11 7s6 12 11 10c5 2 10-3 11-10s-6-11-11-7z"/>
  <path d="M12 85c-3-3-8-1-7 5s4 8 7 7c3 1 6-2 7-7s-4-8-7-5z"/></g></svg>`), SEE_THROUGH = "{chatScroller}, {chatWrapper} { background: transparent !important; }", LOOKS = Object.freeze([
  {
    id: "chaos",
    season: 0,
    name: "The Primordial Soup",
    apostle: "Hung Mung",
    motto: "Before the grid there was the soup, and the soup was delicious.",
    palette: {
      floor: "#07030f",
      base: "#120826",
      chat: "#0f0620",
      raised: "#1d0e3a",
      float: "#160a2e",
      input: "#1f1040",
      hover: "rgba(255, 60, 172, 0.08)",
      selected: "rgba(255, 215, 0, 0.13)",
      text: "#eadcff",
      strong: "#fff4c2",
      muted: "#a48ccf",
      faint: "#6f5a96",
      brand: "#b0127a",
      accent: "#ff3cac",
      accent2: "#ffd700",
      link: "#6ff3ff",
      border: "rgba(164, 140, 207, 0.18)",
      scroll: "#ff3cac",
      selection: "rgba(255, 60, 172, 0.35)",
      scheme: "dark"
    },
    fonts: {
      display: 'Gabriola, "Segoe Script", "Palatino Linotype", "Book Antiqua", Palatino, serif',
      primary: null,
      // Discord's own; Chaos needs no help being unreadable
      code: 'Consolas, "Courier New", monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: radial-gradient(ellipse 60% 45% at 85% 15%, rgba(255, 60, 172, 0.13), transparent 70%),
    radial-gradient(ellipse 55% 50% at 10% 85%, rgba(111, 243, 255, 0.08), transparent 70%),
    radial-gradient(ellipse 35% 30% at 55% 55%, rgba(255, 215, 0, 0.05), transparent 70%), ${starfield} !important;
  background-attachment: local, local, local, local !important; }
${SEE_THROUGH}
{rail} { background: linear-gradient(180deg, #2a0b3d 0%, #07030f 45%, #1a0526 100%) !important; }
{sidebar} { background-image: radial-gradient(ellipse 120% 35% at 50% 0%, rgba(255, 60, 172, 0.12), transparent 70%) !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-size: 1.25em !important; letter-spacing: 0.5px; color: var(--bdd-l-accent2) !important; }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; font-size: 1.2em !important; }
{textArea} { box-shadow: 0 0 0 1px rgba(255, 60, 172, 0.35), 0 0 15px rgba(255, 60, 172, 0.15) !important; border-radius: 10px !important; }
{messageRow}:hover { box-shadow: inset 3px 0 0 var(--bdd-l-accent); }
{menu}, {dialog} { border: 1px solid rgba(255, 60, 172, 0.35) !important; }
`
  },
  {
    id: "discord",
    season: 1,
    name: "The Banquet of the Gods",
    apostle: "Dr. Van Van Mojo",
    motto: "KALLISTI. To the prettiest one. Fight about it.",
    palette: {
      floor: "#170812",
      base: "#22101f",
      chat: "#1b0c19",
      raised: "#2e1529",
      float: "#26111f",
      input: "#321a2e",
      hover: "rgba(232, 185, 35, 0.07)",
      selected: "rgba(232, 185, 35, 0.16)",
      text: "#f3e6d8",
      strong: "#f5c542",
      muted: "#bfa58f",
      faint: "#7d6656",
      brand: "#8a6400",
      accent: "#e8b923",
      accent2: "#7fb069",
      link: "#f5c542",
      border: "rgba(232, 185, 35, 0.22)",
      scroll: "#e8b923",
      selection: "rgba(232, 185, 35, 0.35)",
      scheme: "dark"
    },
    fonts: {
      display: 'Constantia, "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: ${kallistiWatermark("#e8b923")}, ${marble} !important;
  background-position: right 25px bottom 75px, 0 0 !important; background-repeat: no-repeat, repeat !important;
  background-attachment: scroll, local !important; }
${SEE_THROUGH}
{chatTitle} { border-bottom: 10px solid transparent !important; border-image: ${meander("#e8b923")} 0 0 10 0 / 0 0 10px 0 round !important; }
{sidebarHeader} { border-bottom: 10px solid transparent !important; border-image: ${meander("#e8b923")} 0 0 10 0 / 0 0 10px 0 round !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"], {chatTitle} h1, {chatTitle} [class*="title_"] {
  font-family: var(--bdd-l-display) !important; font-variant: small-caps; letter-spacing: 1.5px; color: var(--bdd-l-strong) !important; }
{channelName} { font-variant: small-caps; letter-spacing: 0.5px; }
{rail} { background: linear-gradient(90deg, #170812 0%, #2a1224 100%) !important; box-shadow: inset -2px 0 0 rgba(232, 185, 35, 0.35) !important; }
{textArea} { border: 1px solid rgba(232, 185, 35, 0.4) !important; border-radius: 5px !important; }
{messageRow}:hover { box-shadow: inset 2px 0 0 var(--bdd-l-accent), inset -2px 0 0 var(--bdd-l-accent); }
{menu}, {dialog} { border: 1px solid rgba(232, 185, 35, 0.45) !important; box-shadow: 0 0 0 5px rgba(232, 185, 35, 0.06), 0 10px 30px rgba(0, 0, 0, 0.5) !important; }
`
  },
  {
    id: "confusion",
    season: 2,
    name: "The House of Maybe",
    apostle: "Sri Syadasti",
    motto: "It may be so. It may not be so. It may be so and not so. Click anyway.",
    palette: {
      floor: "#0c0420",
      base: "#1a0b3d",
      chat: "#140733",
      raised: "#261257",
      float: "#1f0e48",
      input: "#2a1460",
      hover: "rgba(182, 255, 0, 0.08)",
      selected: "rgba(0, 212, 255, 0.16)",
      text: "#f0ecff",
      strong: "#b6ff00",
      muted: "#b9a7ff",
      faint: "#7b68c4",
      brand: "#c2410c",
      accent: "#ff6a00",
      accent2: "#00d4ff",
      link: "#b6ff00",
      border: "rgba(255, 106, 0, 0.3)",
      scroll: "#00d4ff",
      selection: "rgba(182, 255, 0, 0.35)",
      scheme: "dark"
    },
    fonts: {
      display: 'Bahnschrift, Impact, "Arial Narrow", "Arial Black", sans-serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important; background-image: ${opArt} !important; background-attachment: local !important; }
${SEE_THROUGH}
{rail} { background: ${checker("#0c0420", "#1a0b3d")} !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; text-transform: uppercase; letter-spacing: 2px; color: var(--bdd-l-accent) !important; transform: rotate(-1deg); }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; color: var(--bdd-l-strong) !important; transform: rotate(0.7deg); }
/* Five fonts, round and round. Which one is the real channel name? It may be so. */
{channelItem}:nth-child(5n+1) {channelName} { font-family: Bahnschrift, Impact, sans-serif; }
{channelItem}:nth-child(5n+2) {channelName} { font-family: Georgia, serif; font-style: italic; }
{channelItem}:nth-child(5n+3) {channelName} { font-family: Consolas, "Courier New", monospace; }
{channelItem}:nth-child(5n+4) {channelName} { font-family: "Segoe Print", "Comic Sans MS", cursive; }
{channelItem}:nth-child(5n+5) {channelName} { font-family: "Palatino Linotype", Palatino, serif; font-variant: small-caps; }
{messageList} > {messageRow}:nth-child(even) { background: linear-gradient(90deg, rgba(0, 212, 255, 0.045), transparent 60%); }
{messageList} > {messageRow}:nth-child(odd) { background: linear-gradient(270deg, rgba(255, 106, 0, 0.04), transparent 60%); }
{textArea} { border-radius: 5px 25px 5px 25px !important; box-shadow: 3px 3px 0 var(--bdd-l-accent), -3px -3px 0 var(--bdd-l-accent2) !important; }
{menu}, {dialog} { box-shadow: 5px 5px 0 var(--bdd-l-accent), -5px -5px 0 var(--bdd-l-accent2) !important; }
`
  },
  {
    id: "bureaucracy",
    season: 3,
    name: "The Office of Zarathud",
    apostle: "Zarathud",
    motto: "Your document has been received and lost. Please take a number. The number is 23.",
    palette: {
      floor: "#c9b98f",
      base: "#e3d4a8",
      chat: "#f6f1e1",
      raised: "#fffaf0",
      float: "#fbf6e8",
      input: "#fffdf6",
      hover: "rgba(31, 58, 147, 0.06)",
      selected: "rgba(255, 230, 0, 0.38)",
      text: "#2a2418",
      strong: "#1a1a1a",
      muted: "#5c533f",
      faint: "#8a7f66",
      brand: "#b3001b",
      accent: "#b3001b",
      accent2: "#1f3a93",
      link: "#1f3a93",
      border: "rgba(42, 36, 24, 0.25)",
      scroll: "#8a7f66",
      selection: "rgba(255, 230, 0, 0.55)",
      scheme: "light"
    },
    fonts: {
      display: '"Courier New", Courier, monospace',
      primary: 'Consolas, "Lucida Console", "Courier New", monospace',
      code: '"Courier New", Courier, monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: ${stamp("RECEIVED", "#b3001b")},
    linear-gradient(90deg, transparent 62px, rgba(179, 0, 27, 0.35) 62px, rgba(179, 0, 27, 0.35) 64px, transparent 64px),
    ${punchHoles},
    repeating-linear-gradient(180deg, transparent 0, transparent 24px, rgba(31, 58, 147, 0.12) 24px, rgba(31, 58, 147, 0.12) 25px) !important;
  background-position: right 25px bottom 90px, 0 0, 0 0, 0 0 !important;
  background-repeat: no-repeat, no-repeat, repeat-y, repeat !important;
  background-attachment: scroll, local, local, local !important; }
${SEE_THROUGH}
{rail} { background: repeating-linear-gradient(180deg, #c9b98f 0, #c9b98f 5px, #bfae82 5px, #bfae82 6px) !important; }
{sidebar} { background-image: linear-gradient(180deg, #d8c690 0, #d8c690 5px, transparent 5px) !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-weight: 700 !important; text-transform: uppercase; letter-spacing: 1px; }
{sidebarHeader}::after { content: "FORM 23-B · IN TRIPLICATE"; position: absolute; right: 10px; bottom: 2px; font: 700 9px/1 "Courier New", monospace; color: #b3001b; opacity: 0.6; pointer-events: none; }
{sidebarHeader} { position: relative; }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; font-weight: 700 !important; text-transform: uppercase; }
{messageRow}:hover { background: rgba(255, 230, 0, 0.22) !important; }
{textArea} { border: 1px solid #2a2418 !important; border-radius: 0 !important; box-shadow: 3px 3px 0 rgba(42, 36, 24, 0.25) !important; }
{menu}, {dialog} { border: 1px solid #2a2418 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 rgba(42, 36, 24, 0.3) !important; }
`
  },
  {
    id: "aftermath",
    season: 4,
    name: "The Photocopied Principia",
    apostle: "The Elder Malaclypse",
    motto: "All Rites Reversed. Reprint what you like. Toner not included.",
    palette: {
      floor: "#000000",
      base: "#0e0e0e",
      chat: "#141414",
      raised: "#1c1c1c",
      float: "#111111",
      input: "#1e1e1e",
      hover: "rgba(255, 255, 255, 0.05)",
      selected: "rgba(255, 215, 0, 0.13)",
      text: "#e9e5da",
      strong: "#ffffff",
      muted: "#9c978b",
      faint: "#66625a",
      brand: "#4a4a4a",
      accent: "#f2efe6",
      accent2: "#ffd700",
      link: "#ffd700",
      border: "rgba(233, 229, 218, 0.22)",
      scroll: "#e9e5da",
      selection: "rgba(255, 255, 255, 0.3)",
      scheme: "dark"
    },
    fonts: {
      display: '"Ink Free", "Segoe Print", "Comic Sans MS", cursive',
      primary: null,
      code: '"Courier New", Courier, monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: radial-gradient(ellipse 80% 60% at 100% 0%, rgba(255, 255, 255, 0.05), transparent 70%), ${halftone("#e9e5da", 0.06)}, ${grain(0.55)} !important;
  background-attachment: local, local, local !important; }
${SEE_THROUGH}
{rail} { background: #000 ${grain(0.6)} !important; box-shadow: inset -1px 0 0 rgba(233, 229, 218, 0.35) !important; }
{sidebar} { background-image: ${grain(0.45)} !important; }
{sidebarHeader} h2, {sidebarHeader} [class*="name_"] { font-family: var(--bdd-l-display) !important; font-size: 1.15em !important; transform: rotate(-1.5deg); }
{chatTitle} h1, {chatTitle} [class*="title_"] { font-family: var(--bdd-l-display) !important; transform: rotate(1deg); background: #f2efe6; color: #000 !important; padding: 0 5px; }
{channelItem}:nth-child(odd) {channelName} { transform: rotate(-0.4deg); }
{channelItem}:nth-child(even) {channelName} { transform: rotate(0.4deg); }
{textArea} { border: 2px dashed rgba(233, 229, 218, 0.45) !important; border-radius: 0 !important; }
{menu}, {dialog} { border: 2px solid #e9e5da !important; border-radius: 0 !important; box-shadow: 5px 5px 0 #000, 6px 6px 0 #e9e5da !important; }
{messageRow}:hover { box-shadow: inset 3px 0 0 #e9e5da; }
`
  },
  {
    id: "tibs",
    season: null,
    name: "Outside Time",
    apostle: "nobody, because nothing counts today",
    motto: "St. Tib's Day. It doesn't count. Neither does anything you say.",
    palette: {
      floor: "#d9dde3",
      base: "#e8ebef",
      chat: "#f7f8fa",
      raised: "#ffffff",
      float: "#ffffff",
      input: "#ffffff",
      hover: "rgba(138, 125, 255, 0.08)",
      selected: "rgba(255, 138, 216, 0.2)",
      text: "#2b2f36",
      strong: "#000000",
      muted: "#585e6b",
      faint: "#8b93a1",
      brand: "#5a4dff",
      accent: "#8a7dff",
      accent2: "#ff8ad8",
      link: "#5a4dff",
      border: "rgba(43, 47, 54, 0.15)",
      scroll: "#8a7dff",
      selection: "rgba(138, 125, 255, 0.3)",
      scheme: "light"
    },
    fonts: {
      display: '"Segoe UI Light", "Segoe UI", Helvetica, Arial, sans-serif',
      primary: null,
      code: 'Consolas, "Courier New", monospace'
    },
    ornaments: `
{chat} { background-color: var(--bdd-l-chat) !important;
  background-image: linear-gradient(115deg, rgba(138, 125, 255, 0.07), rgba(255, 138, 216, 0.07) 40%, rgba(111, 243, 255, 0.07) 70%, rgba(255, 215, 0, 0.06)) !important;
  background-attachment: scroll !important; }
${SEE_THROUGH}
{rail} { background: linear-gradient(180deg, #e6e0ff, #ffe0f4 50%, #dff9ff) !important; }
.bdd-ddate, .bdd-ddate-divider { text-decoration: line-through; text-decoration-color: var(--bdd-l-accent2); opacity: 0.6; }
{messageRow} { opacity: 0.9; }
`
  }
]), LOOK_IDS = Object.freeze(LOOKS.map((l) => l.id)), SEASON_LOOKS = Object.freeze(LOOKS.filter((l) => l.season !== null).sort((a, b) => a.season - b.season).map((l) => l.id)), lookById = (id) => LOOKS.find((l) => l.id === id) ?? null, FEAST_CSS = `
{rail} { position: relative; }
{rail}::after { content: ""; position: absolute; inset: 0; background: ${appleSprinkle}; pointer-events: none; z-index: 5; }
/* A gilded frame round the whole window. Drawn on a fixed overlay, since Discord's panels cover #app-mount's own edges. */
#app-mount::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 1004;
  box-shadow: inset 0 0 0 2px var(--bdd-hue), inset 0 0 0 5px color-mix(in srgb, var(--bdd-hue) 25%, transparent); }
`;

// src/bd/settings.js
var LOOK_OPTIONS = Object.freeze([
  { label: "Follow the season (Chaos → The Aftermath)", value: "season" },
  { label: "A new Look every Erisian weekday", value: "weekday" },
  { label: "Surprise me every time Discord starts", value: "start" },
  ...LOOKS.map((l) => ({ label: `Always: ${l.name} (${l.season === null ? "St. Tib's" : l.apostle})`, value: l.id }))
]), SCHEMA = Object.freeze([
  { id: "chaos", name: "Chaos", settings: [
    { id: "eristic_intensity", type: "slider", min: 0, max: 5, step: 1, value: 5, name: "Eristic Intensity", note: "Five levels of unnecessary. 0 is Greyface.", labels: INTENSITY_NAMES },
    { id: "greyface_hotkey", type: "keybind", value: "Ctrl+Shift+5", name: "Return to Greyface hotkey", note: "Turns every effect off at once. Press again to return." },
    { id: "respect_reduced_motion", type: "switch", value: !0, name: "Respect reduced motion", note: "If your OS asks for less motion, spins and rotations become still versions." },
    {
      id: "revelations",
      type: "dropdown",
      value: "off",
      name: "Revelations (updates)",
      note: `Off: nothing is ever fetched. Otherwise betterDiscordia asks GitHub for new releases at most every 5 hours. "Install" only installs releases signed with Thraxx's key.`,
      options: [
        { label: "Off", value: "off" },
        { label: "Tell me when one is out", value: "notify" },
        { label: "Install them automatically (signed releases only)", value: "install" }
      ]
    }
  ] },
  { id: "time", name: "Time", settings: [
    { id: "ddate_timestamps", type: "switch", value: !0, name: "ddate timestamps, dividers and <t:> tags", note: "Features 1-3." },
    { id: "ddate_format", type: "text", value: DEFAULT_FORMAT, name: "ddate format", note: "%A %a %B %b %d %e %Y %H %N %n %t %{ %} %. — see README." },
    { id: "leap_year_orthodoxy", type: "dropdown", value: "gregorian", name: "Leap-year orthodoxy", options: [{ label: "Gregorian (modern ddate)", value: "gregorian" }, { label: "Julian (Principia, page 00034)", value: "julian" }] },
    { id: "show_gregorian_tooltip", type: "switch", value: !0, name: "Gregorian date on hover", note: "So you can still find a deadline." },
    { id: "discordian_relative_time", type: "switch", value: !0, name: "Relative times in Erisian weeks and seasons" },
    { id: "holyday_banners", type: "switch", value: !0, name: "Holyday banners" },
    { id: "st_tibs_mode", type: "switch", value: !0, name: "St. Tib's anomaly mode" }
  ] },
  { id: "bureaucracy", name: "Bureaucracy", settings: [
    { id: "odd_tools", type: "switch", value: !0, name: "ODD# button and context menu" },
    { id: "odd_bureau", type: "dropdown", value: DEFAULT_BUREAU, name: "Bureau", options: BUREAUS.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.code })) },
    { id: "odd_rank", type: "dropdown", value: DEFAULT_RANK, name: "Rank", options: RANKS.map((r) => ({ label: r.label, value: r.code })) },
    { id: "odd_random_bureau", type: "switch", value: !1, name: "Random bureau on every stamp" },
    { id: "odd_date_style", type: "dropdown", value: "colon", name: "ODD# date style", options: [{ label: "Colon (11:03:26)", value: "colon" }, { label: "Principia's own (15Aft3192)", value: "erisian" }] },
    { id: "poee_title", type: "text", value: "Pope", name: "Your title", note: "Goes before your name on your Pope Card and in {hail}." },
    { id: "composer_macros", type: "switch", value: !0, name: "Composer macros", note: "{ddate} {yold} {odd} {holyday} {hail} {pope} {quote}, and {chaos} at the start of a message to send it in Chaos Speak." },
    { id: "chaos_see_through", type: "switch", value: !1, name: "See through Chaos Speak", note: "Decodes Chaos Speak as it appears. Off: each such message gets a Decode button." },
    { id: "chaos_form", type: "dropdown", value: "auto", name: "Chaos Speak tongue", note: "Sentences hold about 19 words of yours, word salad about 42, five-letter groups about 164. Twice that with Nitro.", options: [
      { label: "The most words that fit", value: "auto" },
      { label: "Sentences only", value: "sentences" },
      { label: "Word salad only", value: "salad" },
      { label: "Five-letter groups only", value: "fives" }
    ] },
    { id: "chaos_seed", type: "text", value: "", name: "Chaos Speak private seed", note: "Empty: the standard key, which every copy of the plugin has. Filled in: only people who set the same seed can read what you send. It is kept as plain text in BetterDiscord's data file." },
    { id: "pope_cards", type: "switch", value: !0, name: "Pope Cards on profiles" }
  ] },
  { id: "symbols", name: "Symbols", settings: [
    { id: "sacred_chao", type: "switch", value: !0, name: "Sacred Chao icons" },
    { id: "apple_of_discord_hue", type: "color", value: "#ffd700", name: "Apple of Discord hue" },
    { id: "enable_fnords", type: "switch", value: !0, name: "Fnords" },
    { id: "see_fnords", type: "switch", value: !1, name: "See the fnords" },
    { id: "fnord_rate", type: "slider", min: 0, max: 0.25, step: 0.01, value: 0.05, name: "Fnords per word" },
    { id: "law_of_fives", type: "switch", value: !0, name: "Law of Fives highlights" },
    { id: "erisian_look", type: "switch", value: !0, name: "Seasonal Looks (the whole theme)", note: "Five Looks, one per season and its apostle, and a sixth for St. Tib's Day." },
    { id: "look_mode", type: "dropdown", value: "season", name: "Which Look", options: LOOK_OPTIONS },
    { id: "look_ornaments", type: "switch", value: !0, name: "Textures and ornaments", note: "Off leaves just the colours and fonts." },
    { id: "look_fonts", type: "switch", value: !0, name: "Themed fonts", note: "Fonts that ship with Windows, with fallbacks. Nothing is downloaded." },
    { id: "holyday_feasts", type: "switch", value: !0, name: "Feasts on holydays", note: "Golden apples rain on the server rail on Apostle and Flux holydays." },
    { id: "erisian_tongue", type: "switch", value: !0, name: "The Erisian tongue", note: "Renames Discord's buttons, menus and labels. Message text is never touched. Ctrl+Shift+5 shows the plain words." },
    { id: "tongue_aria", type: "switch", value: !1, name: "Rename screen-reader labels too", note: "Off keeps Discord's aria-labels plain, so a screen reader still says what a button does." }
  ] },
  { id: "mindfuck", name: "Mindfuck", settings: [
    { id: "whollydays_active", type: "switch", value: !0, name: "Whollyday effects" },
    { id: "custom_whollydays", type: "textarea", value: "[]", name: "Custom whollydays (JSON)", note: '[{"name":"Thraxx Day","season":"Aftermath","day":15,"action":"GOLDEN_APPLE_SHOWER"}]' },
    { id: "enigma_23", type: "switch", value: !0, name: "23 Enigma" },
    { id: "enigma_cooldown_s", type: "number", min: 0, max: 2323, value: 23, name: "23 Enigma cooldown (seconds)" },
    { id: "eristic_escalation", type: "switch", value: !0, name: "Law of Eristic Escalation" },
    { id: "escalation_decay_min", type: "number", min: 1, max: 525, value: 5, name: "Chaos decay (minutes per level)" },
    { id: "underwear_day", type: "switch", value: !0, name: "Multiversal Underwear Day" },
    { id: "snowflake_numerology", type: "switch", value: !0, name: "Snowflake numerology" },
    { id: "golden_apple", type: "switch", value: !0, name: "The Golden Apple" },
    { id: "nobody_asked", type: "switch", value: !0, name: "Things nobody asked for", note: "You know what you did." }
  ] }
]), DEFAULTS = Object.freeze(Object.fromEntries(SCHEMA.flatMap((c) => c.settings.map((s) => [s.id, s.value])))), BY_ID = new Map(SCHEMA.flatMap((c) => c.settings.map((s) => [s.id, s])));
function validSetting(id, value) {
  let s = BY_ID.get(id);
  if (!s) return !0;
  switch (s.type) {
    case "switch":
      return typeof value == "boolean";
    case "slider":
    case "number":
      return typeof value == "number" && Number.isFinite(value) && value >= (s.min ?? -1 / 0) && value <= (s.max ?? 1 / 0);
    case "color":
      return typeof value == "string" && /^#[0-9a-f]{6}$/i.test(value);
    case "dropdown":
      return s.options.some((o) => o.value === value);
    case "keybind":
      return validHotkey(value);
    default:
      return typeof value == "string" && value.length <= 23e3;
  }
}
var RENAMED = Object.freeze({ odd_rank: Object.freeze({ "5,iv": "3,iii", "4,iii": "4,iv" }) });
function loadSettings(env) {
  let saved = env.load("settings", {}), out = { ...DEFAULTS };
  if (saved && typeof saved == "object" && !Array.isArray(saved))
    for (let [k, was] of Object.entries(saved)) {
      let v = typeof was == "string" && Object.hasOwn(RENAMED, k) && Object.hasOwn(RENAMED[k], was) ? RENAMED[k][was] : was;
      validSetting(k, v) && (out[k] = v);
    }
  return out;
}
var isObject = (v) => !!v && typeof v == "object" && !Array.isArray(v), isDay = (v) => typeof v == "string" && /^\d{1,6}-\d{1,2}-\d{1,2}$/.test(v), optional = (v, ok) => v === void 0 || ok(v), STATE_SHAPES = Object.freeze({
  greyface: (v) => typeof v == "boolean",
  welcomed: (v) => typeof v == "boolean",
  appleDay: isDay,
  showerDay: isDay,
  stTibsDay: isDay,
  bannerDismissed: isDay,
  lookAnnounced: (v) => typeof v == "string" && v.length <= 40,
  earlyApple: (v) => isObject(v) && isDay(v.day) && Number.isFinite(v.minutes) && v.minutes >= 0 && v.minutes <= 1440,
  popeTitle: (v) => isObject(v) && isDay(v.day) && typeof v.title == "string" && v.title.length <= 200,
  revelation: (v) => isObject(v) && optional(v.lastCheck, Number.isFinite) && ["notified", "installed"].every((k) => optional(v[k], (s) => typeof s == "string" && s.length <= 40))
});
function validState(key, value) {
  return Object.hasOwn(STATE_SHAPES, key) && STATE_SHAPES[key](value) === !0;
}
var MODIFIERS = /* @__PURE__ */ new Set(["ctrl", "control", "shift", "alt", "meta", "cmd"]), NAMED_KEYS = /* @__PURE__ */ new Set(["escape", "enter", "tab", "backspace", "delete", "insert", "home", "end", "pageup", "pagedown", "arrowup", "arrowdown", "arrowleft", "arrowright", "pause"]);
function validHotkey(str) {
  if (typeof str != "string" || str.length > 40) return !1;
  let parts2 = str.split("+").map((p) => p.trim().toLowerCase());
  if (parts2.some((p) => !p)) return !1;
  let key = parts2.pop();
  if (!parts2.every((p) => MODIFIERS.has(p)) || new Set(parts2).size !== parts2.length) return !1;
  let functionKey = /^f([1-9]|1\d|2[0-4])$/.test(key);
  return !functionKey && !/^[a-z0-9]$/.test(key) && !NAMED_KEYS.has(key) && !/^[^\sa-z0-9+]$/.test(key) ? !1 : functionKey || parts2.some((p) => p !== "shift");
}
function saveSettings(env, settings) {
  env.save("settings", settings);
}
function parseHotkey(str = "Ctrl+Shift+5") {
  let parts2 = String(str).split("+").map((p) => p.trim().toLowerCase()).filter(Boolean), key = parts2.pop() ?? "5", want = { ctrl: parts2.includes("ctrl") || parts2.includes("control"), shift: parts2.includes("shift"), alt: parts2.includes("alt"), meta: parts2.includes("meta") || parts2.includes("cmd") }, code = /^\d$/.test(key) ? `Digit${key}` : /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : null;
  return (e) => e.ctrlKey === want.ctrl && e.shiftKey === want.shift && e.altKey === want.alt && e.metaKey === want.meta && (code ? e.code === code : String(e.key).toLowerCase() === key);
}

// src/data/lexicon.js
var EXACT = Object.freeze({
  // ---- navigation and the server rail ----
  "Direct Messages": "Private Revelations",
  Servers: "Cabals",
  "Servers sidebar": "Cabals sidebar",
  "Add a Server": "Found a Cabal",
  Discover: "Seek Other Cabals",
  "Explore Discoverable Servers": "Seek Other Cabals",
  "Download Apps": "Acquire More Grids",
  Friends: "Fellow Popes",
  Nitro: "Five Tons of Flax (Nitro)",
  "Nitro Home": "Five Tons of Flax (Nitro Home)",
  Shop: "Bazaar of Golden Apples (Shop)",
  "Message Requests": "Unsolicited Epistles",
  "Find or start a conversation": "Seek, and ye shall find Chaos",
  "Create DM": "Open a Private Revelation",
  Quests: "Quests for the Golden Apple",
  // ---- friends page ----
  Online: "Eristic",
  All: "Hodge-Podge",
  Pending: "Awaiting Illumination",
  Blocked: "Excommunicated (Blocked)",
  "Add Friend": "Ordain a Fellow Pope",
  "Active Now": "Currently Causing Discord",
  "It's quiet for now...": "It's quiet. Too quiet. Fnord.",
  "No one's around to play with Wumpus.": "No Popes are present. Eris is, though.",
  // ---- statuses ----
  Idle: "Out for a Hot Dog (Idle)",
  "Do Not Disturb": "Greyface Mode (Do Not Disturb)",
  Invisible: "Fnord (Invisible)",
  Offline: "Aneristic",
  "Set Custom Status": "Declare Thy State",
  "Edit Profile": "Revise Thy Pope Card",
  "Switch Accounts": "Change Masks (Switch Accounts)",
  // ---- server and channel sidebar ----
  "Text Channels": "Epistolary Channels",
  "Voice Channels": "Oracular Channels",
  "Invite People": "Summon Popes",
  "Server Settings": "Cabal Bureaucracy",
  "Server Boost": "Cabal Escalation (Server Boost)",
  "Create Channel": "Open a Channel to Chaos",
  "Create Category": "Impose a Category",
  "Create Event": "Declare a Holyday",
  Events: "Holydays",
  "Browse Channels": "Wander the Labyrinth",
  "Channels & Roles": "Channels & Ranks",
  Roles: "Ranks",
  Members: "Popes",
  "Notification Settings": "Omen Settings",
  "Privacy Settings": "Paranoia Settings (Privacy Settings)",
  "Mute Server": "Hush the Cabal",
  "Hide Muted Channels": "Hide Hushed Channels",
  "Show All Channels": "Reveal All Channels",
  "Edit Per-server Profile": "Revise Thy Cabal Pope Card",
  "Edit Server Profile": "Revise Thy Cabal Pope Card",
  "Leave Server": "Defenestrate Thyself (Leave Server)",
  "Mark As Read": "Declare It Read",
  "Copy Server ID": "Copy Snowflake (Server ID)",
  "Copy Channel ID": "Copy Snowflake (Channel ID)",
  "Copy User ID": "Copy Snowflake (User ID)",
  "Copy Message ID": "Copy Snowflake (Message ID)",
  "Copy Link": "Copy Holy Link",
  // ---- channel header ----
  Threads: "Schisms",
  "Pinned Messages": "The Canon",
  "Show Member List": "Show the Popes",
  "Hide Member List": "Hide the Popes",
  Search: "Seek",
  Inbox: "Epistle Box",
  Help: "Consult Your Pineal Gland",
  Mentions: "Invocations",
  Unreads: "Unread Scripture",
  "For You": "For Thee",
  // ---- messages ----
  "Add Reaction": "React Eristically",
  Reply: "Retort",
  Forward: "Pass It Along",
  Edit: "Revise Scripture",
  "Edit Message": "Revise Scripture",
  More: "More Chaos",
  "Create Thread": "Spawn a Schism",
  "Copy Text": "Plagiarize (Copy Text)",
  "Pin Message": "Canonize Message",
  "Unpin Message": "Decanonize Message",
  "Mark Unread": "Unread It (Mark Unread)",
  "Copy Message Link": "Copy Holy Link",
  "Speak Message": "Recite Aloud",
  "Delete Message": "Excommunicate Message (Delete)",
  "Report Message": "Report to Greyface (Report Message)",
  Apps: "Contraptions",
  NEW: "FNORD",
  new: "fnord",
  // the same pill in the sidebar: Discord writes it in lowercase and its stylesheet does the shouting
  "Jump To Present": "Return to the Present (Allegedly)",
  "You're viewing older messages": "You're reading the Apocrypha",
  "(edited)": "(amended by Eris)",
  "Upload a File": "File an Exhibit",
  "Send a gift": "Roll a Golden Apple (Send a gift)",
  "Open GIF picker": "Moving Pictures",
  "Open sticker picker": "Holy Stickers",
  "Select emoji": "Select Glyph",
  "Original message was deleted": "The original was excommunicated (deleted)",
  // ---- people ----
  Profile: "Pope Card",
  "View Profile": "View Pope Card",
  Mention: "Invoke",
  Message: "Send Epistle",
  Call: "Summon",
  "Add Note": "Annotate",
  "Add Friend Nickname": "Bestow a Papal Name",
  "Invite to Server": "Summon to a Cabal",
  "Remove Friend": "Cast Out (Remove Friend)",
  Block: "Excommunicate (Block)",
  Unblock: "Readmit (Unblock)",
  // ---- voice ----
  Mute: "Hush",
  Unmute: "Unhush",
  Deafen: "Ignore the Goddess",
  Undeafen: "Heed the Goddess",
  "Voice Connected": "Oracle Connected",
  Disconnect: "Sever the Oracle (Disconnect)",
  "Noise Suppression": "Suppress the Chaos",
  "Share Your Screen": "Share Thy Grid",
  "Turn On Camera": "Reveal Thy Countenance",
  "Turn Off Camera": "Veil Thy Countenance",
  "Start An Activity": "Begin a Rite",
  "Start an Activity": "Begin a Rite",
  Soundboard: "Kazoo Board",
  // ---- settings ----
  "User Settings": "The Bureaucracy",
  "My Account": "My Papal Dossier (My Account)",
  Profiles: "Pope Cards",
  "Privacy & Safety": "Paranoia & Fnords (Privacy & Safety)",
  "Authorized Apps": "Authorized Authorities (Authorized Apps)",
  Devices: "Engines of the Grid (Devices)",
  Connections: "Conspiracies",
  Clips: "Relics",
  "Friend Requests": "Petitions for Popehood",
  "Billing Settings": "Tithes (Billing Settings)",
  Subscriptions: "Indulgences (Subscriptions)",
  "Gift Inventory": "Apple Inventory (Gift Inventory)",
  Billing: "Tithes (Billing)",
  "App Settings": "Grid Settings",
  Appearance: "Apparent Order",
  "Voice & Video": "Oracles & Visions",
  Chat: "Discourse",
  Notifications: "Omens",
  Keybinds: "Incantations",
  Language: "Tongues",
  "Streamer Mode": "Mask of Malaclypse (Streamer Mode)",
  Advanced: "Illuminated",
  "Activity Settings": "Rite Settings",
  "Activity Privacy": "Rite Paranoia (Activity Privacy)",
  "Registered Games": "Registered Games of Chance",
  "Game Overlay": "Veil of Games",
  "What's New": "What's Old",
  Merch: "Vestments",
  HypeSquad: "Hype Cabal",
  "Log Out": "Defenestrate (Log Out)",
  // ---- buttons in every modal ----
  Cancel: "Abandon (Cancel)",
  Save: "Enshrine",
  "Save Changes": "Enshrine Changes",
  Done: "So Be It",
  Close: "Begone",
  Okay: "Hail Eris",
  "Got it!": "Hail Eris!",
  "Got it": "Hail Eris",
  Confirm: "So It Is Written (Confirm)",
  Reset: "Restore Order (Reset)",
  Back: "Retreat",
  Next: "Onward",
  Continue: "Onward",
  "Careful — you have unsaved changes!": "Careful — the Bureaucracy has not received your changes!",
  Delete: "Excommunicate (Delete)",
  Remove: "Cast Out (Remove)",
  Report: "Report to Greyface (Report)"
}), PATTERNS = Object.freeze([
  [/^Message #(.+)$/, "Commit an act of Discord in #$1"],
  [/^Message @(.+)$/, "Send an epistle to @$1"],
  [/^Online — (\d+)$/, "Eristic — $1"],
  [/^Offline — (\d+)$/, "Aneristic — $1"],
  [/^Mute @(.+)$/, "Hush @$1"],
  [/^Mute #(.+)$/, "Hush #$1"],
  [/^Mute (.+)$/, "Hush $1"],
  // The lookahead keeps this from matching its own output and hailing Eris twice.
  [/^Welcome to #(?!.*! Hail Eris!$)(.+)!$/, "Welcome to #$1! Hail Eris!"],
  [/^This is the start of the #(.+) channel\.$/, "This is the beginning of #$1. Before this, only Chaos."],
  [/^Search (.+)$/, "Seek within $1"],
  [/^(\d+) new messages?(.*)$/, (_, n, rest) => `${n} new scripture${n === "1" ? "" : "s"}${rest}`]
]);

// src/core/lexicon.js
var EXACT_MAP = new Map(Object.entries(EXACT)), OUTPUTS = new Set(EXACT_MAP.values()), MAX_LABEL = 80;
function translate(value) {
  if (typeof value != "string" || value.length === 0 || value.length > MAX_LABEL) return null;
  let m = /^(\s*)([\s\S]*?)(\s*)$/.exec(value), core = m[2];
  if (!core || OUTPUTS.has(core)) return null;
  let out = EXACT_MAP.get(core) ?? null;
  if (out == null) {
    for (let [re, rep] of PATTERNS)
      if (re.test(core)) {
        out = core.replace(re, rep);
        break;
      }
  }
  return out == null || out === core ? null : m[1] + out + m[3];
}

// src/bd/tongue.js
var SKIP_TAGS = /* @__PURE__ */ new Set(["INPUT", "TEXTAREA", "SELECT", "SCRIPT", "STYLE", "CODE", "PRE", "ARTICLE", "svg", "SVG", "NOSCRIPT"]), PLACEHOLDER_ONLY = ["placeholder"], SHOW_ELEMENT = 1, SHOW_TEXT = 4, FILTER_ACCEPT = 1, FILTER_REJECT = 2, FILTER_SKIP = 3, USER_TEXT = /(?:^|\s)(?:username|nickname|displayName|globalName|userTag|roleName|channelName|threadName|guildName|customStatus|activityText|topic|bio|pronouns)[_-]/, USER_ROW = /___\d{5,}$/, ROW_LABELS = new Set(["Text Channels", "Voice Channels"].flatMap((label) => [label, translate(label)]));
function offLimits(n) {
  if (SKIP_TAGS.has(n.tagName)) return !0;
  let cls = typeof n.className == "string" ? n.className : "";
  if (cls && USER_TEXT.test(cls)) return !0;
  let row2 = n.getAttribute("data-list-item-id");
  if (row2 && USER_ROW.test(row2) && !ROW_LABELS.has(n.textContent.trim())) return !0;
  let id = n.id;
  if (id && (id.startsWith("message-content-") || id.startsWith("message-accessories-") || id.startsWith("message-reply-context-"))) return !0;
  let cl = n.classList;
  return !!(cl && (cl.contains("bdd") || cl.contains("bdd-root")) || n.getAttribute("contenteditable") === "true" || n.hasAttribute("data-slate-editor"));
}
function insideOffLimits(el2) {
  for (let p = el2.parentElement; p; p = p.parentElement) if (offLimits(p)) return !0;
  return !1;
}
function createTongue() {
  let texts = /* @__PURE__ */ new WeakMap(), touchedTexts = /* @__PURE__ */ new Set(), attrs = /* @__PURE__ */ new Map(), walkedKey = null, walkedAria = !1, stats = { renamed: 0 }, prune = () => {
    for (let tn of touchedTexts) tn.isConnected || (touchedTexts.delete(tn), texts.delete(tn));
    for (let e of attrs.keys()) e.isConnected || attrs.delete(e);
  }, doText = (tn, ctx) => {
    let v = tn.nodeValue, rec = texts.get(tn);
    if (rec && v === rec.shown) return;
    let t = translate(v);
    t != null && (texts.set(tn, { original: v, shown: t }), touchedTexts.add(tn), ctx.wrote?.(tn), tn.nodeValue = t, stats.renamed++);
  }, doPlaceholders = (editor, ctx) => {
    for (let holder of editor.querySelectorAll("[data-slate-placeholder]")) {
      let walker = ctx.doc.createTreeWalker(holder, SHOW_TEXT);
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) doText(tn, ctx);
    }
  }, doAttrs = (e, names, ctx) => {
    for (let name of names) {
      let v = e.getAttribute(name);
      if (!v) continue;
      let map = attrs.get(e), rec = map?.get(name);
      if (rec && v === rec.shown) continue;
      let t = translate(v);
      t != null && (map || attrs.set(e, map = /* @__PURE__ */ new Map()), map.set(name, { original: v, shown: t }), ctx.wrote?.(e), e.setAttribute(name, t), stats.renamed++);
    }
  }, surface = {
    id: "tongue",
    keys: ["erisian_tongue"],
    stats,
    scan(root, ctx) {
      let doc = ctx.doc;
      if (!root || root.nodeType !== 1) return;
      if (root === doc.body) {
        prune();
        let key = `${ctx.renderKey}|${ctx.settings.tongue_aria}|${ctx.catchUps ?? 0}`;
        if (walkedKey === key) return;
        walkedAria && !ctx.settings.tongue_aria && surface.clear(), walkedKey = key, walkedAria = !!ctx.settings.tongue_aria;
      } else if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") {
        doAttrs(root, PLACEHOLDER_ONLY, ctx);
        return;
      } else if (offLimits(root) || insideOffLimits(root)) {
        let editor = root.closest?.("[data-slate-editor]");
        editor && doPlaceholders(editor, ctx);
        return;
      }
      let names = ctx.settings.tongue_aria ? ["placeholder", "aria-label"] : ["placeholder"];
      doAttrs(root, names, ctx);
      let walker = doc.createTreeWalker(root, SHOW_ELEMENT | SHOW_TEXT, {
        acceptNode(n) {
          return n.nodeType === 3 ? FILTER_ACCEPT : n.tagName === "INPUT" || n.tagName === "TEXTAREA" ? (doAttrs(n, PLACEHOLDER_ONLY, ctx), FILTER_REJECT) : offLimits(n) ? (n.hasAttribute("data-slate-editor") && doPlaceholders(n, ctx), FILTER_REJECT) : (doAttrs(n, names, ctx), FILTER_SKIP);
        }
      });
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) doText(tn, ctx);
    },
    clear() {
      for (let tn of touchedTexts) {
        let rec = texts.get(tn);
        rec && tn.isConnected && tn.nodeValue === rec.shown && (tn.nodeValue = rec.original), texts.delete(tn);
      }
      touchedTexts.clear();
      for (let [e, map] of attrs)
        for (let [name, rec] of map) e.isConnected && e.getAttribute(name) === rec.shown && e.setAttribute(name, rec.original);
      attrs.clear(), walkedKey = null, walkedAria = !1;
    }
  };
  return surface;
}

// node_modules/@noble/ed25519/index.js
var freeze = Object.freeze, P = 0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffedn, N = 0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3edn, _d = 0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3n, Gx = 0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51an, Gy = 0x6666666666666666666666666666666666666666666666666666666666666658n, _a = P - 1n, ed25519_CURVE = freeze({
  p: P,
  n: N,
  h: 8n,
  a: _a,
  d: _d,
  Gx,
  Gy
}), LEN = 32, isBytes = (a) => a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && a.BYTES_PER_ELEMENT === 1, abytes = (value, length, title2 = "") => {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  let bytes = isBytes(value), ofLen = length !== void 0 ? ` of length ${length}` : "", got = bytes ? `length=${value.length}` : `type=${typeof value}`, message = (title2 ? `"${title2}" ` : "") + "expected Uint8Array" + ofLen + ", got " + got;
  throw bytes ? new RangeError(message) : new TypeError(message);
}, snapshotBytes = (value, title2 = "", length) => Uint8Array.from(abytes(value, length, title2)), padh = (n, pad) => n.toString(16).padStart(pad, "0"), hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => padh(i, 2)), bytesToHex = (bytes) => {
  let batch = [], hex = "";
  for (let byte of abytes(bytes))
    batch.push(hexes[byte]), batch.length === 4096 && (hex += batch.join(""), batch.length = 0);
  return hex + batch.join("");
}, hexToBytes = (hex) => {
  let e = "hex invalid";
  if (typeof hex != "string")
    throw new TypeError(e);
  if (hex.length % 2 || !/^[\da-f]*$/i.test(hex))
    throw new RangeError(e);
  let array = new Uint8Array(hex.length / 2);
  for (let ai = 0, hi = 0; ai < array.length; ai++, hi += 2) {
    let n1 = hex.charCodeAt(hi), n2 = hex.charCodeAt(hi + 1);
    array[ai] = ((n1 & 15) + (n1 >> 6) * 9) * 16 + (n2 & 15) + (n2 >> 6) * 9;
  }
  return array;
}, concatBytes = (...arrays) => {
  let sum = 0;
  for (let a of arrays)
    sum += abytes(a).length;
  let res = new Uint8Array(sum), pad = 0;
  for (let a of arrays)
    res.set(a, pad), pad += a.length;
  return res;
};
var arange = (n, min, max, msg = "bad number: out of range") => {
  if (typeof n != "bigint")
    throw new TypeError(msg);
  if (min <= n && n < max)
    return n;
  throw new RangeError(msg);
}, abool = (value, title2) => {
  if (typeof value != "boolean")
    throw new TypeError(`"${title2}" expected boolean, got type=${typeof value}`);
  return value;
}, mod2 = (a, b = P) => {
  if (typeof a != "bigint" || typeof b != "bigint")
    throw new TypeError("mod: expected bigint");
  return (a %= b) >= 0n ? a : b + a;
}, P_MASK = (1n << 255n) - 1n, modP = (num) => {
  if (num < 0n)
    throw new RangeError("negative coordinate");
  let r = (num >> 255n) * 19n + (num & P_MASK);
  return r = (r >> 255n) * 19n + (r & P_MASK), r % P;
}, modN = (a) => mod2(a, N), invert = (number, modulo) => {
  if (number === 0n)
    throw new Error("invert: expected non-zero number");
  if (modulo <= 1n)
    throw new Error("invert: expected modulus > 1, got " + modulo);
  let a = mod2(number, modulo), b = modulo, x = 0n, u = 1n;
  for (; a !== 0n; ) {
    let q = b / a, r = b - a * q, m = x - u * q;
    b = a, a = r, x = u, u = m;
  }
  if (b !== 1n)
    throw new Error("invert: does not exist");
  return mod2(x, modulo);
}, _hash = (name) => {
  let fn = hashes[name];
  if (typeof fn != "function")
    throw new Error("hashes." + name + " not set");
  return fn;
};
var callHashAsync = async (...m) => abytes(await _hash("sha512Async")(concatBytes(...m)), 64, "digest");
var apoint = (p) => {
  if (p instanceof Point)
    return p;
  throw new TypeError("Point expected");
}, B256 = 2n ** 256n, TWO_P = 2n * P, Point = class _Point {
  static BASE;
  static ZERO;
  X;
  Y;
  Z;
  T;
  // The constructor checks coordinate bounds and that Z is invertible. Use assertValidity()
  // to check the curve equation and the relation between the extended coordinates.
  constructor(X, Y, Z, T) {
    let max = B256;
    if (this.X = arange(X, 0n, max), this.Y = arange(Y, 0n, max), this.Z = arange(Z, 1n, max), Z === P || Z === TWO_P)
      throw new RangeError("bad point: projective Z is zero modulo p");
    this.T = arange(T, 0n, max), freeze(this);
  }
  static CURVE() {
    return ed25519_CURVE;
  }
  static fromAffine(p) {
    return new _Point(p.x, p.y, 1n, modP(p.x * p.y));
  }
  /** RFC8032 5.1.3: Uint8Array to Point. */
  static fromBytes(bytes, zip215 = !1) {
    let normed = snapshotBytes(bytes, "point", LEN);
    abool(zip215, "zip215");
    let lastByte = normed[31];
    normed[31] = lastByte & -129;
    let y = bytesToNumberLE(normed);
    zip215 || arange(y, 0n, P);
    let y2 = modP(y * y), u = mod2(y2 - 1n), v = modP(_d * y2 + 1n), { isValid, value: x } = uvRatio(u, v);
    if (!isValid)
      throw new Error("bad point: y not sqrt");
    let isLastByteOdd = !!(lastByte & 128);
    if (!zip215 && x === 0n && isLastByteOdd)
      throw new Error("bad point: x==0, isLastByteOdd");
    return isLastByteOdd !== !!(x & 1n) && (x = mod2(-x)), new _Point(x, y, 1n, modP(x * y));
  }
  static fromHex(hex, zip215) {
    return _Point.fromBytes(hexToBytes(hex), zip215);
  }
  get x() {
    return this.toAffine().x;
  }
  get y() {
    return this.toAffine().y;
  }
  /** Checks if the point is valid and on-curve. */
  assertValidity() {
    let a = _a, d = _d, p = this;
    if (p.is0())
      throw new Error("bad point: ZERO");
    let { X, Y, Z, T } = p, X2 = modP(X * X), Y2 = modP(Y * Y), Z2 = modP(Z * Z), Z4 = modP(Z2 * Z2), aX2 = modP(X2 * a), left = modP(Z2 * (aX2 + Y2)), right = mod2(Z4 + modP(d * modP(X2 * Y2)));
    if (left !== right)
      throw new Error("bad point: equation left != right (1)");
    let XY = modP(X * Y), ZT = modP(Z * T);
    if (XY !== ZT)
      throw new Error("bad point: equation left != right (2)");
    return this;
  }
  /** Equality check: compare points P&Q. */
  equals(other) {
    let { X: X1, Y: Y1, Z: Z1 } = this, { X: X2, Y: Y2, Z: Z2 } = apoint(other);
    return modP(X1 * Z2) === modP(X2 * Z1) && modP(Y1 * Z2) === modP(Y2 * Z1);
  }
  is0() {
    return this.equals(I);
  }
  /** Flip point over y coordinate. */
  negate() {
    return new _Point(mod2(-this.X), this.Y, this.Z, mod2(-this.T));
  }
  /** Point doubling. Complete formula. Cost: `4M + 4S + 1*a + 6add + 1*2`. */
  double() {
    let { X: X1, Y: Y1, Z: Z1 } = this, a = _a, A = modP(X1 * X1), B = modP(Y1 * Y1), C = modP(2n * Z1 * Z1), D = modP(a * A), x1y1 = mod2(X1 + Y1), E = mod2(modP(x1y1 * x1y1) - A - B), G2 = mod2(D + B), F = mod2(G2 - C), H = mod2(D - B), X3 = modP(E * F), Y3 = modP(G2 * H), T3 = modP(E * H), Z3 = modP(F * G2);
    return new _Point(X3, Y3, Z3, T3);
  }
  /** Point addition. Complete formula. Cost: `9M + 1*a + 1*d + 7add`. */
  add(other) {
    let { X: X1, Y: Y1, Z: Z1, T: T1 } = this, { X: X2, Y: Y2, Z: Z2, T: T2 } = apoint(other), a = _a, d = _d, A = modP(X1 * X2), B = modP(Y1 * Y2), C = modP(modP(T1 * d) * T2), D = modP(Z1 * Z2), E = mod2(modP(mod2(X1 + Y1) * mod2(X2 + Y2)) - A - B), F = mod2(D - C), G2 = mod2(D + C), H = mod2(B - modP(a * A)), X3 = modP(E * F), Y3 = modP(G2 * H), T3 = modP(E * H), Z3 = modP(F * G2);
    return new _Point(X3, Y3, Z3, T3);
  }
  subtract(other) {
    return this.add(apoint(other).negate());
  }
  /**
   * Point-by-scalar multiplication. Safe mode requires `1 <= n < CURVE.n`.
   * Unsafe mode additionally permits `n = 0` and returns the identity point for that case.
   * Uses {@link wNAF} for base point.
   * Uses fake point to mitigate side-channel leakage.
   * @param n - scalar by which point is multiplied
   * @param safe - safe mode guards against timing attacks; unsafe mode is faster
   */
  multiply(n, safe = !0) {
    if (abool(safe, "safe"), !safe && n === 0n || (arange(n, 1n, N), !safe && this.is0()))
      return I;
    if (n === 1n)
      return this;
    if (this.equals(G))
      return wNAF(n).p;
    let p = I, f = G, d = this;
    for (let i = 0; safe ? i < 256 : n > 0n; i++)
      n & 1n ? p = p.add(d) : safe && (f = f.add(d)), d = d.double(), n >>= 1n;
    return p;
  }
  multiplyUnsafe(scalar) {
    return this.multiply(scalar, !1);
  }
  /** Convert point to 2d xy affine point. (X, Y, Z) ∋ (x=X/Z, y=Y/Z) */
  toAffine() {
    let { X, Y, Z } = this;
    if (this.equals(I))
      return { x: 0n, y: 1n };
    let iz = invert(Z, P);
    if (modP(Z * iz) !== 1n)
      throw new Error("invalid inverse");
    return { x: modP(X * iz), y: modP(Y * iz) };
  }
  toBytes() {
    let { x, y } = this.toAffine(), b = numTo32bLE(y);
    return b[31] |= x & 1n ? 128 : 0, b;
  }
  toHex() {
    return bytesToHex(this.toBytes());
  }
  clearCofactor() {
    return this.multiply(8n, !1);
  }
  isSmallOrder() {
    return this.clearCofactor().is0();
  }
  isTorsionFree() {
    return this.multiply(N / 2n, !1).double().add(this).is0();
  }
}, G = new Point(Gx, Gy, 1n, mod2(Gx * Gy)), I = new Point(0n, 1n, 1n, 0n);
Point.BASE = G;
Point.ZERO = I;
var numTo32bLE = (num) => hexToBytes(padh(arange(num, 0n, B256), 64)).reverse(), bytesToNumberLE = (b) => BigInt("0x" + bytesToHex(Uint8Array.from(abytes(b)).reverse())), pow2 = (x, power) => {
  let r = x;
  for (; power-- > 0; )
    r = modP(r * r);
  return r;
}, pow_2_252_3 = (x) => {
  let x2 = modP(x * x), b2 = modP(x2 * x), b4 = modP(pow2(b2, 2) * b2), b5 = modP(pow2(b4, 1) * x), b10 = modP(pow2(b5, 5) * b5), b20 = modP(pow2(b10, 10) * b10), b40 = modP(pow2(b20, 20) * b20), b80 = modP(pow2(b40, 40) * b40), b160 = modP(pow2(b80, 80) * b80), b240 = modP(pow2(b160, 80) * b80), b250 = modP(pow2(b240, 10) * b10);
  return modP(pow2(b250, 2) * x);
}, RM1 = 0x2b8324804fc1df0b2b4d00993dfbd7a72f431806ad2fe478c4ee1b274a0ea0b0n, uvRatio = (u, v) => {
  let v3 = modP(v * modP(v * v)), v7 = modP(modP(v3 * v3) * v), pow = pow_2_252_3(modP(u * v7)), x = modP(u * modP(v3 * pow)), vx2 = modP(v * modP(x * x)), root1 = x, root2 = modP(x * RM1), useRoot1 = vx2 === u, useRoot2 = vx2 === mod2(-u), noRoot = vx2 === mod2(-u * RM1);
  return useRoot1 && (x = root1), (useRoot2 || noRoot) && (x = root2), (mod2(x) & 1n) === 1n && (x = mod2(-x)), { isValid: useRoot1 || useRoot2, value: x };
}, modL_LE = (hash) => modN(bytesToNumberLE(hash));
var hashFinishAsync = async ({ input, finish }) => finish(await callHashAsync(input));
var hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k), getOwnOption = (opts, key) => {
  if (hasOwn(opts, key))
    return opts[key];
  if (key in opts) {
    for (let p = Object.getPrototypeOf(opts); p !== null; p = Object.getPrototypeOf(p))
      if (hasOwn(p, key)) {
        if (p === Object.prototype)
          return;
        throw new TypeError(`"${key}" option must be an own property`);
      }
  }
}, getZip215 = (options) => {
  if (options === null || typeof options != "object" || Array.isArray(options) || ArrayBuffer.isView(options) || Object.prototype.toString.call(options) !== "[object Object]")
    throw new TypeError("expected valid options object");
  let zip215 = getOwnOption(options, "zip215");
  return zip215 === void 0 ? !0 : abool(zip215, "zip215");
}, _verify = (sig, msg, publicKey, options) => {
  sig = snapshotBytes(sig, "signature", 64), msg = abytes(msg, void 0, "message"), publicKey = snapshotBytes(publicKey, "publicKey", LEN);
  let zip215 = getZip215(options), r = sig.subarray(0, LEN), s = bytesToNumberLE(sig.subarray(LEN, 64)), A, R, SB;
  try {
    A = Point.fromBytes(publicKey, zip215), R = Point.fromBytes(r, zip215), SB = G.multiply(s, !1);
  } catch {
    return { input: Uint8Array.of(), finish: () => !1 };
  }
  return { input: concatBytes(r, publicKey, msg), finish: (hashed) => {
    if (!zip215 && A.isSmallOrder())
      return !1;
    let k = modL_LE(hashed);
    return R.add(A.multiply(k, !1)).subtract(SB).clearCofactor().is0();
  } };
}, verifyAsync = async (signature, message, publicKey, opts = {}) => hashFinishAsync(_verify(signature, message, publicKey, opts));
var hashes = {
  sha512Async: async (message) => {
    let s = globalThis?.crypto?.subtle;
    if (!s)
      throw new Error("crypto.subtle must be defined, consider polyfill");
    return new Uint8Array(await s.digest("SHA-512", concatBytes(message)));
  },
  sha512: void 0
};
var precompute = () => {
  let points = [], p = G, b;
  for (let w = 0; w < 33; w++) {
    b = p, points.push(b);
    for (let i = 1; i < 128; i++)
      b = b.add(p), points.push(b);
    p = b.double();
  }
  return points;
}, Gpows, ctneg = (cnd, p) => {
  let n = p.negate();
  return cnd ? n : p;
}, wNAF = (n) => {
  let comp = Gpows ??= precompute(), p = I, f = G;
  for (let w = 0; w < 33; w++) {
    let wbits = Number(n & 255n);
    n >>= 8n, wbits > 128 && (wbits -= 256, n += 1n);
    let off = w * 128, offP = off + Math.abs(wbits) - 1, isOddW = w % 2 !== 0, isNeg = wbits < 0;
    wbits === 0 ? f = f.add(ctneg(isOddW, comp[off])) : p = p.add(ctneg(isNeg, comp[offP]));
  }
  if (n !== 0n)
    throw new Error("invalid wnaf");
  return { p, f };
};

// src/data/release-key.js
var RELEASE_PUBLIC_KEY = "sOD0NKxeRFZsGG3qGy+rqzS77OqwFPM2XsiSWFD/0I0=";

// src/core/revelation.js
var ASSET = "betterDiscordia.plugin.js", SIG_ASSET = "betterDiscordia.plugin.js.sig";
function allowedUrl(url) {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    return !1;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port && u.port !== "443") return !1;
  let host = u.hostname.toLowerCase();
  return host === "api.github.com" || host === "github.com" || host.endsWith(".githubusercontent.com");
}
function parseVersion(tag) {
  let m = /^v?\.?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(String(tag ?? "").trim());
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)] : null;
}
function isNewer(a, b) {
  let x = parseVersion(a), y = parseVersion(b);
  if (!x || !y) return !1;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return !1;
}
function pickLatest(releases) {
  if (!Array.isArray(releases)) return null;
  let best = null;
  for (let r of releases)
    !r || r.draft || !parseVersion(r.tag_name) || (!best || isNewer(r.tag_name, best.tag_name)) && (best = r);
  if (!best) return null;
  let assets = Array.isArray(best.assets) ? best.assets : [], asset = (name) => {
    let url = assets.find((a) => a?.name === name)?.browser_download_url;
    return typeof url == "string" ? url : null;
  };
  return {
    version: parseVersion(best.tag_name).join("."),
    tag: best.tag_name,
    title: best.name || best.tag_name,
    notes: String(best.body ?? "").trim(),
    page: best.html_url ?? null,
    pluginUrl: asset(ASSET),
    sigUrl: asset(SIG_ASSET)
  };
}
function readHeader(code) {
  let head = String(code ?? "").slice(0, 2e3), tag = (k) => new RegExp(`^\\s*\\*\\s*@${k}\\s+(.+?)\\s*$`, "m").exec(head)?.[1] ?? null;
  return { name: tag("name"), version: tag("version"), flavor: tag("flavor") };
}
function checkDue(lastCheck, now) {
  return !(typeof lastCheck == "number" && now - lastCheck < 18e6 && now >= lastCheck);
}
function shortNotes(notes, max = 300) {
  let t = String(notes ?? "").replace(/\r/g, "").replace(/\n{2,}/g, `
`).trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
function fromBase64(b64) {
  let bin = atob(String(b64).trim()), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// src/ui/dom.js
var HIDE = "data-bdd-hidden";
function el(doc, tag, { cls, text, title: title2, attrs, html } = {}) {
  let e = doc.createElement(tag);
  if (e.classList.add("bdd"), cls) for (let c of [].concat(cls)) e.classList.add(c);
  if (text != null && (e.textContent = text), html != null && (e.innerHTML = html), title2 && (e.title = title2), attrs) for (let [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
function within(root, sel) {
  return !root || root.nodeType !== 1 ? [] : (root.matches?.(sel) ? [root] : []).concat(Array.from(root.querySelectorAll(sel)));
}
var isOurs = (n) => n?.nodeType === 1 && (n.classList?.contains("bdd") || n.closest?.(".bdd-root"));
function theirText(node) {
  let t = "";
  for (let c of node.childNodes)
    c.nodeType === 3 ? t += c.nodeValue : c.nodeType === 1 && !c.classList.contains("bdd") && (t += theirText(c));
  return t;
}
function hide(node, owner) {
  node.setAttribute(HIDE, owner);
}
function sweep(root, sel, { unhide = !1 } = {}) {
  for (let n of Array.from(root.querySelectorAll(sel))) n.remove();
  if (unhide) for (let n of Array.from(root.querySelectorAll(`[${HIDE}="${unhide}"]`))) n.removeAttribute(HIDE);
}

// src/ui/card.js
function showCard(doc, { title: title2, body, footer, ms = 15e3, kind = "info" } = {}) {
  let host = doc.querySelector(".bdd-cards");
  for (host || (host = el(doc, "div", { cls: ["bdd-root", "bdd-cards"] }), doc.body.appendChild(host)); host.children.length >= 3; ) host.firstElementChild.remove();
  let card = el(doc, "div", { cls: ["bdd-card", `bdd-card-${kind}`], attrs: { role: "status" } }), close = el(doc, "button", { cls: "bdd-card-close", text: "×", title: "Dismiss", attrs: { type: "button", "aria-label": "Dismiss" } });
  return close.addEventListener("click", () => card.remove()), card.append(close), title2 && card.append(el(doc, "div", { cls: "bdd-card-title", text: title2 })), body && card.append(el(doc, "div", { cls: "bdd-card-body", text: body })), footer && card.append(el(doc, "div", { cls: "bdd-card-footer", text: footer })), host.append(card), ms > 0 && doc.defaultView?.setTimeout(() => card.remove(), ms), card;
}

// src/bd/revelation.js
var MAX_BYTES = 2e6, MAX_HOPS = 5, PINEAL2 = "For further information, consult your pineal gland.";
function revelation(app, { publicKey = RELEASE_PUBLIC_KEY } = {}) {
  let repo = "L0remIpsec/betterDiscordia", current = "0.8.0", first = null, ticker = null, busy = !1, installing = !1, pending = null, last = null, run = 0, alive = (r) => app.started && r === run, mode = () => app.settings.revelations ?? "off", net = () => app.env.api?.Net?.fetch ?? null, nodeRequire = () => (typeof require == "function" ? require : globalThis.require) ?? null, record = (kind, text) => (last = { at: app.now(), kind, text }, last), tooBig = (u) => new Error(`${u} is larger than 2 MB; refusing it`), readCapped = async (res, u) => {
    let declared = Number(res.headers?.get?.("content-length") ?? NaN);
    if (Number.isFinite(declared) && declared > MAX_BYTES) {
      try {
        await res.body?.cancel?.();
      } catch {
      }
      throw tooBig(u);
    }
    let reader = res.body?.getReader?.();
    if (!reader) {
      let text = await res.text();
      if (new TextEncoder().encode(text).length > MAX_BYTES) throw tooBig(u);
      return text;
    }
    let chunks = [], size = 0;
    for (; ; ) {
      let { done, value } = await reader.read();
      if (done) break;
      if (size += value.byteLength, size > MAX_BYTES) {
        try {
          await reader.cancel();
        } catch {
        }
        throw tooBig(u);
      }
      chunks.push(value);
    }
    let bytes = new Uint8Array(size), at = 0;
    for (let c of chunks)
      bytes.set(c, at), at += c.byteLength;
    return new TextDecoder("utf-8", { fatal: !0 }).decode(bytes);
  }, get = async (url, { json = !1 } = {}) => {
    let fetch = net();
    if (!fetch) throw new Error("This BetterDiscord has no BdApi.Net.fetch, so it can't reach GitHub.");
    let refuse = (u2) => new Error(`Refusing ${String(u2).slice(0, 120)}: Revelations only talk to GitHub, over https`), u = url;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!allowedUrl(u)) throw refuse(u);
      let res = await fetch(u, { redirect: "manual", headers: { Accept: json ? "application/vnd.github+json" : "application/octet-stream", "User-Agent": "betterDiscordia" } }), status = res?.status ?? 0;
      if (typeof res?.url == "string" && res.url && !allowedUrl(res.url)) throw refuse(res.url);
      if (status >= 300 && status < 400) {
        let loc = res?.headers?.get?.("location");
        try {
          await res.body?.cancel?.();
        } catch {
        }
        if (!loc) throw new Error(`GitHub answered ${status} for ${u} without saying where to go`);
        u = new URL(loc, u).href;
        continue;
      }
      if (status < 200 || status >= 300) throw new Error(`GitHub answered ${status} for ${u}`);
      let text = await readCapped(res, u);
      return json ? JSON.parse(text) : text;
    }
    throw new Error(`Too many redirects for ${url}`);
  }, persist = (patch) => {
    app.state.revelation = { ...app.state.revelation ?? {}, ...patch }, app.persist();
  }, check = async ({ manual = !1 } = {}) => {
    if (!app.started || busy || !manual && (mode() === "off" || !checkDue(app.state.revelation?.lastCheck, app.now()))) return last;
    busy = !0;
    let r = run;
    try {
      persist({ lastCheck: app.now() });
      let list = await get(`https://api.github.com/repos/${repo}/releases?per_page=10`, { json: !0 });
      if (!alive(r)) return last;
      let latest = pickLatest(list);
      return latest ? isNewer(latest.version, current) ? (pending = latest, !manual && mode() === "install" ? app.state.revelation?.installed === latest.version ? record("waiting", `${latest.version} is installed and takes over when BetterDiscord reloads the plugin. Restart Discord if it hasn't.`) : await install(latest) : ((manual || app.state.revelation?.notified !== latest.version) && (persist({ notified: latest.version }), showCard(app.doc, {
        title: `A Revelation: betterDiscordia ${latest.version}`,
        body: shortNotes(latest.notes) || latest.title,
        footer: canInstall(latest).ok ? "Install it from the settings: Pineal tools › Install the Revelation." : `Get it from ${latest.page ?? `github.com/${repo}/releases`}.`,
        ms: 0
      })), record("newer", `${latest.version} is out (you have ${current}).`))) : (pending = null, record("current", `You have the latest: ${current}.`)) : record("none", `No releases found at github.com/${repo}.`);
    } catch (e) {
      return alive(r) ? (app.env.pineal("Revelation", e, { quiet: !0 }), record("error", `The check failed: ${e.message}. ${PINEAL2}`)) : last;
    } finally {
      busy = !1;
    }
  }, canInstall = (rel) => publicKey ? !rel?.pluginUrl || !rel?.sigUrl ? { ok: !1, why: `the ${rel?.version ?? ""} release has no signed ${ASSET} attached` } : nodeRequire()?.("fs") ? { ok: !0 } : { ok: !1, why: "this BetterDiscord doesn't let plugins write files" } : { ok: !1, why: "this build has no release key, so it can only tell you about Revelations, not install them" }, install = async (rel = pending) => {
    if (!app.started || installing) return last;
    if (!rel) return record("error", "Nothing to install. Check for Revelation first.");
    let can = canInstall(rel);
    if (!can.ok) return record("refused", `Not installed: ${can.why}.`);
    installing = !0;
    let r = run;
    try {
      let [code, sig] = await Promise.all([get(rel.pluginUrl), get(rel.sigUrl)]);
      if (!alive(r)) return last;
      let valid = await verifyAsync(fromBase64(sig), new TextEncoder().encode(code), fromBase64(publicKey));
      if (!alive(r)) return last;
      if (!valid) return record("refused", `Not installed: the signature on ${rel.version} doesn't match Thraxx's key. ${PINEAL2}`);
      let h = readHeader(code), v = parseVersion(h.version)?.join(".");
      if (h.name !== "betterDiscordia" || h.flavor !== "standard" || v !== rel.version || !isNewer(v, current))
        return record("refused", `Not installed: the file says ${h.name ?? "?"} ${h.version ?? "?"} (${h.flavor ?? "?"}), not betterDiscordia ${rel.version} (standard).`);
      let req = nodeRequire(), fs = req("fs"), path = req("path"), folder = app.env.api?.Plugins?.folder;
      if (!folder) return record("refused", "Not installed: BetterDiscord didn't say where its plugins folder is.");
      let name = String(app.env.api.Plugins.get?.(app.env.NAME)?.filename ?? ASSET);
      if (/[\\/]/.test(name) || !name.endsWith(".plugin.js"))
        return record("refused", `Not installed: BetterDiscord gave an odd file name for this plugin (${name.slice(0, 80)}).`);
      let file = path.join(folder, name), tmp = `${file}.revelation-tmp`;
      try {
        fs.writeFileSync(`${file}.bak`, fs.readFileSync(file, "utf8"), "utf8");
      } catch {
      }
      try {
        fs.writeFileSync(tmp, code, "utf8"), fs.renameSync(tmp, file);
      } catch (e) {
        try {
          fs.unlinkSync(tmp);
        } catch {
        }
        throw e;
      }
      return pending = null, persist({ installed: rel.version, notified: rel.version }), showCard(app.doc, { title: `Revelation installed: ${rel.version}`, body: shortNotes(rel.notes) || rel.title, footer: "Signature verified. BetterDiscord is reloading the plugin. Hail Eris.", ms: 23e3 }), record("installed", `Installed ${rel.version}; signature verified. BetterDiscord reloads it on its own.`);
    } catch (e) {
      return alive(r) ? (app.env.pineal("Revelation", e, { quiet: !0 }), record("error", `Install failed: ${e.message}. ${PINEAL2}`)) : last;
    } finally {
      installing = !1;
    }
  };
  return {
    check,
    install: () => install(),
    status: () => ({ mode: mode(), current, repo, keyed: !!publicKey, pending, last, lastCheck: app.state.revelation?.lastCheck ?? null }),
    start() {
      first = app.win.setTimeout(() => check(), 23e3), ticker = app.win.setInterval(() => check(), 5 * 6e4);
    },
    stop() {
      run++, app.win.clearTimeout(first), first = null, app.win.clearInterval(ticker), ticker = null;
    }
  };
}

// src/ui/chao.js
var PENTAGON = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  let a = -Math.PI / 2 + i * 2 * Math.PI / 5;
  return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");
function chaoSvg({ size = 24, title: title2 = "Sacred Chao" } = {}) {
  return `<svg class="bdd bdd-chao" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${title2}" xmlns="http://www.w3.org/2000/svg">
  <title>${title2}</title>
  <circle cx="50" cy="50" r="48" fill="#f5f0e1" stroke="currentColor" stroke-width="4"/>
  <path d="M50 2 A48 48 0 0 1 50 98 A24 24 0 0 1 50 50 A24 24 0 0 0 50 2 Z" fill="#1a1a1a"/>
  <g class="bdd-hodge"><polygon points="${PENTAGON(50, 74, 11)}" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linejoin="round"/></g>
  <g class="bdd-podge">
    <path d="M50 21 C43 15 35 20 36 28 C37 36 44 39 50 37 C56 39 63 36 64 28 C65 20 57 15 50 21 Z" fill="var(--bdd-hue, #ffd700)"/>
    <path d="M50 21 C50 17 52 14 55 13" fill="none" stroke="var(--bdd-hue, #ffd700)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="50" y="31" font-size="5.2" font-family="Georgia, serif" font-weight="bold" text-anchor="middle" fill="#1a1a1a">KΑΛΛΙΣΤΙ</text>
  </g>
</svg>`;
}
function appleSvg({ size = 18, title: title2 = "Kallisti" } = {}) {
  return `<svg class="bdd bdd-apple-svg" width="${size}" height="${size}" viewBox="0 0 40 40" role="img" aria-label="${title2}" xmlns="http://www.w3.org/2000/svg">
  <title>${title2}</title>
  <path d="M20 11 C13 5 4 9 5 19 C6 29 13 36 20 33 C27 36 34 29 35 19 C36 9 27 5 20 11 Z" fill="var(--bdd-hue, #ffd700)" stroke="#8a6d00" stroke-width="1.5"/>
  <path d="M20 11 C20 7 22 4 26 3" fill="none" stroke="#5a3d00" stroke-width="2" stroke-linecap="round"/>
  <path d="M22 7 C26 5 30 6 31 9 C27 10 24 9 22 7 Z" fill="#4c8c2b"/>
  <text x="20" y="23" font-size="4.6" font-family="Georgia, serif" font-weight="bold" text-anchor="middle" fill="#5a3d00">KALLISTI</text>
</svg>`;
}
function pentagonSvg(size = 12) {
  return `<svg class="bdd" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true"><polygon points="${PENTAGON(10, 10.8, 8.5)}" fill="none" stroke="var(--bdd-hue, #ffd700)" stroke-width="2"/></svg>`;
}

// src/core/apple.js
var APPLE_TABLE = Object.freeze([
  { id: "PRINCIPIA_PASSAGE", weight: 23, label: "A Principia passage" },
  { id: "FILE_ODD", weight: 20, label: "A fresh ODD#, filed to your clipboard" },
  { id: "CHAO_SPIN", weight: 10, label: "The Sacred Chao spins 5 times" },
  { id: "NEW_LOOK", weight: 5, label: "A different Look for 23 minutes" },
  { id: "SEE_FNORDS", weight: 10, label: "You see the fnords for 23 seconds" },
  { id: "FLIP_FEATURE", weight: 10, label: "A random feature flips for 5 minutes" },
  { id: "SPLIT_APPLE", weight: 5, label: "The apple splits into 5 apples" },
  { id: "POPE_TITLE", weight: 5, label: "A new Pope title for the day" },
  { id: "ENIGMA_NOW", weight: 5, label: "The 23 Enigma fires now" },
  { id: "NOTHING", weight: 3, label: "Nothing. Are you sure?" },
  { id: "EARLY_APPLE", weight: 2, label: "Tomorrow's apple comes 5 minutes earlier" },
  { id: "ST_TIBS_MODE", weight: 1, label: "St. Tib's anomaly mode for the day" },
  { id: "COMIC_SANS", weight: 1, label: "Comic Sans for 23 minutes" }
]), POPE_TITLES = Object.freeze([
  "Pope of the Unrequested",
  "Pope of Five Tons of Flax",
  "Antipope of Wednesday",
  "Pope of the Hot Dog (No Bun)",
  "Pope Emeritus of the Golden Apple",
  "Pope Who Is Not Under the Authority of the Authorities",
  "Pope of Apparent Disorder",
  "Pope of the Grid (Disapproving)",
  "Pope of St. Gulik",
  "Pope of the Pineal Gland"
]);
function rollApple(random = Math.random) {
  let r = Math.floor(random() * 100) % 100;
  for (let row2 of APPLE_TABLE) {
    if (r < row2.weight) return row2;
    r -= row2.weight;
  }
  return APPLE_TABLE[APPLE_TABLE.length - 1];
}
function appleTimeOfDay(dayKey, earlyMinutes = 0, randomFor = seeded) {
  let minutes = Math.floor(randomFor(`apple:${dayKey}`)() * 24 * 60);
  return Math.max(0, minutes - earlyMinutes) * 6e4;
}
function seeded(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i++)
    h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353), h = h << 13 | h >>> 19;
  let a = h >>> 0;
  return function() {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    return t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t, ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// src/core/fnords.js
function planFnords(messageId, words, seams, rate = 0.05) {
  if (!seams || words <= 0 || rate <= 0) return [];
  let rnd = seeded(`fnord:${messageId}`), expected = words * Math.min(rate, 0.25), n = Math.floor(expected) + (rnd() < expected % 1 ? 1 : 0), out = [];
  for (let i = 0; i < Math.min(n, 23); i++) out.push(Math.floor(rnd() * seams) % seams);
  return out.sort((a, b) => a - b);
}

// src/core/omens.js
function wordCount(text = "") {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}
function enigmaReasons({ content = "", id = "", timestamp } = {}) {
  let reasons = [];
  if (wordCount(content) === 23 && reasons.push("WORDS_23"), timestamp != null) {
    let t = new Date(timestamp);
    t.getHours() === 23 && t.getMinutes() === 23 && reasons.push("TIME_23_23");
  }
  return String(id).endsWith("23") && reasons.push("SNOWFLAKE_23"), reasons;
}
function snowflakeMarks(id = "") {
  let s = String(id);
  if (!/^\d+$/.test(s)) return [];
  let marks = [], sum = s.split("").reduce((a, d) => a + Number(d), 0);
  return sum % 5 === 0 && marks.push({ mark: "PENTAGON", why: `Digits sum to ${sum}, a multiple of 5.` }), s.includes("23") && marks.push({ mark: "APPLE", why: "Contains 23." }), marks;
}
var GREYFACE_PHRASES = Object.freeze([
  "per my last email",
  "circle back",
  "synergy",
  "synergize",
  "action item",
  "touch base",
  "low-hanging fruit",
  "moving forward",
  "going forward",
  "per our policy",
  "as per policy",
  "deliverables",
  "leverage our",
  "bandwidth",
  "take this offline",
  "quick sync",
  "best practices",
  "paradigm shift",
  "win-win",
  "value-add",
  "deep dive",
  "move the needle",
  "stakeholder alignment",
  "please advise",
  "kind reminder"
]);
function greyfaceHits(text = "") {
  let t = String(text).toLowerCase();
  return GREYFACE_PHRASES.filter((p) => t.includes(p));
}
function mentionsHotDogBun(text = "") {
  return /hot\s*-?\s*dog\s*-?\s*buns?\b/i.test(String(text));
}
var TYPING_HERESIES = Object.freeze([
  "is consulting their pineal gland…",
  "is filing an ODD…",
  "is committing an act of Discord…",
  "is weighing five tons of flax…",
  "is not under the authority of the authorities…"
]), TYPING_HERESIES_PLURAL = Object.freeze([
  "are consulting their pineal glands…",
  "are filing ODDs in triplicate…",
  "are committing acts of Discord…",
  "are arguing about the apple…",
  "are forming a cabal…"
]);
function typingHeresy(original, now = Date.now()) {
  let list = /\bare typing/i.test(original) ? TYPING_HERESIES_PLURAL : TYPING_HERESIES, i = Math.floor(now / 5e3) % list.length;
  return original.replace(/\b(is|are) typing(\.\.\.|…)?/i, list[i]);
}

// src/core/fives.js
var SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
function quinary(n) {
  return !Number.isSafeInteger(n) || n < 0 ? String(n) : `${n.toString(5)}${SUB[5]}`;
}
var digitSum = (n) => String(Math.abs(n)).replace(/\D/g, "").split("").reduce((a, d) => a + Number(d), 0);
function proveFive(input) {
  let n = Number(input);
  if (!Number.isFinite(n)) return `${input} is not a number, which is exactly the kind of thing a 5 would say.`;
  if (n < 0) return `${n} is −1 × ${-n}, and ${proveFive(-n).replace(/^\S+?(:| is)/, (m0, sep) => sep === ":" ? `${-n}:` : `${-n} is`)}`;
  if (n === 5) return "5 is 5. The Law of Fives rests.";
  if (n === 0) return "0 is 5 × 0. Even nothing obeys.";
  if (Number.isInteger(n) && n % 5 === 0) return `${n} is 5 × ${n / 5}.`;
  if (n === 23) return "23 is 2 + 3, which is 5.";
  if (Number.isInteger(n)) {
    let s = digitSum(n);
    if (s === 5) return `${n}: its digits add up to 5.`;
    if (s % 5 === 0) return `${n}: its digits add up to ${s}, which is 5 × ${s / 5}.`;
    let q = Math.abs(n).toString(5);
    if (q.endsWith("0")) return `${n} is ${q} in base 5, which ends in 0. Obviously.`;
    if (String(Math.abs(n)).includes("5")) return `${n} has a 5 in it. You looked right past it.`;
    if (String(Math.abs(n)).includes("23")) return `${n} contains 23, and 2 + 3 is 5.`;
    let diff = 5 - Math.abs(n) % 5, near = Math.abs(n) + diff;
    return diff <= 2 ? `${n} is ${diff} short of ${near}, and ${near} is 5 × ${near / 5}.` : `${n} is 5 plus the ${Math.abs(n) - 5 === 2 ? "two of you reading this" : `${Math.abs(n) - 5} fnords you can't see`}.`;
  }
  let whole = Math.round(n * 5) / 5;
  return Math.abs(whole - n) < 1e-9 ? `${n} is ${Math.round(n * 5)} fifths.` : `${n} rounds to ${Math.round(n)}, and ${proveFive(Math.round(n)).replace(/^\S+/, "that")}`;
}

// src/data/principia.js
var PASSAGES = Object.freeze([
  { text: "Sometimes I take humor seriously. Sometimes I take seriousness humorously. Either way is irrelevant.", source: "Malaclypse the Younger, interview with the Greater Poop" },
  { text: "Is Eris true? / Everything is true. / Even false things? / Even false things are true. / How can that be? / I don’t know man, I didn’t do it.", source: "Malaclypse the Younger, interview with the Greater Poop" },
  { text: "Do not reject these teachings as false because I am crazy. The reason that I am crazy is because they are true.", source: "Malaclypse the Younger, interview with the Greater Poop" },
  { text: "The answer to your question is FIVE TONS OF FLAX!", source: "Malaclypse the Younger, interview with the Greater Poop" },
  { text: "Be ye not lost Among Precepts of Order...", source: "The Book of Uterus 1;5" },
  { text: "Heaven is down. Hell is up. This is proven by the fact that the planets and stars are orderly in their movements, while down on earth we come close to the primal chaos. There are four other proofs, but I forgot them.", source: "Josh the Dill, King Kong Kabal (page 00013)" },
  { text: "It is my firm belief that it is a mistake to hold firm beliefs.", source: "Page 00013" },
  { text: "The Classical Greeks were not influenced by the Classical Greeks.", source: "Page 00013" },
  { text: "ALL THINGS HAPPEN IN FIVES, OR ARE DIVISIBLE BY OR ARE MULTIPLES OF FIVE, OR ARE SOMEHOW DIRECTLY OR INDIRECTLY APPROPRIATE TO 5.", source: "The Law of Fives (page 00016)" },
  { text: "The Law of Fives is never wrong.", source: "The Law of Fives (page 00016)" },
  { text: "I find the Law of Fives to be more and more manifest the harder I look.", source: "Memo from Omar to Mal-2 (page 00016)" },
  { text: "I am chaos. I am the substance from which your artists and scientists build rhythms. I am the spirit with which your children and clowns laugh in happy anarchy. I am chaos. I am alive, and I tell you that you are free.", source: "Eris, The Birth of the Erisian Movement (page 00008)" },
  { text: 'She fashioned an apple of pure gold and inscribed upon it KALLISTI ("To The Prettiest One") and on the day of the fete She rolled it into the banquet hall and then left to be alone and joyously partake of a hot dog.', source: "The Myth of the Apple of Discord (page 00017)" },
  { text: "Being a healthy young Trojan lad, Paris promptly accepted Aphrodite’s bribe and she got the apple and he got screwed.", source: "The Myth of the Apple of Discord (page 00017)" },
  { text: "A Discordian Shall Always use the Official Discordian Document Numbering System.", source: "The Pentabarf, Commandment II (page 00004)" },
  { text: "A Discordian is Prohibited of Believing What he Reads.", source: "The Pentabarf, Commandment V (page 00004)" },
  { text: "IT IS SO WRITTEN! SO BE IT. HAIL DISCORDIA! PROSECUTORS WILL BE TRANSGRESSICUTED.", source: "The Pentabarf (page 00004)" },
  { text: "If they are our brothers, how come we can’t eat them?", source: "Test question from Topanga Cabal (page 00004)" },
  { text: "The Aneristic Principle is that of APPARENT ORDER; the Eristic Principle is that of APPARENT DISORDER. Both order and disorder are man made concepts and are artificial divisions of PURE CHAOS.", source: "The Sacred Chao (page 00049)" },
  { text: "Through a window we view chaos, and relate it to the points on our grid, and thereby understand it. The ORDER is in the GRID. That is the Aneristic Principle.", source: "The Sacred Chao (page 00049)" },
  { text: "In the year 1166 B.C., a malcontented hunchbrain by the name of Greyface, got it into his head that the universe was as humorless as he, and he began to teach that play was sinful because it contradicted the ways of Serious Order.", source: "The Curse of Greyface (page 00042)" },
  { text: "If you can master nonsense as well as you have already learned to master sense, then each will expose the other for what it is: absurdity.", source: "Page 00075" },
  { text: "May you be free of The Curse of Greyface. May the Goddess put twinkles in your eyes. May you have the knowledge of a sage, and the wisdom of a child.", source: "Page 00075" },
  { text: "A POPE is someone who is not under the authority of the authorities.", source: "Pope Card (page 00036)" },
  { text: "Every man, woman and child on this Earth is a genuine and authorized Pope.", source: "Pope Card (page 00036)" }
]), POPE_CARD = Object.freeze({
  lines: ["THE BEARER OF THIS CARD", "IS A GENUINE AND AUTHORIZED", "POPE", "So please Treat Him Right", "GOOD FOREVER"],
  footer: "Genuine and authorized by The HOUSE of APOSTLES of ERIS",
  fine: "Every man, woman and child on this Earth is a genuine and authorized Pope. Reproduce and distribute these cards freely."
}), PENTABARF = Object.freeze({
  III: "A Discordian is Required during his early Illumination to Go Off Alone & Partake Joyously of a Hot Dog on a Friday.",
  IV: "A Discordian shall Partake of No Hot Dog Buns, for Such was the Solace of Our Goddess when She was Confronted with The Original Snub.",
  V: "A Discordian is Prohibited of Believing What he Reads."
});
function randomPassage(random = Math.random) {
  return PASSAGES[Math.floor(random() * PASSAGES.length) % PASSAGES.length];
}

// src/bd/surfaces.js
var FULL = "%{%A, the %e day of %B%} in the YOLD %Y", timeOf = (ms, seconds = !1) => new Date(ms).toLocaleTimeString([], seconds ? { hour: "numeric", minute: "2-digit", second: "2-digit" } : { hour: "numeric", minute: "2-digit" });
function erisianFor(ms, ctx) {
  let dd = toErisian(new Date(ms), { orthodoxy: ctx.settings.leap_year_orthodoxy });
  return ctx.stTibsToday() && ctx.isToday(ms) ? { ...dd, isStTibs: !0, weekday: null, weekdayShort: null, season: null, seasonShort: null, dayOfSeason: null, holyday: ST_TIBS } : dd;
}
function tooltip(ms, dd, ctx) {
  if (!ctx.settings.show_gregorian_tooltip) return formatDdate(dd, FULL);
  let lines = [formatDdate(dd, FULL), new Date(ms).toLocaleString()];
  dd.holyday && lines.push(`Celebrate ${dd.holyday}`);
  let next = ctx.nextObservance();
  return next && lines.push(next.daysUntil === 0 ? `Today: ${next.name}` : `Next: ${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? "" : "s"}`), lines.join(`
`);
}
function ourNext(anchor, cls) {
  for (let n = anchor.nextSibling; n && n.nodeType === 1 && n.classList.contains("bdd"); n = n.nextSibling)
    if (n.classList.contains(cls)) return n;
  return null;
}
function placeAfter(doc, anchor, cls, key, build, owner = "ts") {
  let ours = ourNext(anchor, cls);
  return ours && ours.dataset.bddKey === key && anchor.hasAttribute(HIDE) || (ours || (ours = el(doc, "span", { cls }), anchor.after(ours)), build(ours), ours.dataset.bddKey = key, hide(anchor, owner)), ours;
}
var timestamps = {
  id: "timestamps",
  keys: ["ddate_timestamps"],
  scan(root, ctx) {
    let { doc, settings } = ctx;
    for (let time of within(root, SEL.messageTime)) {
      if (time.closest(".bdd") || time.closest('[class*="edited"]')) continue;
      let ms = Date.parse(time.getAttribute("datetime"));
      if (Number.isNaN(ms)) continue;
      let compact = !!time.closest('[class*="compact"]'), key = `${ms}|${compact}|${ctx.renderKey}`;
      placeAfter(doc, time, "bdd-ddate", key, (ours) => {
        let dd = erisianFor(ms, ctx), date = formatDdate(dd, compact ? "%{%a %b %d%}" : settings.ddate_format || DDATE_DATE_FORMAT), outside = dd.isStTibs && ctx.active("st_tibs_mode") ? " · outside time" : "";
        ours.textContent = `${date} · ${timeOf(ms)}${outside}`, ours.title = tooltip(ms, dd, ctx);
      });
    }
    for (let sep of within(root, SEL.divider)) {
      let content = Array.from(sep.querySelectorAll(SEL.dividerContent)).find((n) => !n.classList.contains("bdd"));
      if (!content) continue;
      let ms = Date.parse(sep.getAttribute("aria-label") || content.textContent);
      Number.isNaN(ms) || placeAfter(doc, content, "bdd-ddate-divider", `${ms}|${ctx.renderKey}`, (ours) => {
        let dd = erisianFor(ms, ctx);
        ours.textContent = `~ ${formatDdate(dd, "%{%A, the %e day of %B%}, %Y YOLD")} ~`, ours.title = tooltip(ms, dd, ctx);
      });
    }
    for (let content of within(root, SEL.messageContent)) {
      let spans = Array.from(content.querySelectorAll(SEL.markdownTimestamp)).filter((s) => !s.classList.contains("bdd") && !s.querySelector("time"));
      if (!spans.length) continue;
      let li = content.closest(SEL.messageItem), ids = idsFromMessageItem(li), raw = ids ? ctx.env.message(ids.channelId, ids.messageId)?.content : null, tags = raw ? Array.from(raw.matchAll(/<t:(-?\d+)(?::([tTdDfFR]))?>/g)) : [];
      spans.forEach((span, i) => {
        let ms, style;
        if (tags.length === spans.length ? (ms = Number(tags[i][1]) * 1e3, style = tags[i][2] ?? "f") : (ms = Date.parse(span.getAttribute("aria-label") || span.textContent), style = "f"), !Number.isFinite(ms) || style === "R" && !settings.discordian_relative_time) return;
        let minute = style === "R" ? Math.floor(ctx.now() / 6e4) : 0;
        placeAfter(doc, span, "bdd-ddate", `${ms}|${style}|${minute}|${ctx.renderKey}`, (ours) => {
          let dd = erisianFor(ms, ctx);
          ours.textContent = renderStyle(ms, style, dd, ctx), ours.title = tooltip(ms, dd, ctx);
        });
      });
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-ddate, .bdd-ddate-divider", { unhide: "ts" });
  }
};
function renderStyle(ms, style, dd, ctx) {
  switch (style) {
    case "t":
      return timeOf(ms);
    case "T":
      return timeOf(ms, !0);
    case "d":
      return formatDdate(dd, "%{%a, %b %d%}, %Y");
    case "D":
      return formatDdate(dd, DDATE_DATE_FORMAT);
    case "F":
      return `${formatDdate(dd, FULL)}, ${timeOf(ms)}`;
    case "R":
      return formatRelative(ms, ctx.now());
    case "f":
    default:
      return `${formatDdate(dd, DDATE_DATE_FORMAT)} ${timeOf(ms)}`;
  }
}
var fnords = {
  id: "fnords",
  keys: ["enable_fnords"],
  scan(root, ctx) {
    let rate = Number(ctx.settings.fnord_rate) || 0;
    for (let content of within(root, SEL.messageContent)) {
      let id = idFromContent(content);
      if (!id) continue;
      let text = theirText(content), key = `${id}:${text.length}:${rate}`;
      if (content.dataset.bddFnords === key) continue;
      content.querySelectorAll(":scope > .bdd-fnord").forEach((n) => n.remove());
      let theirs = Array.from(content.childNodes).filter((n) => !(n.nodeType === 1 && n.classList.contains("bdd")));
      if (!theirs.length) {
        content.dataset.bddFnords = key;
        continue;
      }
      for (let seam of planFnords(id, wordCount(text), theirs.length, rate))
        theirs[seam].after(el(ctx.doc, "span", { cls: "bdd-fnord", text: "fnord", attrs: { "aria-hidden": "true" } }));
      content.dataset.bddFnords = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-fnord", { unhide: !1 }), ctx.doc.querySelectorAll("[data-bdd-fnords]").forEach((n) => delete n.dataset.bddFnords);
  }
}, greyface = {
  id: "greyface",
  keys: ["greyface_detector"],
  scan(root, ctx) {
    for (let content of within(root, SEL.messageContent)) {
      let text = theirText(content), key = String(text.length);
      if (content.dataset.bddGrey === key) continue;
      content.querySelectorAll(":scope > .bdd-greyface").forEach((n) => n.remove());
      let hits = greyfaceHits(text);
      hits.length && content.append(el(ctx.doc, "span", { cls: "bdd-greyface", text: "☹", title: `Greyface detected: ${hits.join(", ")}` })), content.dataset.bddGrey = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-greyface", { unhide: !1 }), ctx.doc.querySelectorAll("[data-bdd-grey]").forEach((n) => delete n.dataset.bddGrey);
  }
}, snowflakes = {
  id: "snowflakes",
  keys: ["snowflake_numerology"],
  scan(root, ctx) {
    for (let li of within(root, SEL.messageItem)) {
      let ids = idsFromMessageItem(li);
      if (!ids || li.querySelector(".bdd-snowflake")) continue;
      let anchor = li.querySelector(".bdd-ddate") ?? li.querySelector(SEL.messageTime);
      if (anchor)
        for (let m of snowflakeMarks(ids.messageId).reverse())
          anchor.after(el(ctx.doc, "span", { cls: "bdd-snowflake", title: `Snowflake ${ids.messageId}: ${m.why}`, html: m.mark === "APPLE" ? appleSvg({ size: 12, title: m.why }) : pentagonSvg(12) }));
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-snowflake", { unhide: !1 });
  }
}, jakeDay = {
  id: "jakeDay",
  keys: ["whollydays_active"],
  enabled: (ctx) => ctx.todayActions().includes("STAMP_ODD_SIGNATURES"),
  scan(root, ctx) {
    let me = ctx.env.currentUser();
    if (me)
      for (let li of within(root, SEL.messageItem)) {
        let ids = idsFromMessageItem(li);
        if (!ids || li.querySelector(".bdd-odd-stamp")) continue;
        let msg = ctx.env.message(ids.channelId, ids.messageId);
        if (msg?.author?.id !== me.id) continue;
        let content = li.querySelector(SEL.messageContent), ms = Date.parse(msg.timestamp ?? "") || ctx.now();
        content?.after(el(ctx.doc, "span", { cls: "bdd-odd-stamp", text: buildODD({ bureau: ctx.settings.odd_bureau, rank: ctx.settings.odd_rank, date: new Date(ms), dateStyle: ctx.settings.odd_date_style }) }));
      }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-odd-stamp", { unhide: !1 });
  }
}, badges = {
  id: "badges",
  keys: ["quinary_badges"],
  scan(root, ctx) {
    for (let badge of within(root, SEL.numberBadge)) {
      let tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      if (!tn) continue;
      let m = /^(\d+)(\+?)$/.exec(tn.nodeValue.trim());
      if (!m) continue;
      let dec = Number(m[1]);
      badge.dataset.bddDec = tn.nodeValue, ctx.wrote?.(tn), tn.nodeValue = quinary(dec) + m[2], badge.title = `${dec}${m[2]} unread, in decimal, if you must`;
    }
  },
  clear(ctx) {
    for (let badge of ctx.doc.querySelectorAll("[data-bdd-dec]")) {
      let tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      tn && (tn.nodeValue = badge.dataset.bddDec), delete badge.dataset.bddDec, badge.removeAttribute("title");
    }
  }
}, heresies = /* @__PURE__ */ new WeakMap(), touched = /* @__PURE__ */ new Set(), typing = {
  id: "typing",
  keys: ["typing_heresy"],
  scan(root, ctx) {
    for (let tn of touched) tn.isConnected || (touched.delete(tn), heresies.delete(tn));
    for (let box of within(root, SEL.typing)) {
      let walker = ctx.doc.createTreeWalker(
        box,
        4
        /* SHOW_TEXT */
      );
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
        let rec = heresies.get(tn);
        if (rec && tn.nodeValue === rec.shown) {
          let next = typingHeresy(rec.original, ctx.now());
          next !== rec.shown && (rec.shown = next, ctx.wrote?.(tn), tn.nodeValue = next);
          continue;
        }
        if (!/\b(is|are) typing/i.test(tn.nodeValue)) continue;
        let shown = typingHeresy(tn.nodeValue, ctx.now());
        heresies.set(tn, { original: tn.nodeValue, shown }), touched.add(tn), ctx.wrote?.(tn), tn.nodeValue = shown;
      }
    }
  },
  clear() {
    for (let tn of touched) {
      let rec = heresies.get(tn);
      rec && tn.isConnected && tn.nodeValue === rec.shown && (tn.nodeValue = rec.original), heresies.delete(tn);
    }
    touched.clear();
  }
}, embeds = {
  id: "embeds",
  keys: ["pentabarf_disclaimer"],
  scan(root, ctx) {
    for (let embed of within(root, SEL.embed))
      embed.querySelector(":scope > .bdd-pentabarf") || embed.append(el(ctx.doc, "div", { cls: "bdd-pentabarf", text: `Pentabarf V: ${PENTABARF.V}` }));
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-pentabarf", { unhide: !1 });
  }
};
function ownProfile(pop, me) {
  if (!pop || !me?.id) return !1;
  let avatar = Array.from(pop.querySelectorAll('img[src*="/avatars/"]')).find((img) => !img.closest(".bdd")), owner = /\/(?:users|avatars)\/(\d+)\//.exec(avatar?.getAttribute("src") ?? "")?.[1];
  if (owner) return owner === String(me.id);
  let username = String(me.username ?? "").trim().toLowerCase();
  if (!username) return !1;
  let walker = pop.ownerDocument.createTreeWalker(
    pop,
    4
    /* SHOW_TEXT */
  );
  for (let tn = walker.nextNode(); tn; tn = walker.nextNode())
    if (!tn.parentElement?.closest(".bdd") && tn.nodeValue.trim().toLowerCase().replace(/^@/, "") === username)
      return !0;
  return !1;
}
var popeCards = {
  id: "popeCards",
  keys: ["pope_cards"],
  scan(root, ctx) {
    for (let pop of within(root, SEL.popout)) {
      if (pop.querySelector(".bdd-popecard") || pop.closest(".bdd-popecard") || pop.parentElement?.closest(SEL.popout)) continue;
      let me = ctx.env.currentUser(), mine = ownProfile(pop, me), card = el(ctx.doc, "div", { cls: "bdd-popecard", attrs: { "aria-label": "Pope Card" } });
      if (card.append(el(ctx.doc, "div", { text: `${POPE_CARD.lines[0]} ${POPE_CARD.lines[1]}` })), card.append(el(ctx.doc, "div", { cls: "bdd-popecard-pope", text: POPE_CARD.lines[2] })), card.append(el(ctx.doc, "div", { text: `${POPE_CARD.lines[3]} • ${POPE_CARD.lines[4]}` })), mine) {
        let name = me.globalName ?? me.global_name ?? me.username ?? "";
        card.append(el(ctx.doc, "div", { cls: "bdd-popecard-title", text: `${ctx.settings.poee_title || "Pope"} ${name}`.trim() }));
        let t = ctx.popeTitleToday();
        t && card.append(el(ctx.doc, "div", { cls: "bdd-popecard-title", text: `Today: ${t}` }));
      }
      card.append(el(ctx.doc, "div", { cls: "bdd-popecard-fine", text: `${POPE_CARD.footer}. ${POPE_CARD.fine}` })), (pop.querySelector('[class*="profileBody"], [class*="body_"][class*="scroller"]') ?? pop.querySelector('[class*="scroller"]') ?? pop).append(card);
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-popecard", { unhide: !1 });
  }
}, chao = {
  id: "chao",
  keys: ["sacred_chao"],
  scan(root, ctx) {
    for (let home of within(root, SEL.homeButton)) {
      if (home.querySelector(".bdd-chao-home")) continue;
      let svg2 = Array.from(home.querySelectorAll("svg")).find((s) => !s.closest(".bdd"));
      svg2 && (hide(svg2, "chao"), svg2.after(el(ctx.doc, "div", { cls: "bdd-chao-home", html: chaoSvg({ size: 30, title: "Sacred Chao (Home)" }) })));
    }
    for (let sp of within(root, SEL.spinner))
      if (!(sp.closest(".bdd") || sp.querySelector(":scope > .bdd-chao-spinner"))) {
        for (let c of sp.children) hide(c, "chao");
        sp.append(el(ctx.doc, "span", { cls: "bdd-chao-spinner", html: chaoSvg({ size: 32, title: "Loading, eristically" }) }));
      }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-chao-home, .bdd-chao-spinner", { unhide: "chao" });
  }
}, ALL_SURFACES = [timestamps, snowflakes, fnords, greyface, jakeDay, badges, typing, embeds, popeCards, chao];

// src/data/whollydays.js
var WHOLLYDAYS = Object.freeze([
  { name: "The Mary Day", season: 0, day: 49, action: "HALO_SACRED_CHAO", description: "For Saint The Mary. Every Sacred Chao wears a halo." },
  { name: "Jake Day", season: 1, day: 23, action: "STAMP_ODD_SIGNATURES", description: "Bureaucratic mischief day. Your own messages get an ODD# stamp." },
  { name: "Defenestration of Prague Day", season: 1, day: 70, action: "DEFENESTRATE_MODALS", description: "Jake Day Jr. Modals leave through the window." },
  { name: "Mid Year's Day", season: 2, day: 37, action: "CENTER_ALIGN_TEXT", description: "The middle of the year. Everything is centred." },
  { name: "Multiversal Underwear Day", season: 3, day: 3, action: "EXPOSE_UNDERGARMENTS", description: "Backgrounds off; the raw layout boxes show." }
]);

// src/core/holydays.js
var EFFECTS = Object.freeze([
  "BANNER_ONLY",
  "HALO_SACRED_CHAO",
  "STAMP_ODD_SIGNATURES",
  "DEFENESTRATE_MODALS",
  "CENTER_ALIGN_TEXT",
  "EXPOSE_UNDERGARMENTS",
  "COMIC_SANS",
  "ROTATE_23",
  "SEE_THE_FNORDS",
  "GOLDEN_APPLE_SHOWER"
]);
function validateWhollydays(list) {
  let errors = [], whollydays = [];
  return Array.isArray(list) ? (list.forEach((w, i) => {
    let where = `Whollyday #${i + 1}`;
    if (!w || typeof w != "object") return errors.push(`${where}: not an object.`);
    let name = typeof w.name == "string" ? w.name.trim().slice(0, 100) : "";
    if (!name) return errors.push(`${where}: needs a name.`);
    let season = typeof w.season == "string" ? seasonIndexFromName(w.season) : w.season;
    if (!Number.isInteger(season) || season < 0 || season > 4) return errors.push(`${where} (${name}): unknown season "${w.season}".`);
    if (!Number.isInteger(w.day) || w.day < 1 || w.day > SEASON_LENGTH) return errors.push(`${where} (${name}): day must be 1-73.`);
    let action = w.action ?? "BANNER_ONLY";
    if (!EFFECTS.includes(action)) return errors.push(`${where} (${name}): unknown action "${action}". Try one of ${EFFECTS.join(", ")}.`);
    whollydays.push(Object.freeze({ name, season, day: w.day, action, description: typeof w.description == "string" ? w.description.slice(0, 280) : "" }));
  }), { whollydays, errors }) : { whollydays, errors: ["custom_whollydays must be a JSON array."] };
}
function observancesOn(dd, { whollydays = WHOLLYDAYS } = {}) {
  if (dd.isStTibs) return [{ name: ST_TIBS, kind: "st-tibs" }];
  let out = [];
  dd.dayOfSeason === 5 && out.push({ name: dd.holyday, kind: "apostle", patron: APOSTLES[dd.seasonIndex] }), dd.dayOfSeason === 50 && out.push({ name: dd.holyday, kind: "flux", patron: APOSTLES[dd.seasonIndex] });
  for (let w of whollydays)
    w.season === dd.seasonIndex && w.day === dd.dayOfSeason && out.push({ name: w.name, kind: "whollyday", action: w.action, description: w.description });
  return out;
}
function nextObservance(from = /* @__PURE__ */ new Date(), { orthodoxy = "gregorian", utc = !1, whollydays = WHOLLYDAYS, includeToday = !0, kinds } = {}) {
  let start = daysFromCivil(...Object.values(toCivil(from, { utc })));
  for (let k = includeToday ? 0 : 1; k <= 367; k++) {
    let civil = civilFromDays(start + k), dd = toErisian(civil, { orthodoxy }), found = observancesOn(dd, { whollydays }).filter((o) => !kinds || kinds.includes(o.kind));
    if (found.length) return { ...found[0], also: found.slice(1), daysUntil: k, gregorian: civil, erisian: dd };
  }
  return null;
}
function seasonIndexFromName(s) {
  let t = s.trim().toLowerCase().replace(/^the\s+/, "");
  return SEASONS.findIndex((n) => n.toLowerCase().replace(/^the\s+/, "") === t);
}

// src/core/macros.js
var MACROS = Object.freeze(["ddate", "yold", "odd", "holyday", "hail", "d5", "fnord", "pope", "quote"]), PATTERN = /\{(ddate|yold|odd|holyday|hail|d5|fnord|pope|quote)\}/g, EXTRA_MACROS = Object.freeze(["d5", "fnord"]);
function expandMacros(text, ctx = {}) {
  let { date = /* @__PURE__ */ new Date(), orthodoxy = "gregorian", format = DEFAULT_FORMAT, random = Math.random, allowed = MACROS } = ctx, expanded = [], out = splitCode(text).map(({ code, s }) => code ? s : s.replace(PATTERN, (_, name, at, whole) => allowed.includes(name) ? (expanded.push(name), defang(expandOne(_, name, at, whole))) : _));
  function expandOne(_, name, at, whole) {
    let dd = toErisian(date, { orthodoxy });
    switch (name) {
      case "ddate":
        return formatDdate(dd, format);
      case "yold":
        return `${dd.yold} YOLD`;
      case "odd":
        return buildODD({ bureau: ctx.bureau, rank: ctx.rank, date, randomBureau: ctx.randomBureau, dateStyle: ctx.oddDateStyle, orthodoxy, random });
      case "holyday": {
        let obs = observancesOn(dd, { whollydays: ctx.whollydays });
        return obs.length ? obs.map((o) => o.name).join(" and ") : "no holyday today, which is itself suspicious";
      }
      case "hail": {
        let who = [ctx.poeeTitle ?? "Pope", ctx.userName].filter(Boolean).join(" ");
        return `Hail Eris! All Hail Discordia!${who ? ` — ${who}` : ""}`;
      }
      case "d5":
        return `🎲 ${1 + Math.floor(random() * 5) % 5}`;
      case "fnord":
        return "fnord";
      case "pope": {
        let card = popeCard({
          title: ctx.poeeTitle ?? "Pope",
          name: ctx.userName,
          when: formatDdate(dd, format),
          odd: buildODD({ bureau: ctx.bureau, rank: ctx.rank, date, randomBureau: ctx.randomBureau, dateStyle: ctx.oddDateStyle, orthodoxy, random })
        });
        return ownLines(card, _, at, whole);
      }
      case "quote":
        return ownLines(quoteBlock(PASSAGES[Math.floor(random() * PASSAGES.length) % PASSAGES.length]), _, at, whole);
      default:
        return _;
    }
  }
  function ownLines(block, macro, at, whole) {
    let lineStart = whole.lastIndexOf(`
`, at - 1) + 1, nextBreak = whole.indexOf(`
`, at + macro.length), before = whole.slice(lineStart, at).trim() ? `
` : "", after = whole.slice(at + macro.length, nextBreak === -1 ? void 0 : nextBreak).trim() ? `
` : "";
    return `${before}${CARD_START}${block}${CARD_END}${after}`;
  }
  return { text: out.join("").replace(/[ \t]+\n\u0001/g, `
`).replace(/\u0001/g, "").replace(/\u0002\n[ \t]+/g, `
`).replace(/\u0002/g, ""), expanded };
}
var CARD_START = "", CARD_END = "", defang = (t) => String(t).replace(/@/g, "@​"), escapeMd = (t) => String(t).replace(/([\\*_~`|])/g, "\\$1");
function popeCard({ title: title2 = "Pope", name, when, odd }) {
  let bearer = [title2, name].filter(Boolean).map(escapeMd).join(" ");
  return [
    `> ${POPE_CARD.lines[0]} ${POPE_CARD.lines[1]}`,
    `> # ${POPE_CARD.lines[2]}`,
    `> ${POPE_CARD.lines[3]} • ${POPE_CARD.lines[4]}`,
    `> **${bearer}** · ${when}`,
    `> -# ${POPE_CARD.footer} · ${odd}`
  ].join(`
`);
}
function quoteBlock({ text, source }) {
  return [...String(text).split(" / ").map((line) => `> ${escapeMd(line)}`), `> -# ${escapeMd(source)}`].join(`
`);
}
function splitCode(text) {
  let parts2 = [], last = 0, i = 0;
  for (; i < text.length; ) {
    if (text[i] !== "`") {
      i++;
      continue;
    }
    let n = runLength(text, i), close = closingRun(text, i + n, n);
    if (close === -1) {
      i += n;
      continue;
    }
    i > last && parts2.push({ code: !1, s: text.slice(last, i) }), parts2.push({ code: !0, s: text.slice(i, close + n) }), i = close + n, last = i;
  }
  return last < text.length && parts2.push({ code: !1, s: text.slice(last) }), parts2;
}
var runLength = (text, at) => {
  let n = 1;
  for (; text[at + n] === "`"; ) n++;
  return n;
};
function closingRun(text, from, n) {
  for (let j = from; j < text.length; ) {
    if (text[j] !== "`") {
      j++;
      continue;
    }
    let m = runLength(text, j);
    if (m === n && j > from) return j;
    j += m;
  }
  return -1;
}

// src/core/escalation.js
var ORDER_WEIGHTS = Object.freeze({ MESSAGE_DELETE: 1, MESSAGE_DELETE_BULK: 3, GUILD_BAN_ADD: 10 }), MAX_CHAOS = 10, POINTS_PER_LEVEL = 5;
function emptyEscalation() {
  return { guilds: {} };
}
function imposeOrder(state, guildId, type, now = Date.now(), count = 1, decayMinutes = 5) {
  let key = guildId ?? "@me", cur = currentPoints(state, key, now, decayMinutes), add = (ORDER_WEIGHTS[type] ?? 1) * Math.min(Math.max(1, count), 5), points = Math.min(cur + add, MAX_CHAOS * POINTS_PER_LEVEL);
  return { guilds: { ...state.guilds, [key]: { points, at: now } } };
}
function currentPoints(state, guildId, now = Date.now(), decayMinutes = 5) {
  let g = state.guilds[guildId ?? "@me"];
  if (!g) return 0;
  let levelsDecayed = Math.floor((now - g.at) / (decayMinutes * 6e4));
  return Math.max(0, g.points - levelsDecayed * POINTS_PER_LEVEL);
}
function chaosLevel(state, guildId, now = Date.now(), decayMinutes = 5) {
  return Math.min(MAX_CHAOS, Math.floor(currentPoints(state, guildId, now, decayMinutes) / POINTS_PER_LEVEL));
}
function chaosEffects(level) {
  return {
    skewDeg: level === 0 ? 0 : Math.min(level, 10) * 0.5,
    comicSans: level >= 5,
    desaturate: level >= 8 ? Math.min(0.8, (level - 7) * 0.25) : 0
  };
}

// src/core/looks.js
var LOOK_MODES = Object.freeze(["season", "weekday", "start"]);
function resolveLook({ mode = "season", today, tibs = !1, startSeed = 0, preview = null, now = Date.now() }) {
  if (preview && preview.until > now && LOOK_IDS.includes(preview.id)) return preview.id;
  if (LOOK_IDS.includes(mode)) return mode;
  if (today?.isStTibs || tibs) return "tibs";
  switch (mode) {
    case "weekday":
      return SEASON_LOOKS[today.weekdayIndex];
    case "start":
      return SEASON_LOOKS[Math.floor(seeded(`look:${startSeed}`)() * 5) % 5];
    case "season":
    default:
      return SEASON_LOOKS[today.seasonIndex];
  }
}
function isFeast(today) {
  return !today?.isStTibs && (today?.dayOfSeason === 5 || today?.dayOfSeason === 50);
}
function nextLook(id) {
  let i = LOOK_IDS.indexOf(id);
  return LOOK_IDS[(i + 1) % LOOK_IDS.length];
}

// src/ui/theme.js
var VAR_HOSTS = ":root, html, body, .theme-dark, .theme-light, .theme-darker, .theme-midnight, .visual-refresh", VAR_MAP = Object.freeze({
  // classic
  "--background-primary": "chat",
  "--background-secondary": "base",
  "--background-secondary-alt": "raised",
  "--background-tertiary": "floor",
  "--background-accent": "faint",
  "--background-floating": "float",
  "--background-nested-floating": "raised",
  "--background-modifier-hover": "hover",
  "--background-modifier-active": "selected",
  "--background-modifier-selected": "selected",
  "--background-modifier-accent": "border",
  "--background-message-hover": "hover",
  "--channeltextarea-background": "input",
  "--modal-background": "raised",
  "--modal-footer-background": "base",
  "--home-background": "chat",
  "--deprecated-card-bg": "raised",
  "--input-background": "input",
  "--activity-card-background": "raised",
  "--text-normal": "text",
  "--text-muted": "muted",
  "--text-link": "link",
  "--header-primary": "strong",
  "--header-secondary": "muted",
  "--channels-default": "muted",
  "--channel-icon": "faint",
  "--interactive-normal": "muted",
  "--interactive-hover": "text",
  "--interactive-active": "strong",
  "--interactive-muted": "faint",
  // Discord puts white text on its brand colour (buttons, selected server), so brand is its own, darker key.
  "--brand-experiment": "brand",
  "--brand-500": "brand",
  "--brand-560": "brand",
  "--brand-experiment-560": "brand",
  "--button-filled-brand-background": "brand",
  "--scrollbar-thin-thumb": "scroll",
  "--scrollbar-auto-thumb": "scroll",
  "--scrollbar-auto-track": "floor",
  // visual refresh
  "--app-frame-background": "floor",
  "--background-base-lowest": "floor",
  "--background-base-lower": "base",
  "--background-base-low": "chat",
  "--background-surface-high": "raised",
  "--background-surface-higher": "float",
  "--background-surface-highest": "raised",
  "--chat-background-default": "chat",
  "--bg-base-primary": "chat",
  "--bg-base-secondary": "base",
  "--bg-base-tertiary": "floor",
  "--bg-surface-raised": "raised",
  "--bg-surface-overlay": "float",
  "--bg-mod-faint": "hover",
  "--bg-mod-subtle": "hover",
  "--bg-mod-strong": "selected",
  "--input-background-default": "input",
  "--text-default": "text",
  "--text-strong": "strong",
  "--text-subtle": "muted",
  "--text-primary": "text",
  "--text-secondary": "muted",
  "--text-tertiary": "faint",
  "--text-brand": "accent",
  "--interactive-text-default": "muted",
  "--interactive-text-hover": "text",
  "--interactive-text-active": "strong",
  "--interactive-icon-default": "muted",
  "--interactive-icon-hover": "text",
  "--interactive-icon-active": "strong",
  "--icon-default": "muted",
  "--icon-strong": "strong",
  "--icon-subtle": "faint",
  "--icon-muted": "faint",
  "--border-subtle": "border",
  "--border-normal": "border",
  "--border-strong": "border",
  "--border-faint": "border",
  "--control-brand-foreground": "accent"
}), FONT_MAP = Object.freeze({ "--font-primary": "primary", "--font-display": "display", "--font-headline": "display", "--font-code": "code" });
function splitSelectors(list) {
  let out = [], depth = 0, cur = "";
  for (let ch of list)
    ch === "(" && depth++, ch === ")" && depth--, ch === "," && depth === 0 ? (out.push(cur.trim()), cur = "") : cur += ch;
  return cur.trim() && out.push(cur.trim()), out;
}
function expandSelector(selector, tokens = THEME_SEL) {
  let m = /[{\u27e6](\w+)[}\u27e7]/.exec(selector);
  if (!m) return [selector];
  let alts = tokens[m[1]];
  if (alts == null) throw new RangeError(`Unknown theme token {${m[1]}}. Add it to THEME_SEL.`);
  return splitSelectors(alts).flatMap((alt) => expandSelector(selector.slice(0, m.index) + alt + selector.slice(m.index + m[0].length), tokens));
}
function expandCss(css2, tokens = THEME_SEL) {
  let clean = css2.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{(\w+)\}/g, "⟦$1⟧"), rules = [];
  for (let [, sel, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    let selectors = splitSelectors(sel).flatMap((s) => expandSelector(s, tokens));
    rules.push(`${selectors.join(`,
`)} {${body}}`);
  }
  return rules.join(`
`);
}
var TIDY = "{sidebarHeader} h2, {chatTitle} h1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }";
function varsCss(look2, { fonts = !0 } = {}) {
  let p = look2.palette, lines = Object.entries(VAR_MAP).map(([v, k]) => `  ${v}: ${p[k]} !important;`);
  for (let [k, v] of Object.entries(p)) k !== "scheme" && lines.push(`  --bdd-l-${k}: ${v};`);
  if (fonts)
    for (let [v, k] of Object.entries(FONT_MAP)) look2.fonts[k] && lines.push(`  ${v}: ${look2.fonts[k]} !important;`);
  return lines.push(`  --bdd-l-display: ${look2.fonts.display};`), `${VAR_HOSTS} {
${lines.join(`
`)}
}
html { color-scheme: ${p.scheme}; }
::selection { background: ${p.selection}; }
[contenteditable="true"], input, textarea { caret-color: ${p.accent}; }`;
}
function themeCss(look2, { ornaments = !0, fonts = !0, feast = !1, tokens = THEME_SEL } = {}) {
  let parts2 = [`/* betterDiscordia Look: ${look2.name} (${look2.apostle}) */`, varsCss(look2, { fonts })];
  return ornaments && parts2.push(expandCss(`${look2.ornaments}
${TIDY}`, tokens)), feast && parts2.push(expandCss(FEAST_CSS, tokens)), parts2.join(`
`);
}

// src/bd/features.js
function effects(app) {
  let CLASSES = [
    "bdd-see-fnords",
    "bdd-fives",
    "bdd-holyday",
    "bdd-halo",
    "bdd-center-text",
    "bdd-defenestrate",
    "bdd-underwear",
    "bdd-comic-sans",
    "bdd-desaturate",
    "bdd-transform",
    "bdd-still",
    "bdd-chao-spin"
  ], flag = (cls, on) => {
    app.doc.body.classList.contains(cls) !== !!on && app.doc.body.classList.toggle(cls, !!on);
  }, written = /* @__PURE__ */ new Map(), setVar = (name, value) => {
    written.get(name) !== value && (written.set(name, value), app.doc.documentElement.style.setProperty(name, value));
  };
  return {
    tick() {
      let { settings, state } = app, active = (k) => app.active(k), actions = app.todayActions(), wholly = active("whollydays_active"), t = app.now();
      flag("bdd-still", settings.respect_reduced_motion && app.win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches), flag("bdd-see-fnords", active("enable_fnords") && (settings.see_fnords || (state.seeFnordsUntil ?? 0) > t || wholly && actions.includes("SEE_THE_FNORDS"))), flag("bdd-fives", active("law_of_fives")), flag("bdd-holyday", active("holyday_banners") && app.observancesToday().length > 0), flag("bdd-halo", wholly && actions.includes("HALO_SACRED_CHAO")), flag("bdd-center-text", wholly && actions.includes("CENTER_ALIGN_TEXT")), flag("bdd-defenestrate", wholly && actions.includes("DEFENESTRATE_MODALS")), flag("bdd-underwear", active("underwear_day") && (app.isUnderwearDay() || wholly && actions.includes("EXPOSE_UNDERGARMENTS"))), flag("bdd-chao-spin", !state.greyface && (state.chaoSpinUntil ?? 0) > t);
      let level = active("eristic_escalation") ? chaosLevel(state.escalation, currentLocation(app.win.location).guildId, t, settings.escalation_decay_min) : 0, fx = chaosEffects(level), comic = fx.comicSans || (state.comicUntil ?? 0) > t || wholly && actions.includes("COMIC_SANS");
      flag("bdd-comic-sans", !state.greyface && comic), flag("bdd-desaturate", fx.desaturate > 0), setVar("--bdd-skew", `${fx.skewDeg}deg`), setVar("--bdd-desat", String(fx.desaturate)), setVar("--bdd-hue", settings.apple_of_discord_hue || "#ffd700"), flag("bdd-skew", fx.skewDeg !== 0), flag("bdd-transform", !!state.rotating), state.chaosLevel = level;
    },
    stop() {
      written.clear();
      for (let c of [...CLASSES, "bdd-skew"]) app.doc.body.classList.remove(c);
      let root = app.doc.documentElement.style;
      for (let v of ["--bdd-skew", "--bdd-desat", "--bdd-hue", "--bdd-rot"]) root.removeProperty(v);
    }
  };
}
var REASON_TEXT = Object.freeze({
  WORDS_23: "a message of exactly 23 words",
  TIME_23_23: "a message sent at 23:23",
  SNOWFLAKE_23: "a message whose ID ends in 23",
  BY_APPLE: "the Golden Apple",
  BY_REQUEST: "you asked"
});
function enigma(app) {
  let unsub = null, timer = null, timer2 = null, listening = !1, fire = (reasons = ["BY_APPLE"], { force = !1 } = {}) => {
    let t = app.now(), cooldown = Number(app.settings.enigma_cooldown_s ?? 23) * 1e3;
    if (!force && t - (app.state.lastEnigma ?? -1 / 0) < cooldown) return !1;
    app.state.lastEnigma = t;
    let still = app.doc.body.classList.contains("bdd-still"), why = REASON_TEXT;
    app.doc.querySelector(".bdd-eris")?.remove();
    let badge = el(app.doc, "div", { cls: ["bdd-root", "bdd-eris"], attrs: { role: "status" }, title: reasons.map((r) => why[r] ?? r).join("; ") });
    badge.innerHTML = `${appleSvg({ size: 23, title: "Eris" })}<span>23 — Hail Eris${still ? " (tilt held still: your system asks for reduced motion)" : ""}</span>`, app.doc.body.append(badge), app.state.lastEnigmaInfo = { at: t, reasons, tilted: !still };
    let root = app.doc.documentElement.style;
    return app.win.clearTimeout(timer), app.win.clearTimeout(timer2), still || (app.state.rotating = !0, root.setProperty("--bdd-rot", "0deg"), app.doc.body.classList.add("bdd-transform"), app.win.requestAnimationFrame(() => app.win.requestAnimationFrame(() => {
      app.started && app.state.rotating && root.setProperty("--bdd-rot", "23deg");
    }))), timer = app.win.setTimeout(() => {
      root.setProperty("--bdd-rot", "0deg"), badge.remove(), timer2 = app.win.setTimeout(() => {
        app.state.rotating = !1, app.refreshEffects();
      }, 550);
    }, 2300), { tilted: !still };
  };
  return {
    fire,
    start() {
      let d = app.env.dispatcher();
      if (!d) return app.env.pineal("23 Enigma", new Error("Dispatcher not found"), { quiet: !0 });
      let handler = (action) => app.env.safe("23 Enigma", () => {
        if (!app.active("enigma_23")) return;
        let msg = action?.message;
        if (!msg) return;
        let here = currentLocation(app.win.location).channelId;
        if ((action.channelId ?? msg.channel_id) !== here) return;
        let reasons = enigmaReasons({ content: msg.content, id: msg.id, timestamp: msg.timestamp });
        reasons.length && fire(reasons);
      });
      d.subscribe("MESSAGE_CREATE", handler), listening = !0, unsub = () => {
        d.unsubscribe("MESSAGE_CREATE", handler), listening = !1;
      };
    },
    /** For the Pineal Scan. */
    status: () => ({ listening, last: app.state.lastEnigmaInfo ?? null }),
    describe: (reasons) => reasons.map((r) => REASON_TEXT[r] ?? r).join("; "),
    stop() {
      unsub?.(), unsub = null, app.win.clearTimeout(timer), app.win.clearTimeout(timer2), app.doc.documentElement.style.removeProperty("--bdd-rot"), app.doc.querySelector(".bdd-eris")?.remove(), app.state.rotating = !1;
    }
  };
}
function escalation(app) {
  let unsubs = [], guildOf = (action) => action.guildId ?? app.env.safe("Escalation", () => app.env.store("ChannelStore")?.getChannel?.(action.channelId)?.guild_id, null) ?? null;
  return {
    start() {
      app.state.escalation = emptyEscalation();
      let d = app.env.dispatcher();
      if (d)
        for (let type of ["MESSAGE_DELETE", "MESSAGE_DELETE_BULK", "GUILD_BAN_ADD"]) {
          let handler = (action) => app.env.safe("Escalation", () => {
            if (!app.active("eristic_escalation")) return;
            let count = type === "MESSAGE_DELETE_BULK" ? action.ids?.length ?? 1 : 1;
            app.state.escalation = imposeOrder(app.state.escalation, guildOf(action), type, app.now(), count, app.settings.escalation_decay_min), app.refreshEffects();
          });
          d.subscribe(type, handler), unsubs.push(() => d.unsubscribe(type, handler));
        }
    },
    stop() {
      for (; unsubs.length; ) unsubs.pop()();
    }
  };
}
function composer(app) {
  let transform = (content) => {
    let text = content, allowed = [
      ...app.active("composer_macros") ? MACROS.filter((m) => !EXTRA_MACROS.includes(m)) : [],
      ...app.active("extra_macros") ? EXTRA_MACROS : []
    ];
    if (allowed.length) {
      let me = app.env.currentUser();
      text = expandMacros(text, {
        allowed,
        date: new Date(app.now()),
        orthodoxy: app.settings.leap_year_orthodoxy,
        format: app.settings.ddate_format,
        bureau: app.settings.odd_bureau,
        rank: app.settings.odd_rank,
        randomBureau: app.settings.odd_random_bureau,
        oddDateStyle: app.settings.odd_date_style,
        poeeTitle: app.settings.poee_title,
        userName: me?.globalName ?? me?.global_name ?? me?.username,
        whollydays: app.whollydays()
      }).text;
    }
    if (app.active("hot_dog_warning") && mentionsHotDogBun(text)) {
      let friday = new Date(app.now()).getDay() === 5;
      showCard(app.doc, {
        kind: "warning",
        title: "Pentabarf IV",
        body: PENTABARF.IV,
        footer: friday ? `It is Friday. Pentabarf III: ${PENTABARF.III}` : "Sent anyway. Eris forgives; She also remembers."
      });
    }
    return text;
  };
  return {
    transform,
    start() {
      let actions = app.env.messageActions(), P2 = app.env.api?.Patcher;
      if (!actions || !P2) return app.env.pineal("Composer macros", new Error("MessageActions or Patcher not found"), { quiet: !0 });
      P2.before(app.env.NAME, actions, "sendMessage", (_, args) => app.env.safe("Composer macros", () => {
        let msg = args[1];
        msg && typeof msg.content == "string" && (msg.content = transform(msg.content));
      })), P2.before(app.env.NAME, actions, "editMessage", (_, args) => app.env.safe("Composer macros", () => {
        let msg = args[2];
        msg && typeof msg.content == "string" && (msg.content = transform(msg.content));
      }));
    }
    // Patcher.unpatchAll(NAME) runs once, in the app's stop().
  };
}
function oddTools(app) {
  let unpatchMenu = null, stamp2 = (date = new Date(app.now())) => buildODD({
    bureau: app.settings.odd_bureau,
    rank: app.settings.odd_rank,
    randomBureau: app.settings.odd_random_bureau,
    dateStyle: app.settings.odd_date_style,
    orthodoxy: app.settings.leap_year_orthodoxy,
    date
  }), surface = {
    id: "oddButton",
    keys: ["odd_tools"],
    scan(root) {
      for (let bar of within(root, SEL.chatButtons)) {
        if (bar.querySelector(".bdd-odd-button")) continue;
        let b = el(app.doc, "button", {
          cls: "bdd-odd-button",
          text: "ODD#",
          title: "File an Official Discordian Document (Pentabarf II)",
          attrs: { type: "button", "aria-label": "Insert ODD#" }
        });
        b.addEventListener("click", async (e) => {
          e.preventDefault(), await app.env.insertText(`${stamp2()} `, { near: b }) === "copied" && app.env.toast("ODD# copied to your clipboard. Paste it with ceremony.");
        }), bar.append(b);
      }
    },
    clear() {
      sweep(app.doc, ".bdd-odd-button");
    }
  };
  return {
    stamp: stamp2,
    surface,
    start() {
      let CM = app.env.api?.ContextMenu;
      if (!CM?.patch) return app.env.pineal("ODD# menu", new Error("ContextMenu API not found"), { quiet: !0 });
      unpatchMenu = CM.patch("message", (tree, props) => app.env.safe("ODD# menu", () => {
        if (!app.active("odd_tools")) return;
        let msg = props?.message, channel = props?.channel;
        if (!msg) return;
        let link = `https://discord.com/channels/${channel?.guild_id ?? "@me"}/${msg.channel_id ?? channel?.id}/${msg.id}`, item = CM.buildItem({
          type: "text",
          id: "bdd-odd",
          label: "Copy as Official Discordian Document",
          action: async () => {
            let ok = await app.env.copy(`${stamp2(new Date(Date.parse(msg.timestamp) || app.now()))} ${link}`);
            app.env.toast(ok ? "Filed. Your document has been received and lost." : "Could not reach the clipboard. Consult your pineal gland.");
          }
        }), kids = tree?.props?.children;
        Array.isArray(kids) ? kids.push(item) : kids && (tree.props.children = [kids, item]);
      }));
    },
    stop() {
      unpatchMenu?.(), unpatchMenu = null, surface.clear();
    }
  };
}
function apple(app) {
  let dayKey = (t = app.now()) => {
    let d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }, visibleMessages = () => Array.from(app.doc.querySelectorAll(SEL.messageItem)).filter((li) => {
    let r = li.getBoundingClientRect?.();
    return !r || r.height === 0 || r.bottom > 0 && r.top < (app.win.innerHeight || 1e9);
  }), drop = (count = 1) => {
    let lis = visibleMessages().filter((li) => !li.querySelector(".bdd-apple")), dropped = 0;
    for (let i = 0; i < count && lis.length; i++) {
      let li = lis.splice(Math.floor(Math.random() * lis.length), 1)[0], anchor = li.querySelector(".bdd-ddate") ?? li.querySelector(SEL.messageTime) ?? li.querySelector(SEL.messageContent), a = el(app.doc, "span", {
        cls: "bdd-apple",
        title: "KALLISTI — To The Prettiest One. Click to roll the Apple Table.",
        html: appleSvg({ size: 18 }),
        attrs: { role: "button", tabindex: "0" }
      }), go = (e) => {
        e.preventDefault(), e.stopPropagation(), a.remove(), outcome(rollApple());
      };
      a.addEventListener("click", go), a.addEventListener("keydown", (e) => {
        (e.key === "Enter" || e.key === " ") && go(e);
      }), anchor ? anchor.after(a) : li.append(a), dropped++;
    }
    return dropped;
  }, outcome = (row2) => app.env.safe("Golden Apple", () => {
    let t = app.now(), today = dayKey(t), s = app.state;
    switch (row2.id) {
      case "PRINCIPIA_PASSAGE": {
        let p = randomPassage();
        showCard(app.doc, { title: "The Golden Apple says", body: p.text, footer: p.source, ms: 23e3 });
        break;
      }
      case "FILE_ODD": {
        let odd = app.odd.stamp();
        app.env.copy(odd), showCard(app.doc, { title: "Filed", body: `${odd}
Your document has been received and lost.`, footer: "Also on your clipboard." });
        break;
      }
      case "CHAO_SPIN":
        s.chaoSpinUntil = t + 3e3, showCard(app.doc, { title: "The Sacred Chao spins", body: "Five times. Hodge one way, Podge the other.", ms: 5e3 });
        break;
      case "NEW_LOOK": {
        let now = app.look.current(), others = LOOK_IDS.filter((id2) => id2 !== now && id2 !== "tibs"), id = others[Math.floor(Math.random() * others.length)];
        app.look.preview(id, 138e4);
        break;
      }
      case "SEE_FNORDS":
        s.seeFnordsUntil = t + 23e3, showCard(app.doc, { title: "You can see the fnords", body: "For 23 seconds. Do not panic.", ms: 23e3 });
        break;
      case "FLIP_FEATURE": {
        let keys2 = Object.keys(FEATURES).filter((k) => !["golden_apple", "ddate_timestamps"].includes(k)), key = keys2[Math.floor(Math.random() * keys2.length)], was = app.active(key);
        s.overrides[key] = { value: !was, until: t + 3e5 }, showCard(app.doc, { title: "A feature flipped", body: `Feature ${FEATURES[key].n} (${key}) is ${was ? "off" : "on"} for 5 minutes.` }), app.reconcile();
        break;
      }
      case "SPLIT_APPLE":
        drop(5), showCard(app.doc, { title: "The apple splits", body: "Five apples rolled onto five other messages. Each one is clickable." });
        break;
      case "POPE_TITLE": {
        let title2 = POPE_TITLES[Math.floor(Math.random() * POPE_TITLES.length)];
        s.popeTitle = { day: today, title: title2 }, app.persist(), app.rerender(), showCard(app.doc, { title: "Your new title, for today", body: title2, footer: "See your Pope Card." });
        break;
      }
      case "ENIGMA_NOW":
        app.enigma.fire(["BY_APPLE"], { force: !0 });
        break;
      case "NOTHING":
        showCard(app.doc, { title: "Nothing happened", body: "Are you sure?" });
        break;
      case "EARLY_APPLE":
        s.earlyApple = { day: dayKey(t + 864e5), minutes: (s.earlyApple?.minutes ?? 0) + 5 }, app.persist(), showCard(app.doc, { title: "Noted", body: "Tomorrow's apple arrives 5 minutes earlier." });
        break;
      case "ST_TIBS_MODE":
        s.stTibsDay = today, app.persist(), app.rerender(), showCard(app.doc, { title: "St. Tib's Day", body: "Today is now outside time. Nothing counts." });
        break;
      case "COMIC_SANS":
        s.comicUntil = t + 138e4, showCard(app.doc, { title: "Comic Sans", body: "For 23 minutes. You were warned by nobody." });
        break;
      default:
        break;
    }
    return app.refreshEffects(), row2.id;
  });
  return {
    drop,
    outcome,
    dayKey,
    tick() {
      if (!app.active("golden_apple")) {
        sweep(app.doc, ".bdd-apple");
        return;
      }
      let t = app.now(), today = dayKey(t), d = new Date(t), midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), early = app.state.earlyApple?.day === today ? app.state.earlyApple.minutes : 0;
      app.state.appleDay !== today && t >= midnight + appleTimeOfDay(today, early) && drop(1) && (app.state.appleDay = today, app.persist()), app.active("whollydays_active") && app.todayActions().includes("GOLDEN_APPLE_SHOWER") && app.state.showerDay !== today && drop(5) && (app.state.showerDay = today, app.persist());
    },
    stop() {
      sweep(app.doc, ".bdd-apple");
    }
  };
}
function keys(app) {
  let buffer = "", boostTimer = null, editable = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName ?? "") || t.closest?.('[contenteditable="true"], [role="textbox"]')), onKey = (e) => app.env.safe("Hotkeys", () => {
    if (app.hotkey(e)) {
      e.preventDefault(), app.toggleGreyface();
      return;
    }
    editable(e.target) || e.key?.length !== 1 || (buffer = (buffer + e.key.toLowerCase()).slice(-8), buffer === "kallisti" && app.active("kallisti_code") && (buffer = "", app.state.boostUntil = app.now() + 23e3, showCard(app.doc, { title: "KALLISTI", body: "Intensity 5 for 23 seconds. To the prettiest one.", ms: 23e3 }), app.reconcile(), app.win.clearTimeout(boostTimer), boostTimer = app.win.setTimeout(() => app.reconcile(), 23100)));
  });
  return {
    start() {
      app.doc.addEventListener("keydown", onKey, !0);
    },
    stop() {
      app.doc.removeEventListener("keydown", onKey, !0), app.win.clearTimeout(boostTimer), boostTimer = null, buffer = "";
    }
  };
}
function prover(app) {
  let tip = null, pending = null, lastToken = "", last = 0, hideTip = () => {
    app.win.clearTimeout(pending), pending = null, tip?.remove(), tip = null, lastToken = "";
  }, tokenAt = (x, y) => {
    let r = app.doc.caretRangeFromPoint?.(x, y), node = r?.startContainer;
    if (!node || node.nodeType !== 3 || !node.parentElement?.closest(SEL.messageContent) || node.parentElement.closest(".bdd")) return null;
    let s = node.nodeValue, i = r.startOffset, re = /-?\d+(?:\.\d+)?/g, m;
    for (; m = re.exec(s); ) if (i >= m.index && i <= m.index + m[0].length) return m[0];
    return null;
  }, onMove = (e) => {
    if (!app.active("fives_prover")) return hideTip();
    if (!e.target?.closest?.(SEL.messageContent)) {
      (tip || pending) && hideTip();
      return;
    }
    let t = app.now();
    if (t - last < 150) return;
    last = t;
    let token = tokenAt(e.clientX, e.clientY);
    if (!token) return hideTip();
    if (token === lastToken && tip) {
      tip.style.left = `${e.clientX + 15}px`, tip.style.top = `${e.clientY + 15}px`;
      return;
    }
    hideTip(), lastToken = token, pending = app.win.setTimeout(() => {
      tip = el(app.doc, "div", { cls: ["bdd-root", "bdd-proof"], text: proveFive(token) }), tip.style.left = `${e.clientX + 15}px`, tip.style.top = `${e.clientY + 15}px`, app.doc.body.append(tip);
    }, 300);
  };
  return {
    start() {
      app.doc.addEventListener("mousemove", onMove, { passive: !0 });
    },
    stop() {
      app.doc.removeEventListener("mousemove", onMove), hideTip();
    }
  };
}
function title(app) {
  let obs = null, suffix = "", base = () => suffix && app.doc.title.endsWith(suffix) ? app.doc.title.slice(0, -suffix.length) : app.doc.title, apply = () => app.env.safe("ddate title", () => {
    let b = base();
    if (!app.active("ddate_title")) {
      suffix && (app.doc.title = b), suffix = "";
      return;
    }
    let next = ` — ${formatDdate(toErisian(new Date(app.now()), { orthodoxy: app.settings.leap_year_orthodoxy }), "%{%A, %B %d%}")}`;
    app.doc.title !== b + next && (suffix = next, app.doc.title = b + next);
  });
  return {
    tick: apply,
    // No observer on <title>: if Discord also reacts to title changes, the two would ping-pong.
    // The 5-second tick re-applies the suffix instead, at most once per tick.
    start() {
      apply();
    },
    stop() {
      obs?.disconnect(), obs = null;
      let b = base();
      suffix && (app.doc.title = b), suffix = "";
    }
  };
}
function banner(app) {
  let remove = () => app.doc.querySelector(".bdd-banner")?.remove();
  return {
    tick() {
      let obs = app.active("holyday_banners") ? app.observancesToday() : [], today = app.apple.dayKey();
      if (!obs.length || app.state.bannerDismissed === today) return remove();
      let text = obs.map((o) => o.kind === "st-tibs" ? "Today is St. Tib's Day. It is outside time; nothing counts." : o.kind === "whollyday" ? `Today is ${o.name}. ${o.description ?? ""}`.trim() : `Today is ${o.name}, ${o.kind === "apostle" ? "Apostle Holyday" : "Season Holyday"} of ${o.patron}.`).join(" ");
      if (app.doc.querySelector(".bdd-banner")?.dataset.bddKey === `${today}|${text}`) return;
      remove();
      let b = el(app.doc, "div", { cls: ["bdd-root", "bdd-banner"], attrs: { role: "status" } });
      b.dataset.bddKey = `${today}|${text}`, b.innerHTML = appleSvg({ size: 20 }), b.append(el(app.doc, "span", { text }));
      let x = el(app.doc, "button", { text: "×", title: "Dismiss until tomorrow", attrs: { type: "button", "aria-label": "Dismiss" } });
      x.addEventListener("click", () => {
        app.state.bannerDismissed = today, app.persist(), remove();
      }), b.append(x), app.doc.body.append(b);
    },
    stop: remove
  };
}
function widget(app) {
  let pomo = { phase: "idle", endsAt: 0 }, FOCUS = 25 * 6e4, BREAK = 5 * 6e4, mmss = (ms) => {
    let s = Math.max(0, Math.ceil(ms / 1e3));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }, render = () => app.env.safe("Panel widget", () => {
    let want = ["chao_clock", "pomodoro", "fnord_census", "erisian_look"].filter((k) => app.active(k)), w = app.doc.querySelector(".bdd-panel");
    if (!want.length) {
      w?.remove();
      return;
    }
    let panels = app.doc.querySelector(SEL.panels);
    if (!panels) return;
    w || (w = el(app.doc, "div", { cls: ["bdd-root", "bdd-panel"] }), panels.prepend(w));
    let t = app.now();
    pomo.phase !== "idle" && t >= pomo.endsAt && (pomo.phase === "focus" ? (pomo.phase = "break", pomo.endsAt = t + BREAK, showCard(app.doc, { title: "Hail Eris", body: "Five minutes of chaos. You have earned them.", ms: 23e3 })) : (pomo.phase = "idle", showCard(app.doc, { title: "Back to the grid", body: "Twenty-five minutes, if you dare.", ms: 15e3 })));
    let dd = toErisian(new Date(t), { orthodoxy: app.settings.leap_year_orthodoxy }), next = app.nextObservance(), parts2 = [];
    if (want.includes("chao_clock") && parts2.push([
      "clock",
      `${formatDdate(dd, "%{%a, %b %d%}, %Y")} · ${new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
      next ? next.daysUntil ? `${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? "" : "s"}` : `Today: ${next.name}` : ""
    ]), want.includes("pomodoro") && parts2.push([
      "pomodoro",
      pomo.phase === "idle" ? "🍎 25:00" : `${pomo.phase === "focus" ? "🍎" : "🌭"} ${mmss(pomo.endsAt - t)}`,
      pomo.phase === "idle" ? "Start a 5 × 5 minute Erisian Pomodoro" : "Click to stop"
    ]), want.includes("fnord_census")) {
      let n = app.doc.querySelectorAll(".bdd-fnord").length;
      parts2.push(["census", `Fnords on screen: ${n}`, "You still can't see them."]);
    }
    let look2 = want.includes("erisian_look") ? lookById(app.look?.current?.()) : null;
    look2 && parts2.push(["look", `Look: ${look2.name}`, look2.season === null ? look2.motto : `${look2.apostle} presides. ${look2.motto}`]);
    let sig = JSON.stringify(parts2);
    if (w.dataset.bddKey !== sig) {
      w.dataset.bddKey = sig, w.textContent = "";
      for (let [kind, text, hint] of parts2) {
        let row2 = el(app.doc, "div", { cls: "bdd-panel-row" });
        if (kind === "clock" && (row2.insertAdjacentHTML("beforeend", chaoSvg({ size: 16 })), row2.append(el(app.doc, "span", { cls: "bdd-panel-clock", text, title: hint }))), kind === "pomodoro") {
          let b = el(app.doc, "button", { cls: "bdd-pomodoro", text, title: hint, attrs: { type: "button" } });
          b.addEventListener("click", () => {
            pomo.phase === "idle" ? (pomo.phase = "focus", pomo.endsAt = app.now() + FOCUS) : pomo.phase = "idle", w.dataset.bddKey = "", render();
          }), row2.append(b);
        }
        kind === "census" && row2.append(el(app.doc, "span", { cls: "bdd-census", text, title: hint })), kind === "look" && row2.append(el(app.doc, "span", { cls: "bdd-census", text, title: hint })), w.append(row2);
      }
    }
  });
  return { pomo, tick: render, stop() {
    app.doc.querySelector(".bdd-panel")?.remove();
  } };
}
function look(app) {
  let applied = null, shownId = null, startSeed = `${app.now()}`, html = () => app.doc.documentElement, setClasses = (id) => {
    let cl = html().classList;
    for (let c of Array.from(cl)) c.startsWith("bdd-look-") && cl.remove(c);
    id ? cl.add("bdd-look", `bdd-look-${id}`) : cl.remove("bdd-look");
  }, current = () => {
    let s = app.settings;
    return resolveLook({ mode: s.look_mode, today: app.today(), tibs: app.stTibsToday(), startSeed, preview: app.state.lookPreview, now: app.now() });
  }, remove = () => {
    applied && (app.env.removeStyle("look"), setClasses(null), applied = null, shownId = null);
  }, tick = () => app.env.safe("Looks", () => {
    if (!app.active("erisian_look")) return remove();
    let s = app.settings, id = current(), lk = lookById(id);
    if (!lk) return remove();
    let feast = app.active("holyday_feasts") && isFeast(app.today()), key = `${id}|${s.look_ornaments}|${s.look_fonts}|${feast}`;
    if (key === applied) return;
    app.env.addStyle("look", themeCss(lk, { ornaments: s.look_ornaments !== !1, fonts: s.look_fonts !== !1, feast })), setClasses(id), applied = key;
    let previewing = (app.state.lookPreview?.until ?? 0) > app.now();
    app.state.lookAnnounced == null && !app.state.welcomed && (app.state.lookAnnounced = id), shownId !== id && !previewing && app.state.lookAnnounced !== id && (app.state.lookAnnounced = id, app.persist(), showCard(app.doc, {
      title: lk.season === null ? "Time stops" : `The Look turns: ${lk.name}`,
      body: lk.motto,
      footer: lk.season === null ? "Outside Time, until tomorrow." : `${lk.apostle} presides.`,
      ms: 15e3
    })), shownId = id;
  });
  return {
    tick,
    current,
    /** Show another Look for a while (preview button, the Golden Apple). */
    preview(id, ms = 5 * 6e4) {
      if (!lookById(id)) return;
      if (!app.active("erisian_look")) {
        showCard(app.doc, { title: "No Look to try on", body: "Seasonal Looks are switched off, or Greyface is on, or the intensity is below 2.", ms: 8e3 });
        return;
      }
      app.state.lookPreview = { id, until: app.now() + ms }, tick();
      let lk = lookById(id);
      showCard(app.doc, { title: `Trying on: ${lk.name}`, body: lk.motto, footer: `For ${Math.round(ms / 6e4)} minutes. Then the season resumes.`, ms: 8e3 });
    },
    endPreview() {
      app.state.lookPreview = null, tick();
    },
    start: tick,
    stop: remove
  };
}

// src/core/keccak.js
var MASK = (1n << 64n) - 1n, rol = (lane, by) => by === 0n ? lane : (lane << by | lane >> 64n - by) & MASK, ROUND_CONSTANTS = (() => {
  let out = [], register = 1;
  for (let round = 0; round < 24; round++) {
    let constant = 0n;
    for (let j = 0; j < 7; j++) {
      let bit = register & 1;
      register = register & 128 ? (register << 1 ^ 113) & 255 : register << 1 & 255, bit && (constant ^= 1n << BigInt((1 << j) - 1));
    }
    out.push(constant);
  }
  return out;
})();
function keccakP(state, rounds = 24) {
  let A = new Array(25);
  for (let i = 0; i < 25; i++) {
    let lane = 0n;
    for (let b = 7; b >= 0; b--) lane = lane << 8n | BigInt(state[i * 8 + b]);
    A[i] = lane;
  }
  for (let round = 24 - rounds; round < 24; round++) {
    let C = [0, 1, 2, 3, 4].map((x) => A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20]);
    for (let x = 0; x < 5; x++) {
      let D = C[(x + 4) % 5] ^ rol(C[(x + 1) % 5], 1n);
      for (let y = 0; y < 25; y += 5) A[x + y] ^= D;
    }
    let px = 1, py = 0, carried = A[1];
    for (let t = 0; t < 24; t++) {
      let by = BigInt((t + 1) * (t + 2) / 2 % 64), ny = (2 * px + 3 * py) % 5;
      px = py, py = ny;
      let next = A[px + 5 * py];
      A[px + 5 * py] = rol(carried, by), carried = next;
    }
    for (let row2 = 0; row2 < 25; row2 += 5) {
      let T = A.slice(row2, row2 + 5);
      for (let x = 0; x < 5; x++) A[row2 + x] = T[x] ^ ~T[(x + 1) % 5] & MASK & T[(x + 2) % 5];
    }
    A[0] ^= ROUND_CONSTANTS[round];
  }
  for (let i = 0; i < 25; i++) {
    let lane = A[i];
    for (let b = 0; b < 8; b++)
      state[i * 8 + b] = Number(lane & 0xffn), lane >>= 8n;
  }
  return state;
}

// src/data/tongues.js
var SUBJECTS = Object.freeze([
  "Eris",
  "Aneris",
  "Hung Mung",
  "Dr Van Van Mojo",
  "Sri Syadasti",
  "Zarathud",
  "The Elder Malaclypse",
  "Malaclypse the Younger",
  "Omar Khayyam Ravenhurst",
  "Greyface",
  "The Sacred Chao",
  "The Hodge",
  "The Podge",
  "Saint Gulik",
  "Emperor Norton",
  "The Golden Apple",
  "A hot dog bun",
  "The Pentabarf",
  "The Five Fingered Hand",
  "The Bavarian Illuminati",
  "A Pope",
  "Every Pope",
  "The Polyfather",
  "A Legionnaire Disciple",
  "A Legionnaire Deacon",
  "An Ordained Priest",
  "The High Priestess",
  "The Paratheo-Anametamystikhood",
  "The House of Apostles",
  "The House of the Rising Podge",
  "The House of the Rising Hodge",
  "The Bureau of Erisian Archives",
  "The Council of Episkoposes",
  "The Office of My High Reverence",
  "The Drawer of O",
  "The Aftermath",
  "Chaos",
  "Discord",
  "Confusion",
  "Bureaucracy",
  "Sweetmorn",
  "Boomtime",
  "Pungenday",
  "Prickle-Prickle",
  "Setting Orange",
  "Saint Tib",
  "Mungday",
  "Mojoday",
  "Syaday",
  "Zaraday",
  "Maladay",
  "Chaoflux",
  "Discoflux",
  "Confuflux",
  "Bureflux",
  "Afflux",
  "The Curse of Greyface",
  "The Law of Fives",
  "The Law of Eristic Escalation",
  "The Original Snub",
  "The Aneristic Principle",
  "The Eristic Principle",
  "The Aneristic Illusion",
  "The Eristic Illusion",
  "A Chaplin",
  "The Keeper of the Sacred Chao",
  "The Pebbles of Starbuck",
  "A Cabal",
  "A POEE Cabal",
  "The Region of Thud",
  "The Turkey Curse",
  "A Zenarch",
  "The Honest Book of Truth",
  "The Principia",
  "The Fnord",
  "A Fnord",
  "The Pineal Gland",
  "Your Pineal Gland",
  "The Goddess",
  "Our Lady of Discord",
  "The Five Apostles",
  "Lord Omar",
  "Mal-2",
  "Fang the Unwashed",
  "Thomas the Gnostic",
  "Saint Yossarian",
  "Saint Quixote",
  "Saint Bokonon",
  "The Reverend Doctor Occupant",
  "Zarathud the Incorrigible",
  "Zarathud the Staunch",
  "A Hermit of Thud",
  "The Chao Te Ching",
  "Five Tons of Flax",
  "The Pentagon",
  "The Golden Apple Corps",
  "The Erisian Movement",
  "The Discordian Society",
  "A Discordian",
  "Every Discordian",
  "The POEE",
  "The Legion of Dynamic Discord",
  "A Legionnaire",
  "The Episkopos",
  "An Episkopos",
  "The Hodge-Podge",
  "The Void",
  "Primal Chaos",
  "Pure Chaos",
  "The Trojan War",
  "Zeus",
  "Hera",
  "Athena",
  "Aphrodite",
  "Paris of Troy",
  "The Wedding Feast",
  "A greyfaced clerk",
  "The Committee",
  "The Bureau",
  "The Chimpanzee",
  "The Bowling Alley",
  "A Hot Dog Vendor",
  "The Lost Document",
  "An Official Document",
  "Nobody in particular"
]), VERBS = Object.freeze([
  "audits",
  "notarizes",
  "defenestrates",
  "canonizes",
  "excommunicates",
  "confuses",
  "enlightens",
  "photocopies",
  "misfiles",
  "stamps",
  "countersigns",
  "anoints",
  "perplexes",
  "rubberstamps",
  "immanentizes",
  "contradicts",
  "ordains",
  "subpoenas",
  "baptizes",
  "illuminates",
  "snubs",
  "juggles",
  "mislabels",
  "outranks",
  "blesses"
]), ADJECTIVES = Object.freeze([
  "sacred",
  "golden",
  "eristic",
  "aneristic",
  "official",
  "unofficial",
  "fnordian",
  "holy",
  "profane",
  "confused",
  "bureaucratic",
  "primordial",
  "genuine",
  "authorized",
  "forbidden",
  "misfiled",
  "pentagonal",
  "chaotic",
  "orderly",
  "erisian",
  "illuminated",
  "apocryphal",
  "redundant",
  "invisible",
  "incorrigible"
]), OBJECTS = Object.freeze([
  "hot dog bun",
  "golden apple",
  "chao",
  "hodge",
  "podge",
  "fnord",
  "pineal gland",
  "flax",
  "five tons of flax",
  "pentagon",
  "apple",
  "document",
  "memo",
  "rubber stamp",
  "filing cabinet",
  "paperwork",
  "triplicate",
  "carbon copy",
  "photocopier",
  "stapler",
  "paperclip",
  "inkwell",
  "seal",
  "signature",
  "countersignature",
  "bureau",
  "department",
  "committee",
  "subcommittee",
  "cabal",
  "conspiracy",
  "illusion",
  "principle",
  "paradox",
  "koan",
  "sermon",
  "epistle",
  "scripture",
  "commandment",
  "heresy",
  "schism",
  "dogma",
  "catma",
  "miracle",
  "revelation",
  "vision",
  "omen",
  "prophecy",
  "pope card",
  "hierarchy",
  "disorganization",
  "order",
  "disorder",
  "confusion",
  "aftermath",
  "calendar",
  "holyday",
  "season",
  "weekday",
  "turkey",
  "curse",
  "blessing",
  "snub",
  "wedding",
  "feast",
  "banquet",
  "invitation",
  "apple cart",
  "horse",
  "bowling alley",
  "bowling ball",
  "chimpanzee",
  "scroll",
  "void",
  "abyss",
  "grid",
  "window",
  "mirror",
  "lens",
  "map",
  "territory",
  "menu",
  "meal",
  "sandwich",
  "mustard",
  "cabbage",
  "pebble",
  "joke",
  "riddle",
  "punchline",
  "laughter",
  "nonsense",
  "gibberish",
  "glossolalia",
  "enigma",
  "number",
  "law",
  "loophole",
  "footnote",
  "appendix",
  "erratum",
  "typo",
  "rumor",
  "secret",
  "password",
  "key",
  "lock",
  "door",
  "staircase",
  "tower",
  "pyramid",
  "eye",
  "hand",
  "finger",
  "thumb",
  "legion",
  "disciple",
  "deacon",
  "priest",
  "polyfather",
  "episkopos",
  "saint",
  "apostle",
  "goddess",
  "mystery"
]), SALAD = Object.freeze([
  "fnord",
  "hodge",
  "podge",
  "chao",
  "eris",
  "kallisti",
  "apple",
  "flax",
  "bun",
  "pineal",
  "pope",
  "mojo",
  "mung",
  "zara",
  "thud",
  "mal",
  "omar",
  "gulik",
  "norton",
  "hail",
  "discord",
  "chaos",
  "order",
  "grid",
  "snub",
  "curse",
  "turkey",
  "five",
  "fives",
  "flux",
  "afflux",
  "sweetmorn",
  "boomtime",
  "pungenday",
  "prickle",
  "orange",
  "tib",
  "saint",
  "bureau",
  "stamp",
  "memo",
  "seal",
  "cabal",
  "legion",
  "deacon",
  "priest",
  "goddess",
  "golden",
  "sacred",
  "eristic",
  "aneristic",
  "illusion",
  "paradox",
  "koan",
  "catma",
  "dogma",
  "heresy",
  "schism",
  "miracle",
  "vision",
  "omen",
  "pebble",
  "scroll",
  "chimp",
  "void",
  "joke",
  "riddle",
  "laugh",
  "nonsense",
  "gibber",
  "enigma",
  "law",
  "footnote",
  "typo",
  "rumor",
  "secret",
  "key",
  "door",
  "tower",
  "pyramid",
  "eye",
  "hand",
  "finger",
  "thumb",
  "apostle",
  "mystery",
  "syadasti",
  "zarathud",
  "malaclypse",
  "greyface",
  "pentabarf",
  "pentagon",
  "hotdog",
  "mustard",
  "wedding",
  "feast",
  "banquet",
  "horse",
  "cart",
  "troy",
  "paris",
  "zeus",
  "hera",
  "athena",
  "principia",
  "poee",
  "episkopos",
  "polyfather",
  "disciple",
  "yold",
  "ddate",
  "aftermath",
  "confusion",
  "mungday",
  "mojoday",
  "syaday",
  "zaraday",
  "maladay",
  "chaoflux",
  "discoflux",
  "confuflux",
  "bureflux",
  "erisian",
  "illuminati",
  "ewige"
]);

// src/core/chaos.js
var ROUNDS = 23, NONCE_BYTES = 10, TAG_BYTES = 10, VERSION = 1, MAX_TEXT_BYTES = 5 * 5 * 5 * 23, RATE = 136, BLOCK = RATE - 1, DOMAIN = "betterDiscordia Chaos Speak v1", utf8 = (text) => new TextEncoder().encode(text), STANDARD_KEY = Uint8Array.of(75, 65, 76, 76, 73, 83, 84, 73);
function framed(...parts2) {
  let out = new Uint8Array(parts2.reduce((n, p) => n + 2 + p.length, 0)), at = 0;
  for (let p of parts2) {
    if (p.length > 65535) throw new RangeError("too long to frame");
    out[at++] = p.length >> 8, out[at++] = p.length & 255, out.set(p, at), at += p.length;
  }
  return out;
}
function begin(key, nonce, covered) {
  let S = new Uint8Array(200), input = framed(utf8(DOMAIN), key, nonce, covered), at = 0;
  for (; input.length - at >= RATE; at += RATE) {
    for (let j = 0; j < RATE; j++) S[j] ^= input[at + j];
    keccakP(S, ROUNDS);
  }
  let rest = input.length - at;
  for (let j = 0; j < rest; j++) S[j] ^= input[at + j];
  return S[rest] ^= 35, S[RATE - 1] ^= 128, keccakP(S, ROUNDS), S;
}
function duplex(S, data, unsealing) {
  let out = new Uint8Array(data.length), blocks = Math.max(1, Math.ceil(data.length / BLOCK));
  for (let i = 0; i < blocks; i++) {
    let start = i * BLOCK, size = Math.min(BLOCK, data.length - start);
    for (let j = 0; j < size; j++) {
      let mixed = data[start + j] ^ S[j];
      out[start + j] = mixed, S[j] = unsealing ? data[start + j] : mixed;
    }
    S[size] ^= i === blocks - 1 ? 23 : 5, S[RATE - 1] ^= 128, keccakP(S, ROUNDS);
  }
  return out;
}
var coveredBy = (flags, header) => {
  let h = utf8(header), out = new Uint8Array(1 + h.length);
  return out[0] = flags, out.set(h, 1), out;
};
function seal({ key, nonce, header, text, sealed = !1 }) {
  if (nonce.length !== NONCE_BYTES) throw new RangeError(`the nonce is ${NONCE_BYTES} bytes`);
  let flags = VERSION << 4 | (sealed ? 1 : 0), S = begin(key, nonce, coveredBy(flags, header)), body = duplex(S, text, !1), out = new Uint8Array(1 + NONCE_BYTES + body.length + TAG_BYTES);
  return out[0] = flags, out.set(nonce, 1), out.set(body, 1 + NONCE_BYTES), out.set(S.subarray(0, TAG_BYTES), 1 + NONCE_BYTES + body.length), out;
}
function unseal({ payload, header, keyFor }) {
  if (payload.length < 1 + NONCE_BYTES + TAG_BYTES) return { ok: !1, reason: "garbled" };
  let flags = payload[0];
  if (flags >> 4 !== VERSION || flags & 14) return { ok: !1, reason: "version" };
  let sealed = (flags & 1) === 1, key = keyFor(sealed);
  if (!key) return { ok: !1, reason: "no_seed", sealed };
  let nonce = payload.subarray(1, 1 + NONCE_BYTES), body = payload.subarray(1 + NONCE_BYTES, payload.length - TAG_BYTES), stamp2 = payload.subarray(payload.length - TAG_BYTES), S = begin(key, nonce, coveredBy(flags, header)), text = duplex(S, body, !0), differs = 0;
  for (let j = 0; j < TAG_BYTES; j++) differs |= S[j] ^ stamp2[j];
  return differs !== 0 ? { ok: !1, reason: "stamp", sealed } : { ok: !0, text, sealed };
}
var GROUP_BITS = 23, GROUP_VALUES = 25 ** 5, TWIST = 23, UNTWIST = (() => {
  for (let k = 1; ; k++) if ((k * GROUP_VALUES + 1) % TWIST === 0) return (k * GROUP_VALUES + 1) / TWIST;
})();
function toGroups(bytes) {
  let groups = [], held = 0, bits = 0, push = (value, width) => {
    for (held = held * 2 ** width + value, bits += width; bits >= GROUP_BITS; ) {
      let spare = 2 ** (bits - GROUP_BITS), group = Math.floor(held / spare);
      groups.push(group * TWIST % GROUP_VALUES), held -= group * spare, bits -= GROUP_BITS;
    }
  };
  for (let b of bytes) push(b, 8);
  return push(1, 1), bits && push(0, GROUP_BITS - bits), groups;
}
function fromGroups(groups) {
  if (!groups.length) return null;
  let all = new Uint8Array(groups.length * GROUP_BITS);
  for (let g = 0; g < groups.length; g++) {
    let numeral = groups[g];
    if (!Number.isInteger(numeral) || numeral < 0 || numeral >= GROUP_VALUES) return null;
    let value = numeral * UNTWIST % GROUP_VALUES;
    if (value >= 2 ** GROUP_BITS) return null;
    for (let b = 0; b < GROUP_BITS; b++) all[g * GROUP_BITS + b] = Math.floor(value / 2 ** (GROUP_BITS - 1 - b)) % 2;
  }
  let end = all.length - 1;
  for (; end >= 0 && all[end] === 0; ) end--;
  if (end < all.length - GROUP_BITS || end % 8 !== 0) return null;
  let bytes = new Uint8Array(end / 8);
  for (let i = 0; i < bytes.length; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = byte * 2 + all[i * 8 + b];
    bytes[i] = byte;
  }
  return bytes;
}
var LETTERS = "ABCDEFGHIKLMNOPQRSTUVWXYZ", writeFives = (groups) => groups.map((numeral) => {
  let word = "";
  for (let left = numeral, i = 0; i < 5; i++, left = Math.floor(left / 25)) word = LETTERS[left % 25] + word;
  return word;
}).join(" ");
function readFives(body) {
  let groups = [];
  for (let word of body.split(/\s+/)) {
    if (word.length !== 5) return null;
    let numeral = 0;
    for (let letter of word) {
      let digit = LETTERS.indexOf(letter);
      if (digit === -1) return null;
      numeral = numeral * 25 + digit;
    }
    groups.push(numeral);
  }
  return groups;
}
var low = (words) => words.toLowerCase(), LEFT = new Map(SUBJECTS.flatMap((s, i) => VERBS.map((v, j) => [low(`${s} ${v}`), i * VERBS.length + j]))), RIGHT = new Map(ADJECTIVES.flatMap((a, i) => OBJECTS.map((o, j) => [low(`${a} ${o}`), i * OBJECTS.length + j]))), HALF = VERBS.length * SUBJECTS.length, writeSentences = (groups) => groups.map((numeral) => {
  let left = Math.floor(numeral / HALF), right = numeral % HALF, subject = SUBJECTS[Math.floor(left / VERBS.length)];
  return `${subject[0].toUpperCase()}${subject.slice(1)} ${VERBS[left % VERBS.length]} the ${ADJECTIVES[Math.floor(right / OBJECTS.length)]} ${OBJECTS[right % OBJECTS.length]}.`;
}).join(" ");
function readSentences(body) {
  let groups = [];
  for (let raw of body.split(".")) {
    let sentence = low(raw).replace(/\s+/g, " ").trim();
    if (!sentence) continue;
    let numeral = null;
    for (let at = sentence.indexOf(" the "); at !== -1 && numeral === null; at = sentence.indexOf(" the ", at + 1)) {
      let left = LEFT.get(sentence.slice(0, at)), right = RIGHT.get(sentence.slice(at + 5));
      left !== void 0 && right !== void 0 && (numeral = left * HALF + right);
    }
    if (numeral === null) return null;
    groups.push(numeral);
  }
  return groups;
}
var SALAD_AT = new Map(SALAD.map((word, i) => [word, i]));
function writeSalad(groups) {
  let digits = [];
  for (let numeral of groups) for (let i = 9; i >= 0; i--) digits.push(Math.floor(numeral / 5 ** i) % 5);
  for (; digits.length % 3; ) digits.push(0);
  let words = [];
  for (let i = 0; i < digits.length; i += 3) words.push(SALAD[digits[i] * 25 + digits[i + 1] * 5 + digits[i + 2]]);
  return words.join(" ");
}
function readSalad(body) {
  let digits = [];
  for (let word of low(body).split(/\s+/)) {
    let n = SALAD_AT.get(word);
    if (n === void 0) return null;
    digits.push(Math.floor(n / 25), Math.floor(n / 5) % 5, n % 5);
  }
  let count = Math.floor(digits.length / 10);
  if (digits.length - count * 10 > 2 || digits.slice(count * 10).some((d) => d !== 0)) return null;
  let groups = [];
  for (let g = 0; g < count; g++) {
    let numeral = 0;
    for (let i = 0; i < 10; i++) numeral = numeral * 5 + digits[g * 10 + i];
    groups.push(numeral);
  }
  return groups;
}
var FORMS = Object.freeze(["sentences", "salad", "fives"]), WRITE = { sentences: writeSentences, salad: writeSalad, fives: writeFives }, READ = { sentences: readSentences, salad: readSalad, fives: readFives };
var MARK = "fnord", WHOLE = /^\s*(?:-#\s*)?(ODD#[ \t]+\S[^\n]*?)\s+fnord\s*([\s\S]*)$/;
function parts(content) {
  let m = WHOLE.exec(String(content ?? ""));
  if (!m) return null;
  let body = m[2].trim();
  if (!body) return null;
  let form = /^[A-IK-Z]{5}(?:\s+[A-IK-Z]{5})*$/.test(body) ? "fives" : body.includes(".") ? "sentences" : "salad";
  return { header: m[1].replace(/\s+/g, " ").trim(), body, form };
}
var looksChaotic = (content) => typeof content == "string" && content.length < 9e3 && content.includes("ODD#") && parts(content) !== null;
function encode({ text, key, sealed = !1, nonce, odd, form = "auto", limit = 2e3 }) {
  let bytes = utf8(String(text));
  if (!bytes.length) return { ok: !1, reason: "empty" };
  if (bytes.length > MAX_TEXT_BYTES) return { ok: !1, reason: "too_long", limit };
  let header = String(odd).replace(/\s+/g, " ").trim(), groups = toGroups(seal({ key, nonce, header, text: bytes, sealed })), shortest = 1 / 0;
  for (let f of form === "auto" ? FORMS : [form]) {
    let content = `-# ${header} ${MARK}
${WRITE[f](groups)}`;
    if (content.length <= limit) return { ok: !0, content, form: f };
    shortest = Math.min(shortest, content.length);
  }
  return { ok: !1, reason: "too_long", shortest, limit };
}
function decode(content, keyFor) {
  let p = parts(content);
  if (!p) return { ok: !1, reason: "not_chaos" };
  let groups = READ[p.form](p.body), payload = groups && fromGroups(groups);
  if (!payload) return { ok: !1, reason: "garbled" };
  let r = unseal({ payload, header: p.header, keyFor });
  if (!r.ok) return r;
  try {
    return { ok: !0, text: new TextDecoder("utf-8", { fatal: !0 }).decode(r.text), form: p.form, sealed: r.sealed, header: p.header };
  } catch {
    return { ok: !1, reason: "garbled" };
  }
}

// src/bd/chaos.js
var wantsChaos = (content) => typeof content == "string" && /^\s*\{chaos\}/.test(content), STRETCH = 523523, SALT = "betterDiscordia Chaos Speak v1 seed", utf82 = (text) => new TextEncoder().encode(text), WHY_NOT = Object.freeze({
  garbled: "This looks like Chaos Speak, but some of it is not in any tongue this copy knows. Consult your pineal gland.",
  version: "Written in a newer Chaos Speak than this copy reads.",
  stamp: "The stamp does not match: this document was altered on the way, or was never official.",
  stamp_sealed: "Sealed with a different seed than yours, or altered on the way.",
  no_seed: "Sealed with a private seed. Set the same seed (Settings › Bureaucracy) to read it.",
  no_seed_stretching: "Still stretching your seed into a key. One moment.",
  no_seed_failed: "Your seed could not be made into a key here. Consult your pineal gland."
});
function chaosSpeak(app) {
  let seed = { text: "", key: null, state: "none" }, run = 0, timer = null, patched = !1, revealed = /* @__PURE__ */ new Set(), wanted = () => String(app.settings.chaos_seed ?? "").normalize("NFKC").trim(), sync = () => {
    let text = wanted();
    if (text === seed.text) return;
    let mine = ++run;
    if (!text) {
      seed = { text: "", key: null, state: "none" };
      return;
    }
    let subtle = app.win.crypto?.subtle;
    if (!subtle) {
      seed = { text, key: null, state: "failed" };
      return;
    }
    seed = { text, key: null, state: "stretching" }, (async () => {
      let material = await subtle.importKey("raw", utf82(text), "PBKDF2", !1, ["deriveBits"]), bits = await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-512", salt: utf82(SALT), iterations: STRETCH }, material, 256);
      mine === run && (seed = { text, key: new Uint8Array(bits), state: "ready" }, app.started && app.rerender());
    })().catch((e) => {
      mine === run && (seed = { text, key: null, state: "failed" }, app.env.pineal("Chaos Speak", e, { quiet: !0 }));
    });
  }, keyFor = (sealed) => sealed ? seed.state === "ready" ? seed.key : null : STANDARD_KEY, outgoing = (content) => {
    let text = content.replace(/^\s*\{chaos\}\s*/, "").trimEnd();
    if (!text) return { ok: !1, why: "There was nothing after {chaos} to say." };
    let random = app.win.crypto;
    if (typeof random?.getRandomValues != "function") return { ok: !1, why: "This Discord has no source of randomness to draw a nonce from." };
    sync();
    let sealed = seed.text !== "";
    if (sealed && seed.state === "stretching") return { ok: !1, why: "Your seed is still being stretched into a key. Try again in a moment." };
    if (sealed && seed.state !== "ready") return { ok: !1, why: "Your seed could not be made into a key here." };
    let limit = app.env.currentUser()?.premiumType === 2 ? 4e3 : 2e3, r = encode({
      text,
      key: sealed ? seed.key : STANDARD_KEY,
      sealed,
      nonce: random.getRandomValues(new Uint8Array(NONCE_BYTES)),
      odd: app.odd.stamp(),
      form: app.settings.chaos_form,
      limit
    });
    if (r.ok) return r;
    if (r.reason === "too_long") {
      let tongue = app.settings.chaos_form === "auto" ? "even as five-letter groups" : "in the tongue you chose";
      return { ok: !1, why: `Too long: ${r.shortest ? `it comes to ${r.shortest} characters ${tongue}` : `far too long ${tongue}`}, and Discord takes ${limit}.` };
    }
    return { ok: !1, why: "It could not be encoded." };
  }, refuse = (content, why, edit) => {
    app.env.toast(`Chaos Speak: ${why} Nothing was sent.`, "error"), app.win.clearTimeout(timer), timer = app.win.setTimeout(async () => {
      if (!app.started) return;
      (edit ? await app.env.copy(content) ? "copied" : "failed" : await app.env.insertText(content)) === "copied" && app.env.toast("Your words are on the clipboard.");
    }, 230);
  }, guard = (at, edit) => (self, args, original) => {
    let msg = args[at];
    if (!app.started || !msg || !wantsChaos(msg.content) || !app.active("composer_macros")) return original.apply(self, args);
    let result = null;
    try {
      result = outgoing(msg.content);
    } catch (e) {
      app.env.pineal("Chaos Speak", e, { quiet: !0 });
    }
    return result?.ok && looksChaotic(result.content) ? (msg.content = result.content, original.apply(self, args)) : (refuse(msg.content, result?.why ?? "Something went wrong while encoding it.", edit), Promise.resolve());
  }, rawOf = (node) => {
    let id = idFromContent(node), channelId = idsFromMessageItem(node.closest(SEL.messageItem))?.channelId ?? currentLocation(app.win.location).channelId, stored = id && channelId ? app.env.message(channelId, id)?.content : null;
    return { id, raw: typeof stored == "string" ? stored : theirText(node) };
  }, note = (text) => el(app.doc, "div", { cls: "bdd-chaos-note", text }), fill = (box, raw) => {
    let r = decode(raw, keyFor);
    if (box.textContent = "", r.ok) {
      box.append(el(app.doc, "div", { cls: "bdd-chaos-plain", text: r.text })), box.append(note(`Chaos Speak · ${r.sealed ? "private seed" : "standard key"} · ${r.header}`));
      return;
    }
    let reason = r.reason === "no_seed" && seed.state !== "none" ? `no_seed_${seed.state}` : r.reason === "stamp" && r.sealed ? "stamp_sealed" : r.reason;
    box.append(note(WHY_NOT[reason] ?? WHY_NOT.garbled));
  }, surface = {
    id: "chaosSpeak",
    keys: ["composer_macros"],
    scan(root) {
      sync();
      for (let node of within(root, SEL.messageContent)) {
        let { id, raw } = rawOf(node), box = ourNext(node, "bdd-chaos");
        if (!looksChaotic(raw)) {
          box?.remove();
          continue;
        }
        let show = !!app.settings.chaos_see_through || revealed.has(id), key = (shown) => `${shown ? 1 : 0}|${run}:${seed.state}|${raw.length}|${raw.slice(-60)}`;
        if (box?.dataset.bddKey !== key(show)) {
          if (box?.remove(), box = el(app.doc, "div", { cls: "bdd-chaos" }), box.dataset.bddKey = key(show), show) fill(box, raw);
          else {
            let button = el(app.doc, "button", { cls: "bdd-chaos-button", title: "Chaos Speak: read it", attrs: { type: "button" }, html: appleSvg({ size: 12, title: "Chaos Speak" }) });
            button.append(el(app.doc, "span", { text: "Decode" }));
            let mine = box;
            button.addEventListener("click", (e) => {
              e.preventDefault(), id && (revealed.add(id), revealed.size > 523 && revealed.delete(revealed.values().next().value)), mine.dataset.bddKey = key(!0), fill(mine, raw);
            }), box.append(button);
          }
          node.after(box);
        }
      }
    },
    clear() {
      sweep(app.doc, ".bdd-chaos");
    }
  };
  return {
    surface,
    outgoing,
    /** For the Pineal Scan. Never the seed itself. */
    status: () => ({
      randomness: typeof app.win.crypto?.getRandomValues == "function",
      key: seed.text ? `a private seed (${seed.state})` : "the standard key",
      tongue: app.settings.chaos_form,
      sending: patched
    }),
    start() {
      sync();
      let actions = app.env.messageActions(), P2 = app.env.api?.Patcher;
      if (!actions || typeof P2?.instead != "function") return app.env.pineal("Chaos Speak", new Error("MessageActions or Patcher.instead not found"), { quiet: !0 });
      P2.instead(app.env.NAME, actions, "sendMessage", guard(1, !1)), P2.instead(app.env.NAME, actions, "editMessage", guard(2, !0)), patched = !0;
    },
    tick: sync,
    stop() {
      run++, app.win.clearTimeout(timer), timer = null, seed = { text: "", key: null, state: "none" }, revealed.clear(), patched = !1, surface.clear();
    }
    // Patcher.unpatchAll(NAME) runs once, in the app's stop().
  };
}

// src/ui/styles.js
function css({ hue = "#ffd700" } = {}) {
  return /^#[0-9a-f]{6}$/i.test(hue) || (hue = "#ffd700"), `
:root { --bdd-hue: ${hue}; --bdd-red: #ff0055; --bdd-rot: 0deg; --bdd-skew: 0deg; --bdd-desat: 0; }
[data-bdd-hidden] { display: none !important; }
.bdd { box-sizing: border-box; }

/* 1-3: ddate text */
.bdd-ddate { cursor: help; }
/* Discord's own date label sits on the divider's rule and hides it with the chat's background colour.
   Ours stands in for that label, so it needs the same patch, or the rule runs straight through the text. */
.bdd-ddate-divider { font-weight: 600; font-size: 12px; line-height: 13px; padding: 2px 5px; margin-top: -1px; border-radius: 5px; color: var(--text-muted, #949ba4);
  background: var(--chat-background-default, var(--background-base-low, var(--background-primary, #313338))); }
.bdd-outside-time { color: var(--bdd-hue); font-style: italic; margin-left: 5px; }

/* 6: holyday banner */
.bdd-banner { position: fixed; top: 5px; left: 50%; transform: translateX(-50%); z-index: 1005; padding: 5px 15px; border-radius: 10px;
  background: #1a1a1a; color: #f5f0e1; border: 2px solid var(--bdd-hue); font-size: 13px; display: flex; gap: 10px; align-items: center; box-shadow: 0 5px 15px rgba(0,0,0,.4); }
.bdd-banner button { background: none; border: 0; color: inherit; cursor: pointer; font-size: 15px; padding: 0 5px; }
/* Discord's desktop window uses its top strip as a drag handle (Electron app-region). Anything of ours
   that lands over it (the banner, an apple, the Eris badge) would swallow clicks without this. */
.bdd-root, .bdd-root * { -webkit-app-region: no-drag; }
body.bdd-holyday #app-mount { box-shadow: inset 0 3px 0 var(--bdd-hue); }

/* 7: ODD button */
.bdd-odd-button { background: none; border: 0; cursor: pointer; padding: 0 5px; color: var(--interactive-normal, #b5bac1); font: 700 11px/1 monospace; }
.bdd-odd-button:hover { color: var(--bdd-hue); }

/* 8: Chaos Speak, under a message written in it */
/* Its edges are the Apple's hue mixed with the text colour: plain gold is all but invisible on the two light Looks. */
.bdd-chaos { display: block; margin: 5px 0 0; --bdd-chaos-edge: color-mix(in srgb, var(--bdd-hue) 50%, var(--text-default, var(--text-normal, #dbdee1))); }
/* The box sits beside the message's text, not inside it, so it inherits none of that text's colour: each part
   names the colour Discord (and whichever Look is on) gives message text, or it is unreadable on some themes. */
.bdd-chaos-button { display: inline-flex; align-items: center; gap: 5px; height: 23px; padding: 0 10px; background: none; border: 1px solid var(--bdd-chaos-edge); border-radius: 5px; cursor: pointer; color: var(--text-default, var(--text-normal, #dbdee1)); font: 700 11px/1 monospace; }
.bdd-chaos-button:hover { background: color-mix(in srgb, var(--bdd-hue) 23%, transparent); }
.bdd-chaos-plain { white-space: pre-wrap; overflow-wrap: anywhere; padding: 5px 10px; border-left: 5px solid var(--bdd-chaos-edge); user-select: text; color: var(--text-default, var(--text-normal, #dbdee1)); font-size: 1rem; line-height: 1.375; }
.bdd-chaos-note { font-size: 11px; padding: 5px 0 0; user-select: text; color: var(--text-muted, var(--text-subtle, #949ba4)); }

/* 9: Pope Card */
.bdd-popecard { margin: 10px; padding: 10px; border-radius: 5px; background: #f5f0e1; color: #1a1a1a; text-align: center; font: 11px/1.4 Georgia, serif;
  border: 1px solid #1a1a1a; transform: rotate(-2.3deg); }
.bdd-popecard-pope { font: 900 20px/1.2 "Old English Text MT", "UnifrakturCook", Georgia, serif; letter-spacing: 2px; }
.bdd-popecard-fine { font-size: 9px; opacity: .75; margin-top: 5px; }
.bdd-popecard-title { font-weight: bold; color: #8a0030; }

/* 10: Sacred Chao */
.bdd-chao-home { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; color: var(--bdd-hue); }
.bdd-chao-spinner { display: inline-flex; color: var(--bdd-hue); animation: bdd-spin 2.3s linear infinite; will-change: transform; }
body.bdd-chao-spin .bdd-chao { animation: bdd-spin .6s linear 5; }
body.bdd-halo .bdd-chao { filter: drop-shadow(0 0 5px var(--bdd-hue)); }
@keyframes bdd-spin { to { transform: rotate(360deg); } }

/* 11: fnords */
.bdd-fnord { font-size: 0 !important; color: transparent !important; user-select: none; pointer-events: none; }
body.bdd-see-fnords .bdd-fnord { font-size: inherit !important; color: var(--bdd-red) !important; font-weight: bold; background: #110005; padding: 0 5px; margin: 0 5px;
  border-radius: 5px; text-shadow: 0 0 5px var(--bdd-red); }

/* 12: Law of Fives */
body.bdd-fives li[id^="chat-messages-"]:nth-child(5n) { box-shadow: inset 2px 0 0 color-mix(in srgb, var(--bdd-hue) 55%, transparent); }
body.bdd-fives [class*="member_"]:nth-child(5n) { box-shadow: inset 2px 0 0 color-mix(in srgb, var(--bdd-hue) 55%, transparent); }

/* cards (13, apple results, warnings) */
.bdd-cards { position: fixed; right: 15px; bottom: 75px; z-index: 1006; display: flex; flex-direction: column; gap: 10px; max-width: 350px; }
.bdd-card { position: relative; padding: 10px 30px 10px 15px; border-radius: 10px; background: #1a1a1a; color: #f5f0e1; border: 1px solid var(--bdd-hue);
  box-shadow: 0 5px 20px rgba(0,0,0,.45); font-size: 13px; line-height: 1.45; }
.bdd-card-title { font-weight: 700; color: var(--bdd-hue); margin-bottom: 5px; }
.bdd-card-footer { margin-top: 5px; font-size: 11px; opacity: .7; font-style: italic; }
.bdd-card-close { position: absolute; top: 5px; right: 5px; background: none; border: 0; color: inherit; cursor: pointer; font-size: 15px; }
.bdd-card-warning { border-color: var(--bdd-red); }

/* 14: whollydays */
body.bdd-center-text [id^="message-content-"] { text-align: center; }
body.bdd-defenestrate [role="dialog"] { animation: bdd-defenestrate .5s cubic-bezier(.2,1.4,.5,1); }
@keyframes bdd-defenestrate { from { transform: translate(-60vw, -40vh) rotate(-115deg) scale(.5); opacity: 0; } }
.bdd-odd-stamp { display: block; font: 10px monospace; opacity: .55; margin-top: 5px; color: var(--bdd-hue); }

/* 15, 16: transforms on the whole app */
/* The whole app only turns during the 2.3-second Enigma. Escalation skews the message list, not the window,
   and desaturates message text with colour, not a GPU filter over everything. */
body.bdd-transform #app-mount { transform: rotate(var(--bdd-rot)); transition: transform .5s ease; transform-origin: 50% 50%; }
body.bdd-skew ol[data-list-id="chat-messages"] { transform: skewX(var(--bdd-skew)); }
body.bdd-desaturate [id^="message-content-"] { color: color-mix(in srgb, currentColor calc((1 - var(--bdd-desat)) * 100%), #8a8a8a) !important; }
body.bdd-comic-sans #app-mount, body.bdd-comic-sans #app-mount * { font-family: "Comic Sans MS", "Comic Sans", "Chalkboard SE", cursive !important; }
.bdd-eris { position: fixed; right: 23px; top: 23px; z-index: 1007; padding: 10px 15px; border-radius: 50px; background: #1a1a1a; color: var(--bdd-hue);
  border: 2px solid var(--bdd-hue); font: 700 15px Georgia, serif; display: flex; gap: 10px; align-items: center; animation: bdd-pop .23s ease-out; }
@keyframes bdd-pop { from { transform: scale(.2); opacity: 0; } }

/* 17: Multiversal Underwear Day */
body.bdd-underwear #app-mount, body.bdd-underwear #app-mount * { background: transparent !important; background-image: none !important; }
body.bdd-underwear #app-mount div { outline: 1px dashed rgba(255, 0, 85, .35); }

/* 19, 20: snowflakes and the apple */
.bdd-snowflake { display: inline-flex; vertical-align: middle; margin-left: 5px; cursor: help; }
.bdd-apple { display: inline-flex; vertical-align: middle; margin-left: 5px; cursor: pointer; animation: bdd-pop .5s ease-out; }
.bdd-apple:hover { filter: drop-shadow(0 0 5px var(--bdd-hue)); }

/* 21, 22, 31: the panel widget */
.bdd-panel { padding: 5px 10px; font-size: 12px; display: flex; flex-direction: column; gap: 5px; color: var(--text-normal, #dbdee1); border-bottom: 1px solid rgba(255,255,255,.06); }
.bdd-panel-row { display: flex; align-items: center; gap: 5px; }
.bdd-panel-clock { cursor: help; font-weight: 600; }
.bdd-pomodoro { background: none; border: 1px solid var(--bdd-hue); color: inherit; border-radius: 5px; padding: 0 5px; cursor: pointer; font: inherit; }
.bdd-census { font-size: 10px; opacity: .6; }

/* 24, 26, 28, 29 */
.bdd-pentabarf { font-size: 10px; opacity: .6; font-style: italic; padding: 5px 0 0; }
.bdd-greyface { color: #8a8a8a; margin-left: 5px; cursor: help; font-size: 15px; }
.bdd-proof { position: fixed; z-index: 1008; padding: 5px 10px; border-radius: 5px; background: #1a1a1a; color: #f5f0e1; border: 1px solid var(--bdd-hue);
  font-size: 12px; pointer-events: none; max-width: 300px; }

/* Still versions for reduced motion */
body.bdd-still .bdd *, body.bdd-still.bdd-chao-spin .bdd-chao, body.bdd-still [role="dialog"] { animation: none !important; transition: none !important; }

/* settings panel */
/* min-width: 0 on the panel and its fieldsets: a fieldset is by default as wide as its widest content, so one long
   line in the Pineal Scan used to push the whole panel past the edge of BetterDiscord's settings window, which can't
   be resized or scrolled sideways. Now the scan scrolls inside its own box and everything else stays in view. */
.bdd-settings { color: var(--text-normal, #dbdee1); font-size: 14px; display: flex; flex-direction: column; gap: 15px; min-width: 0; max-width: 100%; }
.bdd-settings fieldset { border: 1px solid rgba(255,255,255,.1); border-radius: 10px; padding: 10px 15px; display: flex; flex-direction: column; gap: 10px; min-width: 0; margin: 0; }
.bdd-settings legend { color: var(--bdd-hue); font-weight: 700; padding: 0 5px; }
.bdd-setting { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 15px; align-items: center; }
.bdd-setting-note { grid-column: 1 / -1; font-size: 12px; opacity: .65; }
.bdd-setting input[type=text], .bdd-setting textarea, .bdd-setting select, .bdd-setting input[type=number] { background: rgba(0,0,0,.25); color: inherit; border: 1px solid rgba(255,255,255,.15); border-radius: 5px; padding: 5px; font: inherit; }
.bdd-setting textarea { grid-column: 1 / -1; min-height: 75px; font-family: monospace; font-size: 12px; }
.bdd-setting-error { grid-column: 1 / -1; color: var(--bdd-red); font-size: 12px; white-space: pre-line; }
.bdd-tools { display: flex; gap: 10px; flex-wrap: wrap; }
.bdd-tools button { background: rgba(255,215,0,.12); color: inherit; border: 1px solid var(--bdd-hue); border-radius: 5px; padding: 5px 10px; cursor: pointer; }
/* The scan: its own scrolling box, tall as you like (drag its bottom edge), and its text can be selected. */
.bdd-scan { font-family: monospace; font-size: 12px; white-space: pre; overflow: auto; max-width: 100%; max-height: 50vh; resize: vertical;
  background: rgba(0,0,0,.25); padding: 10px; border-radius: 5px; user-select: text; -webkit-user-select: text; cursor: text; }
`;
}

// src/ui/panel.js
function buildPanel(own, { live } = {}) {
  let { doc } = own, current = () => {
    let a = live?.();
    return a?.started ? a : own;
  }, app = own, root = el(doc, "div", { cls: ["bdd-root", "bdd-settings"] }), head = el(doc, "div", { cls: "bdd-panel-row" });
  head.insertAdjacentHTML("beforeend", chaoSvg({ size: 40 }));
  let headText = el(doc, "div");
  headText.append(el(doc, "div", { text: "betterDiscordia", attrs: { style: "font-weight:800;font-size:18px;color:var(--bdd-hue)" } })), headText.append(el(doc, "div", { text: formatDdate(app.today(), DDATE_TODAY_FORMAT), attrs: { style: "opacity:.75;white-space:pre-line" } })), head.append(headText), root.append(head);
  for (let cat of SCHEMA) {
    let fs = el(doc, "fieldset");
    fs.append(el(doc, "legend", { text: cat.name }));
    for (let s of cat.settings) fs.append(row(own, s, current));
    root.append(fs);
  }
  let tools = el(doc, "fieldset");
  tools.append(el(doc, "legend", { text: "Pineal tools" }));
  let bar = el(doc, "div", { cls: "bdd-tools" }), out = el(doc, "div", { cls: "bdd-scan", text: "Run a Pineal Scan to see which parts of Discord betterDiscordia can find." }), NOT_RUNNING = "betterDiscordia isn't running, so the Pineal tools are resting. Enable it in BetterDiscord's plugin list (or, if it was just reloaded, close and reopen these settings).", button = (label, fn, { needsRun = !0 } = {}) => {
    let b = el(doc, "button", { text: label, attrs: { type: "button" } });
    b.addEventListener("click", () => {
      let a = current();
      if (needsRun && !a.started) {
        out.textContent = NOT_RUNNING;
        return;
      }
      a.env.safe(label, () => fn(a));
    }), bar.append(b);
  };
  return button("Pineal Scan", (app2) => {
    out.textContent = `${app2.started ? "" : `(betterDiscordia is not running.)
`}${app2.pinealScan()}`;
  }, { needsRun: !1 }), button("Copy scan to clipboard", async (app2) => {
    let text = app2.pinealScan();
    out.textContent = text;
    let ok = await app2.env.copy(text);
    out.textContent = ok ? `Copied to the clipboard.

${text}` : `Couldn't reach the clipboard. Select the text below and copy it by hand.

${text}`, out.scrollTop = 0, app2.env.toast(ok ? "Pineal Scan copied to your clipboard." : "Could not reach the clipboard. Consult your pineal gland.", ok ? "success" : "error");
  }, { needsRun: !1 }), button("Roll the Apple Table", (app2) => {
    let r = rollApple();
    out.textContent = `Rolled: ${r.label}`, app2.apple.outcome(r);
  }), button("Drop an apple", (app2) => {
    out.textContent = app2.apple.drop(1) ? "An apple has landed on a message." : "No messages on screen to land on.";
  }), button("Fire the 23 Enigma", (app2) => {
    let r = app2.enigma.fire(["BY_REQUEST"], { force: !0 });
    out.textContent = r?.tilted ? "The 23 Enigma fired: Discord tilts 23° for 2.3 seconds." : 'The 23 Enigma fired, but the tilt is held still: your system asks for reduced motion and "Respect reduced motion" is on (in the Chaos section).';
  }), button("A Principia passage", () => {
    let p = randomPassage();
    showCard(doc, { title: "Principia Discordia", body: p.text, footer: p.source, ms: 23e3 });
  }, { needsRun: !1 }), button("Try on the next Look", (app2) => {
    let id = nextLook(app2.look.current());
    app2.look.preview(id, 5 * 6e4), out.textContent = `Trying on ${lookById(id)?.name} for 5 minutes.`;
  }), button("Back to the season", (app2) => {
    app2.look.endPreview(), out.textContent = `Back to ${lookById(app2.look.current())?.name}.`;
  }), button("Toggle Greyface", (app2) => app2.toggleGreyface()), button("Check for Revelation", async (app2) => {
    out.textContent = "Asking GitHub…";
    let r = await app2.revelation?.check({ manual: !0 });
    out.textContent = r?.text ?? "No answer.";
  }), button("Install the Revelation", async (app2) => {
    out.textContent = "Downloading and checking the signature…";
    let r = await app2.revelation?.install();
    out.textContent = r?.text ?? "No answer.";
  }), tools.append(bar, out), root.append(tools), root;
}
function row(app, s, current = () => app) {
  let { doc } = app, value = app.settings[s.id], wrap = el(doc, "label", { cls: "bdd-setting" }), name = el(doc, "span", { text: s.name });
  wrap.append(name);
  let input, err = el(doc, "div", { cls: "bdd-setting-error" }), set = (v) => current().updateSetting(s.id, v);
  switch (s.type) {
    case "switch":
      input = el(doc, "input", { attrs: { type: "checkbox" } }), input.checked = !!value, input.addEventListener("change", () => set(input.checked));
      break;
    case "slider": {
      input = el(doc, "span", { cls: "bdd-panel-row" });
      let range = el(doc, "input", { attrs: { type: "range", min: s.min, max: s.max, step: s.step } });
      range.value = value;
      let label = el(doc, "span", { text: s.labels ? `${value} ${s.labels[value] ?? ""}` : String(value) });
      range.addEventListener("input", () => {
        label.textContent = s.labels ? `${range.value} ${s.labels[range.value] ?? ""}` : range.value;
      }), range.addEventListener("change", () => set(Number(range.value))), input.append(range, label);
      break;
    }
    case "number":
      input = el(doc, "input", { attrs: { type: "number", min: s.min, max: s.max } }), input.value = value, input.addEventListener("change", () => {
        let n = Number(input.value);
        Number.isFinite(n) && set(Math.min(s.max ?? n, Math.max(s.min ?? n, n)));
      });
      break;
    case "color":
      input = el(doc, "input", { attrs: { type: "color" } }), input.value = value, input.addEventListener("change", () => set(input.value));
      break;
    case "dropdown":
      input = el(doc, "select");
      for (let o of s.options) {
        let opt = el(doc, "option", { text: o.label, attrs: { value: o.value } });
        o.value === value && (opt.selected = !0), input.append(opt);
      }
      input.addEventListener("change", () => set(input.value));
      break;
    case "keybind":
      input = el(doc, "input", { attrs: { type: "text", spellcheck: "false" } }), input.value = value, input.addEventListener("change", () => {
        err.textContent = set(input.value) ? "" : "Not a hotkey. It needs Ctrl, Alt or Meta, then one key (or a function key on its own). Try Ctrl+Shift+5.";
      });
      break;
    case "textarea":
      input = el(doc, "textarea", { attrs: { spellcheck: "false" } }), input.value = value, input.addEventListener("change", () => {
        if (s.id === "custom_whollydays") {
          let parsed;
          try {
            parsed = JSON.parse(input.value || "[]");
          } catch (e) {
            err.textContent = `Not valid JSON: ${e.message}`;
            return;
          }
          let { whollydays, errors } = validateWhollydays(parsed);
          err.textContent = errors.length ? `${errors.join(`
`)}
(${whollydays.length} accepted)` : `${whollydays.length} whollyday${whollydays.length === 1 ? "" : "s"} accepted.`;
        }
        set(input.value);
      });
      break;
    case "text":
    default:
      input = el(doc, "input", { attrs: { type: "text", spellcheck: "false" } }), input.value = value, input.addEventListener("change", () => set(input.value));
  }
  return wrap.append(input), s.note && wrap.append(el(doc, "span", { cls: "bdd-setting-note", text: s.note })), wrap.append(err), s.id === "eristic_intensity" && (wrap.title = INTENSITY_NAMES.map((n, i) => `${i}: ${n}`).join(`
`)), wrap;
}

// src/bd/app.js
var PERSISTED = ["greyface", "appleDay", "showerDay", "earlyApple", "popeTitle", "stTibsDay", "bannerDismissed", "welcomed", "lookAnnounced", "revelation"];
function createApp(api = globalThis.BdApi, { win = globalThis, now = () => Date.now() } = {}) {
  let env = createEnv(api, win), doc = win.document, app = { env, doc, win, now, renderKey: 0, catchUps: 0, NAME };
  app.settings = loadSettings(env);
  let raw = env.load("state", {}), saved = raw && typeof raw == "object" && !Array.isArray(raw) ? raw : {};
  app.state = { greyface: !1, overrides: {}, escalation: { guilds: {} }, ...Object.fromEntries(PERSISTED.filter((k) => k in saved && validState(k, saved[k])).map((k) => [k, saved[k]])) }, app.persist = () => env.save("state", Object.fromEntries(PERSISTED.map((k) => [k, app.state[k]])));
  let hotkey = parseHotkey(app.settings.greyface_hotkey);
  app.hotkey = (e) => hotkey(e), app.active = (key) => {
    let t = now(), overrides = {};
    for (let [k, o] of Object.entries(app.state.overrides))
      o.until > t ? overrides[k] = o.value : delete app.state.overrides[k];
    return isActive(app.settings, key, { greyface: app.state.greyface, boost: (app.state.boostUntil ?? 0) > t ? 5 : 0, overrides });
  };
  let dayKey = (t = now()) => {
    let d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }, cache = { key: "" }, daily = () => {
    let key = `${dayKey()}|${app.renderKey}|${app.active("whollydays_active")}`;
    if (cache.key === key) return cache;
    let orthodoxy = app.settings.leap_year_orthodoxy, wholly = app.active("whollydays_active") ? app.whollydays() : [], today = toErisian(new Date(now()), { orthodoxy });
    return cache = {
      key,
      today,
      observances: observancesOn(today, { whollydays: wholly }),
      next: nextObservance(new Date(now()), { orthodoxy, whollydays: wholly })
    }, cache;
  }, customCache = { src: null, list: [] };
  app.whollydays = () => {
    let src = app.settings.custom_whollydays ?? "[]";
    if (customCache.src !== src) {
      let custom = [];
      try {
        custom = validateWhollydays(JSON.parse(src || "[]")).whollydays;
      } catch {
        custom = [];
      }
      customCache = { src, list: [...WHOLLYDAYS, ...custom] };
    }
    return customCache.list;
  }, app.today = () => daily().today, app.observancesToday = () => daily().observances, app.todayActions = () => daily().observances.filter((o) => o.kind === "whollyday").map((o) => o.action), app.nextObservance = () => daily().next, app.isUnderwearDay = () => {
    let d = daily().today;
    return d.seasonIndex === 3 && d.dayOfSeason === 3;
  }, app.isToday = (ms) => dayKey(ms) === dayKey(), app.stTibsToday = () => app.state.stTibsDay === dayKey() && app.active("st_tibs_mode"), app.popeTitleToday = () => app.state.popeTitle?.day === dayKey() ? app.state.popeTitle.title : null;
  let fx = effects(app);
  app.enigma = enigma(app), app.odd = oddTools(app), app.apple = apple(app), app.composer = composer(app), app.chaos = chaosSpeak(app);
  let features = {
    fx,
    enigma: app.enigma,
    escalation: escalation(app),
    composer: app.composer,
    chaos: app.chaos,
    odd: app.odd,
    apple: app.apple,
    keys: keys(app),
    prover: prover(app),
    title: title(app),
    banner: banner(app),
    widget: widget(app),
    look: look(app)
  };
  features.revelation = revelation(app), app.revelation = features.revelation ?? null, app.look = features.look, app.widget = features.widget;
  let fxQueued = !1;
  app.refreshEffects = () => {
    fxQueued || (fxQueued = !0, (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(() => {
      fxQueued = !1, app.started && env.safe("Effects", () => fx.tick());
    }));
  }, app.tongue = createTongue();
  let surfaces = [...ALL_SURFACES, app.odd.surface, app.chaos.surface, app.tongue], wasOn = /* @__PURE__ */ new Map(), surfaceOn = (s) => s.keys.some((k) => app.active(k)) && (s.enabled ? s.enabled(app) : !0), scanAll = (root) => {
    for (let s of surfaces) wasOn.get(s) && env.safe(`Surface ${s.id}`, () => s.scan(root, app));
  };
  app.started = !1, app.reconcile = () => {
    if (app.started) {
      for (let s of surfaces) {
        let on = surfaceOn(s);
        !on && wasOn.get(s) && env.safe(`Surface ${s.id}`, () => s.clear(app)), wasOn.set(s, on);
      }
      doc.body && scanAll(doc.body), env.safe("Effects", () => fx.tick());
      for (let f of [features.look, features.widget, features.title, features.banner, features.apple, features.chaos]) env.safe("Tick", () => f.tick?.());
    }
  }, app.rerender = () => {
    app.renderKey++, app.reconcile();
  };
  let observer = null, pending = /* @__PURE__ */ new Set(), selfWrites = /* @__PURE__ */ new WeakSet();
  app.wrote = (textNode) => {
    selfWrites.add(textNode), win.setTimeout(() => selfWrites.delete(textNode), 0);
  };
  let scheduled = !1, clock = () => win.performance?.now?.() ?? Date.now();
  app.stats = { flushes: 0, totalMs: 0, maxMs: 0, deferred: 0, since: now() };
  let flush = () => {
    if (scheduled = !1, !app.started) {
      pending.clear();
      return;
    }
    let t0 = clock(), roots = Array.from(pending);
    if (pending.clear(), roots.length > 150) {
      let set = new Set(roots);
      roots = roots.filter((r) => {
        for (let p = r.parentElement; p; p = p.parentElement) if (set.has(p)) return !1;
        return !0;
      }), roots.length > 150 && (roots = [doc.body], app.catchUps++);
    }
    for (let i = 0; i < roots.length; i++)
      if (roots[i].isConnected && scanAll(roots[i]), clock() - t0 > 8 && i < roots.length - 1) {
        for (let r of roots.slice(i + 1)) pending.add(r);
        app.stats.deferred++, schedule();
        break;
      }
    let ms = clock() - t0;
    app.stats.flushes++, app.stats.totalMs += ms, app.stats.maxMs = Math.max(app.stats.maxMs, ms);
  }, schedule = () => {
    scheduled || (scheduled = !0, (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(flush));
  }, ITEM = [SEL.divider, SEL.messageItem, SEL.popout, SEL.homeButton, SEL.typing].join(", "), add = (node) => {
    let elmt = node?.nodeType === 1 ? node : node?.parentElement;
    !elmt || isOurs(elmt) || pending.add(elmt.closest?.(ITEM) ?? elmt);
  }, onMutations = (records) => {
    for (let m of records) {
      if (m.type === "characterData" || m.type === "attributes") {
        selfWrites.has(m.target) || add(m.target);
        continue;
      }
      let theirs = (n) => !(n.nodeType === 1 && isOurs(n)), added = Array.from(m.addedNodes).filter(theirs), removed = Array.from(m.removedNodes).filter(theirs);
      if (!(!added.length && !removed.length)) {
        isOurs(m.target) || add(m.target);
        for (let n of added) add(n);
      }
    }
    pending.size && schedule();
  }, ticker = null, beat = 0, lastDay = dayKey(), tick = () => env.safe("Tick", () => {
    beat++, features.widget.tick(), beat % 5 === 0 && (dayKey() !== lastDay && (lastDay = dayKey(), app.renderKey++), app.reconcile());
  });
  app.toggleGreyface = () => {
    app.started && (app.state.greyface = !app.state.greyface, app.persist(), app.reconcile(), app.state.greyface ? env.toast(`Greyface engaged. Order is restored, for now. ${app.settings.greyface_hotkey} to return to Chaos.`, "info") : showCard(doc, { title: "Hail Eris", body: "Greyface disengaged. Chaos restored.", ms: 5e3 }));
  }, app.updateSetting = (id, value) => validSetting(id, value) ? (app.settings = { ...app.settings, [id]: value }, saveSettings(env, app.settings), id === "greyface_hotkey" && (hotkey = parseHotkey(value)), id === "apple_of_discord_hue" && app.started && env.addStyle("main", css({ hue: value })), app.rerender(), !0) : !1, app.panel = (opts) => buildPanel(app, opts), app.pinealScan = () => {
    let lines = [], dd = app.today();
    lines.push(formatDdate(dd, DDATE_TODAY_FORMAT)), lines.push(`Intensity ${app.settings.eristic_intensity} (${INTENSITY_NAMES[app.settings.eristic_intensity] ?? "?"})${app.state.greyface ? ", GREYFACE ENGAGED" : ""}`);
    let on = Object.keys(FEATURES).filter((k) => app.active(k));
    lines.push(`Features running: ${on.length} of ${Object.keys(FEATURES).length}`);
    let st = app.stats, mins = Math.max(1 / 60, (now() - st.since) / 6e4);
    lines.push(`Cost: ${st.flushes} scans in ${mins.toFixed(1)} min, avg ${(st.totalMs / Math.max(1, st.flushes)).toFixed(2)} ms, worst ${st.maxMs.toFixed(1)} ms, ${st.deferred} deferred`), lines.push(`Memory: ${win.performance?.memory ? `${Math.round(win.performance.memory.usedJSHeapSize / 1048576)} MB used of ${Math.round(win.performance.memory.jsHeapSizeLimit / 1048576)} MB` : "not reported"}`), lines.push("", "Discord surfaces found on screen right now:");
    for (let [k, sel] of Object.entries(SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    lines.push("", "Discord internals:");
    let check = (label, ok) => lines.push(`  ${label.padEnd(18)} ${ok ? "found" : "MISSING"}`);
    check("Dispatcher", env.dispatcher()), check("MessageActions", env.messageActions()), check("MessageStore", env.store("MessageStore")), check("UserStore", env.store("UserStore")), check("ChannelStore", env.store("ChannelStore")), check("ComponentDispatch", env.componentDispatch()), check("BdApi.Patcher", api?.Patcher), check("BdApi.ContextMenu", api?.ContextMenu?.patch), check("BdApi.Data", api?.Data), lines.push("", "The 23 Enigma:");
    let en = app.enigma.status(), still = !!(app.settings.respect_reduced_motion && win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    lines.push(`  watching messages  ${en.listening ? "yes (this channel only)" : "NO: Dispatcher missing, so only the button and the Apple can fire it"}`), lines.push(`  tilt               ${app.active("enigma_23") ? still ? "held still: the system asks for reduced motion (Chaos › Respect reduced motion)" : "on" : "off (feature off, or intensity below 4)"}`), lines.push(`  last fired         ${en.last ? `${Math.round((app.now() - en.last.at) / 6e4)} min ago, by ${app.enigma.describe(en.last.reasons)}${en.last.tilted ? "" : ", without the tilt"}` : "not this session"}`), lines.push("  fires on           a 23-word message, one sent at 23:23, or one whose ID ends in 23"), lines.push("", "Chaos Speak:");
    let cs = app.chaos.status();
    lines.push(`  {chaos} on send    ${app.active("composer_macros") ? cs.sending ? "on" : "NO: MessageActions or Patcher.instead missing" : "off (composer macros are off, or intensity is below 2)"}`), lines.push(`  written under      ${cs.key}`), lines.push(`  tongue             ${cs.tongue}`), lines.push(`  randomness         ${cs.randomness ? "found" : "MISSING: nothing can be sent"}`), lines.push("", "The Look:");
    let lk = app.active("erisian_look") ? lookById(app.look.current()) : null;
    lines.push(`  ${lk ? `${lk.name} (${lk.season === null ? "St. Tib's" : lk.apostle}), mode "${app.settings.look_mode}"` : "off"}`);
    for (let [k, sel] of Object.entries(THEME_SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    if (lk) {
      let side = doc.querySelector(THEME_SEL.sidebar), clear = (c) => !c || c === "transparent" || /^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/.test(c), got = null, painter = null;
      for (let n = side; n && !got; n = n.parentElement) {
        let c = win.getComputedStyle?.(n)?.backgroundColor;
        clear(c) || (got = c, painter = n);
      }
      let rgb = (hex) => /^#[0-9a-f]{6}$/i.test(hex) ? `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})` : hex, want = rgb(lk.palette.base), taken = ["base", "floor", "raised", "chat"].find((k) => rgb(lk.palette[k]) === got), named = (n) => `<${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ""}${typeof n.className == "string" && n.className.trim() ? `.${n.className.trim().split(/\s+/)[0]}` : ""}>`, where = !painter || painter === side ? "" : painter === doc.body || painter === doc.documentElement ? ", read from the page itself (nothing nearer is painted, so this says little)" : `, painted by ${named(painter)} around it`;
      if (lines.push(`  sidebar colour     ${side ? got ? `${got}${where}: ${taken ? `the Look's ${taken} colour, taken` : `not one of the Look's (its sidebar colour is ${want})`}` : "nothing painted behind the sidebar" : "no sidebar on screen"}`), side) {
        let cs2 = win.getComputedStyle?.(side);
        lines.push(`  its variables      ${["--background-base-lower", "--background-secondary", "--bg-base-secondary"].map((v) => `${v}: ${cs2?.getPropertyValue?.(v)?.trim() || "unset"}`).join(", ")}`);
      }
    }
    if (lines.push(`  Erisian tongue     ${app.active("erisian_tongue") ? `${app.tongue.stats.renamed} labels renamed this session` : "off"}`), app.revelation) {
      let r = app.revelation.status(), when = (t) => t ? `${Math.round((app.now() - t) / 6e4)} min ago` : "never";
      lines.push("", "Revelations (updates):"), lines.push(`  mode               ${r.mode}${r.mode === "off" ? " (nothing is fetched)" : ", at most every 5 hours"}`), lines.push(`  running            ${r.current} (standard build), from github.com/${r.repo}`), lines.push(`  release key        ${r.keyed ? "compiled in: signed releases can be installed" : "none: can tell you about releases, never install them"}`), lines.push(`  last check         ${when(r.lastCheck)}${r.last ? `: ${r.last.text}` : ""}`);
    } else
      lines.push("", "Revelations (updates): this build has no network code at all.");
    app.safeStart && lines.push("", "Started in Greyface: the previous start did not survive 23 seconds.");
    let show = (title2, log) => {
      if (log.length) {
        lines.push("", title2);
        for (let e of log.slice(0, 10)) lines.push(`  ${new Date(e.at).toLocaleString()} ${e.feature}: ${e.message}`, ...e.stack ? e.stack.split(`
`).slice(1, 3).map((l) => `      ${l.trim()}`) : []);
      }
    };
    return show("Pineal events this session:", env.pinealLog), show("Pineal events from the previous session:", env.previousPinealLog), lines.join(`
`);
  };
  let engageGreyface = (title2, body) => {
    app.state.greyface || (app.state.greyface = !0, app.persist(), app.reconcile()), showCard(doc, { kind: "warning", title: title2, body, footer: `${app.settings.greyface_hotkey} to try Chaos again. Details in the Pineal Scan.`, ms: 0 });
  };
  env.onMeltdown = (feature) => engageGreyface(
    "betterDiscordia returned to Greyface",
    `23 errors in 23 seconds (last: ${feature}). Everything is switched off so Discord stays usable.`
  );
  let ours = (x) => /betterDiscordia/i.test(String(x?.stack ?? x?.filename ?? x ?? "")), onError = (e) => {
    (ours(e.error) || ours(e.filename)) && env.pineal("Uncaught", e.error ?? e.message, { quiet: !0 });
  }, onRejection = (e) => {
    ours(e.reason) && env.pineal("Uncaught (async)", e.reason, { quiet: !0 });
  }, bootTimer = null, safeTimer = null;
  return app.start = () => {
    app.started = !0, env.save("pinealLog", []);
    let booting = env.load("booting", null);
    app.safeStart = !!(booting && now() - booting < 24 * 36e5), env.save("booting", now()), bootTimer = win.setTimeout(() => env.save("booting", null), 23e3), app.safeStart && !app.state.greyface && (app.state.greyface = !0, app.persist(), safeTimer = win.setTimeout(() => app.started && showCard(doc, {
      kind: "warning",
      title: "betterDiscordia started in Greyface",
      body: "Discord didn't survive the plugin's last start, so everything is off for now.",
      footer: `${app.settings.greyface_hotkey} to try Chaos again. The Pineal Scan shows what went wrong.`,
      ms: 0
    }), 1500)), win.addEventListener("error", onError), win.addEventListener("unhandledrejection", onRejection), env.addStyle("main", css({ hue: app.settings.apple_of_discord_hue }));
    for (let [name, f] of Object.entries(features)) env.safe(`Start ${name}`, () => f.start?.());
    win.MutationObserver && doc.body && (observer = new win.MutationObserver(onMutations), observer.observe(doc.body, { childList: !0, subtree: !0, characterData: !0, attributes: !0, attributeFilter: ["datetime", "aria-label", "placeholder"] })), app.reconcile(), ticker = win.setInterval(tick, 1e3), app.state.welcomed || (app.state.welcomed = !0, app.persist(), showCard(doc, {
      title: "betterDiscordia is on. Hail Eris.",
      body: `${formatDdate(app.today(), DDATE_TODAY_FORMAT)}. ${FEATURE_COUNT} features are running, none of them necessary.${app.active("erisian_look") ? ` Today's Look: ${lookById(app.look.current())?.name}.` : ""}`,
      footer: `${app.settings.greyface_hotkey} returns you to Greyface. Settings are in BetterDiscord's plugin list.`,
      ms: 23e3
    }));
  }, app.stop = () => {
    app.started = !1, win.clearInterval(ticker), ticker = null, win.clearTimeout(bootTimer), bootTimer = null, win.clearTimeout(safeTimer), safeTimer = null, env.save("booting", null), win.removeEventListener("error", onError), win.removeEventListener("unhandledrejection", onRejection), observer?.disconnect(), observer = null, pending.clear();
    for (let [name, f] of Object.entries(features)) env.safe(`Stop ${name}`, () => f.stop?.());
    for (let s of surfaces) env.safe(`Clear ${s.id}`, () => s.clear(app));
    wasOn.clear(), env.safe("Patcher", () => api?.Patcher?.unpatchAll?.(NAME)), env.removeStyle("main");
    for (let n of Array.from(doc.querySelectorAll(".bdd-root"))) n.remove();
  }, app;
}

// src/plugin.js
var BetterDiscordia = class {
  constructor(meta) {
    this.meta = meta, this.app = null;
  }
  start() {
    this.app = createApp(globalThis.BdApi), this.app.start();
  }
  stop() {
    this.app?.stop(), this.app = null;
  }
  getSettingsPanel() {
    return (this.app ?? createApp(globalThis.BdApi)).panel({ live: () => this.app });
  }
};
module.exports = module.exports.default;
