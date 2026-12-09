/**
 * @name betterDiscordia
 * @author Thraxx
 * @description A comprehensive and unnecessary Discordian total conversion: five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple and 29 other things nobody needed. Hail Eris.
 * @version 0.6.1
 * @license Kopyleft (All Rites Reversed)
 */
/* Built from src/ by build.mjs. Edit the source, not this file. Fnord. */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod2) => __copyProps(__defProp({}, "__esModule", { value: true }), mod2);

// src/plugin.js
var plugin_exports = {};
__export(plugin_exports, {
  default: () => BetterDiscordia
});
module.exports = __toCommonJS(plugin_exports);

// src/bd/env.js
var NAME = "betterDiscordia";
var PINEAL = "For further information, consult your pineal gland.";
function createEnv(api = globalThis.BdApi, win = globalThis) {
  const doc = win.document;
  const pinealLog = [];
  const lastToast = /* @__PURE__ */ new Map();
  const moduleCache = /* @__PURE__ */ new Map();
  const cached = (key, find) => {
    const hit = moduleCache.get(key);
    if (hit && (hit.value || Date.now() - hit.at < 3e5)) return hit.value;
    let value = null;
    try {
      value = find() ?? null;
    } catch {
      value = null;
    }
    moduleCache.set(key, { value, at: Date.now() });
    return value;
  };
  const recent = [];
  const lastLogged = /* @__PURE__ */ new Map();
  let lastSave = 0;
  let saveTimer = null;
  const previous = (() => {
    try {
      return api?.Data?.load?.(NAME, "pinealLog") ?? [];
    } catch {
      return [];
    }
  })();
  const env = {
    api,
    win,
    doc,
    NAME,
    pinealLog,
    previousPinealLog: Array.isArray(previous) ? previous : [],
    log: (...a) => win.console?.log?.(`%c[${NAME}]`, "color:#ffd700;font-weight:bold", ...a),
    load(key, fallback) {
      try {
        const v = api?.Data?.load?.(NAME, key);
        return v === void 0 || v === null ? fallback : v;
      } catch {
        return fallback;
      }
    },
    save(key, value) {
      try {
        api?.Data?.save?.(NAME, key, value);
      } catch (e) {
        env.pineal("settings", e, { quiet: true });
      }
    },
    addStyle(id, css2) {
      const full = `${NAME}-${id}`;
      if (api?.DOM?.addStyle) return api.DOM.addStyle(full, css2);
      let el2 = doc.getElementById(full);
      if (!el2) {
        el2 = doc.createElement("style");
        el2.id = full;
        doc.head.appendChild(el2);
      }
      el2.textContent = css2;
    },
    removeStyle(id) {
      const full = `${NAME}-${id}`;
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
    pineal(feature, error, { quiet = false } = {}) {
      const entry = { feature, message: String(error?.message ?? error), stack: String(error?.stack ?? "").split("\n").slice(0, 5).join("\n"), at: Date.now() };
      pinealLog.unshift(entry);
      pinealLog.length = Math.min(pinealLog.length, 25);
      const lastLog = lastLogged.get(feature) ?? 0;
      if (entry.at - lastLog > 5e3) {
        lastLogged.set(feature, entry.at);
        win.console?.error?.(`[${NAME}] ${feature}:`, error);
      }
      const persist = () => {
        lastSave = Date.now();
        saveTimer = null;
        try {
          api?.Data?.save?.(NAME, "pinealLog", pinealLog);
        } catch {
        }
      };
      if (Date.now() - lastSave > 5e3) persist();
      else if (!saveTimer) saveTimer = win.setTimeout(persist, 5e3);
      recent.push(entry.at);
      while (recent.length && entry.at - recent[0] > 23e3) recent.shift();
      if (recent.length >= 23) {
        recent.length = 0;
        try {
          env.onMeltdown?.(feature);
        } catch {
        }
      }
      const last = lastToast.get(feature) ?? 0;
      if (!quiet && entry.at - last > 5e3) {
        lastToast.set(feature, entry.at);
        env.toast(`${feature}: ${PINEAL}`, "error");
      }
    },
    /** Run fn; on error, report it and return fallback. */
    safe(feature, fn, fallback) {
      try {
        return fn();
      } catch (e) {
        env.pineal(feature, e);
        return fallback;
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
    dispatcher() {
      return env.byKeys("dispatch", "subscribe", "unsubscribe");
    },
    messageActions() {
      return env.byKeys("sendMessage", "editMessage");
    },
    componentDispatch() {
      const m = env.byKeys("ComponentDispatch");
      return m?.ComponentDispatch ?? env.byKeys("dispatchToLastSubscribed", "emitter");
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
        if (win.DiscordNative?.clipboard?.copy) {
          win.DiscordNative.clipboard.copy(text);
          return true;
        }
      } catch {
      }
      try {
        await win.navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    },
    /** Insert text into the chat box, or fall back to the clipboard. */
    async insertText(text) {
      const cd = env.componentDispatch();
      try {
        if (cd?.dispatchToLastSubscribed) {
          cd.dispatchToLastSubscribed("INSERT_TEXT", { plainText: text, rawText: text });
          return "inserted";
        }
      } catch {
      }
      return await env.copy(text) ? "copied" : "failed";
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
  popout: '[class*="userPopoutOuter"], [class*="userProfileOuter"], [class*="userPopout_"], [class*="biteSize"]',
  homeButton: '[data-list-item-id="guildsnav___home"]',
  spinner: '[class*="spinner_"]',
  panels: 'section[class*="panels"]',
  chatButtons: 'form [class*="buttons_"]',
  memberItem: '[class*="member_"]',
  dialog: '[role="dialog"]'
});
var THEME_SEL = Object.freeze({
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
  const m = /^chat-messages-(\d+)-(\d+)$/.exec(li?.id ?? "");
  return m ? { channelId: m[1], messageId: m[2] } : null;
}
function idFromContent(el2) {
  const m = /^message-content-(\d+)$/.exec(el2?.id ?? "");
  return m ? m[1] : null;
}
function currentLocation(loc = globalThis.location) {
  const m = /^\/channels\/(@me|\d+)\/?(\d+)?/.exec(loc?.pathname ?? "");
  return m ? { guildId: m[1] === "@me" ? null : m[1], channelId: m[2] ?? null } : { guildId: null, channelId: null };
}

// src/data/lexicon.js
var EXACT = Object.freeze({
  // ---- navigation and the server rail ----
  "Direct Messages": "Private Revelations",
  "Servers": "Cabals",
  "Servers sidebar": "Cabals sidebar",
  "Add a Server": "Found a Cabal",
  "Discover": "Seek Other Cabals",
  "Explore Discoverable Servers": "Seek Other Cabals",
  "Download Apps": "Acquire More Grids",
  "Friends": "Fellow Popes",
  "Nitro": "Five Tons of Flax (Nitro)",
  "Shop": "Bazaar of Golden Apples (Shop)",
  "Message Requests": "Unsolicited Epistles",
  "Find or start a conversation": "Seek, and ye shall find Chaos",
  "Create DM": "Open a Private Revelation",
  "Quests": "Quests for the Golden Apple",
  // ---- friends page ----
  "Online": "Eristic",
  "All": "Hodge-Podge",
  "Pending": "Awaiting Illumination",
  "Blocked": "Excommunicated (Blocked)",
  "Add Friend": "Ordain a Fellow Pope",
  "Active Now": "Currently Causing Discord",
  "It's quiet for now...": "It's quiet. Too quiet. Fnord.",
  "No one's around to play with Wumpus.": "No Popes are present. Eris is, though.",
  // ---- statuses ----
  "Idle": "Out for a Hot Dog (Idle)",
  "Do Not Disturb": "Greyface Mode (Do Not Disturb)",
  "Invisible": "Fnord (Invisible)",
  "Offline": "Aneristic",
  "Set Custom Status": "Declare Thy State",
  "Edit Profile": "Revise Thy Pope Card",
  "Switch Accounts": "Change Masks (Switch Accounts)",
  // ---- server and channel sidebar ----
  "Text Channels": "Epistolary Channels",
  "Voice Channels": "Oracular Channels",
  "Invite People": "Summon Popes",
  "Server Settings": "Cabal Bureaucracy",
  "Server Boost": "Cabal Escalation",
  "Create Channel": "Open a Channel to Chaos",
  "Create Category": "Impose a Category",
  "Create Event": "Declare a Holyday",
  "Events": "Holydays",
  "Browse Channels": "Wander the Labyrinth",
  "Channels & Roles": "Channels & Ranks",
  "Roles": "Ranks",
  "Members": "Popes",
  "Notification Settings": "Omen Settings",
  "Privacy Settings": "Paranoia Settings",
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
  "Threads": "Schisms",
  "Pinned Messages": "The Canon",
  "Show Member List": "Show the Popes",
  "Hide Member List": "Hide the Popes",
  "Search": "Seek",
  "Inbox": "Epistle Box",
  "Help": "Consult Your Pineal Gland",
  "Mentions": "Invocations",
  "Unreads": "Unread Scripture",
  "For You": "For Thee",
  // ---- messages ----
  "Add Reaction": "React Eristically",
  "Reply": "Retort",
  "Forward": "Pass It Along",
  "Edit": "Revise Scripture",
  "Edit Message": "Revise Scripture",
  "More": "More Chaos",
  "Create Thread": "Spawn a Schism",
  "Copy Text": "Plagiarize (Copy Text)",
  "Pin Message": "Canonize Message",
  "Unpin Message": "Decanonize Message",
  "Mark Unread": "Unread It (Mark Unread)",
  "Copy Message Link": "Copy Holy Link",
  "Speak Message": "Recite Aloud",
  "Delete Message": "Excommunicate Message (Delete)",
  "Report Message": "Report to Greyface (Report Message)",
  "Apps": "Contraptions",
  "NEW": "FNORD",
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
  "Profile": "Pope Card",
  "View Profile": "View Pope Card",
  "Mention": "Invoke",
  "Message": "Send Epistle",
  "Call": "Summon",
  "Add Note": "Annotate",
  "Add Friend Nickname": "Bestow a Papal Name",
  "Invite to Server": "Summon to a Cabal",
  "Remove Friend": "Cast Out (Remove Friend)",
  "Block": "Excommunicate (Block)",
  "Unblock": "Readmit (Unblock)",
  // ---- voice ----
  "Mute": "Hush",
  "Unmute": "Unhush",
  "Deafen": "Ignore the Goddess",
  "Undeafen": "Heed the Goddess",
  "Voice Connected": "Oracle Connected",
  "Disconnect": "Sever the Oracle (Disconnect)",
  "Noise Suppression": "Suppress the Chaos",
  "Share Your Screen": "Share Thy Grid",
  "Turn On Camera": "Reveal Thy Countenance",
  "Turn Off Camera": "Veil Thy Countenance",
  "Start An Activity": "Begin a Rite",
  "Start an Activity": "Begin a Rite",
  "Soundboard": "Kazoo Board",
  // ---- settings ----
  "User Settings": "The Bureaucracy",
  "My Account": "My Papal Dossier",
  "Profiles": "Pope Cards",
  "Privacy & Safety": "Paranoia & Fnords (Privacy & Safety)",
  "Authorized Apps": "Authorized Authorities",
  "Devices": "Engines of the Grid",
  "Connections": "Conspiracies",
  "Clips": "Relics",
  "Friend Requests": "Petitions for Popehood",
  "Billing Settings": "Tithes (Billing Settings)",
  "Subscriptions": "Indulgences (Subscriptions)",
  "Gift Inventory": "Apple Inventory",
  "Billing": "Tithes (Billing)",
  "App Settings": "Grid Settings",
  "Appearance": "Apparent Order",
  "Voice & Video": "Oracles & Visions",
  "Chat": "Discourse",
  "Notifications": "Omens",
  "Keybinds": "Incantations",
  "Language": "Tongues",
  "Streamer Mode": "Mask of Malaclypse (Streamer Mode)",
  "Advanced": "Illuminated",
  "Activity Settings": "Rite Settings",
  "Activity Privacy": "Rite Paranoia",
  "Registered Games": "Registered Games of Chance",
  "Game Overlay": "Veil of Games",
  "What's New": "What's Old",
  "Merch": "Vestments",
  "HypeSquad": "Hype Cabal",
  "Log Out": "Defenestrate (Log Out)",
  // ---- buttons in every modal ----
  "Cancel": "Abandon",
  "Save": "Enshrine",
  "Save Changes": "Enshrine Changes",
  "Done": "So Be It",
  "Close": "Begone",
  "Okay": "Hail Eris",
  "Got it!": "Hail Eris!",
  "Got it": "Hail Eris",
  "Confirm": "So It Is Written",
  "Reset": "Restore Order (Reset)",
  "Back": "Retreat",
  "Next": "Onward",
  "Continue": "Onward",
  "Careful — you have unsaved changes!": "Careful — the Bureaucracy has not received your changes!",
  "Delete": "Excommunicate (Delete)",
  "Remove": "Cast Out (Remove)",
  "Report": "Report to Greyface (Report)"
});
var PATTERNS = Object.freeze([
  [/^Message #(.+)$/, "Commit an act of Discord in #$1"],
  [/^Message @(.+)$/, "Send an epistle to @$1"],
  [/^Online — (\d+)$/, "Eristic — $1"],
  [/^Offline — (\d+)$/, "Aneristic — $1"],
  [/^Mute @(.+)$/, "Hush @$1"],
  [/^Mute #(.+)$/, "Hush #$1"],
  [/^Mute (.+)$/, "Hush $1"],
  [/^Welcome to #(.+)!$/, "Welcome to #$1! Hail Eris!"],
  [/^This is the start of the #(.+) channel\.$/, "This is the beginning of #$1. Before this, only Chaos."],
  [/^Search (.+)$/, "Seek within $1"],
  [/^(\d+) new messages?(.*)$/, (_, n, rest) => `${n} new scripture${n === "1" ? "" : "s"}${rest}`]
]);

// src/core/lexicon.js
var EXACT_MAP = new Map(Object.entries(EXACT));
var OUTPUTS = new Set(EXACT_MAP.values());
var MAX_LABEL = 80;
function translate(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_LABEL) return null;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
  const core = m[2];
  if (!core || OUTPUTS.has(core)) return null;
  let out = EXACT_MAP.get(core) ?? null;
  if (out == null) {
    for (const [re, rep] of PATTERNS) {
      if (re.test(core)) {
        out = core.replace(re, rep);
        break;
      }
    }
  }
  return out == null || out === core ? null : m[1] + out + m[3];
}

// src/bd/tongue.js
var SKIP_TAGS = /* @__PURE__ */ new Set(["INPUT", "TEXTAREA", "SELECT", "SCRIPT", "STYLE", "CODE", "PRE", "ARTICLE", "svg", "SVG", "NOSCRIPT"]);
var PLACEHOLDER_ONLY = ["placeholder"];
var SHOW_ELEMENT = 1;
var SHOW_TEXT = 4;
var FILTER_ACCEPT = 1;
var FILTER_REJECT = 2;
var FILTER_SKIP = 3;
function offLimits(n) {
  if (SKIP_TAGS.has(n.tagName)) return true;
  const id = n.id;
  if (id && (id.startsWith("message-content-") || id.startsWith("message-accessories-") || id.startsWith("message-reply-context-"))) return true;
  const cl = n.classList;
  if (cl && (cl.contains("bdd") || cl.contains("bdd-root"))) return true;
  if (n.getAttribute("contenteditable") === "true" || n.hasAttribute("data-slate-editor")) return true;
  return false;
}
var OFF_LIMITS_ANCESTOR = '[id^="message-content-"], [id^="message-accessories-"], [id^="message-reply-context-"], [contenteditable="true"], [data-slate-editor], article, code, pre, .bdd, .bdd-root';
function createTongue() {
  const texts = /* @__PURE__ */ new WeakMap();
  const touchedTexts = /* @__PURE__ */ new Set();
  const attrs = /* @__PURE__ */ new Map();
  let walkedKey = null;
  const stats = { renamed: 0 };
  const prune = () => {
    for (const tn of touchedTexts) if (!tn.isConnected) {
      touchedTexts.delete(tn);
      texts.delete(tn);
    }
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
      if (!map) attrs.set(e, map = /* @__PURE__ */ new Map());
      map.set(name, { original: v, shown: t });
      ctx.wrote?.(e);
      e.setAttribute(name, t);
      stats.renamed++;
    }
  };
  const surface = {
    id: "tongue",
    keys: ["erisian_tongue"],
    stats,
    scan(root, ctx) {
      const doc = ctx.doc;
      if (!root || root.nodeType !== 1) return;
      const whole = root === doc.body;
      if (whole) {
        prune();
        const key = `${ctx.renderKey}|${ctx.settings.tongue_aria}`;
        if (walkedKey === key) return;
        if (walkedKey && !ctx.settings.tongue_aria && walkedKey.endsWith("|true")) surface.clear();
        walkedKey = key;
      } else if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") {
        doAttrs(root, PLACEHOLDER_ONLY, ctx);
        return;
      } else if (offLimits(root) || root.parentElement?.closest(OFF_LIMITS_ANCESTOR)) {
        return;
      }
      const names = ctx.settings.tongue_aria ? ["placeholder", "aria-label"] : ["placeholder"];
      doAttrs(root, names, ctx);
      const walker = doc.createTreeWalker(root, SHOW_ELEMENT | SHOW_TEXT, {
        acceptNode(n) {
          if (n.nodeType === 3) return FILTER_ACCEPT;
          if (n.tagName === "INPUT" || n.tagName === "TEXTAREA") {
            doAttrs(n, PLACEHOLDER_ONLY, ctx);
            return FILTER_REJECT;
          }
          if (offLimits(n)) return FILTER_REJECT;
          doAttrs(n, names, ctx);
          return FILTER_SKIP;
        }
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
    }
  };
  return surface;
}

// src/data/looks.js
var svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, " ").trim())}")`;
var PENTA = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");
var grain = (opacity, freq = 0.9) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${opacity} 0"/></filter>
  <rect width="150" height="150" filter="url(#n)"/></svg>`);
var marble = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">
  <filter id="m"><feTurbulence type="turbulence" baseFrequency="0.004 0.018" numOctaves="4" seed="23" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0.91  0 0 0 0 0.72  0 0 0 0 0.14  0 0 0 0.7 -0.52"/></filter>
  <rect width="300" height="300" filter="url(#m)"/></svg>`);
var meander = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="25" height="10" viewBox="0 0 25 10">
  <path d="M0 9.5h20V1.5h-15v5h10v-2.5h-5" fill="none" stroke="${c}" stroke-width="1.5"/></svg>`);
var kallistiWatermark = (c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120">
  <text x="460" y="100" text-anchor="end" font-family="Constantia, Georgia, serif" font-size="72" letter-spacing="10"
    fill="${c}" fill-opacity="0.05">ΚΑΛΛΙΣΤΙ</text></svg>`);
var starfield = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="230" height="230">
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
  <polygon points="${PENTA(160, 160, 3)}" fill="#ffd700" fill-opacity="0.35"/></svg>`);
var opArt = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460">
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="230" cy="230" r="${10 + i * 10}" fill="none" stroke="#00d4ff" stroke-opacity="${i % 2 ? 0.035 : 0.06}" stroke-width="5"/>`).join("")}
  ${Array.from({ length: 23 }, (_, i) => `<circle cx="300" cy="185" r="${10 + i * 10}" fill="none" stroke="#ff6a00" stroke-opacity="0.03" stroke-width="5"/>`).join("")}</svg>`);
var checker = (a, b) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">
  <rect width="20" height="20" fill="${a}"/><rect width="10" height="10" fill="${b}"/><rect x="10" y="10" width="10" height="10" fill="${b}"/></svg>`);
var halftone = (c, o) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"><circle cx="2.5" cy="2.5" r="0.9" fill="${c}" fill-opacity="${o}"/></svg>`);
var punchHoles = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="230">
  <circle cx="9" cy="115" r="6" fill="#c9b98f" stroke="#a8996f" stroke-width="1"/></svg>`);
var stamp = (text, c) => svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120">
  <g transform="rotate(-12 150 60)" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="5">
  <rect x="25" y="25" width="250" height="70" rx="5"/>
  <text x="150" y="75" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="36" fill="${c}" fill-opacity="0.13" stroke="none">${text}</text></g></svg>`);
var appleSprinkle = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="115">
  <g fill="#ffd700" fill-opacity="0.22"><path d="M36 30c-5-4-12-1-11 7s6 12 11 10c5 2 10-3 11-10s-6-11-11-7z"/>
  <path d="M12 85c-3-3-8-1-7 5s4 8 7 7c3 1 6-2 7-7s-4-8-7-5z"/></g></svg>`);
var SEE_THROUGH = "{chatScroller}, {chatWrapper} { background: transparent !important; }";
var LOOKS = Object.freeze([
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
]);
var LOOK_IDS = Object.freeze(LOOKS.map((l) => l.id));
var SEASON_LOOKS = Object.freeze(LOOKS.filter((l) => l.season !== null).sort((a, b) => a.season - b.season).map((l) => l.id));
var lookById = (id) => LOOKS.find((l) => l.id === id) ?? null;
var FEAST_CSS = `
{rail} { position: relative; }
{rail}::after { content: ""; position: absolute; inset: 0; background: ${appleSprinkle}; pointer-events: none; z-index: 5; }
/* A gilded frame round the whole window. Drawn on a fixed overlay, since Discord's panels cover #app-mount's own edges. */
#app-mount::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 1004;
  box-shadow: inset 0 0 0 2px var(--bdd-hue), inset 0 0 0 5px color-mix(in srgb, var(--bdd-hue) 25%, transparent); }
`;

// src/core/ddate.js
var SEASONS = Object.freeze(["Chaos", "Discord", "Confusion", "Bureaucracy", "The Aftermath"]);
var SEASONS_SHORT = Object.freeze(["Chs", "Dsc", "Cfn", "Bcy", "Afm"]);
var WEEKDAYS = Object.freeze(["Sweetmorn", "Boomtime", "Pungenday", "Prickle-Prickle", "Setting Orange"]);
var WEEKDAYS_SHORT = Object.freeze(["SM", "BT", "PD", "PP", "SO"]);
var APOSTLES = Object.freeze(["Hung Mung", "Dr. Van Van Mojo", "Sri Syadasti", "Zarathud", "The Elder Malaclypse"]);
var APOSTLE_HOLYDAYS = Object.freeze(["Mungday", "Mojoday", "Syaday", "Zaraday", "Maladay"]);
var FLUX_HOLYDAYS = Object.freeze(["Chaoflux", "Discoflux", "Confuflux", "Bureflux", "Afflux"]);
var ST_TIBS = "St. Tib's Day";
var YOLD_OFFSET = 1166;
var SEASON_LENGTH = 73;
var WEEK_LENGTH = 5;
var ST_TIBS_GREGORIAN_DOY = 60;
var ORTHODOXIES = Object.freeze(["gregorian", "julian"]);
var DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
var DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function isGregorianLeap(year) {
  return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
function isLeapYear(year, orthodoxy = "gregorian") {
  assertOrthodoxy(orthodoxy);
  return orthodoxy === "julian" ? mod(year, 4) === 0 : isGregorianLeap(year);
}
function daysInMonth(year, month) {
  return month === 2 && isGregorianLeap(year) ? 29 : DAYS_IN_MONTH[month - 1];
}
function gregorianDayOfYear(year, month, day) {
  return DAYS_BEFORE_MONTH[month - 1] + day + (month > 2 && isGregorianLeap(year) ? 1 : 0);
}
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function civilFromDays(days) {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day };
}
function toCivil(input = /* @__PURE__ */ new Date(), { utc = false } = {}) {
  if (input instanceof Date || typeof input === "number") {
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) throw new RangeError("Invalid date. For further information, consult your pineal gland.");
    return utc ? { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() } : { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }
  if (input && typeof input === "object") {
    const { year, month, day } = input;
    if (![year, month, day].every(Number.isInteger) || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
      throw new RangeError(`No such Gregorian date ${year}-${month}-${day}. For further information, consult your pineal gland.`);
    }
    return { year, month, day };
  }
  throw new TypeError("toCivil expects a Date, a millisecond timestamp or { year, month, day }.");
}
function canonicalHolyday(seasonIndex, dayOfSeason) {
  if (dayOfSeason === 5) return APOSTLE_HOLYDAYS[seasonIndex];
  if (dayOfSeason === 50) return FLUX_HOLYDAYS[seasonIndex];
  return null;
}
function toErisian(input = /* @__PURE__ */ new Date(), { orthodoxy = "gregorian", utc = false } = {}) {
  assertOrthodoxy(orthodoxy);
  const greg = toCivil(input, { utc });
  const gDoy = gregorianDayOfYear(greg.year, greg.month, greg.day);
  const leap = isLeapYear(greg.year, orthodoxy);
  const base = { yold: greg.year + YOLD_OFFSET, gregorian: greg, orthodoxy, isLeapYear: leap };
  if (leap && gDoy === ST_TIBS_GREGORIAN_DOY) {
    return Object.freeze({
      ...base,
      isStTibs: true,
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
  }
  const dayOfYear = leap && gDoy > ST_TIBS_GREGORIAN_DOY ? gDoy - 1 : gDoy;
  if (dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError(`Erisian day ${dayOfYear} escaped the 365-day grid. Greyface has been at the code.`);
  }
  const seasonIndex = Math.floor((dayOfYear - 1) / SEASON_LENGTH);
  const dayOfSeason = (dayOfYear - 1) % SEASON_LENGTH + 1;
  const weekdayIndex = (dayOfYear - 1) % WEEK_LENGTH;
  return Object.freeze({
    ...base,
    isStTibs: false,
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
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return n + (["th", "st", "nd", "rd"][n % 10] ?? "th");
}
function mod(a, n) {
  return (a % n + n) % n;
}
function assertOrthodoxy(o) {
  if (!ORTHODOXIES.includes(o)) throw new RangeError(`Unknown orthodoxy "${o}". Schisms available: ${ORTHODOXIES.join(", ")}.`);
}

// src/core/format.js
var DDATE_TODAY_FORMAT = "Today is %{%A, the %e day of %B%} in the YOLD %Y%N%nCelebrate %H";
var DDATE_DATE_FORMAT = "%{%A, %B %d%}, %Y YOLD";
var DEFAULT_FORMAT = DDATE_DATE_FORMAT;
var EXCLAMATIONS = Object.freeze([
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
  const hol = holydays ?? (dd.holyday ? [dd.holyday] : []);
  const tibs = dd.isStTibs;
  let out = "";
  let inBraces = false;
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c !== "%") {
      if (!(inBraces && tibs)) out += c;
      continue;
    }
    const s = fmt[++i];
    if (s === "{") {
      inBraces = true;
      if (tibs) out += ST_TIBS;
      continue;
    }
    if (s === "}") {
      inBraces = false;
      continue;
    }
    if (inBraces && tibs) continue;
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
        out += "\n";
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
var DAY = 86400;
var UNITS = [
  { s: 365 * DAY, one: "year", many: "years" },
  { s: 73 * DAY, one: "season", many: "seasons" },
  { s: 5 * DAY, one: "Erisian week", many: "Erisian weeks" },
  { s: DAY, one: "day", many: "days" }
];
function formatRelative(thenMs, nowMs = Date.now()) {
  const diff = Math.round((thenMs - nowMs) / 1e3);
  const future = diff > 0;
  const abs = Math.abs(diff);
  const wrap = (txt) => future ? `in ${txt}` : `${txt} ago`;
  const n = (v, one, many) => `${v} ${v === 1 ? one : many}`;
  if (abs < 45) return "just now";
  if (abs < 3600) return wrap(n(Math.max(1, Math.round(abs / 60)), "minute", "minutes"));
  if (abs < DAY) return wrap(n(Math.round(abs / 3600), "hour", "hours"));
  let rest = Math.floor(abs / DAY) * DAY;
  const parts = [];
  for (const u of UNITS) {
    const v = Math.floor(rest / u.s);
    if (v > 0) {
      parts.push(n(v, u.one, u.many));
      rest -= v * u.s;
    } else if (parts.length) break;
    if (parts.length === 2) break;
  }
  return wrap(parts.join(" and "));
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
]);
var RANKS = Object.freeze([
  { degree: 1, label: "1st Degree - Legionnaire Disciple", code: "1,i" },
  { degree: 2, label: "2nd Degree - Legionnaire Deacon", code: "2,ii" },
  { degree: 3, label: "3rd Degree - Ordained Priest", code: "5,iv" },
  // the Principia's own example
  { degree: 4, label: "4th Degree - High Priest (Polyfather)", code: "4,iii" },
  // self-designated
  { degree: 5, label: "5th Degree - Pope (Default)", code: "5,v" }
  // self-designated
]);
var DEFAULT_BUREAU = "III(c)";
var DEFAULT_RANK = "5,v";
var RESERVED = /[\/;\n\r]/;
function colonDate(input = /* @__PURE__ */ new Date(), { utc = false } = {}) {
  const { year, month, day } = toCivil(input, { utc });
  const p = (n) => String(n).padStart(2, "0");
  return `${p(month)}:${p(day)}:${p((year % 100 + 100) % 100)}`;
}
var ODD_SEASONS = ["Chs", "Dsc", "Cfn", "Bcy", "Aft"];
function erisianOddDate(input = /* @__PURE__ */ new Date(), { utc = false, orthodoxy = "gregorian" } = {}) {
  const dd = toErisian(input, { utc, orthodoxy });
  return dd.isStTibs ? `Tib${dd.yold}` : `${dd.dayOfSeason}${ODD_SEASONS[dd.seasonIndex]}${dd.yold}`;
}
function buildODD({ bureau = DEFAULT_BUREAU, rank = DEFAULT_RANK, date = /* @__PURE__ */ new Date(), utc = false, randomBureau = false, random = Math.random, dateStyle = "colon", orthodoxy = "gregorian" } = {}) {
  const b = randomBureau ? BUREAUS[Math.floor(random() * BUREAUS.length) % BUREAUS.length].code : String(bureau).trim();
  const r = String(rank).trim();
  if (!b || !r || RESERVED.test(b) || RESERVED.test(r)) {
    throw new RangeError('Bureau and rank may not be empty or contain "/", ";" or newlines. For further information, consult your pineal gland.');
  }
  const d = dateStyle === "erisian" ? erisianOddDate(date, { utc, orthodoxy }) : colonDate(date, { utc });
  return `ODD# ${b}/${r};${d}`;
}

// src/core/intensity.js
var INTENSITY_NAMES = Object.freeze(["Greyface", "Sweetmorn", "Boomtime", "Pungenday", "Prickle-Prickle", "Setting Orange"]);
var FEATURES = Object.freeze({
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
  pomodoro: { level: 3, n: 21, extra: true },
  chao_clock: { level: 3, n: 22, extra: true },
  ddate_title: { level: 3, n: 23, extra: true },
  quinary_badges: { level: 3, n: 24, extra: true },
  typing_heresy: { level: 3, n: 25, extra: true },
  pentabarf_disclaimer: { level: 3, n: 26, extra: true },
  hot_dog_warning: { level: 3, n: 27, extra: true },
  greyface_detector: { level: 3, n: 28, extra: true },
  fives_prover: { level: 3, n: 29, extra: true },
  kallisti_code: { level: 0, n: 30, extra: true },
  // works at any intensity; only Greyface stops it
  fnord_census: { level: 3, n: 31, extra: true },
  extra_macros: { level: 3, n: 32, extra: true },
  // The total conversion: a Look per season, the Erisian tongue, and feasts on holydays.
  erisian_look: { level: 2, n: 33 },
  erisian_tongue: { level: 3, n: 34 },
  holyday_feasts: { level: 2, n: 35 }
});
var FEATURE_COUNT = 35;
function isActive(s, key, { greyface: greyface2 = false, boost = 0, overrides = {} } = {}) {
  if (greyface2) return false;
  const f = FEATURES[key];
  if (!f) return Boolean(s[key]);
  if (key in overrides) return overrides[key];
  const level = Math.max(Number(s.eristic_intensity ?? 5), boost);
  if (level < f.level) return false;
  if (f.extra) return Boolean(s.nobody_asked) && s[key] !== false;
  return s[key] !== false;
}

// src/bd/settings.js
var LOOK_OPTIONS = Object.freeze([
  { label: "Follow the season (Chaos → The Aftermath)", value: "season" },
  { label: "A new Look every Erisian weekday", value: "weekday" },
  { label: "Surprise me every time Discord starts", value: "start" },
  ...LOOKS.map((l) => ({ label: `Always: ${l.name} (${l.season === null ? "St. Tib's" : l.apostle})`, value: l.id }))
]);
var SCHEMA = Object.freeze([
  { id: "chaos", name: "Chaos", settings: [
    { id: "eristic_intensity", type: "slider", min: 0, max: 5, step: 1, value: 5, name: "Eristic Intensity", note: "Five levels of unnecessary. 0 is Greyface.", labels: INTENSITY_NAMES },
    { id: "greyface_hotkey", type: "keybind", value: "Ctrl+Shift+5", name: "Return to Greyface hotkey", note: "Turns every effect off at once. Press again to return." },
    { id: "respect_reduced_motion", type: "switch", value: true, name: "Respect reduced motion", note: "If your OS asks for less motion, spins and rotations become still versions." }
  ] },
  { id: "time", name: "Time", settings: [
    { id: "ddate_timestamps", type: "switch", value: true, name: "ddate timestamps, dividers and <t:> tags", note: "Features 1-3." },
    { id: "ddate_format", type: "text", value: DEFAULT_FORMAT, name: "ddate format", note: "%A %a %B %b %d %e %Y %H %N %n %t %{ %} %. — see README." },
    { id: "leap_year_orthodoxy", type: "dropdown", value: "gregorian", name: "Leap-year orthodoxy", options: [{ label: "Gregorian (modern ddate)", value: "gregorian" }, { label: "Julian (Principia, page 00034)", value: "julian" }] },
    { id: "show_gregorian_tooltip", type: "switch", value: true, name: "Gregorian date on hover", note: "So you can still find a deadline." },
    { id: "discordian_relative_time", type: "switch", value: true, name: "Relative times in Erisian weeks and seasons" },
    { id: "holyday_banners", type: "switch", value: true, name: "Holyday banners" },
    { id: "st_tibs_mode", type: "switch", value: true, name: "St. Tib's anomaly mode" }
  ] },
  { id: "bureaucracy", name: "Bureaucracy", settings: [
    { id: "odd_tools", type: "switch", value: true, name: "ODD# button and context menu" },
    { id: "odd_bureau", type: "dropdown", value: DEFAULT_BUREAU, name: "Bureau", options: BUREAUS.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.code })) },
    { id: "odd_rank", type: "dropdown", value: DEFAULT_RANK, name: "Rank", options: RANKS.map((r) => ({ label: r.label, value: r.code })) },
    { id: "odd_random_bureau", type: "switch", value: false, name: "Random bureau on every stamp" },
    { id: "odd_date_style", type: "dropdown", value: "colon", name: "ODD# date style", options: [{ label: "Colon (11:03:26)", value: "colon" }, { label: "Principia's own (15Aft3192)", value: "erisian" }] },
    { id: "poee_title", type: "text", value: "Pope", name: "Your title", note: "Goes before your name on your Pope Card and in {hail}." },
    { id: "composer_macros", type: "switch", value: true, name: "Composer macros", note: "{ddate} {yold} {odd} {holyday} {hail}" },
    { id: "pope_cards", type: "switch", value: true, name: "Pope Cards on profiles" }
  ] },
  { id: "symbols", name: "Symbols", settings: [
    { id: "sacred_chao", type: "switch", value: true, name: "Sacred Chao icons" },
    { id: "apple_of_discord_hue", type: "color", value: "#ffd700", name: "Apple of Discord hue" },
    { id: "enable_fnords", type: "switch", value: true, name: "Fnords" },
    { id: "see_fnords", type: "switch", value: false, name: "See the fnords" },
    { id: "fnord_rate", type: "slider", min: 0, max: 0.25, step: 0.01, value: 0.05, name: "Fnords per word" },
    { id: "law_of_fives", type: "switch", value: true, name: "Law of Fives highlights" },
    { id: "erisian_look", type: "switch", value: true, name: "Seasonal Looks (the whole theme)", note: "Five Looks, one per season and its apostle, and a sixth for St. Tib's Day." },
    { id: "look_mode", type: "dropdown", value: "season", name: "Which Look", options: LOOK_OPTIONS },
    { id: "look_ornaments", type: "switch", value: true, name: "Textures and ornaments", note: "Off leaves just the colours and fonts." },
    { id: "look_fonts", type: "switch", value: true, name: "Themed fonts", note: "Fonts that ship with Windows, with fallbacks. Nothing is downloaded." },
    { id: "holyday_feasts", type: "switch", value: true, name: "Feasts on holydays", note: "Golden apples rain on the server rail on Apostle and Flux holydays." },
    { id: "erisian_tongue", type: "switch", value: true, name: "The Erisian tongue", note: "Renames Discord's buttons, menus and labels. Message text is never touched. Ctrl+Shift+5 shows the plain words." },
    { id: "tongue_aria", type: "switch", value: false, name: "Rename screen-reader labels too", note: "Off keeps Discord's aria-labels plain, so a screen reader still says what a button does." }
  ] },
  { id: "mindfuck", name: "Mindfuck", settings: [
    { id: "whollydays_active", type: "switch", value: true, name: "Whollyday effects" },
    { id: "custom_whollydays", type: "textarea", value: "[]", name: "Custom whollydays (JSON)", note: '[{"name":"Thraxx Day","season":"Aftermath","day":15,"action":"GOLDEN_APPLE_SHOWER"}]' },
    { id: "enigma_23", type: "switch", value: true, name: "23 Enigma" },
    { id: "enigma_cooldown_s", type: "number", min: 0, max: 2323, value: 23, name: "23 Enigma cooldown (seconds)" },
    { id: "eristic_escalation", type: "switch", value: true, name: "Law of Eristic Escalation" },
    { id: "escalation_decay_min", type: "number", min: 1, max: 525, value: 5, name: "Chaos decay (minutes per level)" },
    { id: "underwear_day", type: "switch", value: true, name: "Multiversal Underwear Day" },
    { id: "snowflake_numerology", type: "switch", value: true, name: "Snowflake numerology" },
    { id: "golden_apple", type: "switch", value: true, name: "The Golden Apple" },
    { id: "nobody_asked", type: "switch", value: true, name: "Things nobody asked for", note: "You know what you did." }
  ] }
]);
var DEFAULTS = Object.freeze(Object.fromEntries(SCHEMA.flatMap((c) => c.settings.map((s) => [s.id, s.value]))));
function loadSettings(env) {
  const saved = env.load("settings", {});
  return { ...DEFAULTS, ...saved && typeof saved === "object" ? saved : {} };
}
function saveSettings(env, settings) {
  env.save("settings", settings);
}
function parseHotkey(str = "Ctrl+Shift+5") {
  const parts = String(str).split("+").map((p) => p.trim().toLowerCase()).filter(Boolean);
  const key = parts.pop() ?? "5";
  const want = { ctrl: parts.includes("ctrl") || parts.includes("control"), shift: parts.includes("shift"), alt: parts.includes("alt"), meta: parts.includes("meta") || parts.includes("cmd") };
  const code = /^\d$/.test(key) ? `Digit${key}` : /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : null;
  return (e) => e.ctrlKey === want.ctrl && e.shiftKey === want.shift && e.altKey === want.alt && e.metaKey === want.meta && (code ? e.code === code : String(e.key).toLowerCase() === key);
}

// src/ui/dom.js
var HIDE = "data-bdd-hidden";
function el(doc, tag, { cls, text, title: title2, attrs, html } = {}) {
  const e = doc.createElement(tag);
  e.classList.add("bdd");
  if (cls) for (const c of [].concat(cls)) e.classList.add(c);
  if (text != null) e.textContent = text;
  if (html != null) e.innerHTML = html;
  if (title2) e.title = title2;
  if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
function within(root, sel) {
  if (!root || root.nodeType !== 1) return [];
  const out = root.matches?.(sel) ? [root] : [];
  return out.concat(Array.from(root.querySelectorAll(sel)));
}
var isOurs = (n) => n?.nodeType === 1 && (n.classList?.contains("bdd") || n.closest?.(".bdd-root"));
function theirText(node) {
  let t = "";
  for (const c of node.childNodes) {
    if (c.nodeType === 3) t += c.nodeValue;
    else if (c.nodeType === 1 && !c.classList.contains("bdd")) t += theirText(c);
  }
  return t;
}
function hide(node, owner) {
  node.setAttribute(HIDE, owner);
}
function sweep(root, sel, { unhide = false } = {}) {
  for (const n of Array.from(root.querySelectorAll(sel))) n.remove();
  if (unhide) for (const n of Array.from(root.querySelectorAll(`[${HIDE}="${unhide}"]`))) n.removeAttribute(HIDE);
}

// src/ui/chao.js
var PENTAGON = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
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
]);
var POPE_TITLES = Object.freeze([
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
  for (const row2 of APPLE_TABLE) {
    if (r < row2.weight) return row2;
    r -= row2.weight;
  }
  return APPLE_TABLE[APPLE_TABLE.length - 1];
}
function appleTimeOfDay(dayKey, earlyMinutes = 0, randomFor = seeded) {
  const minutes = Math.floor(randomFor(`apple:${dayKey}`)() * 24 * 60);
  return Math.max(0, minutes - earlyMinutes) * 6e4;
}
function seeded(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i++) {
    h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353);
    h = h << 13 | h >>> 19;
  }
  let a = h >>> 0;
  return function mulberry32() {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// src/core/fnords.js
function planFnords(messageId, words, seams, rate = 0.05) {
  if (!seams || words <= 0 || rate <= 0) return [];
  const rnd = seeded(`fnord:${messageId}`);
  const expected = words * Math.min(rate, 0.25);
  const n = Math.floor(expected) + (rnd() < expected % 1 ? 1 : 0);
  const out = [];
  for (let i = 0; i < Math.min(n, 23); i++) out.push(Math.floor(rnd() * seams) % seams);
  return out.sort((a, b) => a - b);
}

// src/core/omens.js
function wordCount(text = "") {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}
function enigmaReasons({ content = "", id = "", timestamp } = {}) {
  const reasons = [];
  if (wordCount(content) === 23) reasons.push("WORDS_23");
  if (timestamp != null) {
    const t = new Date(timestamp);
    if (t.getHours() === 23 && t.getMinutes() === 23) reasons.push("TIME_23_23");
  }
  if (String(id).endsWith("23")) reasons.push("SNOWFLAKE_23");
  return reasons;
}
function snowflakeMarks(id = "") {
  const s = String(id);
  if (!/^\d+$/.test(s)) return [];
  const marks = [];
  const sum = s.split("").reduce((a, d) => a + Number(d), 0);
  if (sum % 5 === 0) marks.push({ mark: "PENTAGON", why: `Digits sum to ${sum}, a multiple of 5.` });
  if (s.includes("23")) marks.push({ mark: "APPLE", why: "Contains 23." });
  return marks;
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
  const t = String(text).toLowerCase();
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
]);
var TYPING_HERESIES_PLURAL = Object.freeze([
  "are consulting their pineal glands…",
  "are filing ODDs in triplicate…",
  "are committing acts of Discord…",
  "are arguing about the apple…",
  "are forming a cabal…"
]);
function typingHeresy(original, now = Date.now()) {
  const plural = /\bare typing/i.test(original);
  const list = plural ? TYPING_HERESIES_PLURAL : TYPING_HERESIES;
  const i = Math.floor(now / 5e3) % list.length;
  return original.replace(/\b(is|are) typing(\.\.\.|…)?/i, list[i]);
}

// src/core/fives.js
var SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
function quinary(n) {
  if (!Number.isSafeInteger(n) || n < 0) return String(n);
  return `${n.toString(5)}${SUB[5]}`;
}
var digitSum = (n) => String(Math.abs(n)).replace(/\D/g, "").split("").reduce((a, d) => a + Number(d), 0);
function proveFive(input) {
  const n = Number(input);
  if (!Number.isFinite(n)) return `${input} is not a number, which is exactly the kind of thing a 5 would say.`;
  if (n < 0) return `${n} is −1 × ${-n}, and ${proveFive(-n).replace(/^\S+?(:| is)/, (m0, sep) => sep === ":" ? `${-n}:` : `${-n} is`)}`;
  if (n === 5) return "5 is 5. The Law of Fives rests.";
  if (n === 0) return "0 is 5 × 0. Even nothing obeys.";
  if (Number.isInteger(n) && n % 5 === 0) return `${n} is 5 × ${n / 5}.`;
  if (n === 23) return "23 is 2 + 3, which is 5.";
  if (Number.isInteger(n)) {
    const s = digitSum(n);
    if (s === 5) return `${n}: its digits add up to 5.`;
    if (s % 5 === 0) return `${n}: its digits add up to ${s}, which is 5 × ${s / 5}.`;
    const q = Math.abs(n).toString(5);
    if (q.endsWith("0")) return `${n} is ${q} in base 5, which ends in 0. Obviously.`;
    if (String(Math.abs(n)).includes("5")) return `${n} has a 5 in it. You looked right past it.`;
    if (String(Math.abs(n)).includes("23")) return `${n} contains 23, and 2 + 3 is 5.`;
    const diff = 5 - Math.abs(n) % 5;
    const near = Math.abs(n) + diff;
    if (diff <= 2) return `${n} is ${diff} short of ${near}, and ${near} is 5 × ${near / 5}.`;
    return `${n} is 5 plus the ${Math.abs(n) - 5 === 2 ? "two of you reading this" : `${Math.abs(n) - 5} fnords you can't see`}.`;
  }
  const whole = Math.round(n * 5) / 5;
  if (Math.abs(whole - n) < 1e-9) return `${n} is ${Math.round(n * 5)} fifths.`;
  return `${n} rounds to ${Math.round(n)}, and ${proveFive(Math.round(n)).replace(/^\S+/, "that")}`;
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
]);
var POPE_CARD = Object.freeze({
  lines: ["THE BEARER OF THIS CARD", "IS A GENUINE AND AUTHORIZED", "POPE", "So please Treat Him Right", "GOOD FOREVER"],
  footer: "Genuine and authorized by The HOUSE of APOSTLES of ERIS",
  fine: "Every man, woman and child on this Earth is a genuine and authorized Pope. Reproduce and distribute these cards freely."
});
var PENTABARF = Object.freeze({
  III: "A Discordian is Required during his early Illumination to Go Off Alone & Partake Joyously of a Hot Dog on a Friday.",
  IV: "A Discordian shall Partake of No Hot Dog Buns, for Such was the Solace of Our Goddess when She was Confronted with The Original Snub.",
  V: "A Discordian is Prohibited of Believing What he Reads."
});
function randomPassage(random = Math.random) {
  return PASSAGES[Math.floor(random() * PASSAGES.length) % PASSAGES.length];
}

// src/bd/surfaces.js
var FULL = "%{%A, the %e day of %B%} in the YOLD %Y";
var timeOf = (ms, seconds = false) => new Date(ms).toLocaleTimeString([], seconds ? { hour: "numeric", minute: "2-digit", second: "2-digit" } : { hour: "numeric", minute: "2-digit" });
function erisianFor(ms, ctx) {
  const dd = toErisian(new Date(ms), { orthodoxy: ctx.settings.leap_year_orthodoxy });
  if (ctx.stTibsToday() && ctx.isToday(ms)) {
    return { ...dd, isStTibs: true, weekday: null, weekdayShort: null, season: null, seasonShort: null, dayOfSeason: null, holyday: ST_TIBS };
  }
  return dd;
}
function tooltip(ms, dd, ctx) {
  if (!ctx.settings.show_gregorian_tooltip) return formatDdate(dd, FULL);
  const lines = [formatDdate(dd, FULL), new Date(ms).toLocaleString()];
  if (dd.holyday) lines.push(`Celebrate ${dd.holyday}`);
  const next = ctx.nextObservance();
  if (next) lines.push(next.daysUntil === 0 ? `Today: ${next.name}` : `Next: ${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? "" : "s"}`);
  return lines.join("\n");
}
function ourNext(anchor, cls) {
  for (let n = anchor.nextSibling; n && n.nodeType === 1 && n.classList.contains("bdd"); n = n.nextSibling) {
    if (n.classList.contains(cls)) return n;
  }
  return null;
}
function placeAfter(doc, anchor, cls, key, build, owner = "ts") {
  let ours = ourNext(anchor, cls);
  if (ours && ours.dataset.bddKey === key && anchor.hasAttribute(HIDE)) return ours;
  if (!ours) {
    ours = el(doc, "span", { cls });
    anchor.after(ours);
  }
  build(ours);
  ours.dataset.bddKey = key;
  hide(anchor, owner);
  return ours;
}
var timestamps = {
  id: "timestamps",
  keys: ["ddate_timestamps"],
  scan(root, ctx) {
    const { doc, settings } = ctx;
    for (const time of within(root, SEL.messageTime)) {
      if (time.closest(".bdd") || time.closest('[class*="edited"]')) continue;
      const ms = Date.parse(time.getAttribute("datetime"));
      if (Number.isNaN(ms)) continue;
      const compact = Boolean(time.closest('[class*="compact"]'));
      const key = `${ms}|${compact}|${ctx.renderKey}`;
      placeAfter(doc, time, "bdd-ddate", key, (ours) => {
        const dd = erisianFor(ms, ctx);
        const date = formatDdate(dd, compact ? "%{%a %b %d%}" : settings.ddate_format || DDATE_DATE_FORMAT);
        const outside = dd.isStTibs && ctx.active("st_tibs_mode") ? " · outside time" : "";
        ours.textContent = `${date} · ${timeOf(ms)}${outside}`;
        ours.title = tooltip(ms, dd, ctx);
      });
    }
    for (const sep of within(root, SEL.divider)) {
      const content = Array.from(sep.querySelectorAll(SEL.dividerContent)).find((n) => !n.classList.contains("bdd"));
      if (!content) continue;
      const ms = Date.parse(sep.getAttribute("aria-label") || content.textContent);
      if (Number.isNaN(ms)) continue;
      placeAfter(doc, content, "bdd-ddate-divider", `${ms}|${ctx.renderKey}`, (ours) => {
        const dd = erisianFor(ms, ctx);
        ours.textContent = `~ ${formatDdate(dd, "%{%A, the %e day of %B%}, %Y YOLD")} ~`;
        ours.title = tooltip(ms, dd, ctx);
      });
    }
    for (const content of within(root, SEL.messageContent)) {
      const spans = Array.from(content.querySelectorAll(SEL.markdownTimestamp)).filter((s) => !s.classList.contains("bdd") && !s.querySelector("time"));
      if (!spans.length) continue;
      const li = content.closest(SEL.messageItem);
      const ids = idsFromMessageItem(li);
      const raw = ids ? ctx.env.message(ids.channelId, ids.messageId)?.content : null;
      const tags = raw ? Array.from(raw.matchAll(/<t:(-?\d+)(?::([tTdDfFR]))?>/g)) : [];
      spans.forEach((span, i) => {
        let ms;
        let style;
        if (tags.length === spans.length) {
          ms = Number(tags[i][1]) * 1e3;
          style = tags[i][2] ?? "f";
        } else {
          ms = Date.parse(span.getAttribute("aria-label") || span.textContent);
          style = "f";
        }
        if (!Number.isFinite(ms)) return;
        if (style === "R" && !settings.discordian_relative_time) return;
        const minute = style === "R" ? Math.floor(ctx.now() / 6e4) : 0;
        placeAfter(doc, span, "bdd-ddate", `${ms}|${style}|${minute}|${ctx.renderKey}`, (ours) => {
          const dd = erisianFor(ms, ctx);
          ours.textContent = renderStyle(ms, style, dd, ctx);
          ours.title = tooltip(ms, dd, ctx);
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
      return timeOf(ms, true);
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
    const rate = Number(ctx.settings.fnord_rate) || 0;
    for (const content of within(root, SEL.messageContent)) {
      const id = idFromContent(content);
      if (!id) continue;
      const text = theirText(content);
      const key = `${id}:${text.length}:${rate}`;
      if (content.dataset.bddFnords === key) continue;
      content.querySelectorAll(":scope > .bdd-fnord").forEach((n) => n.remove());
      const theirs = Array.from(content.childNodes).filter((n) => !(n.nodeType === 1 && n.classList.contains("bdd")));
      if (!theirs.length) {
        content.dataset.bddFnords = key;
        continue;
      }
      for (const seam of planFnords(id, wordCount(text), theirs.length, rate)) {
        theirs[seam].after(el(ctx.doc, "span", { cls: "bdd-fnord", text: "fnord", attrs: { "aria-hidden": "true" } }));
      }
      content.dataset.bddFnords = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-fnord", { unhide: false });
    ctx.doc.querySelectorAll("[data-bdd-fnords]").forEach((n) => delete n.dataset.bddFnords);
  }
};
var greyface = {
  id: "greyface",
  keys: ["greyface_detector"],
  scan(root, ctx) {
    for (const content of within(root, SEL.messageContent)) {
      const text = theirText(content);
      const key = String(text.length);
      if (content.dataset.bddGrey === key) continue;
      content.querySelectorAll(":scope > .bdd-greyface").forEach((n) => n.remove());
      const hits = greyfaceHits(text);
      if (hits.length) content.append(el(ctx.doc, "span", { cls: "bdd-greyface", text: "☹", title: `Greyface detected: ${hits.join(", ")}` }));
      content.dataset.bddGrey = key;
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-greyface", { unhide: false });
    ctx.doc.querySelectorAll("[data-bdd-grey]").forEach((n) => delete n.dataset.bddGrey);
  }
};
var snowflakes = {
  id: "snowflakes",
  keys: ["snowflake_numerology"],
  scan(root, ctx) {
    for (const li of within(root, SEL.messageItem)) {
      const ids = idsFromMessageItem(li);
      if (!ids || li.querySelector(".bdd-snowflake")) continue;
      const anchor = li.querySelector(".bdd-ddate") ?? li.querySelector(SEL.messageTime);
      if (!anchor) continue;
      for (const m of snowflakeMarks(ids.messageId).reverse()) {
        anchor.after(el(ctx.doc, "span", { cls: "bdd-snowflake", title: `Snowflake ${ids.messageId}: ${m.why}`, html: m.mark === "APPLE" ? appleSvg({ size: 12, title: m.why }) : pentagonSvg(12) }));
      }
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-snowflake", { unhide: false });
  }
};
var jakeDay = {
  id: "jakeDay",
  keys: ["whollydays_active"],
  enabled: (ctx) => ctx.todayActions().includes("STAMP_ODD_SIGNATURES"),
  scan(root, ctx) {
    const me = ctx.env.currentUser();
    if (!me) return;
    for (const li of within(root, SEL.messageItem)) {
      const ids = idsFromMessageItem(li);
      if (!ids || li.querySelector(".bdd-odd-stamp")) continue;
      const msg = ctx.env.message(ids.channelId, ids.messageId);
      if (msg?.author?.id !== me.id) continue;
      const content = li.querySelector(SEL.messageContent);
      const ms = Date.parse(msg.timestamp ?? "") || ctx.now();
      content?.after(el(ctx.doc, "span", { cls: "bdd-odd-stamp", text: buildODD({ bureau: ctx.settings.odd_bureau, rank: ctx.settings.odd_rank, date: new Date(ms), dateStyle: ctx.settings.odd_date_style }) }));
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-odd-stamp", { unhide: false });
  }
};
var badges = {
  id: "badges",
  keys: ["quinary_badges"],
  scan(root, ctx) {
    for (const badge of within(root, SEL.numberBadge)) {
      const tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      if (!tn) continue;
      const m = /^(\d+)(\+?)$/.exec(tn.nodeValue.trim());
      if (!m) continue;
      const dec = Number(m[1]);
      badge.dataset.bddDec = tn.nodeValue;
      ctx.wrote?.(tn);
      tn.nodeValue = quinary(dec) + m[2];
      badge.title = `${dec}${m[2]} unread, in decimal, if you must`;
    }
  },
  clear(ctx) {
    for (const badge of ctx.doc.querySelectorAll("[data-bdd-dec]")) {
      const tn = Array.from(badge.childNodes).find((n) => n.nodeType === 3);
      if (tn) tn.nodeValue = badge.dataset.bddDec;
      delete badge.dataset.bddDec;
      badge.removeAttribute("title");
    }
  }
};
var heresies = /* @__PURE__ */ new WeakMap();
var touched = /* @__PURE__ */ new Set();
var typing = {
  id: "typing",
  keys: ["typing_heresy"],
  scan(root, ctx) {
    for (const tn of touched) if (!tn.isConnected) {
      touched.delete(tn);
      heresies.delete(tn);
    }
    for (const box of within(root, SEL.typing)) {
      const walker = ctx.doc.createTreeWalker(
        box,
        4
        /* SHOW_TEXT */
      );
      for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
        const rec = heresies.get(tn);
        if (rec && tn.nodeValue === rec.shown) {
          const next = typingHeresy(rec.original, ctx.now());
          if (next !== rec.shown) {
            rec.shown = next;
            ctx.wrote?.(tn);
            tn.nodeValue = next;
          }
          continue;
        }
        if (!/\b(is|are) typing/i.test(tn.nodeValue)) continue;
        const shown = typingHeresy(tn.nodeValue, ctx.now());
        heresies.set(tn, { original: tn.nodeValue, shown });
        touched.add(tn);
        ctx.wrote?.(tn);
        tn.nodeValue = shown;
      }
    }
  },
  clear() {
    for (const tn of touched) {
      const rec = heresies.get(tn);
      if (rec && tn.isConnected && tn.nodeValue === rec.shown) tn.nodeValue = rec.original;
      heresies.delete(tn);
    }
    touched.clear();
  }
};
var embeds = {
  id: "embeds",
  keys: ["pentabarf_disclaimer"],
  scan(root, ctx) {
    for (const embed of within(root, SEL.embed)) {
      if (embed.querySelector(":scope > .bdd-pentabarf")) continue;
      embed.append(el(ctx.doc, "div", { cls: "bdd-pentabarf", text: `Pentabarf V: ${PENTABARF.V}` }));
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-pentabarf", { unhide: false });
  }
};
var popeCards = {
  id: "popeCards",
  keys: ["pope_cards"],
  scan(root, ctx) {
    for (const pop of within(root, SEL.popout)) {
      if (pop.querySelector(".bdd-popecard") || pop.closest(".bdd-popecard")) continue;
      if (pop.parentElement?.closest(SEL.popout)) continue;
      const me = ctx.env.currentUser();
      const mine = Boolean(me?.id && pop.innerHTML.includes(`/${me.id}/`));
      const card = el(ctx.doc, "div", { cls: "bdd-popecard", attrs: { "aria-label": "Pope Card" } });
      card.append(el(ctx.doc, "div", { text: `${POPE_CARD.lines[0]} ${POPE_CARD.lines[1]}` }));
      card.append(el(ctx.doc, "div", { cls: "bdd-popecard-pope", text: POPE_CARD.lines[2] }));
      card.append(el(ctx.doc, "div", { text: `${POPE_CARD.lines[3]} • ${POPE_CARD.lines[4]}` }));
      if (mine) {
        const name = me.globalName ?? me.global_name ?? me.username ?? "";
        card.append(el(ctx.doc, "div", { cls: "bdd-popecard-title", text: `${ctx.settings.poee_title || "Pope"} ${name}`.trim() }));
        const t = ctx.popeTitleToday();
        if (t) card.append(el(ctx.doc, "div", { cls: "bdd-popecard-title", text: `Today: ${t}` }));
      }
      card.append(el(ctx.doc, "div", { cls: "bdd-popecard-fine", text: `${POPE_CARD.footer}. ${POPE_CARD.fine}` }));
      (pop.querySelector('[class*="scroller"]') ?? pop).append(card);
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-popecard", { unhide: false });
  }
};
var chao = {
  id: "chao",
  keys: ["sacred_chao"],
  scan(root, ctx) {
    for (const home of within(root, SEL.homeButton)) {
      if (home.querySelector(".bdd-chao-home")) continue;
      const svg2 = Array.from(home.querySelectorAll("svg")).find((s) => !s.closest(".bdd"));
      if (!svg2) continue;
      hide(svg2, "chao");
      svg2.after(el(ctx.doc, "div", { cls: "bdd-chao-home", html: chaoSvg({ size: 30, title: "Sacred Chao (Home)" }) }));
    }
    for (const sp of within(root, SEL.spinner)) {
      if (sp.closest(".bdd") || sp.querySelector(":scope > .bdd-chao-spinner")) continue;
      for (const c of sp.children) hide(c, "chao");
      sp.append(el(ctx.doc, "span", { cls: "bdd-chao-spinner", html: chaoSvg({ size: 32, title: "Loading, eristically" }) }));
    }
  },
  clear(ctx) {
    sweep(ctx.doc, ".bdd-chao-home, .bdd-chao-spinner", { unhide: "chao" });
  }
};
var ALL_SURFACES = [timestamps, snowflakes, fnords, greyface, jakeDay, badges, typing, embeds, popeCards, chao];

// src/ui/card.js
function showCard(doc, { title: title2, body, footer, ms = 15e3, kind = "info" } = {}) {
  let host = doc.querySelector(".bdd-cards");
  if (!host) {
    host = el(doc, "div", { cls: ["bdd-root", "bdd-cards"] });
    doc.body.appendChild(host);
  }
  while (host.children.length >= 3) host.firstElementChild.remove();
  const card = el(doc, "div", { cls: ["bdd-card", `bdd-card-${kind}`], attrs: { role: "status" } });
  const close = el(doc, "button", { cls: "bdd-card-close", text: "×", title: "Dismiss", attrs: { type: "button", "aria-label": "Dismiss" } });
  close.addEventListener("click", () => card.remove());
  card.append(close);
  if (title2) card.append(el(doc, "div", { cls: "bdd-card-title", text: title2 }));
  if (body) card.append(el(doc, "div", { cls: "bdd-card-body", text: body }));
  if (footer) card.append(el(doc, "div", { cls: "bdd-card-footer", text: footer }));
  host.append(card);
  if (ms > 0) doc.defaultView?.setTimeout(() => card.remove(), ms);
  return card;
}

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
  const errors = [];
  const whollydays = [];
  if (!Array.isArray(list)) return { whollydays, errors: ["custom_whollydays must be a JSON array."] };
  list.forEach((w, i) => {
    const where = `Whollyday #${i + 1}`;
    if (!w || typeof w !== "object") return errors.push(`${where}: not an object.`);
    const name = typeof w.name === "string" ? w.name.trim().slice(0, 100) : "";
    if (!name) return errors.push(`${where}: needs a name.`);
    const season = typeof w.season === "string" ? seasonIndexFromName(w.season) : w.season;
    if (!Number.isInteger(season) || season < 0 || season > 4) return errors.push(`${where} (${name}): unknown season "${w.season}".`);
    if (!Number.isInteger(w.day) || w.day < 1 || w.day > SEASON_LENGTH) return errors.push(`${where} (${name}): day must be 1-73.`);
    const action = w.action ?? "BANNER_ONLY";
    if (!EFFECTS.includes(action)) return errors.push(`${where} (${name}): unknown action "${action}". Try one of ${EFFECTS.join(", ")}.`);
    whollydays.push(Object.freeze({ name, season, day: w.day, action, description: typeof w.description === "string" ? w.description.slice(0, 280) : "" }));
  });
  return { whollydays, errors };
}
function observancesOn(dd, { whollydays = WHOLLYDAYS } = {}) {
  if (dd.isStTibs) return [{ name: ST_TIBS, kind: "st-tibs" }];
  const out = [];
  if (dd.dayOfSeason === 5) out.push({ name: dd.holyday, kind: "apostle", patron: APOSTLES[dd.seasonIndex] });
  if (dd.dayOfSeason === 50) out.push({ name: dd.holyday, kind: "flux", patron: APOSTLES[dd.seasonIndex] });
  for (const w of whollydays) {
    if (w.season === dd.seasonIndex && w.day === dd.dayOfSeason) {
      out.push({ name: w.name, kind: "whollyday", action: w.action, description: w.description });
    }
  }
  return out;
}
function nextObservance(from = /* @__PURE__ */ new Date(), { orthodoxy = "gregorian", utc = false, whollydays = WHOLLYDAYS, includeToday = true, kinds } = {}) {
  const start = daysFromCivil(...Object.values(toCivil(from, { utc })));
  for (let k = includeToday ? 0 : 1; k <= 367; k++) {
    const civil = civilFromDays(start + k);
    const dd = toErisian(civil, { orthodoxy });
    const found = observancesOn(dd, { whollydays }).filter((o) => !kinds || kinds.includes(o.kind));
    if (found.length) return { ...found[0], also: found.slice(1), daysUntil: k, gregorian: civil, erisian: dd };
  }
  return null;
}
function seasonIndexFromName(s) {
  const t = s.trim().toLowerCase().replace(/^the\s+/, "");
  return SEASONS.findIndex((n) => n.toLowerCase().replace(/^the\s+/, "") === t);
}

// src/core/macros.js
var MACROS = Object.freeze(["ddate", "yold", "odd", "holyday", "hail", "d5", "fnord"]);
var PATTERN = /\{(ddate|yold|odd|holyday|hail|d5|fnord)\}/g;
var EXTRA_MACROS = Object.freeze(["d5", "fnord"]);
function expandMacros(text, ctx = {}) {
  const { date = /* @__PURE__ */ new Date(), orthodoxy = "gregorian", format = DEFAULT_FORMAT, random = Math.random, allowed = MACROS } = ctx;
  const expanded = [];
  const segments = splitCode(text);
  const out = segments.map(({ code, s }) => code ? s : s.replace(PATTERN, (_, name) => {
    if (!allowed.includes(name)) return _;
    expanded.push(name);
    const dd = toErisian(date, { orthodoxy });
    switch (name) {
      case "ddate":
        return formatDdate(dd, format);
      case "yold":
        return `${dd.yold} YOLD`;
      case "odd":
        return buildODD({ bureau: ctx.bureau, rank: ctx.rank, date, randomBureau: ctx.randomBureau, dateStyle: ctx.oddDateStyle, orthodoxy, random });
      case "holyday": {
        const obs = observancesOn(dd, { whollydays: ctx.whollydays });
        return obs.length ? obs.map((o) => o.name).join(" and ") : "no holyday today, which is itself suspicious";
      }
      case "hail": {
        const who = [ctx.poeeTitle ?? "Pope", ctx.userName].filter(Boolean).join(" ");
        return `Hail Eris! All Hail Discordia!${who ? ` — ${who}` : ""}`;
      }
      case "d5":
        return `🎲 ${1 + Math.floor(random() * 5) % 5}`;
      case "fnord":
        return "fnord";
      default:
        return _;
    }
  }));
  return { text: out.join(""), expanded };
}
function splitCode(text) {
  const parts = [];
  const re = /```[\s\S]*?```|`[^`\n]*`/g;
  let last = 0, m;
  while (m = re.exec(text)) {
    if (m.index > last) parts.push({ code: false, s: text.slice(last, m.index) });
    parts.push({ code: true, s: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ code: false, s: text.slice(last) });
  return parts;
}

// src/core/escalation.js
var ORDER_WEIGHTS = Object.freeze({ MESSAGE_DELETE: 1, MESSAGE_DELETE_BULK: 3, GUILD_BAN_ADD: 10 });
var MAX_CHAOS = 10;
var POINTS_PER_LEVEL = 5;
function emptyEscalation() {
  return { guilds: {} };
}
function imposeOrder(state, guildId, type, now = Date.now(), count = 1, decayMinutes = 5) {
  const key = guildId ?? "@me";
  const cur = currentPoints(state, key, now, decayMinutes);
  const add = (ORDER_WEIGHTS[type] ?? 1) * Math.min(Math.max(1, count), 5);
  const points = Math.min(cur + add, MAX_CHAOS * POINTS_PER_LEVEL);
  return { guilds: { ...state.guilds, [key]: { points, at: now } } };
}
function currentPoints(state, guildId, now = Date.now(), decayMinutes = 5) {
  const g = state.guilds[guildId ?? "@me"];
  if (!g) return 0;
  const levelsDecayed = Math.floor((now - g.at) / (decayMinutes * 6e4));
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
function resolveLook({ mode = "season", today, tibs = false, startSeed = 0, preview = null, now = Date.now() }) {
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
  const i = LOOK_IDS.indexOf(id);
  return LOOK_IDS[(i + 1) % LOOK_IDS.length];
}

// src/ui/theme.js
var VAR_HOSTS = ":root, html, body, .theme-dark, .theme-light, .theme-darker, .theme-midnight, .visual-refresh";
var VAR_MAP = Object.freeze({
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
});
var FONT_MAP = Object.freeze({ "--font-primary": "primary", "--font-display": "display", "--font-headline": "display", "--font-code": "code" });
function splitSelectors(list) {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const ch of list) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function expandSelector(selector, tokens = THEME_SEL) {
  const m = /[{\u27e6](\w+)[}\u27e7]/.exec(selector);
  if (!m) return [selector];
  const alts = tokens[m[1]];
  if (alts == null) throw new RangeError(`Unknown theme token {${m[1]}}. Add it to THEME_SEL.`);
  return splitSelectors(alts).flatMap((alt) => expandSelector(selector.slice(0, m.index) + alt + selector.slice(m.index + m[0].length), tokens));
}
function expandCss(css2, tokens = THEME_SEL) {
  const clean = css2.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{(\w+)\}/g, "⟦$1⟧");
  const rules = [];
  for (const [, sel, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = splitSelectors(sel).flatMap((s) => expandSelector(s, tokens));
    rules.push(`${selectors.join(",\n")} {${body}}`);
  }
  return rules.join("\n");
}
var TIDY = "{sidebarHeader} h2, {chatTitle} h1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }";
function varsCss(look2, { fonts = true } = {}) {
  const p = look2.palette;
  const lines = Object.entries(VAR_MAP).map(([v, k]) => `  ${v}: ${p[k]} !important;`);
  for (const [k, v] of Object.entries(p)) if (k !== "scheme") lines.push(`  --bdd-l-${k}: ${v};`);
  if (fonts) {
    for (const [v, k] of Object.entries(FONT_MAP)) if (look2.fonts[k]) lines.push(`  ${v}: ${look2.fonts[k]} !important;`);
  }
  lines.push(`  --bdd-l-display: ${look2.fonts.display};`);
  return `${VAR_HOSTS} {
${lines.join("\n")}
}
html { color-scheme: ${p.scheme}; }
::selection { background: ${p.selection}; }
[contenteditable="true"], input, textarea { caret-color: ${p.accent}; }`;
}
function themeCss(look2, { ornaments = true, fonts = true, feast = false, tokens = THEME_SEL } = {}) {
  const parts = [`/* betterDiscordia Look: ${look2.name} (${look2.apostle}) */`, varsCss(look2, { fonts })];
  if (ornaments) parts.push(expandCss(`${look2.ornaments}
${TIDY}`, tokens));
  if (feast) parts.push(expandCss(FEAST_CSS, tokens));
  return parts.join("\n");
}

// src/bd/features.js
function effects(app) {
  const CLASSES = [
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
  ];
  const flag = (cls, on) => {
    if (app.doc.body.classList.contains(cls) !== Boolean(on)) app.doc.body.classList.toggle(cls, Boolean(on));
  };
  const written = /* @__PURE__ */ new Map();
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
      const wholly = active("whollydays_active");
      const t = app.now();
      flag("bdd-still", settings.respect_reduced_motion && app.win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
      flag("bdd-see-fnords", active("enable_fnords") && (settings.see_fnords || (state.seeFnordsUntil ?? 0) > t || wholly && actions.includes("SEE_THE_FNORDS")));
      flag("bdd-fives", active("law_of_fives"));
      flag("bdd-holyday", active("holyday_banners") && app.observancesToday().length > 0);
      flag("bdd-halo", wholly && actions.includes("HALO_SACRED_CHAO"));
      flag("bdd-center-text", wholly && actions.includes("CENTER_ALIGN_TEXT"));
      flag("bdd-defenestrate", wholly && actions.includes("DEFENESTRATE_MODALS"));
      flag("bdd-underwear", active("underwear_day") && (app.isUnderwearDay() || wholly && actions.includes("EXPOSE_UNDERGARMENTS")));
      flag("bdd-chao-spin", !state.greyface && (state.chaoSpinUntil ?? 0) > t);
      const level = active("eristic_escalation") ? chaosLevel(state.escalation, currentLocation(app.win.location).guildId, t, settings.escalation_decay_min) : 0;
      const fx = chaosEffects(level);
      const comic = fx.comicSans || (state.comicUntil ?? 0) > t || wholly && actions.includes("COMIC_SANS");
      flag("bdd-comic-sans", !state.greyface && comic);
      flag("bdd-desaturate", fx.desaturate > 0);
      setVar("--bdd-skew", `${fx.skewDeg}deg`);
      setVar("--bdd-desat", String(fx.desaturate));
      setVar("--bdd-hue", settings.apple_of_discord_hue || "#ffd700");
      flag("bdd-skew", fx.skewDeg !== 0);
      flag("bdd-transform", Boolean(state.rotating));
      state.chaosLevel = level;
    },
    stop() {
      written.clear();
      for (const c of [...CLASSES, "bdd-skew"]) app.doc.body.classList.remove(c);
      const root = app.doc.documentElement.style;
      for (const v of ["--bdd-skew", "--bdd-desat", "--bdd-hue", "--bdd-rot"]) root.removeProperty(v);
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
  let unsub = null;
  let timer = null;
  let timer2 = null;
  let listening = false;
  const fire = (reasons = ["BY_APPLE"], { force = false } = {}) => {
    const t = app.now();
    const cooldown = Number(app.settings.enigma_cooldown_s ?? 23) * 1e3;
    if (!force && t - (app.state.lastEnigma ?? -Infinity) < cooldown) return false;
    app.state.lastEnigma = t;
    const still = app.doc.body.classList.contains("bdd-still");
    const why = REASON_TEXT;
    app.doc.querySelector(".bdd-eris")?.remove();
    const badge = el(app.doc, "div", { cls: ["bdd-root", "bdd-eris"], attrs: { role: "status" }, title: reasons.map((r) => why[r] ?? r).join("; ") });
    badge.innerHTML = `${appleSvg({ size: 23, title: "Eris" })}<span>23 — Hail Eris${still ? " (tilt held still: your system asks for reduced motion)" : ""}</span>`;
    app.doc.body.append(badge);
    app.state.lastEnigmaInfo = { at: t, reasons, tilted: !still };
    const root = app.doc.documentElement.style;
    app.win.clearTimeout(timer);
    app.win.clearTimeout(timer2);
    if (!still) {
      app.state.rotating = true;
      root.setProperty("--bdd-rot", "0deg");
      app.doc.body.classList.add("bdd-transform");
      app.win.requestAnimationFrame(() => app.win.requestAnimationFrame(() => root.setProperty("--bdd-rot", "23deg")));
    }
    timer = app.win.setTimeout(() => {
      root.setProperty("--bdd-rot", "0deg");
      badge.remove();
      timer2 = app.win.setTimeout(() => {
        app.state.rotating = false;
        app.refreshEffects();
      }, 550);
    }, 2300);
    return { tilted: !still };
  };
  return {
    fire,
    start() {
      const d = app.env.dispatcher();
      if (!d) return app.env.pineal("23 Enigma", new Error("Dispatcher not found"), { quiet: true });
      const handler = (action) => app.env.safe("23 Enigma", () => {
        if (!app.active("enigma_23")) return;
        const msg = action?.message;
        if (!msg) return;
        const here = currentLocation(app.win.location).channelId;
        if ((action.channelId ?? msg.channel_id) !== here) return;
        const reasons = enigmaReasons({ content: msg.content, id: msg.id, timestamp: msg.timestamp });
        if (reasons.length) fire(reasons);
      });
      d.subscribe("MESSAGE_CREATE", handler);
      listening = true;
      unsub = () => {
        d.unsubscribe("MESSAGE_CREATE", handler);
        listening = false;
      };
      return void 0;
    },
    /** For the Pineal Scan. */
    status: () => ({ listening, last: app.state.lastEnigmaInfo ?? null }),
    describe: (reasons) => reasons.map((r) => REASON_TEXT[r] ?? r).join("; "),
    stop() {
      unsub?.();
      unsub = null;
      app.win.clearTimeout(timer);
      app.win.clearTimeout(timer2);
      app.doc.documentElement.style.setProperty("--bdd-rot", "0deg");
      app.doc.querySelector(".bdd-eris")?.remove();
      app.state.rotating = false;
    }
  };
}
function escalation(app) {
  const unsubs = [];
  const guildOf = (action) => action.guildId ?? app.env.safe("Escalation", () => app.env.store("ChannelStore")?.getChannel?.(action.channelId)?.guild_id, null) ?? null;
  return {
    start() {
      app.state.escalation = emptyEscalation();
      const d = app.env.dispatcher();
      if (!d) return;
      for (const type of ["MESSAGE_DELETE", "MESSAGE_DELETE_BULK", "GUILD_BAN_ADD"]) {
        const handler = (action) => app.env.safe("Escalation", () => {
          if (!app.active("eristic_escalation")) return;
          const count = type === "MESSAGE_DELETE_BULK" ? action.ids?.length ?? 1 : 1;
          app.state.escalation = imposeOrder(app.state.escalation, guildOf(action), type, app.now(), count, app.settings.escalation_decay_min);
          app.refreshEffects();
        });
        d.subscribe(type, handler);
        unsubs.push(() => d.unsubscribe(type, handler));
      }
    },
    stop() {
      while (unsubs.length) unsubs.pop()();
    }
  };
}
function composer(app) {
  const transform = (content) => {
    let text = content;
    const allowed = [
      ...app.active("composer_macros") ? MACROS.filter((m) => !EXTRA_MACROS.includes(m)) : [],
      ...app.active("extra_macros") ? EXTRA_MACROS : []
    ];
    if (allowed.length) {
      const me = app.env.currentUser();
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
      const friday = new Date(app.now()).getDay() === 5;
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
      const actions = app.env.messageActions();
      const P = app.env.api?.Patcher;
      if (!actions || !P) return app.env.pineal("Composer macros", new Error("MessageActions or Patcher not found"), { quiet: true });
      P.before(app.env.NAME, actions, "sendMessage", (_, args) => app.env.safe("Composer macros", () => {
        const msg = args[1];
        if (msg && typeof msg.content === "string") msg.content = transform(msg.content);
      }));
      P.before(app.env.NAME, actions, "editMessage", (_, args) => app.env.safe("Composer macros", () => {
        const msg = args[2];
        if (msg && typeof msg.content === "string") msg.content = transform(msg.content);
      }));
    }
    // Patcher.unpatchAll(NAME) runs once, in the app's stop().
  };
}
function oddTools(app) {
  let unpatchMenu = null;
  const stamp2 = (date = new Date(app.now())) => buildODD({
    bureau: app.settings.odd_bureau,
    rank: app.settings.odd_rank,
    randomBureau: app.settings.odd_random_bureau,
    dateStyle: app.settings.odd_date_style,
    orthodoxy: app.settings.leap_year_orthodoxy,
    date
  });
  const surface = {
    id: "oddButton",
    keys: ["odd_tools"],
    scan(root) {
      for (const bar of within(root, SEL.chatButtons)) {
        if (bar.querySelector(".bdd-odd-button")) continue;
        const b = el(app.doc, "button", {
          cls: "bdd-odd-button",
          text: "ODD#",
          title: "File an Official Discordian Document (Pentabarf II)",
          attrs: { type: "button", "aria-label": "Insert ODD#" }
        });
        b.addEventListener("click", async (e) => {
          e.preventDefault();
          const r = await app.env.insertText(`${stamp2()} `);
          if (r === "copied") app.env.toast("ODD# copied to your clipboard. Paste it with ceremony.");
        });
        bar.append(b);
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
      const CM = app.env.api?.ContextMenu;
      if (!CM?.patch) return app.env.pineal("ODD# menu", new Error("ContextMenu API not found"), { quiet: true });
      unpatchMenu = CM.patch("message", (tree, props) => app.env.safe("ODD# menu", () => {
        if (!app.active("odd_tools")) return;
        const msg = props?.message;
        const channel = props?.channel;
        if (!msg) return;
        const link = `https://discord.com/channels/${channel?.guild_id ?? "@me"}/${msg.channel_id ?? channel?.id}/${msg.id}`;
        const item = CM.buildItem({
          type: "text",
          id: "bdd-odd",
          label: "Copy as Official Discordian Document",
          action: async () => {
            const ok = await app.env.copy(`${stamp2(new Date(Date.parse(msg.timestamp) || app.now()))} ${link}`);
            app.env.toast(ok ? "Filed. Your document has been received and lost." : "Could not reach the clipboard. Consult your pineal gland.");
          }
        });
        const kids = tree?.props?.children;
        if (Array.isArray(kids)) kids.push(item);
        else if (kids) tree.props.children = [kids, item];
      }));
    },
    stop() {
      unpatchMenu?.();
      unpatchMenu = null;
      surface.clear();
    }
  };
}
function apple(app) {
  const dayKey = (t = app.now()) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  const visibleMessages = () => Array.from(app.doc.querySelectorAll(SEL.messageItem)).filter((li) => {
    const r = li.getBoundingClientRect?.();
    return !r || r.height === 0 || r.bottom > 0 && r.top < (app.win.innerHeight || 1e9);
  });
  const drop = (count = 1) => {
    const lis = visibleMessages().filter((li) => !li.querySelector(".bdd-apple"));
    let dropped = 0;
    for (let i = 0; i < count && lis.length; i++) {
      const li = lis.splice(Math.floor(Math.random() * lis.length), 1)[0];
      const anchor = li.querySelector(".bdd-ddate") ?? li.querySelector(SEL.messageTime) ?? li.querySelector(SEL.messageContent);
      const a = el(app.doc, "span", {
        cls: "bdd-apple",
        title: "KALLISTI — To The Prettiest One. Click to roll the Apple Table.",
        html: appleSvg({ size: 18 }),
        attrs: { role: "button", tabindex: "0" }
      });
      const go = (e) => {
        e.preventDefault();
        e.stopPropagation();
        a.remove();
        outcome(rollApple());
      };
      a.addEventListener("click", go);
      a.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") go(e);
      });
      if (anchor) anchor.after(a);
      else li.append(a);
      dropped++;
    }
    return dropped;
  };
  const outcome = (row2) => app.env.safe("Golden Apple", () => {
    const t = app.now();
    const today = dayKey(t);
    const s = app.state;
    switch (row2.id) {
      case "PRINCIPIA_PASSAGE": {
        const p = randomPassage();
        showCard(app.doc, { title: "The Golden Apple says", body: p.text, footer: p.source, ms: 23e3 });
        break;
      }
      case "FILE_ODD": {
        const odd = app.odd.stamp();
        app.env.copy(odd);
        showCard(app.doc, { title: "Filed", body: `${odd}
Your document has been received and lost.`, footer: "Also on your clipboard." });
        break;
      }
      case "CHAO_SPIN":
        s.chaoSpinUntil = t + 3e3;
        showCard(app.doc, { title: "The Sacred Chao spins", body: "Five times. Hodge one way, Podge the other.", ms: 5e3 });
        break;
      case "NEW_LOOK": {
        const now = app.look.current();
        const others = LOOK_IDS.filter((id2) => id2 !== now && id2 !== "tibs");
        const id = others[Math.floor(Math.random() * others.length)];
        app.look.preview(id, 23 * 6e4);
        break;
      }
      case "SEE_FNORDS":
        s.seeFnordsUntil = t + 23e3;
        showCard(app.doc, { title: "You can see the fnords", body: "For 23 seconds. Do not panic.", ms: 23e3 });
        break;
      case "FLIP_FEATURE": {
        const keys2 = Object.keys(FEATURES).filter((k) => !["golden_apple", "ddate_timestamps"].includes(k));
        const key = keys2[Math.floor(Math.random() * keys2.length)];
        const was = app.active(key);
        s.overrides[key] = { value: !was, until: t + 5 * 6e4 };
        showCard(app.doc, { title: "A feature flipped", body: `Feature ${FEATURES[key].n} (${key}) is ${was ? "off" : "on"} for 5 minutes.` });
        app.reconcile();
        break;
      }
      case "SPLIT_APPLE":
        drop(5);
        showCard(app.doc, { title: "The apple splits", body: "Five apples rolled onto five other messages. Each one is clickable." });
        break;
      case "POPE_TITLE": {
        const title2 = POPE_TITLES[Math.floor(Math.random() * POPE_TITLES.length)];
        s.popeTitle = { day: today, title: title2 };
        app.persist();
        app.rerender();
        showCard(app.doc, { title: "Your new title, for today", body: title2, footer: "See your Pope Card." });
        break;
      }
      case "ENIGMA_NOW":
        app.enigma.fire(["BY_APPLE"], { force: true });
        break;
      case "NOTHING":
        showCard(app.doc, { title: "Nothing happened", body: "Are you sure?" });
        break;
      case "EARLY_APPLE":
        s.earlyApple = { day: dayKey(t + 864e5), minutes: (s.earlyApple?.minutes ?? 0) + 5 };
        app.persist();
        showCard(app.doc, { title: "Noted", body: "Tomorrow's apple arrives 5 minutes earlier." });
        break;
      case "ST_TIBS_MODE":
        s.stTibsDay = today;
        app.persist();
        app.rerender();
        showCard(app.doc, { title: "St. Tib's Day", body: "Today is now outside time. Nothing counts." });
        break;
      case "COMIC_SANS":
        s.comicUntil = t + 23 * 6e4;
        showCard(app.doc, { title: "Comic Sans", body: "For 23 minutes. You were warned by nobody." });
        break;
      default:
        break;
    }
    app.refreshEffects();
    return row2.id;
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
      const t = app.now();
      const today = dayKey(t);
      const d = new Date(t);
      const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const early = app.state.earlyApple?.day === today ? app.state.earlyApple.minutes : 0;
      if (app.state.appleDay !== today && t >= midnight + appleTimeOfDay(today, early)) {
        if (drop(1)) {
          app.state.appleDay = today;
          app.persist();
        }
      }
      if (app.active("whollydays_active") && app.todayActions().includes("GOLDEN_APPLE_SHOWER") && app.state.showerDay !== today) {
        if (drop(5)) {
          app.state.showerDay = today;
          app.persist();
        }
      }
    },
    stop() {
      sweep(app.doc, ".bdd-apple");
    }
  };
}
function keys(app) {
  let buffer = "";
  const editable = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName ?? "") || t.closest?.('[contenteditable="true"], [role="textbox"]'));
  const onKey = (e) => app.env.safe("Hotkeys", () => {
    if (app.hotkey(e)) {
      e.preventDefault();
      app.toggleGreyface();
      return;
    }
    if (editable(e.target) || e.key?.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-8);
    if (buffer === "kallisti" && app.active("kallisti_code")) {
      buffer = "";
      app.state.boostUntil = app.now() + 23e3;
      showCard(app.doc, { title: "KALLISTI", body: "Intensity 5 for 23 seconds. To the prettiest one.", ms: 23e3 });
      app.reconcile();
      app.win.setTimeout(() => app.reconcile(), 23100);
    }
  });
  return {
    start() {
      app.doc.addEventListener("keydown", onKey, true);
    },
    stop() {
      app.doc.removeEventListener("keydown", onKey, true);
    }
  };
}
function prover(app) {
  let tip = null;
  let pending = null;
  let lastToken = "";
  let last = 0;
  const hideTip = () => {
    app.win.clearTimeout(pending);
    pending = null;
    tip?.remove();
    tip = null;
    lastToken = "";
  };
  const tokenAt = (x, y) => {
    const r = app.doc.caretRangeFromPoint?.(x, y);
    const node = r?.startContainer;
    if (!node || node.nodeType !== 3 || !node.parentElement?.closest(SEL.messageContent) || node.parentElement.closest(".bdd")) return null;
    const s = node.nodeValue;
    const i = r.startOffset;
    const re = /-?\d+(?:\.\d+)?/g;
    let m;
    while (m = re.exec(s)) if (i >= m.index && i <= m.index + m[0].length) return m[0];
    return null;
  };
  const onMove = (e) => {
    if (!app.active("fives_prover")) return hideTip();
    if (!e.target?.closest?.(SEL.messageContent)) {
      if (tip || pending) hideTip();
      return;
    }
    const t = app.now();
    if (t - last < 150) return;
    last = t;
    const token = tokenAt(e.clientX, e.clientY);
    if (!token) return hideTip();
    if (token === lastToken && tip) {
      tip.style.left = `${e.clientX + 15}px`;
      tip.style.top = `${e.clientY + 15}px`;
      return;
    }
    hideTip();
    lastToken = token;
    pending = app.win.setTimeout(() => {
      tip = el(app.doc, "div", { cls: ["bdd-root", "bdd-proof"], text: proveFive(token) });
      tip.style.left = `${e.clientX + 15}px`;
      tip.style.top = `${e.clientY + 15}px`;
      app.doc.body.append(tip);
    }, 300);
  };
  return {
    start() {
      app.doc.addEventListener("mousemove", onMove, { passive: true });
    },
    stop() {
      app.doc.removeEventListener("mousemove", onMove);
      hideTip();
    }
  };
}
function title(app) {
  let obs = null;
  let suffix = "";
  const base = () => suffix && app.doc.title.endsWith(suffix) ? app.doc.title.slice(0, -suffix.length) : app.doc.title;
  const apply = () => app.env.safe("ddate title", () => {
    const b = base();
    if (!app.active("ddate_title")) {
      if (suffix) app.doc.title = b;
      suffix = "";
      return;
    }
    const next = ` — ${formatDdate(toErisian(new Date(app.now()), { orthodoxy: app.settings.leap_year_orthodoxy }), "%{%A, %B %d%}")}`;
    if (app.doc.title !== b + next) {
      suffix = next;
      app.doc.title = b + next;
    }
  });
  return {
    tick: apply,
    // No observer on <title>: if Discord also reacts to title changes, the two would ping-pong.
    // The 5-second tick re-applies the suffix instead, at most once per tick.
    start() {
      apply();
    },
    stop() {
      obs?.disconnect();
      obs = null;
      const b = base();
      if (suffix) app.doc.title = b;
      suffix = "";
    }
  };
}
function banner(app) {
  const remove = () => app.doc.querySelector(".bdd-banner")?.remove();
  return {
    tick() {
      const obs = app.active("holyday_banners") ? app.observancesToday() : [];
      const today = app.apple.dayKey();
      if (!obs.length || app.state.bannerDismissed === today) return remove();
      const text = obs.map((o) => o.kind === "st-tibs" ? "Today is St. Tib's Day. It is outside time; nothing counts." : o.kind === "whollyday" ? `Today is ${o.name}. ${o.description ?? ""}`.trim() : `Today is ${o.name}, ${o.kind === "apostle" ? "Apostle Holyday" : "Season Holyday"} of ${o.patron}.`).join(" ");
      const existing = app.doc.querySelector(".bdd-banner");
      if (existing?.dataset.bddKey === `${today}|${text}`) return void 0;
      remove();
      const b = el(app.doc, "div", { cls: ["bdd-root", "bdd-banner"], attrs: { role: "status" } });
      b.dataset.bddKey = `${today}|${text}`;
      b.innerHTML = appleSvg({ size: 20 });
      b.append(el(app.doc, "span", { text }));
      const x = el(app.doc, "button", { text: "×", title: "Dismiss until tomorrow", attrs: { type: "button", "aria-label": "Dismiss" } });
      x.addEventListener("click", () => {
        app.state.bannerDismissed = today;
        app.persist();
        remove();
      });
      b.append(x);
      app.doc.body.append(b);
      return void 0;
    },
    stop: remove
  };
}
function widget(app) {
  const pomo = { phase: "idle", endsAt: 0 };
  const FOCUS = 25 * 6e4;
  const BREAK = 5 * 6e4;
  const mmss = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1e3));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  const render = () => app.env.safe("Panel widget", () => {
    const want = ["chao_clock", "pomodoro", "fnord_census", "erisian_look"].filter((k) => app.active(k));
    let w = app.doc.querySelector(".bdd-panel");
    if (!want.length) {
      w?.remove();
      return;
    }
    const panels = app.doc.querySelector(SEL.panels);
    if (!panels) return;
    if (!w) {
      w = el(app.doc, "div", { cls: ["bdd-root", "bdd-panel"] });
      panels.prepend(w);
    }
    const t = app.now();
    if (pomo.phase !== "idle" && t >= pomo.endsAt) {
      if (pomo.phase === "focus") {
        pomo.phase = "break";
        pomo.endsAt = t + BREAK;
        showCard(app.doc, { title: "Hail Eris", body: "Five minutes of chaos. You have earned them.", ms: 23e3 });
      } else {
        pomo.phase = "idle";
        showCard(app.doc, { title: "Back to the grid", body: "Twenty-five minutes, if you dare.", ms: 15e3 });
      }
    }
    const dd = toErisian(new Date(t), { orthodoxy: app.settings.leap_year_orthodoxy });
    const next = app.nextObservance();
    const parts = [];
    if (want.includes("chao_clock")) {
      parts.push([
        "clock",
        `${formatDdate(dd, "%{%a, %b %d%}, %Y")} · ${new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
        next ? next.daysUntil ? `${next.name} in ${next.daysUntil} day${next.daysUntil === 1 ? "" : "s"}` : `Today: ${next.name}` : ""
      ]);
    }
    if (want.includes("pomodoro")) {
      parts.push([
        "pomodoro",
        pomo.phase === "idle" ? "🍎 25:00" : `${pomo.phase === "focus" ? "🍎" : "🌭"} ${mmss(pomo.endsAt - t)}`,
        pomo.phase === "idle" ? "Start a 5 × 5 minute Erisian Pomodoro" : "Click to stop"
      ]);
    }
    if (want.includes("fnord_census")) {
      const n = app.doc.querySelectorAll(".bdd-fnord").length;
      parts.push(["census", `Fnords on screen: ${n}`, "You still can't see them."]);
    }
    const look2 = want.includes("erisian_look") ? lookById(app.look?.current?.()) : null;
    if (look2) parts.push(["look", `Look: ${look2.name}`, look2.season === null ? look2.motto : `${look2.apostle} presides. ${look2.motto}`]);
    const sig = JSON.stringify(parts);
    if (w.dataset.bddKey === sig) return;
    w.dataset.bddKey = sig;
    w.textContent = "";
    for (const [kind, text, hint] of parts) {
      const row2 = el(app.doc, "div", { cls: "bdd-panel-row" });
      if (kind === "clock") {
        row2.insertAdjacentHTML("beforeend", chaoSvg({ size: 16 }));
        row2.append(el(app.doc, "span", { cls: "bdd-panel-clock", text, title: hint }));
      }
      if (kind === "pomodoro") {
        const b = el(app.doc, "button", { cls: "bdd-pomodoro", text, title: hint, attrs: { type: "button" } });
        b.addEventListener("click", () => {
          if (pomo.phase === "idle") {
            pomo.phase = "focus";
            pomo.endsAt = app.now() + FOCUS;
          } else pomo.phase = "idle";
          w.dataset.bddKey = "";
          render();
        });
        row2.append(b);
      }
      if (kind === "census") row2.append(el(app.doc, "span", { cls: "bdd-census", text, title: hint }));
      if (kind === "look") row2.append(el(app.doc, "span", { cls: "bdd-census", text, title: hint }));
      w.append(row2);
    }
  });
  return { pomo, tick: render, stop() {
    app.doc.querySelector(".bdd-panel")?.remove();
  } };
}
function look(app) {
  let applied = null;
  let shownId = null;
  const startSeed = `${app.now()}`;
  const html = () => app.doc.documentElement;
  const setClasses = (id) => {
    const cl = html().classList;
    for (const c of Array.from(cl)) if (c.startsWith("bdd-look-")) cl.remove(c);
    if (id) {
      cl.add("bdd-look", `bdd-look-${id}`);
    } else cl.remove("bdd-look");
  };
  const current = () => {
    const s = app.settings;
    return resolveLook({ mode: s.look_mode, today: app.today(), tibs: app.stTibsToday(), startSeed, preview: app.state.lookPreview, now: app.now() });
  };
  const remove = () => {
    if (!applied) return;
    app.env.removeStyle("look");
    setClasses(null);
    applied = null;
    shownId = null;
  };
  const tick = () => app.env.safe("Looks", () => {
    if (!app.active("erisian_look")) return remove();
    const s = app.settings;
    const id = current();
    const lk = lookById(id);
    if (!lk) return remove();
    const feast = app.active("holyday_feasts") && isFeast(app.today());
    const key = `${id}|${s.look_ornaments}|${s.look_fonts}|${feast}`;
    if (key === applied) return void 0;
    app.env.addStyle("look", themeCss(lk, { ornaments: s.look_ornaments !== false, fonts: s.look_fonts !== false, feast }));
    setClasses(id);
    applied = key;
    const previewing = (app.state.lookPreview?.until ?? 0) > app.now();
    if (app.state.lookAnnounced == null && !app.state.welcomed) app.state.lookAnnounced = id;
    if (shownId !== id && !previewing && app.state.lookAnnounced !== id) {
      app.state.lookAnnounced = id;
      app.persist();
      showCard(app.doc, {
        title: lk.season === null ? "Time stops" : `The Look turns: ${lk.name}`,
        body: lk.motto,
        footer: lk.season === null ? "Outside Time, until tomorrow." : `${lk.apostle} presides.`,
        ms: 15e3
      });
    }
    shownId = id;
    return void 0;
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
      app.state.lookPreview = { id, until: app.now() + ms };
      tick();
      const lk = lookById(id);
      showCard(app.doc, { title: `Trying on: ${lk.name}`, body: lk.motto, footer: `For ${Math.round(ms / 6e4)} minutes. Then the season resumes.`, ms: 8e3 });
    },
    endPreview() {
      app.state.lookPreview = null;
      tick();
    },
    start: tick,
    stop: remove
  };
}

// src/ui/styles.js
function css({ hue = "#ffd700" } = {}) {
  return `
:root { --bdd-hue: ${hue}; --bdd-red: #ff0055; --bdd-rot: 0deg; --bdd-skew: 0deg; --bdd-desat: 0; }
[data-bdd-hidden] { display: none !important; }
.bdd { box-sizing: border-box; }

/* 1-3: ddate text */
.bdd-ddate { cursor: help; }
.bdd-ddate-divider { font-weight: 600; font-size: 12px; padding: 0 5px; }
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
.bdd-settings { color: var(--text-normal, #dbdee1); font-size: 14px; display: flex; flex-direction: column; gap: 15px; }
.bdd-settings fieldset { border: 1px solid rgba(255,255,255,.1); border-radius: 10px; padding: 10px 15px; display: flex; flex-direction: column; gap: 10px; }
.bdd-settings legend { color: var(--bdd-hue); font-weight: 700; padding: 0 5px; }
.bdd-setting { display: grid; grid-template-columns: 1fr auto; gap: 5px 15px; align-items: center; }
.bdd-setting-note { grid-column: 1 / -1; font-size: 12px; opacity: .65; }
.bdd-setting input[type=text], .bdd-setting textarea, .bdd-setting select, .bdd-setting input[type=number] { background: rgba(0,0,0,.25); color: inherit; border: 1px solid rgba(255,255,255,.15); border-radius: 5px; padding: 5px; font: inherit; }
.bdd-setting textarea { grid-column: 1 / -1; min-height: 75px; font-family: monospace; font-size: 12px; }
.bdd-setting-error { grid-column: 1 / -1; color: var(--bdd-red); font-size: 12px; white-space: pre-line; }
.bdd-tools { display: flex; gap: 10px; flex-wrap: wrap; }
.bdd-tools button { background: rgba(255,215,0,.12); color: inherit; border: 1px solid var(--bdd-hue); border-radius: 5px; padding: 5px 10px; cursor: pointer; }
.bdd-scan { font-family: monospace; font-size: 12px; white-space: pre; overflow-x: auto; background: rgba(0,0,0,.25); padding: 10px; border-radius: 5px; }
`;
}

// src/ui/panel.js
function buildPanel(app) {
  const { doc } = app;
  const root = el(doc, "div", { cls: ["bdd-root", "bdd-settings"] });
  const head = el(doc, "div", { cls: "bdd-panel-row" });
  head.insertAdjacentHTML("beforeend", chaoSvg({ size: 40 }));
  const headText = el(doc, "div");
  headText.append(el(doc, "div", { text: "betterDiscordia", attrs: { style: "font-weight:800;font-size:18px;color:var(--bdd-hue)" } }));
  headText.append(el(doc, "div", { text: formatDdate(app.today(), DDATE_TODAY_FORMAT), attrs: { style: "opacity:.75;white-space:pre-line" } }));
  head.append(headText);
  root.append(head);
  for (const cat of SCHEMA) {
    const fs = el(doc, "fieldset");
    fs.append(el(doc, "legend", { text: cat.name }));
    for (const s of cat.settings) fs.append(row(app, s));
    root.append(fs);
  }
  const tools = el(doc, "fieldset");
  tools.append(el(doc, "legend", { text: "Pineal tools" }));
  const bar = el(doc, "div", { cls: "bdd-tools" });
  const out = el(doc, "div", { cls: "bdd-scan", text: "Run a Pineal Scan to see which parts of Discord betterDiscordia can find." });
  const button = (label, fn) => {
    const b = el(doc, "button", { text: label, attrs: { type: "button" } });
    b.addEventListener("click", () => app.env.safe(label, fn));
    bar.append(b);
  };
  button("Pineal Scan", () => {
    out.textContent = app.pinealScan();
  });
  button("Copy the scan", async () => {
    const text = app.pinealScan();
    out.textContent = text;
    out.textContent = await app.env.copy(text) ? `Copied to the clipboard.

${text}` : text;
  });
  button("Roll the Apple Table", () => {
    const r = rollApple();
    out.textContent = `Rolled: ${r.label}`;
    app.apple.outcome(r);
  });
  button("Drop an apple", () => {
    out.textContent = app.apple.drop(1) ? "An apple has landed on a message." : "No messages on screen to land on.";
  });
  button("Fire the 23 Enigma", () => {
    const r = app.enigma.fire(["BY_REQUEST"], { force: true });
    out.textContent = r?.tilted ? "The 23 Enigma fired: Discord tilts 23° for 2.3 seconds." : 'The 23 Enigma fired, but the tilt is held still: your system asks for reduced motion and "Respect reduced motion" is on (in the Chaos section).';
  });
  button("A Principia passage", () => {
    const p = randomPassage();
    showCard(doc, { title: "Principia Discordia", body: p.text, footer: p.source, ms: 23e3 });
  });
  button("Try on the next Look", () => {
    const id = nextLook(app.look.current());
    app.look.preview(id, 5 * 6e4);
    out.textContent = `Trying on ${lookById(id)?.name} for 5 minutes.`;
  });
  button("Back to the season", () => {
    app.look.endPreview();
    out.textContent = `Back to ${lookById(app.look.current())?.name}.`;
  });
  button("Toggle Greyface", () => app.toggleGreyface());
  tools.append(bar, out);
  root.append(tools);
  return root;
}
function row(app, s) {
  const { doc } = app;
  const value = app.settings[s.id];
  const wrap = el(doc, "label", { cls: "bdd-setting" });
  const name = el(doc, "span", { text: s.name });
  wrap.append(name);
  let input;
  const err = el(doc, "div", { cls: "bdd-setting-error" });
  const set = (v) => app.updateSetting(s.id, v);
  switch (s.type) {
    case "switch":
      input = el(doc, "input", { attrs: { type: "checkbox" } });
      input.checked = Boolean(value);
      input.addEventListener("change", () => set(input.checked));
      break;
    case "slider": {
      input = el(doc, "span", { cls: "bdd-panel-row" });
      const range = el(doc, "input", { attrs: { type: "range", min: s.min, max: s.max, step: s.step } });
      range.value = value;
      const label = el(doc, "span", { text: s.labels ? `${value} ${s.labels[value] ?? ""}` : String(value) });
      range.addEventListener("input", () => {
        label.textContent = s.labels ? `${range.value} ${s.labels[range.value] ?? ""}` : range.value;
      });
      range.addEventListener("change", () => set(Number(range.value)));
      input.append(range, label);
      break;
    }
    case "number":
      input = el(doc, "input", { attrs: { type: "number", min: s.min, max: s.max } });
      input.value = value;
      input.addEventListener("change", () => {
        const n = Number(input.value);
        if (Number.isFinite(n)) set(Math.min(s.max ?? n, Math.max(s.min ?? n, n)));
      });
      break;
    case "color":
      input = el(doc, "input", { attrs: { type: "color" } });
      input.value = value;
      input.addEventListener("change", () => set(input.value));
      break;
    case "dropdown":
      input = el(doc, "select");
      for (const o of s.options) {
        const opt = el(doc, "option", { text: o.label, attrs: { value: o.value } });
        if (o.value === value) opt.selected = true;
        input.append(opt);
      }
      input.addEventListener("change", () => set(input.value));
      break;
    case "keybind":
      input = el(doc, "input", { attrs: { type: "text", spellcheck: "false" } });
      input.value = value;
      input.addEventListener("change", () => {
        try {
          parseHotkey(input.value);
          err.textContent = "";
          set(input.value);
        } catch {
          err.textContent = "Not a hotkey. Try Ctrl+Shift+5.";
        }
      });
      break;
    case "textarea":
      input = el(doc, "textarea", { attrs: { spellcheck: "false" } });
      input.value = value;
      input.addEventListener("change", () => {
        if (s.id === "custom_whollydays") {
          let parsed;
          try {
            parsed = JSON.parse(input.value || "[]");
          } catch (e) {
            err.textContent = `Not valid JSON: ${e.message}`;
            return;
          }
          const { whollydays, errors } = validateWhollydays(parsed);
          err.textContent = errors.length ? `${errors.join("\n")}
(${whollydays.length} accepted)` : `${whollydays.length} whollyday${whollydays.length === 1 ? "" : "s"} accepted.`;
        }
        set(input.value);
      });
      break;
    case "text":
    default:
      input = el(doc, "input", { attrs: { type: "text", spellcheck: "false" } });
      input.value = value;
      input.addEventListener("change", () => set(input.value));
  }
  wrap.append(input);
  if (s.note) wrap.append(el(doc, "span", { cls: "bdd-setting-note", text: s.note }));
  wrap.append(err);
  if (s.id === "eristic_intensity") wrap.title = INTENSITY_NAMES.map((n, i) => `${i}: ${n}`).join("\n");
  return wrap;
}

// src/bd/app.js
var PERSISTED = ["greyface", "appleDay", "showerDay", "earlyApple", "popeTitle", "stTibsDay", "bannerDismissed", "welcomed", "lookAnnounced"];
function createApp(api = globalThis.BdApi, { win = globalThis, now = () => Date.now() } = {}) {
  const env = createEnv(api, win);
  const doc = win.document;
  const app = { env, doc, win, now, renderKey: 0, NAME };
  app.settings = loadSettings(env);
  const saved = env.load("state", {}) ?? {};
  app.state = { greyface: false, overrides: {}, escalation: { guilds: {} }, ...Object.fromEntries(PERSISTED.filter((k) => k in saved).map((k) => [k, saved[k]])) };
  app.persist = () => env.save("state", Object.fromEntries(PERSISTED.map((k) => [k, app.state[k]])));
  let hotkey = parseHotkey(app.settings.greyface_hotkey);
  app.hotkey = (e) => hotkey(e);
  app.active = (key) => {
    const t = now();
    const overrides = {};
    for (const [k, o] of Object.entries(app.state.overrides)) {
      if (o.until > t) overrides[k] = o.value;
      else delete app.state.overrides[k];
    }
    return isActive(app.settings, key, { greyface: app.state.greyface, boost: (app.state.boostUntil ?? 0) > t ? 5 : 0, overrides });
  };
  const dayKey = (t = now()) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  let cache = { key: "" };
  const daily = () => {
    const key = `${dayKey()}|${app.renderKey}|${app.active("whollydays_active")}`;
    if (cache.key === key) return cache;
    const orthodoxy = app.settings.leap_year_orthodoxy;
    const wholly = app.active("whollydays_active") ? app.whollydays() : [];
    const today = toErisian(new Date(now()), { orthodoxy });
    cache = {
      key,
      today,
      observances: observancesOn(today, { whollydays: wholly }),
      next: nextObservance(new Date(now()), { orthodoxy, whollydays: wholly })
    };
    return cache;
  };
  let customCache = { src: null, list: [] };
  app.whollydays = () => {
    const src = app.settings.custom_whollydays ?? "[]";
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
  };
  app.today = () => daily().today;
  app.observancesToday = () => daily().observances;
  app.todayActions = () => daily().observances.filter((o) => o.kind === "whollyday").map((o) => o.action);
  app.nextObservance = () => daily().next;
  app.isUnderwearDay = () => {
    const d = daily().today;
    return d.seasonIndex === 3 && d.dayOfSeason === 3;
  };
  app.isToday = (ms) => dayKey(ms) === dayKey();
  app.stTibsToday = () => app.state.stTibsDay === dayKey() && app.active("st_tibs_mode");
  app.popeTitleToday = () => app.state.popeTitle?.day === dayKey() ? app.state.popeTitle.title : null;
  const fx = effects(app);
  app.enigma = enigma(app);
  app.odd = oddTools(app);
  app.apple = apple(app);
  app.composer = composer(app);
  const features = {
    fx,
    enigma: app.enigma,
    escalation: escalation(app),
    composer: app.composer,
    odd: app.odd,
    apple: app.apple,
    keys: keys(app),
    prover: prover(app),
    title: title(app),
    banner: banner(app),
    widget: widget(app),
    look: look(app)
  };
  app.look = features.look;
  app.widget = features.widget;
  let fxQueued = false;
  app.refreshEffects = () => {
    if (fxQueued) return;
    fxQueued = true;
    (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(() => {
      fxQueued = false;
      env.safe("Effects", () => fx.tick());
    });
  };
  app.tongue = createTongue();
  const surfaces = [...ALL_SURFACES, app.odd.surface, app.tongue];
  const wasOn = /* @__PURE__ */ new Map();
  const surfaceOn = (s) => s.keys.some((k) => app.active(k)) && (s.enabled ? s.enabled(app) : true);
  const scanAll = (root) => {
    for (const s of surfaces) if (wasOn.get(s)) env.safe(`Surface ${s.id}`, () => s.scan(root, app));
  };
  app.reconcile = () => {
    for (const s of surfaces) {
      const on = surfaceOn(s);
      if (!on && wasOn.get(s)) env.safe(`Surface ${s.id}`, () => s.clear(app));
      wasOn.set(s, on);
    }
    if (doc.body) scanAll(doc.body);
    env.safe("Effects", () => fx.tick());
    for (const f of [features.look, features.widget, features.title, features.banner, features.apple]) env.safe("Tick", () => f.tick?.());
  };
  app.rerender = () => {
    app.renderKey++;
    app.reconcile();
  };
  let observer = null;
  const pending = /* @__PURE__ */ new Set();
  const selfWrites = /* @__PURE__ */ new WeakSet();
  app.wrote = (textNode) => {
    selfWrites.add(textNode);
    win.setTimeout(() => selfWrites.delete(textNode), 0);
  };
  let scheduled = false;
  const clock = () => win.performance?.now?.() ?? Date.now();
  app.stats = { flushes: 0, totalMs: 0, maxMs: 0, deferred: 0, since: now() };
  const flush = () => {
    scheduled = false;
    const t0 = clock();
    const roots = pending.size > 150 ? [doc.body] : Array.from(pending);
    pending.clear();
    for (let i = 0; i < roots.length; i++) {
      if (roots[i].isConnected) scanAll(roots[i]);
      if (clock() - t0 > 8 && i < roots.length - 1) {
        for (const r of roots.slice(i + 1)) pending.add(r);
        app.stats.deferred++;
        schedule();
        break;
      }
    }
    const ms = clock() - t0;
    app.stats.flushes++;
    app.stats.totalMs += ms;
    app.stats.maxMs = Math.max(app.stats.maxMs, ms);
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    (win.requestAnimationFrame ?? ((f) => win.setTimeout(f, 16)))(flush);
  };
  const ITEM = [SEL.divider, SEL.messageItem, SEL.popout, SEL.homeButton, SEL.typing].join(", ");
  const add = (node) => {
    const elmt = node?.nodeType === 1 ? node : node?.parentElement;
    if (!elmt || isOurs(elmt)) return;
    pending.add(elmt.closest?.(ITEM) ?? elmt);
  };
  const onMutations = (records) => {
    for (const m of records) {
      if (m.type === "characterData" || m.type === "attributes") {
        if (!selfWrites.has(m.target)) add(m.target);
        continue;
      }
      const theirs = (n) => !(n.nodeType === 1 && isOurs(n));
      const added = Array.from(m.addedNodes).filter(theirs);
      const removed = Array.from(m.removedNodes).filter(theirs);
      if (!added.length && !removed.length) continue;
      if (!isOurs(m.target)) add(m.target);
      for (const n of added) add(n);
    }
    if (pending.size) schedule();
  };
  let ticker = null;
  let beat = 0;
  let lastDay = dayKey();
  const tick = () => env.safe("Tick", () => {
    beat++;
    features.widget.tick();
    if (beat % 5 !== 0) return;
    if (dayKey() !== lastDay) {
      lastDay = dayKey();
      app.renderKey++;
    }
    app.reconcile();
  });
  app.toggleGreyface = () => {
    app.state.greyface = !app.state.greyface;
    app.persist();
    app.reconcile();
    if (app.state.greyface) {
      env.toast(`Greyface engaged. Order is restored, for now. ${app.settings.greyface_hotkey} to return to Chaos.`, "info");
    } else {
      showCard(doc, { title: "Hail Eris", body: "Greyface disengaged. Chaos restored.", ms: 5e3 });
    }
  };
  app.updateSetting = (id, value) => {
    app.settings = { ...app.settings, [id]: value };
    saveSettings(env, app.settings);
    if (id === "greyface_hotkey") hotkey = parseHotkey(value);
    if (id === "apple_of_discord_hue") env.addStyle("main", css({ hue: value }));
    app.rerender();
  };
  app.panel = () => buildPanel(app);
  app.pinealScan = () => {
    const lines = [];
    const dd = app.today();
    lines.push(formatDdate(dd, DDATE_TODAY_FORMAT));
    lines.push(`Intensity ${app.settings.eristic_intensity} (${INTENSITY_NAMES[app.settings.eristic_intensity] ?? "?"})${app.state.greyface ? ", GREYFACE ENGAGED" : ""}`);
    const on = Object.keys(FEATURES).filter((k) => app.active(k));
    lines.push(`Features running: ${on.length} of ${Object.keys(FEATURES).length}`);
    const st = app.stats;
    const mins = Math.max(1 / 60, (now() - st.since) / 6e4);
    lines.push(`Cost: ${st.flushes} scans in ${mins.toFixed(1)} min, avg ${(st.totalMs / Math.max(1, st.flushes)).toFixed(2)} ms, worst ${st.maxMs.toFixed(1)} ms, ${st.deferred} deferred`);
    lines.push(`Memory: ${win.performance?.memory ? `${Math.round(win.performance.memory.usedJSHeapSize / 1048576)} MB used of ${Math.round(win.performance.memory.jsHeapSizeLimit / 1048576)} MB` : "not reported"}`);
    lines.push("", "Discord surfaces found on screen right now:");
    for (const [k, sel] of Object.entries(SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    lines.push("", "Discord internals:");
    const check = (label, ok) => lines.push(`  ${label.padEnd(18)} ${ok ? "found" : "MISSING"}`);
    check("Dispatcher", env.dispatcher());
    check("MessageActions", env.messageActions());
    check("MessageStore", env.store("MessageStore"));
    check("UserStore", env.store("UserStore"));
    check("ChannelStore", env.store("ChannelStore"));
    check("ComponentDispatch", env.componentDispatch());
    check("BdApi.Patcher", api?.Patcher);
    check("BdApi.ContextMenu", api?.ContextMenu?.patch);
    check("BdApi.Data", api?.Data);
    lines.push("", "The 23 Enigma:");
    const en = app.enigma.status();
    const still = Boolean(app.settings.respect_reduced_motion && win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    lines.push(`  watching messages  ${en.listening ? "yes (this channel only)" : "NO: Dispatcher missing, so only the button and the Apple can fire it"}`);
    lines.push(`  tilt               ${!app.active("enigma_23") ? "off (feature off, or intensity below 4)" : still ? "held still: the system asks for reduced motion (Chaos › Respect reduced motion)" : "on"}`);
    lines.push(`  last fired         ${en.last ? `${Math.round((app.now() - en.last.at) / 6e4)} min ago, by ${app.enigma.describe(en.last.reasons)}${en.last.tilted ? "" : ", without the tilt"}` : "not this session"}`);
    lines.push("  fires on           a 23-word message, one sent at 23:23, or one whose ID ends in 23");
    lines.push("", "The Look:");
    const lk = app.active("erisian_look") ? lookById(app.look.current()) : null;
    lines.push(`  ${lk ? `${lk.name} (${lk.season === null ? "St. Tib's" : lk.apostle}), mode "${app.settings.look_mode}"` : "off"}`);
    for (const [k, sel] of Object.entries(THEME_SEL)) lines.push(`  ${k.padEnd(18)} ${String(doc.querySelectorAll(sel).length).padStart(4)}`);
    if (lk) {
      const side = doc.querySelector(THEME_SEL.sidebar);
      const got = side ? win.getComputedStyle?.(side)?.backgroundColor : null;
      lines.push(`  sidebar colour     ${got ?? "no sidebar on screen"}${got ? `, the Look wants ${lk.palette.base}` : ""}`);
    }
    lines.push(`  Erisian tongue     ${app.active("erisian_tongue") ? `${app.tongue.stats.renamed} labels renamed this session` : "off"}`);
    if (app.safeStart) lines.push("", "Started in Greyface: the previous start did not survive 23 seconds.");
    const show = (title2, log) => {
      if (!log.length) return;
      lines.push("", title2);
      for (const e of log.slice(0, 10)) lines.push(`  ${new Date(e.at).toLocaleString()} ${e.feature}: ${e.message}`, ...e.stack ? e.stack.split("\n").slice(1, 3).map((l) => `      ${l.trim()}`) : []);
    };
    show("Pineal events this session:", env.pinealLog);
    show("Pineal events from the previous session:", env.previousPinealLog);
    return lines.join("\n");
  };
  const engageGreyface = (title2, body) => {
    if (!app.state.greyface) {
      app.state.greyface = true;
      app.persist();
      app.reconcile();
    }
    showCard(doc, { kind: "warning", title: title2, body, footer: `${app.settings.greyface_hotkey} to try Chaos again. Details in the Pineal Scan.`, ms: 0 });
  };
  env.onMeltdown = (feature) => engageGreyface(
    "betterDiscordia returned to Greyface",
    `23 errors in 23 seconds (last: ${feature}). Everything is switched off so Discord stays usable.`
  );
  const ours = (x) => /betterDiscordia/i.test(String(x?.stack ?? x?.filename ?? x ?? ""));
  const onError = (e) => {
    if (ours(e.error) || ours(e.filename)) env.pineal("Uncaught", e.error ?? e.message, { quiet: true });
  };
  const onRejection = (e) => {
    if (ours(e.reason)) env.pineal("Uncaught (async)", e.reason, { quiet: true });
  };
  let bootTimer = null;
  app.start = () => {
    const booting = env.load("booting", null);
    app.safeStart = Boolean(booting && now() - booting < 24 * 36e5);
    env.save("booting", now());
    bootTimer = win.setTimeout(() => env.save("booting", null), 23e3);
    if (app.safeStart && !app.state.greyface) {
      app.state.greyface = true;
      app.persist();
      win.setTimeout(() => showCard(doc, {
        kind: "warning",
        title: "betterDiscordia started in Greyface",
        body: "Discord didn't survive the plugin's last start, so everything is off for now.",
        footer: `${app.settings.greyface_hotkey} to try Chaos again. The Pineal Scan shows what went wrong.`,
        ms: 0
      }), 1500);
    }
    win.addEventListener("error", onError);
    win.addEventListener("unhandledrejection", onRejection);
    env.addStyle("main", css({ hue: app.settings.apple_of_discord_hue }));
    for (const [name, f] of Object.entries(features)) env.safe(`Start ${name}`, () => f.start?.());
    if (win.MutationObserver && doc.body) {
      observer = new win.MutationObserver(onMutations);
      observer.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["datetime", "aria-label", "placeholder"] });
    }
    app.reconcile();
    ticker = win.setInterval(tick, 1e3);
    if (!app.state.welcomed) {
      app.state.welcomed = true;
      app.persist();
      showCard(doc, {
        title: "betterDiscordia is on. Hail Eris.",
        body: `${formatDdate(app.today(), DDATE_TODAY_FORMAT)}. ${FEATURE_COUNT} features are running, none of them necessary.${app.active("erisian_look") ? ` Today's Look: ${lookById(app.look.current())?.name}.` : ""}`,
        footer: `${app.settings.greyface_hotkey} returns you to Greyface. Settings are in BetterDiscord's plugin list.`,
        ms: 23e3
      });
    }
  };
  app.stop = () => {
    win.clearInterval(ticker);
    ticker = null;
    win.clearTimeout(bootTimer);
    bootTimer = null;
    env.save("booting", null);
    win.removeEventListener("error", onError);
    win.removeEventListener("unhandledrejection", onRejection);
    observer?.disconnect();
    observer = null;
    pending.clear();
    for (const [name, f] of Object.entries(features)) env.safe(`Stop ${name}`, () => f.stop?.());
    for (const s of surfaces) env.safe(`Clear ${s.id}`, () => s.clear(app));
    wasOn.clear();
    env.safe("Patcher", () => api?.Patcher?.unpatchAll?.(NAME));
    env.removeStyle("main");
    for (const n of Array.from(doc.querySelectorAll(".bdd-root"))) n.remove();
  };
  return app;
}

// src/plugin.js
var BetterDiscordia = class {
  constructor(meta) {
    this.meta = meta;
    this.app = null;
  }
  start() {
    this.app = createApp(globalThis.BdApi);
    this.app.start();
  }
  stop() {
    this.app?.stop();
    this.app = null;
  }
  getSettingsPanel() {
    return (this.app ?? createApp(globalThis.BdApi)).panel();
  }
};
module.exports = module.exports.default;
