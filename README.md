# betterDiscordia

A comprehensive and unnecessary Discordian total conversion for BetterDiscord. Five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple, and 29 other things nobody needed. 35 features in all, a multiple of five, as the Law requires. Hail Eris.

| The Primordial Soup (Chaos) | The Banquet of the Gods (Discord) | The House of Maybe (Confusion) |
| --- | --- | --- |
| ![](docs/looks/chaos.png) | ![](docs/looks/discord.png) | ![](docs/looks/confusion.png) |
| **The Office of Zarathud (Bureaucracy)** | **The Photocopied Principia (The Aftermath)** | **Outside Time (St. Tib's Day)** |
| ![](docs/looks/bureaucracy.png) | ![](docs/looks/aftermath.png) | ![](docs/looks/tibs.png) |

*Rendered by `tools/preview.py` on a mock Discord page in Chrome on Linux, so the fonts are fallbacks. On Windows you get the real Gabriola, Constantia, Bahnschrift, Consolas and Ink Free.*

`ODD# III(c)/5,v;11:03:26` · Boomtime, the 15th day of The Aftermath in the YOLD 3192

## Install

1. Copy `dist/betterDiscordia.plugin.js` into your BetterDiscord plugins folder (`%AppData%\BetterDiscord\plugins` on Windows; BetterDiscord's Plugins page has an "Open Plugins Folder" button).
2. Enable **betterDiscordia** on BetterDiscord's Plugins page.
3. Open its settings and press **Pineal Scan**. It reports which parts of Discord the plugin can find. Anything at `0` or `MISSING` is a selector in `src/bd/selectors.js` that needs updating for the current Discord build.

**Ctrl+Shift+5** is Return to Greyface: every effect off at once. Press it again to come back.

**Self-protection (0.5.1).** If Discord dies within 23 seconds of the plugin starting, the next start comes up in Greyface instead of crashing again. If the plugin logs 23 errors in 23 seconds, it switches itself to Greyface. Its error log is saved, and the next Pineal Scan shows the previous session's errors. The scan also shows the plugin's scan cost and Discord's memory use.

Client mods break Discord's Terms of Service, so any BetterDiscord plugin carries some account risk. This one never acts on your account: no automatic messages, status changes or API calls. Macros only change text you typed and chose to send.

## Build and test

```
npm install
npm run build            # dist/betterDiscordia.plugin.js
npm test                 # build, then 43 tests
npm run test:all-zones   # the same in UTC, New York, London, Lord Howe, Chatham and Kathmandu
npm run soak             # 30 s of a busy React chat with the plugin on: heap growth and scan cost
python tools/preview.py  # screenshots of every Look in Chrome (needs: pip install playwright)
```

`test/react.crash.test.js` renders a Discord-shaped app with real React 18 and puts it through 43 kinds of re-render under the plugin: edits, deletions, reorders, channel switches, popouts, spinners, and labels and tooltips the Erisian tongue has renamed. It fails on any React or DOM error, on stale decorations, and on a mutation feedback loop.

Node 22. The source is plain ES modules in `src/`. `build.mjs` bundles them with esbuild into one CommonJS file with the BetterDiscord header.

## Layout

| Path | What |
| --- | --- |
| `src/core/` | Pure logic, no DOM: calendar (`ddate.js`), format strings (`format.js`), holydays, ODD#, macros, the Apple Table, the Law of Fives prover, omens, escalation, fnord placement, intensity gating, which Look when (`looks.js`), translation (`lexicon.js`) |
| `src/data/` | Whollydays, 25 passages from the Principia checked against the PDF, the six Looks (`looks.js`) and the Erisian dictionary (`lexicon.js`) |
| `src/bd/selectors.js` | Every guess about Discord's DOM, in one file, including where the Looks put their ornaments (`THEME_SEL`) |
| `src/bd/tongue.js` | The Erisian tongue: renames Discord's labels in place and puts them back |
| `src/bd/env.js` | The only code that touches BdApi or Discord's webpack; a missing API turns one feature off, not the plugin |
| `src/bd/surfaces.js` | Decorations on Discord's DOM (timestamps, fnords, badges, Pope Cards, Sacred Chao…) |
| `src/bd/features.js` | Effects, daemons, composer hooks, the Apple, hotkeys, prover, title, banner, panel widget |
| `src/bd/app.js` | Wiring, the MutationObserver, the 5-second tick, Greyface, Pineal Scan |
| `src/ui/` | CSS, the theme builder (`theme.js`: a Look → one stylesheet), the Sacred Chao SVG, cards, the settings panel |
| `tools/` | `mock-discord.html` and `preview.py`, for screenshots of the Looks; not part of the plugin |
| `test/` | Core tests, plus `discord.smoke.test.js`, which loads the built plugin into a fake Discord page (jsdom) with a fake BdApi |
| `docs/` | Pages 00034 (calendar), 00035 and 00036 (Pope Card) rendered from the Principia PDF |

## How it decorates without breaking React

It never edits or removes Discord's own nodes. It hides them with a `data-bdd-hidden` attribute (tagged with which surface hid it) and puts its own node beside them. Text it does change, such as unread badges and "is typing…", is changed in place and restored on stop. One MutationObserver, batched per animation frame, finds new nodes. A full rescan runs every 5 seconds (Law of Fives). Every surface is idempotent, so rescanning changes nothing. `stop()` removes every node, style, patch, subscription, listener and timer. The smoke test checks that.

## 0.6.1

- The holyday banner's × works in the desktop app. The banner sat over Discord's window-drag strip at the top of the window, where Electron swallows clicks; everything the plugin draws is now marked as not part of that strip.
- The 23 Enigma tilt now turns there *and back* (it used to snap back), and says so when it's held still because your system asks for reduced motion. The Pineal Scan has a 23 Enigma section: whether it's watching messages, whether the tilt is allowed, and when it last fired and why. **Fire the 23 Enigma** in the settings panel reports what happened.
- **Copy the scan** in the settings panel copies the Pineal Scan to the clipboard.

## The total conversion (0.6.0)

### Five Looks, one per season

| Season | Apostle | Look | What it is |
| --- | --- | --- | --- |
| Chaos | Hung Mung | **The Primordial Soup** | Violet void, magenta and gold nebulae over a star field, server names in Gabriola |
| Discord | Dr. Van Van Mojo | **The Banquet of the Gods** | Wine and gold. Greek-key borders, faint marble, a KALLISTI watermark, small caps in Constantia |
| Confusion | Sri Syadasti | **The House of Maybe** | Op-art circles, a checkerboard rail, acid orange and cyan, and the channel list cycling through five fonts |
| Bureaucracy | Zarathud | **The Office of Zarathud** | A light Look: manila folders, ruled paper with a red margin and punch holes, a RECEIVED stamp, typewriter text, highlighter on hover, FORM 23-B |
| The Aftermath | The Elder Malaclypse | **The Photocopied Principia** | Black toner: halftone dots, photocopier grain, hand-lettered headers in Ink Free, slightly crooked, as if pasted up |
| St. Tib's Day | nobody | **Outside Time** | Pearl and iridescent. Every ddate is struck through, because nothing counts |

**Which Look** (settings, Symbols): follow the season (default); a new Look every Erisian weekday (Sweetmorn is Chaos, Setting Orange is The Aftermath); a surprise each time Discord starts; or always one of the six. On St. Tib's Day the season modes give way to Outside Time; "Always" means always. The Golden Apple can also hand you another Look for 23 minutes, and the settings panel has **Try on the next Look** and **Back to the season**. When the Look changes, a card says so and names the apostle presiding.

**Feasts** (feature 35): on every Apostle Holyday (day 5) and Flux Holyday (day 50), golden apples rain on the server rail and the window gets a gilded frame, whatever the Look.

How it works: a Look is one stylesheet. Colours go through Discord's own CSS variables (the classic names such as `--background-primary` and the 2024-25 refresh names such as `--background-base-lower`), declared `!important` on every element Discord declares them on. Ornaments are written against tokens like `{chat}` and `{rail}`, which `ui/theme.js` expands from `THEME_SEL`. Discord puts white text on its brand colour, so each Look has a separate, darker brand colour for buttons. The tests hold every Look to WCAG contrast: body text at least 7:1 on every surface, muted text, headers, links and button text at least 4.5:1. Fonts are ones that ship with Windows, with fallbacks; nothing is downloaded. Textures and fonts can each be switched off, leaving only the colours.

### The Erisian tongue (feature 34)

About 170 of Discord's interface labels, renamed (163 exact labels and 11 patterns for labels with a name or number in them). Some examples:

| Discord | Erisian |
| --- | --- |
| Direct Messages | Private Revelations |
| Friends / Add Friend | Fellow Popes / Ordain a Fellow Pope |
| Servers / Add a Server | Cabals / Found a Cabal |
| Online / Offline | Eristic / Aneristic |
| Mute / Deafen | Hush / Ignore the Goddess |
| Reply / Pin Message / Create Thread | Retort / Canonize Message / Spawn a Schism |
| Pinned Messages / Threads / Help | The Canon / Schisms / Consult Your Pineal Gland |
| User Settings / Appearance / Keybinds | The Bureaucracy / Apparent Order / Incantations |
| Message #general | Commit an act of Discord in #general |
| NEW | FNORD |
| Cancel / Save / Okay | Abandon / Enshrine / Hail Eris |

**House rule:** anything destructive, account-related, money-related or safety-related keeps Discord's word in brackets: *Excommunicate Message (Delete)*, *Defenestrate (Log Out)*, *Report to Greyface (Report Message)*, *Tithes (Billing)*, *Excommunicated (Blocked)*. A test enforces it. Accessibility and Family Center keep their plain names.

Only whole labels match, exactly and case-sensitively, so prose is never changed. Never touched: message text, embeds and attachments, the message box and anything editable, inputs, code, and the plugin's own nodes. Screen-reader labels (`aria-label`) stay plain unless you switch **Rename screen-reader labels too** on. Ctrl+Shift+5 (Greyface) puts every plain word back at once.

One side effect, entirely in keeping: a channel or person named exactly like a Discord button (a channel called "Events", say) is renamed too.

## Features

All 35 are on at install, at Eristic Intensity 5.

| # | Feature | Level | How it reaches Discord |
| --- | --- | --- | --- |
| 1 | ddate message timestamps (cozy and compact) | 1 | `time[datetime]` |
| 2 | Date dividers | 1 | `[role=separator]` aria-label |
| 3 | `<t:unix:STYLE>` tags, all 7 styles; R in Erisian weeks | 1 | DOM span, matched to raw text from MessageStore |
| 4 | ddate(1) format strings | 1 | setting |
| 5 | Julian / Gregorian orthodoxy | 1 | setting |
| 6 | Holyday banner and accent | 2 | own banner |
| 7 | ODD# button and "Copy as Official Discordian Document" | 2 | chat bar DOM, BdApi.ContextMenu |
| 8 | Macros `{ddate}` `{yold}` `{odd}` `{holyday}` `{hail}` | 2 | Patcher on sendMessage / editMessage |
| 9 | Pope Cards (yours shows your title) | 2 | popout DOM |
| 10 | Sacred Chao on Home and spinners | 3 | DOM |
| 11 | Fnords, invisible; "See the fnords" | 3 | DOM, at seams between Discord's nodes |
| 12 | Law of Fives highlights | 3 | CSS |
| 13 | Pineal Gland errors (real error in the console and the Pineal Scan) | always | env |
| 14 | Whollyday effects, plus your own whollydays in JSON | 4 | CSS / DOM |
| 15 | 23 Enigma (this channel only, 23 s cooldown) | 4 | Dispatcher MESSAGE_CREATE |
| 16 | Law of Eristic Escalation (per server, decays) | 5 | Dispatcher MESSAGE_DELETE(_BULK), GUILD_BAN_ADD |
| 17 | Multiversal Underwear Day | 5 | CSS |
| 18 | St. Tib's anomaly mode | 5 | timestamps |
| 19 | Snowflake numerology | 5 | message IDs |
| 20 | The Golden Apple and the Apple Table | 5 | DOM |
| 21 | Erisian Pomodoro (25/5) | 3 | user panel |
| 22 | Chao clock | 3 | user panel |
| 23 | ddate window title | 3 | `document.title` |
| 24 | Quinary unread badges | 3 | badge text |
| 25 | Typing heresy | 3 | typing text |
| 26 | Pentabarf V under link embeds | 3 | embed DOM |
| 27 | Hot dog bun warning | 3 | sendMessage patch |
| 28 | Greyface detector | 3 | message text |
| 29 | Law of Fives prover (hover a number) | 3 | caretRangeFromPoint |
| 30 | Kallisti code (any intensity) | 0 | keydown |
| 31 | Fnord census | 3 | user panel |
| 32 | `{d5}` and `{fnord}` | 3 | sendMessage patch |
| 33 | Seasonal Looks (the whole theme) | 2 | one stylesheet: Discord's CSS variables, plus ornaments |
| 34 | The Erisian tongue | 3 | interface text, changed in place and restored |
| 35 | Feasts on Apostle and Flux holydays | 2 | CSS |

Features 21–32 also need the **Things nobody asked for** switch, which is on.

## What is verified, and what only Discord can verify

**Verified here.** The calendar was checked against every day from 1900 to 2400 in both orthodoxies, with round trips, in six time zones, and against the Principia's own converter chart on page 00034. So were the format strings, ODD# (including the Principia's `ODD# II/2, xii; 68Chs3136` style), the Apple Table odds over 100,000 rolls, and the rest of the core. The built plugin file was loaded the way BetterDiscord loads it, into a fake Discord page. Every feature was exercised there, and `stop()` left no trace.

**Needs a live check (0.6.0).** The Looks and the tongue were rendered in real Chrome on a mock Discord page (`tools/`), and the built plugin ran through the fake-Discord, React and soak tests. What only real Discord can confirm is which of its CSS variable names and class names this build uses. The Pineal Scan now has a **The Look** section: how many elements each ornament selector finds, and the colour Discord's sidebar actually got next to the colour the Look wants. If the colours are right but a texture is missing, that ornament's selector in `THEME_SEL` needs adjusting. If the colours themselves are wrong, Discord has renamed its variables, and `VAR_MAP` in `ui/theme.js` needs the new names. It also counts how many labels the tongue has renamed.

**Needs a live check (0.5).** The fake page uses class names shaped like Discord's (`timestamp_x1`, `numberBadge_…`), but Discord changes its markup. The Pineal Scan shows which selectors match on your screen. The most likely to need adjusting are popouts (Pope Cards), the typing indicator, the chat-bar buttons and spinners. The webpack lookups (Dispatcher, MessageActions, stores, ComponentDispatch) use the common keys plugins rely on. The scan reports any that are missing.

## Performance rules (0.5.1, after a freeze report)

- Nothing filters or skews the whole window. Escalation skews only the message list and fades message text with colour. Only the 2.3-second Enigma turns the whole app.
- CSS variables on `<html>` are written only when they change, because each write restyles all of Discord.
- Spinners rotate as one element the GPU can move. Two SVG groups repainted every frame were dropped.
- The Law of Fives prover only measures text under the pointer over messages, since measuring forces a layout.
- Each scan pass stops after 8 ms and finishes on the next frame. The plugin ignores the changes it makes itself.
- Each feature logs to the console at most once every 5 seconds, because DevTools keeps every logged error in memory.
- The window title has no observer of its own; the 5-second tick re-applies it.
- Text nodes from the typing indicator are let go once Discord removes them.
- (0.6.0) A Look is pure CSS: one stylesheet, replaced only when the Look or its options change (at most daily, unless you're trying Looks on). No filters, blurs or animations on large surfaces; textures are small tiled images.
- (0.6.0) The Erisian tongue walks the whole page once, when it turns on, and after that only the subtrees the observer reports. It skips message content, inputs and code without looking inside, and skips any text longer than 80 characters without a lookup. In the soak test (jsdom, which is much slower than Chrome) the average scan went from 9.7 ms in 0.5.1 to between 9.7 and 11.3 ms across runs, and memory stayed flat.

## Deliberate differences from the proposal

- **DOM observation instead of React patches for decorations.** Patching Discord's React components needs its internal module shapes, which can't be checked from outside Discord. DOM selectors fail one feature at a time, and the Pineal Scan shows which. Patcher is still used for sendMessage and editMessage.
- **Own settings panel instead of `BdApi.UI.buildSettingsPanel`.** It needs buttons (Pineal Scan, roll the Apple, fire the Enigma) and live validation, and it can be tested outside Discord.
- **Fnords sit between Discord's nodes, not mid-word.** Splitting React's text nodes would crash React on the next edit. A message's fnords sit at its seams: after mentions, links, emoji and formatting runs.
- **The Law of Fives skips the 5 px spacing grid.** Forcing spacing onto Discord's layout is likely to break it, so you get the golden 5th-item highlights. The plugin's own CSS is all in multiples of 5.
- **The Kallisti code works at any intensity,** since it's how you get out of a low one.
- **ODD# gains the Principia's own date style** (`15Aft3192`), found on the fourth-edition page. Colon style stays the default.

## Sources

Principia Discordia, 4th edition, Malaclypse the Younger. All Rites Reversed, Reprint What You Like. The modern introduction bound in front of some editions is not quoted.
