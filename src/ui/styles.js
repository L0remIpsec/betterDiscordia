/**
 * betterDiscordia — ui/styles.js
 * All CSS in one place. Spacing in multiples of 5 px, as is proper.
 */
export function css({ hue = '#ffd700' } = {}) {
  // The hue is checked when settings load and on every change. Checked once more here, where it becomes CSS.
  if (!/^#[0-9a-f]{6}$/i.test(hue)) hue = '#ffd700';
  return `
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
