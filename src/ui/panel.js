/**
 * betterDiscordia — ui/panel.js
 * The settings panel, built as plain DOM so it can carry the Pineal tools (scan, apple, enigma)
 * next to the settings, and so it can be tested outside Discord.
 */
import { SCHEMA } from '../bd/settings.js';
import { INTENSITY_NAMES } from '../core/intensity.js';
import { validateWhollydays } from '../core/holydays.js';
import { formatDdate, DDATE_TODAY_FORMAT } from '../core/format.js';
import { rollApple } from '../core/apple.js';
import { randomPassage } from '../data/principia.js';
import { lookById } from '../data/looks.js';
import { nextLook } from '../core/looks.js';
import { el } from './dom.js';
import { chaoSvg } from './chao.js';
import { showCard } from './card.js';

export function buildPanel(own, { live } = {}) {
  const { doc } = own;
  // Whichever app is running right now; else the one this panel was built with (stopped: saves only).
  const current = () => { const a = live?.(); return a?.started ? a : own; };
  const app = own;
  const root = el(doc, 'div', { cls: ['bdd-root', 'bdd-settings'] });

  const head = el(doc, 'div', { cls: 'bdd-panel-row' });
  head.insertAdjacentHTML('beforeend', chaoSvg({ size: 40 }));
  const headText = el(doc, 'div');
  headText.append(el(doc, 'div', { text: 'betterDiscordia', attrs: { style: 'font-weight:800;font-size:18px;color:var(--bdd-hue)' } }));
  headText.append(el(doc, 'div', { text: formatDdate(app.today(), DDATE_TODAY_FORMAT), attrs: { style: 'opacity:.75;white-space:pre-line' } }));
  head.append(headText);
  root.append(head);

  for (const cat of SCHEMA) {
    const fs = el(doc, 'fieldset');
    fs.append(el(doc, 'legend', { text: cat.name }));
    for (const s of cat.settings) fs.append(row(own, s, current));
    root.append(fs);
  }

  // Pineal tools
  const tools = el(doc, 'fieldset');
  tools.append(el(doc, 'legend', { text: 'Pineal tools' }));
  const bar = el(doc, 'div', { cls: 'bdd-tools' });
  const out = el(doc, 'div', { cls: 'bdd-scan', text: 'Run a Pineal Scan to see which parts of Discord betterDiscordia can find.' });
  const NOT_RUNNING = "betterDiscordia isn't running, so the Pineal tools are resting. Enable it in BetterDiscord's plugin list (or, if it was just reloaded, close and reopen these settings).";
  // needsRun: the tool changes Discord, so it only works through a running app.
  const button = (label, fn, { needsRun = true } = {}) => {
    const b = el(doc, 'button', { text: label, attrs: { type: 'button' } });
    b.addEventListener('click', () => {
      const a = current();
      if (needsRun && !a.started) { out.textContent = NOT_RUNNING; return; }
      a.env.safe(label, () => fn(a));
    });
    bar.append(b);
  };
  button('Pineal Scan', (app) => { out.textContent = `${app.started ? '' : '(betterDiscordia is not running.)\n'}${app.pinealScan()}`; }, { needsRun: false });
  button('Copy scan to clipboard', async (app) => {
    const text = app.pinealScan();
    out.textContent = text;
    const ok = await app.env.copy(text);
    out.textContent = ok ? `Copied to the clipboard.\n\n${text}` : `Couldn't reach the clipboard. Select the text below and copy it by hand.\n\n${text}`;
    out.scrollTop = 0;
    app.env.toast(ok ? 'Pineal Scan copied to your clipboard.' : 'Could not reach the clipboard. Consult your pineal gland.', ok ? 'success' : 'error');
  }, { needsRun: false });
  button('Roll the Apple Table', (app) => { const r = rollApple(); out.textContent = `Rolled: ${r.label}`; app.apple.outcome(r); });
  button('Drop an apple', (app) => { out.textContent = app.apple.drop(1) ? 'An apple has landed on a message.' : 'No messages on screen to land on.'; });
  button('Fire the 23 Enigma', (app) => {
    const r = app.enigma.fire(['BY_REQUEST'], { force: true });
    out.textContent = r?.tilted ? 'The 23 Enigma fired: Discord tilts 23° for 2.3 seconds.'
      : 'The 23 Enigma fired, but the tilt is held still: your system asks for reduced motion and "Respect reduced motion" is on (in the Chaos section).';
  });
  button('A Principia passage', () => { const p = randomPassage(); showCard(doc, { title: 'Principia Discordia', body: p.text, footer: p.source, ms: 23000 }); }, { needsRun: false });
  button('Try on the next Look', (app) => {
    const id = nextLook(app.look.current());
    app.look.preview(id, 5 * 60_000);
    out.textContent = `Trying on ${lookById(id)?.name} for 5 minutes.`;
  });
  button('Back to the season', (app) => {
    app.look.endPreview();
    out.textContent = `Back to ${lookById(app.look.current())?.name}.`;
  });
  button('Toggle Greyface', (app) => app.toggleGreyface());
  if (__ALLOW_NET_UPDATER__) {
    button('Check for Revelation', async (app) => {
      out.textContent = 'Asking GitHub…';
      const r = await app.revelation?.check({ manual: true });
      out.textContent = r?.text ?? 'No answer.';
    });
    button('Install the Revelation', async (app) => {
      out.textContent = 'Downloading and checking the signature…';
      const r = await app.revelation?.install();
      out.textContent = r?.text ?? 'No answer.';
    });
  }
  tools.append(bar, out);
  root.append(tools);
  return root;
}

function row(app, s, current = () => app) {
  const { doc } = app;
  const value = app.settings[s.id];
  const wrap = el(doc, 'label', { cls: 'bdd-setting' });
  const name = el(doc, 'span', { text: s.name });
  wrap.append(name);
  let input;
  const err = el(doc, 'div', { cls: 'bdd-setting-error' });
  // Through the running app if there is one, so the change takes effect; else just saved.
  const set = (v) => current().updateSetting(s.id, v);

  switch (s.type) {
    case 'switch':
      input = el(doc, 'input', { attrs: { type: 'checkbox' } });
      input.checked = Boolean(value);
      input.addEventListener('change', () => set(input.checked));
      break;
    case 'slider': {
      input = el(doc, 'span', { cls: 'bdd-panel-row' });
      const range = el(doc, 'input', { attrs: { type: 'range', min: s.min, max: s.max, step: s.step } });
      range.value = value;
      const label = el(doc, 'span', { text: s.labels ? `${value} ${s.labels[value] ?? ''}` : String(value) });
      range.addEventListener('input', () => { label.textContent = s.labels ? `${range.value} ${s.labels[range.value] ?? ''}` : range.value; });
      range.addEventListener('change', () => set(Number(range.value)));
      input.append(range, label);
      break;
    }
    case 'number':
      input = el(doc, 'input', { attrs: { type: 'number', min: s.min, max: s.max } });
      input.value = value;
      input.addEventListener('change', () => { const n = Number(input.value); if (Number.isFinite(n)) set(Math.min(s.max ?? n, Math.max(s.min ?? n, n))); });
      break;
    case 'color':
      input = el(doc, 'input', { attrs: { type: 'color' } });
      input.value = value;
      input.addEventListener('change', () => set(input.value));
      break;
    case 'dropdown':
      input = el(doc, 'select');
      for (const o of s.options) {
        const opt = el(doc, 'option', { text: o.label, attrs: { value: o.value } });
        if (o.value === value) opt.selected = true;
        input.append(opt);
      }
      input.addEventListener('change', () => set(input.value));
      break;
    case 'keybind':
      input = el(doc, 'input', { attrs: { type: 'text', spellcheck: 'false' } });
      input.value = value;
      input.addEventListener('change', () => {
        // updateSetting refuses anything validHotkey does: the saved hotkey stays as it was.
        err.textContent = set(input.value) ? '' : 'Not a hotkey. It needs Ctrl, Alt or Meta, then one key (or a function key on its own). Try Ctrl+Shift+5.';
      });
      break;
    case 'textarea':
      input = el(doc, 'textarea', { attrs: { spellcheck: 'false' } });
      input.value = value;
      input.addEventListener('change', () => {
        if (s.id === 'custom_whollydays') {
          let parsed;
          try { parsed = JSON.parse(input.value || '[]'); } catch (e) { err.textContent = `Not valid JSON: ${e.message}`; return; }
          const { whollydays, errors } = validateWhollydays(parsed);
          err.textContent = errors.length ? `${errors.join('\n')}\n(${whollydays.length} accepted)` : `${whollydays.length} whollyday${whollydays.length === 1 ? '' : 's'} accepted.`;
        }
        set(input.value);
      });
      break;
    case 'text':
    default:
      input = el(doc, 'input', { attrs: { type: 'text', spellcheck: 'false' } });
      input.value = value;
      input.addEventListener('change', () => set(input.value));
  }
  wrap.append(input);
  if (s.note) wrap.append(el(doc, 'span', { cls: 'bdd-setting-note', text: s.note }));
  wrap.append(err);
  if (s.id === 'eristic_intensity') wrap.title = INTENSITY_NAMES.map((n, i) => `${i}: ${n}`).join('\n');
  return wrap;
}
