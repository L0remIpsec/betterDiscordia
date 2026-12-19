# betterDiscordia

A comprehensive and unnecessary Discordian total conversion for BetterDiscord. Five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple, and 29 other things nobody needed. 35 features in all, a multiple of five, as the Law requires. Hail Eris.

| The Primordial Soup (Chaos) | The Banquet of the Gods (Discord) | The House of Maybe (Confusion) |
| --- | --- | --- |
| ![](docs/looks/chaos.png) | ![](docs/looks/discord.png) | ![](docs/looks/confusion.png) |
| **The Office of Zarathud (Bureaucracy)** | **The Photocopied Principia (The Aftermath)** | **Outside Time (St. Tib's Day)** |
| ![](docs/looks/bureaucracy.png) | ![](docs/looks/aftermath.png) | ![](docs/looks/tibs.png) |

*Rendered by `tools/preview.py` on a mock Discord page in Chrome on Windows, with the real Gabriola, Constantia, Bahnschrift, Consolas and Ink Free. The pictures come from a mock page so that they can be redrawn for every release. The plugin itself is another matter: I run it on my own Discord around the clock, and that is where each release is tested before it goes out.*

`ODD# III(c)/5,v;11:03:26` · Boomtime, the 15th day of The Aftermath in the YOLD 3192

## Install

Each [release](https://github.com/L0remIpsec/betterDiscordia/releases) has two builds of the same plugin. Pick **one**:

| File | For | Network |
| --- | --- | --- |
| `betterDiscordia.plugin.js` | Most people | Can keep itself up to date, if you turn **Revelations** on. Off by default |
| `betterDiscordia-offline.plugin.js` | Purists | No network code in the file at all. Update it by hand |

1. Copy the one you picked into your BetterDiscord plugins folder (`%AppData%\BetterDiscord\plugins` on Windows; BetterDiscord's Plugins page has an "Open Plugins Folder" button). Don't install both: they're the same plugin.
2. Enable **betterDiscordia** on BetterDiscord's Plugins page.
3. Open its settings and press **Pineal Scan**. It reports which parts of Discord the plugin can find. Anything at `0` or `MISSING` is a selector in `src/bd/selectors.js` that needs updating for the current Discord build.

**Ctrl+Shift+5** is Return to Greyface: every effect off at once. Press it again to come back. You can change the hotkey in the settings; it has to include Ctrl, Alt or Meta (or be a function key on its own), because the plugin swallows that key everywhere, the message box included.

**Self-protection (0.5.1).** If Discord dies within 23 seconds of the plugin starting, the next start comes up in Greyface instead of crashing again. If the plugin logs 23 errors in 23 seconds, it switches itself to Greyface. Its error log is saved, and the next Pineal Scan shows the previous session's errors. The scan also shows the plugin's scan cost and Discord's memory use.

Client mods break Discord's Terms of Service, so any BetterDiscord plugin carries some account risk. This one never acts on your account: no automatic messages, status changes or Discord API calls. Macros only change text you typed and chose to send, and so does Chaos Speak, which encodes it or refuses to send it.

### Network and privacy

- **Offline build:** contains no network code. No fetch, no GitHub address, no updater, no signature library. `test/offline.test.js` fails the build otherwise, four ways: the bundler's own list of what went into the file (project source only, and exactly the standard build minus the updater); allowlists over the file's text (which parts of `window`, BdApi and Discord it may name, which elements it may create, where a CSS `url()` may point, which URLs may appear at all); a run of the built file in a page where everything that can reach a network is a tripwire, with every feature poked; and a list of forty known ways to reach a network, each of which the checks must catch. No test can prove a negative about code that is both disguised and never run, so new code still gets read; this one makes an accident very hard.
- **Standard build:** talks to GitHub and nothing else, over https, and only in two cases. Either **Revelations** (Settings › Chaos) is set to *Tell me* or *Install them*, and then at most once every five hours. Or you press **Check for Revelation**. It asks `api.github.com` for this repo's release list. When installing, it downloads that release's `betterDiscordia.plugin.js` and its `.sig` from `github.com`, which hands the download to one of GitHub's file hosts (`*.githubusercontent.com`). Every address is checked against that list before it is asked for, redirects included; anything else is refused rather than followed. It sends nothing about you; GitHub sees an ordinary request from your computer. With Revelations set to Off, which is the default, it makes no request at all.
- **Installing is signed.** A Revelation is installed only if its Ed25519 signature checks out against the public key built into your copy. It must also be named betterDiscordia, be the standard build, and be newer than what you're running. A tampered file, another key, a downgrade, an old release offered under a new tag, or the offline build is refused, and your current file stays as it was. The new file is written next to the old one and renamed over it; BetterDiscord then reloads the plugin. The file it replaced is kept beside it as `betterDiscordia.plugin.js.bak`: if a release ever goes wrong, rename that back.
- **What the signature does not cover.** It guards Revelations, not your plugins folder. Any other plugin can write there, and BetterDiscord's own updater offers "updates" for any plugin whose *file name* matches one in its store, replacing the file with the store's copy, unsigned. betterDiscordia is not in that store. If BetterDiscord ever offers an update for it, that is not this project's release: decline it. This applies to both builds.
- **Check a download by hand:** each release file has a `.sig` beside it, signed with the same key. The public key is in `src/data/release-key.js`.

## Build and test

```
npm install
npm run build            # both builds: dist/betterDiscordia.plugin.js and dist/betterDiscordia-offline.plugin.js
npm test                 # build, then 89 tests
npm run deploy           # build, then copy the standard build into BetterDiscord's plugins folder (it reloads on its own)
npm run deploy:offline   # the same with the offline build (installed under the same file name, so never both)
npm run test:all-zones   # the same in UTC, New York, London, Lord Howe, Chatham, Kathmandu and Kiritimati (UTC+14)
npm run soak             # 30 s of a busy React chat with the plugin on: heap growth and scan cost
python tools/preview.py  # screenshots of every Look in Chrome (needs: pip install playwright)
```

`test/react.crash.test.js` renders a Discord-shaped app with real React 18 and puts it through 43 kinds of re-render under the plugin: edits, deletions, reorders, channel switches, popouts, spinners, and labels and tooltips the Erisian tongue has renamed. It fails on any React or DOM error, on stale decorations, and on a mutation feedback loop.

Node 22. The source is plain ES modules in `src/`. `build.mjs` bundles them with esbuild into two CommonJS files with the BetterDiscord header. The only difference is the compile-time constant `__ALLOW_NET_UPDATER__`: `false` for the offline build, where esbuild drops every branch and module behind it. Tests that import `src/` directly get the same constants from `test/_flags.mjs`.

### Releasing

1. **Once:** `npm run keygen`. This makes the Ed25519 release key. The private key goes to `%USERPROFILE%\.betterDiscordia\release-key.pem` (`~/.betterDiscordia/` elsewhere): your user profile, not the repo and not the project folder around it, which gets zipped, synced and shared with tools. `--key <path>` or `BDD_SIGNING_KEY` puts it somewhere else. To encrypt it, set `BDD_KEY_PASSPHRASE` or run `npm run keygen -- --passphrase` to be asked; `npm run sign` then needs the same passphrase (from the variable, or it asks). Without one the file is plain, and on Windows only its location protects it. The public key is written into `src/data/release-key.js`. Back the private key up offline. Anyone who has it can sign updates that every auto-updating copy will install. Lose it, and those copies can only be updated by hand.
   keygen never replaces a key: not a private key that exists, and not a public key already in `src/data/release-key.js` just because the private half isn't on this machine (a new pair would lock every installed copy out of updates). `--restore-public` rewrites the public half from the private key you have; `--rotate` starts over on purpose.
2. Bump `version` in `package.json`, then `npm test`.
3. `npm run sign`. This builds both files and checks that the key matches the one compiled in, and that each file's version and flavour are right. Then it writes `betterDiscordia.plugin.js.sig` and `betterDiscordia-offline.plugin.js.sig` in `dist/`.
4. Make a GitHub release tagged `v<version>`, and attach all four files from `dist/`. Pre-releases count: Revelations reads the release list, not just "Latest", and picks the highest version that isn't a draft.

Until step 1 has been done, the standard build can only *tell* people about a Revelation; it never installs anything it can't verify.

## Layout

| Path | What |
| --- | --- |
| `src/core/` | Pure logic, no DOM: calendar (`ddate.js`), format strings (`format.js`), holydays, ODD#, macros, the Apple Table, the Law of Fives prover, omens, escalation, fnord placement, intensity gating, which Look when (`looks.js`), translation (`lexicon.js`), versions and release picking (`revelation.js`), Chaos Speak's permutation, cipher and tongues (`keccak.js`, `chaos.js`) |
| `src/data/` | Whollydays, 25 passages from the Principia checked against the PDF, the six Looks (`looks.js`), the Erisian dictionary (`lexicon.js`) and the words Chaos Speak is written in (`tongues.js`) |
| `src/bd/selectors.js` | Every guess about Discord's DOM, in one file, including where the Looks put their ornaments (`THEME_SEL`) |
| `src/bd/tongue.js` | The Erisian tongue: renames Discord's labels in place and puts them back |
| `src/bd/chaos.js` | Chaos Speak in Discord: `{chaos}` on the way out, the Decode button on the way in, the private seed |
| `src/bd/revelation.js` | Revelations: the optional, signed updater. Standard build only; compiled out of the offline build |
| `src/data/release-key.js` | The public half of the release signing key (written by `npm run keygen`) |
| `src/bd/env.js` | The only code that touches BdApi or Discord's webpack; a missing API turns one feature off, not the plugin |
| `src/bd/surfaces.js` | Decorations on Discord's DOM (timestamps, fnords, badges, Pope Cards, Sacred Chao…) |
| `src/bd/features.js` | Effects, daemons, composer hooks, the Apple, hotkeys, prover, title, banner, panel widget |
| `src/bd/app.js` | Wiring, the MutationObserver, the 5-second tick, Greyface, Pineal Scan |
| `src/ui/` | CSS, the theme builder (`theme.js`: a Look → one stylesheet), the Sacred Chao SVG, cards, the settings panel |
| `scripts/` | `keygen`, `sign` and `deploy` (see *Releasing*) |
| `tools/` | `mock-discord.html` and `preview.py`, for screenshots of the Looks; not part of the plugin |
| `test/` | Core tests, plus `discord.smoke.test.js`, which loads the built plugin into a fake Discord page (jsdom) with a fake BdApi |
| `docs/` | Pages 00034 (calendar), 00035 and 00036 (Pope Card) rendered from the Principia PDF |

## How it decorates without breaking React

It never edits or removes Discord's own nodes. It hides them with a `data-bdd-hidden` attribute (tagged with which surface hid it) and puts its own node beside them. Text it does change, such as unread badges and "is typing…", is changed in place and restored on stop. One MutationObserver, batched per animation frame, finds new nodes. A full rescan runs every 5 seconds (Law of Fives). Every surface is idempotent, so rescanning changes nothing. `stop()` removes every node, style, patch, subscription, listener and timer. The smoke test checks that.

## 0.8.0

- **Chaos Speak.** Start a message with `{chaos}` and it is sent as gibberish that any other copy of the plugin can read back: an ODD# in small print, then sentences such as "Zarathud defenestrates the sacred hot dog bun." Under each such message the plugin puts a **Decode** button; **See through Chaos Speak** (Settings › Bureaucracy) decodes them as they appear. What was written is shown as plain text and nothing else: no markup, no links, no pings.
- **It is not a secret unless you make it one.** The standard key is the word on the apple, KALLISTI. It is in every copy of the plugin and in this repository, so anyone who installs the plugin reads standard Chaos Speak. Set a **private seed** and only people who set the same seed can read what you send; they still read standard messages too. The seed is kept as plain text in BetterDiscord's data file. The cipher is this project's own arrangement of a standard part, and nobody has audited it: do not put anything that matters behind it.
- **Three tongues, the most words that fit.** Sentences hold about 19 words of yours in a 2,000-character message, plain word salad about 42, five-letter groups about 164; twice that with Nitro. The plugin uses the first that fits, or you can fix one in the settings.
- **Encoded or not at all.** If a `{chaos}` message cannot be encoded (too long for every tongue, a seed still being made into a key, anything unexpected), it is not sent, a toast says why, and the words are put back in the message box (for an edit, on the clipboard). It is never sent as plain text instead. Only the text is encoded: a file attached to the message goes out as it is. Other macros inside it are expanded first. With composer macros switched off, `{chaos}` is ordinary text like every other macro.
- **New macro `{quote}`:** a random passage from the Principia as a quote block, with where it is from in small print under it. Like `{pope}`, it moves onto lines of its own.
- Chaos Speak and `{quote}` are part of feature 8 (macros), so the count stays at 35.

### How Chaos Speak is put together

More than the job needs, at every step.

1. **The cipher** is a duplex sponge on Keccak-p[1600, 23]: the permutation inside SHA-3 (a 5 × 5 state, five steps to a round), run for 23 rounds where SHA-3 runs 24. The rate is 136 bytes. The state first takes in, each behind a two-byte length, the string `betterDiscordia Chaos Speak v1`, the key, a 10-byte random nonce, and a flags byte followed by the header line; that input is padded with `0x23`. The text then goes through in blocks of up to 135 bytes: each is XORed with the state, the ciphertext takes its place in the state, the block is closed with `0x05` (`0x17` for the last one) and the state is permuted. The first 10 bytes of the state after the last block are the stamp. What is carried: flags (1 byte: version 1 in the high half, the lowest bit set for a private seed), nonce (10), ciphertext, stamp (10).
2. **Groups.** Those bytes, a closing 1 bit and zeros to fill, are cut into numbers of 23 bits. Each is multiplied by 23 modulo 25⁵, which changes nothing about what it carries and means every word in the lists gets used. Five letters of a 25-letter alphabet (no J) spell one group: 2²³ < 25⁵ < 2²⁴.
3. **Tongues.** A group is one sentence, subject · verb · adjective · object, from lists of 125, 25, 25 and 125: 125 × 25 × 25 × 125 = 25⁵, so every group is exactly one sentence. Or its ten base-5 digits go three at a time into plain words from a list of 125. Or it stays five letters.
4. **The message** is `-# ODD# … fnord`, a line break, and the body. The ODD# is yours at the moment of sending. The stamp covers it, and the flags byte.
5. **A private seed** is made into a key with PBKDF2-HMAC-SHA-512: the seed (NFKC, trimmed) as the password, `betterDiscordia Chaos Speak v1 seed` as the salt, 523,523 rounds, 32 bytes. The browser's own PBKDF2 does it, once, when you set the seed.

The word lists (`src/data/tongues.js`) are part of the format: a word's place in its list is the number it stands for. The format is frozen from this release on. `test/chaos.test.js` holds exact messages that must keep being written and read the same way, checks the permutation against SHA3-256, SHA3-512 and SHAKE256 at 24 rounds, and changes every letter of a message to see that it stops opening. Nothing in the format depends on the date, the time zone or a setting.

## 0.7.1

- **The ODD# button types into the message box again.** Discord no longer exports the module the plugin used for that where a key lookup finds it, so the button had been copying to the clipboard instead. It now hands the ODD# to the box as typed input, or failing that as a paste, so the editor puts it in itself, where your cursor was. It checks that the text arrived, and copies only if it did not.
- **Pope Cards are back, and know whose profile is open.** Discord renamed the containers of its profiles, and since then no card had been placed on any of them. The cards now hold on to the plain class names Discord keeps there for themes, on the popout and on the full profile. Your title used to appear wherever your ID turned up in a profile's markup: on someone else's profile if you shared a voice channel with them, and not on your own if you had a default avatar. The profile's main avatar now decides, and with a default avatar, your username.
- **The Pineal Scan's "previous session" is the previous session.** An old error stayed listed for days, because the saved log was only rewritten when a new error came along. It is now emptied at each start, once it has been read.
- **The tongue** renames "Nitro Home" and the "New" pills beside it.
- The Apple of Discord hue is checked once more at the point where it becomes CSS.
- The first release that a 0.7.0 with Revelations switched on can find and install by itself.

## 0.7.0

- **Two builds.** A standard build, with optional Revelations (updates from GitHub, signed, off by default), and an offline build with no network code at all. See *Install* and *Network and privacy*.
- **`npm run deploy`** copies a fresh build straight into BetterDiscord's plugins folder. **`npm run keygen`** and **`npm run sign`** set up and use the release signing key.
- **Fixed:** a settings panel that outlived its plugin could repaint every decoration with nothing left to remove it. This happened when BetterDiscord reloaded the plugin while its settings were open, or when the console or another plugin manager opened the settings of a disabled plugin. A stopped plugin now paints nothing. Its panel saves settings and points you to enabling it, and a panel left open across a reload acts on the new copy. (Found by an outside review.)
- **Saved settings are checked** when they load, and every change is checked again. A hand-edited value that isn't valid for its setting falls back to the default; the colour setting accepts only `#rrggbb`. (Also from the review.)
- Fixed a ~1-in-28 test flake (the Golden Apple's feature flip could switch off the Looks just before the "new Look" outcome was tested).

**From the pre-release audit:**

- **Release key.** It now lives in your user profile by default, can be passphrase-protected, and `npm run keygen` can no longer replace a published public key by accident (see *Releasing*).
- **Revelations.** Only GitHub's hosts are contacted, each redirect is checked before it is followed, and the 2 MB limit counts bytes and stops the download. A plugin stopped mid-check or mid-download finishes nothing. A release that is already installed is not downloaded again every five hours. A failed install leaves no temp file; a successful one leaves the previous file as `.bak`.
- **The offline promise** is now held by four kinds of check instead of a list of fifteen words (see *Network and privacy*).
- **The Erisian tongue** no longer misses labels that arrive in a very large render (over 150 changed nodes in one frame), leaves chosen names alone, and no longer hails Eris twice on a welcome message.
- **A stopped plugin leaves nothing behind:** no CSS variable on `<html>`, no classes re-added by an effects refresh that was already queued, no safe-start card arriving late.
- **The Greyface hotkey** must include Ctrl, Alt or Meta (or be a function key). "g" used to be accepted, and then could never be typed again.
- **Saved state** is checked like saved settings: a damaged state file no longer stops the plugin from starting.
- **Macros** treat as code exactly what Discord shows as code, double-backtick spans included, and their expansions can't ping: `@everyone` in a whollyday name or title goes out as text.
- **Calendar.** On St. Tib's Day the default format no longer adds "Celebrate St. Tib's Day": as in ddate(1), `%N` stops there and `%H` is empty. `parseODD` reads the `Tib3194` dates `buildODD` writes.
- **ODD# ranks.** 3rd Degree is now `3,iii` and 4th `4,iv` (they were `5,iv`, the Principia's own example, and `4,iii`). Settings saved with the old codes are carried over; either still works as a self-designated rank string.
- **Found in the first live run:** Discord no longer exports its Dispatcher where a key lookup finds it, so the 23 Enigma had stopped watching messages and Eristic Escalation had stopped counting (the Pineal Scan said `Dispatcher MISSING`). It is now taken from a Flux store the plugin already has. In the settings window, one long line of the Pineal Scan no longer pushes the tool buttons off the edge: the scan scrolls in its own box, can be dragged taller, and its text can be selected. **Copy scan to clipboard** (was "Copy the scan") confirms with a toast. The scan's sidebar-colour line now looks through see-through layers and says whether the Look's colour was taken. The ddate on a date divider has a background of its own, so the divider's rule no longer runs through the text.
- **Tests.** The fake-Discord test no longer fails at UTC+14, on 29 February, or from 2027 on (it had the YOLD written in); the updater's fake BetterDiscord now follows redirects the way the real one does.

## 0.6.2

- New macro **`{pope}`**: sends the Pope Card from the Principia (page 00036) as a quote block, with a big POPE heading, your POEE title and name, today's ddate, and a fresh ODD# as its serial number. If you type it mid-sentence, it moves onto lines of its own (a quote block only works from the start of a line). Markdown characters in your name are escaped. Like the other macros, it's left alone inside `code`.

## 0.6.1

- The holyday banner's × works in the desktop app. The banner sat over Discord's window-drag strip at the top of the window, where Electron swallows clicks; everything the plugin draws is now marked as not part of that strip.
- The 23 Enigma tilt now turns there *and back* (it used to snap back), and says so when it's held still because your system asks for reduced motion. The Pineal Scan has a 23 Enigma section: whether it's watching messages, whether the tilt is allowed, and when it last fired and why. **Fire the 23 Enigma** in the settings panel reports what happened.
- **Copy scan to clipboard** in the settings panel copies the Pineal Scan to the clipboard, and says so in a toast.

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
| Cancel / Save / Okay | Abandon (Cancel) / Enshrine / Hail Eris |

**House rule:** anything destructive, account-related, money-related or safety-related keeps Discord's word in brackets: *Excommunicate Message (Delete)*, *Defenestrate (Log Out)*, *Report to Greyface (Report Message)*, *Tithes (Billing)*, *Excommunicated (Blocked)*, *My Papal Dossier (My Account)*. So do the two answers to "are you sure?", *Abandon (Cancel)* and *So It Is Written (Confirm)*. A test enforces the rule itself, on every entry in the dictionary, not a list of examples. Accessibility and Family Center keep their plain names.

Only whole labels match, exactly and case-sensitively, so prose is never changed. Never touched: message text, embeds and attachments, the message box and anything editable, inputs, code, and the plugin's own nodes. (The grey placeholder an empty box shows, such as "Search *server*", is Discord's label and is renamed; what you type into the box is not.) Screen-reader labels (`aria-label`) stay plain unless you switch **Rename screen-reader labels too** on. Ctrl+Shift+5 (Greyface) puts every plain word back at once.

Names people chose are left alone too: a user, role or channel called "Friends", "Members" or "Events" keeps its name (0.7.0; before, it was renamed like the button). The tongue tells them apart by Discord's class names (`username_…`, `roleName_…`, `channelName_…`, `topic_…` and so on) and by list rows named for an ID. The two category names Discord gives every new server, "Text Channels" and "Voice Channels", are still renamed. Those are guesses about Discord's markup, like every selector here; where one misses, a name that matches a label exactly is still renamed on screen, never in what is sent.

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
| 8 | Macros `{ddate}` `{yold}` `{odd}` `{holyday}` `{hail}` `{pope}` `{quote}`, and `{chaos}` to send a message in Chaos Speak | 2 | Patcher on sendMessage / editMessage; a Decode button beside the message |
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

**In daily use.** This is not a plugin that has only ever run in a test harness. I use it myself, on my own Discord, all day, every day, and I test each release there before publishing it; the live checks named below were done by hand in the real client. The automated tests and the mock pages are there because Discord keeps changing under the plugin and a person cannot poke every feature after every change. They come on top of using it, not in place of it.

**Verified here.** The calendar was checked against every day from 1900 to 2400 in both orthodoxies, with round trips, in six time zones, and against the Principia's own converter chart on page 00034. So were the format strings, ODD# (including the Principia's `ODD# II/2, xii; 68Chs3136` style), the Apple Table odds over 100,000 rolls, and the rest of the core. The built plugin file was loaded the way BetterDiscord loads it, into a fake Discord page. Every feature was exercised there, and `stop()` left no trace.

**Checked live (0.8.0).** In Discord itself: a `{chaos}` message sent as sentences, with its header in small print; decoding it with the button; other macros expanded before encoding; a private seed (sealed, read with it, refused without it); a refused send (nothing sent, the message box still usable, the words back once, several paragraphs included); and a message with a file attached, whose text is encoded like any other. Chaos Speak also ran in real Chrome on a mock page, both builds, on all six Looks: the three tongues, decoding, the seed, and the colours of the decoded text.

**Checked live, across the versions.** In real Discord, on my own account: all six Looks, the two light ones included; the Erisian tongue; ddate timestamps and date dividers; the ODD# button and the macros, `{quote}` and `{pope}` among them; Pope Cards on the popout and on the full profile; the 23 Enigma; the Golden Apple; Eristic Escalation; fnords; snowflake marks; Law of Fives highlights; the typing indicator; the Sacred Chao on the Home button and on spinners; holyday banners and feasts; Revelations finding and installing a signed release, both when asked and on its own, on my Discord and on a second person's; and the offline build. Discord's Dispatcher, MessageActions and stores are found. ComponentDispatch is not, in the current Discord, and the plugin works without it.

**Not checked.** Word salad and five-letter groups in Discord itself: they have only been through the mock page. Discord's light theme, compact mode, other zoom levels, another BetterDiscord theme on top, and macOS or Linux: none of these has been tried.

**When Discord changes.** Discord renames its class names and CSS variables from time to time, and no test here can see that coming. The Pineal Scan shows which selectors match on your screen, how many elements each ornament selector finds, how many labels the tongue has renamed, and the colour Discord's sidebar actually got next to the colour the Look wants. A selector at `0` is a line in `src/bd/selectors.js` (`THEME_SEL` for an ornament) that needs the new name. If the colours themselves are wrong, Discord has renamed its variables, and `VAR_MAP` in `ui/theme.js` needs the new names. The scan also reports any of Discord's modules it cannot find.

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
