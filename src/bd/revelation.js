/**
 * betterDiscordia — bd/revelation.js
 * Revelations: optional updates from GitHub, in the standard build only.
 *
 * The offline build is compiled with __ALLOW_NET_UPDATER__ = false, and esbuild drops this whole
 * module (and the signature library) from it; test/offline.test.js fails the build if any network
 * code survives. In the standard build:
 *
 *   - Nothing is fetched unless "Revelations" is set to "Tell me" or "Install them", or you press
 *     Check for Revelation. Automatic checks run at most once every five hours.
 *   - Only GitHub is ever contacted, over https: api.github.com for the release list of
 *     __RELEASE_REPO__, and, when installing, github.com and GitHub's download hosts
 *     (*.githubusercontent.com) for that release's two files. Every address is checked against that
 *     list before it is asked for, redirects included; anything else is refused, not followed.
 *   - A Revelation is installed only if its Ed25519 signature verifies against the public key
 *     compiled into this build (data/release-key.js), it is named betterDiscordia, it is the
 *     standard build, and it is newer than what's running. Anything else is refused.
 *   - The new file is written next to the old one and renamed over it; BetterDiscord notices the
 *     change and reloads the plugin. The file it replaced is kept beside it as <name>.bak.
 *   - A stopped plugin does nothing: a check or download still in flight when the plugin stops is
 *     dropped when it lands, without saving, painting or writing anything.
 */
import { verifyAsync } from '@noble/ed25519';
import { RELEASE_PUBLIC_KEY } from '../data/release-key.js';
import { pickLatest, isNewer, readHeader, checkDue, shortNotes, fromBase64, parseVersion, allowedUrl, ASSET } from '../core/revelation.js';
import { showCard } from '../ui/card.js';

/** Bytes, not characters. The plugin is under 200 KB; a release list of ten is far smaller. */
const MAX_BYTES = 2_000_000;
const MAX_HOPS = 5;
const PINEAL = 'For further information, consult your pineal gland.';

/** @param {{ publicKey?: string }} [opts] publicKey: for tests; the build uses data/release-key.js */
export function revelation(app, { publicKey = RELEASE_PUBLIC_KEY } = {}) {
  const repo = __RELEASE_REPO__;
  const current = __BDD_VERSION__;
  let first = null;
  let ticker = null;
  let busy = false;
  let installing = false;
  let pending = null;
  let last = null; // { at, kind, text }
  // Bumped by stop(). Work started before a stop belongs to a stopped app and must not finish.
  let run = 0;
  const alive = (r) => app.started && r === run;

  const mode = () => app.settings.revelations ?? 'off';
  const net = () => app.env.api?.Net?.fetch ?? null;
  const nodeRequire = () => (typeof require === 'function' ? require : globalThis.require) ?? null;
  const record = (kind, text) => { last = { at: app.now(), kind, text }; return last; };
  const tooBig = (u) => new Error(`${u} is larger than 2 MB; refusing it`);

  /** The body as text, refused past MAX_BYTES: before reading if the size is declared, else while reading. */
  const readCapped = async (res, u) => {
    const declared = Number(res.headers?.get?.('content-length') ?? NaN);
    if (Number.isFinite(declared) && declared > MAX_BYTES) {
      try { await res.body?.cancel?.(); } catch { /* nothing to cancel */ }
      throw tooBig(u);
    }
    const reader = res.body?.getReader?.();
    if (!reader) {
      const text = await res.text();
      if (new TextEncoder().encode(text).length > MAX_BYTES) throw tooBig(u);
      return text;
    }
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        try { await reader.cancel(); } catch { /* already closed */ }
        throw tooBig(u);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) { bytes.set(c, at); at += c.byteLength; }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  };

  /**
   * GET from GitHub only. Redirects are followed here, by hand, one checked hop at a time:
   * BetterDiscord is told not to follow them itself (it would go anywhere, over http too).
   */
  const get = async (url, { json = false } = {}) => {
    const fetch = net();
    if (!fetch) throw new Error("This BetterDiscord has no BdApi.Net.fetch, so it can't reach GitHub.");
    const refuse = (u) => new Error(`Refusing ${String(u).slice(0, 120)}: Revelations only talk to GitHub, over https`);
    let u = url;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!allowedUrl(u)) throw refuse(u);
      const res = await fetch(u, { redirect: 'manual', headers: { Accept: json ? 'application/vnd.github+json' : 'application/octet-stream', 'User-Agent': 'betterDiscordia' } });
      const status = res?.status ?? 0;
      // A BetterDiscord that followed a redirect anyway says where it ended up. That has to be GitHub too.
      if (typeof res?.url === 'string' && res.url && !allowedUrl(res.url)) throw refuse(res.url);
      if (status >= 300 && status < 400) {
        const loc = res?.headers?.get?.('location');
        try { await res.body?.cancel?.(); } catch { /* nothing to cancel */ }
        if (!loc) throw new Error(`GitHub answered ${status} for ${u} without saying where to go`);
        u = new URL(loc, u).href;
        continue;
      }
      if (status < 200 || status >= 300) throw new Error(`GitHub answered ${status} for ${u}`);
      const text = await readCapped(res, u);
      return json ? JSON.parse(text) : text;
    }
    throw new Error(`Too many redirects for ${url}`);
  };

  const persist = (patch) => { app.state.revelation = { ...(app.state.revelation ?? {}), ...patch }; app.persist(); };

  /** Check GitHub. manual: pressed the button (ignores the mode and the five-hour limit). */
  const check = async ({ manual = false } = {}) => {
    if (!app.started || busy) return last;
    if (!manual && (mode() === 'off' || !checkDue(app.state.revelation?.lastCheck, app.now()))) return last;
    busy = true;
    const r = run;
    try {
      persist({ lastCheck: app.now() });
      const list = await get(`https://api.github.com/repos/${repo}/releases?per_page=10`, { json: true });
      if (!alive(r)) return last;
      const latest = pickLatest(list);
      if (!latest) return record('none', `No releases found at github.com/${repo}.`);
      if (!isNewer(latest.version, current)) { pending = null; return record('current', `You have the latest: ${current}.`); }
      pending = latest;
      if (!manual && mode() === 'install') {
        // Already on disk: this copy keeps running until BetterDiscord reloads the file. Don't fetch it again every five hours.
        if (app.state.revelation?.installed === latest.version) {
          return record('waiting', `${latest.version} is installed and takes over when BetterDiscord reloads the plugin. Restart Discord if it hasn't.`);
        }
        return await install(latest);
      }
      if (manual || app.state.revelation?.notified !== latest.version) {
        persist({ notified: latest.version });
        showCard(app.doc, {
          title: `A Revelation: betterDiscordia ${latest.version}`,
          body: shortNotes(latest.notes) || latest.title,
          footer: canInstall(latest).ok ? 'Install it from the settings: Pineal tools › Install the Revelation.' : `Get it from ${latest.page ?? `github.com/${repo}/releases`}.`,
          ms: 0,
        });
      }
      return record('newer', `${latest.version} is out (you have ${current}).`);
    } catch (e) {
      if (!alive(r)) return last;
      app.env.pineal('Revelation', e, { quiet: true });
      return record('error', `The check failed: ${e.message}. ${PINEAL}`);
    } finally {
      busy = false;
    }
  };

  const canInstall = (rel) => {
    if (!publicKey) return { ok: false, why: 'this build has no release key, so it can only tell you about Revelations, not install them' };
    if (!rel?.pluginUrl || !rel?.sigUrl) return { ok: false, why: `the ${rel?.version ?? ''} release has no signed ${ASSET} attached` };
    if (!nodeRequire()?.('fs')) return { ok: false, why: "this BetterDiscord doesn't let plugins write files" };
    return { ok: true };
  };

  /** Download, verify and install a release. Refuses anything it can't verify. */
  const install = async (rel = pending) => {
    if (!app.started || installing) return last;
    if (!rel) return record('error', 'Nothing to install. Check for Revelation first.');
    const can = canInstall(rel);
    if (!can.ok) return record('refused', `Not installed: ${can.why}.`);
    installing = true;
    const r = run;
    try {
      const [code, sig] = await Promise.all([get(rel.pluginUrl), get(rel.sigUrl)]);
      if (!alive(r)) return last;
      // What is verified is exactly what is written below: the UTF-8 encoding of this one string.
      const valid = await verifyAsync(fromBase64(sig), new TextEncoder().encode(code), fromBase64(publicKey));
      if (!alive(r)) return last;
      if (!valid) return record('refused', `Not installed: the signature on ${rel.version} doesn't match Thraxx's key. ${PINEAL}`);
      const h = readHeader(code);
      const v = parseVersion(h.version)?.join('.');
      if (h.name !== 'betterDiscordia' || h.flavor !== 'standard' || v !== rel.version || !isNewer(v, current)) {
        return record('refused', `Not installed: the file says ${h.name ?? '?'} ${h.version ?? '?'} (${h.flavor ?? '?'}), not betterDiscordia ${rel.version} (standard).`);
      }
      const req = nodeRequire();
      const fs = req('fs');
      const path = req('path');
      const folder = app.env.api?.Plugins?.folder;
      if (!folder) return record('refused', "Not installed: BetterDiscord didn't say where its plugins folder is.");
      // BetterDiscord's own name for this plugin's file. It is a bare file name; anything else is not written to.
      const name = String(app.env.api.Plugins.get?.(app.env.NAME)?.filename ?? ASSET);
      if (/[\\/]/.test(name) || !name.endsWith('.plugin.js')) {
        return record('refused', `Not installed: BetterDiscord gave an odd file name for this plugin (${name.slice(0, 80)}).`);
      }
      const file = path.join(folder, name);
      const tmp = `${file}.revelation-tmp`;
      // The way back, by hand, if a release turns out badly: rename <name>.bak over the plugin file.
      try { fs.writeFileSync(`${file}.bak`, fs.readFileSync(file, 'utf8'), 'utf8'); } catch { /* no backup is no reason to refuse the update */ }
      try {
        fs.writeFileSync(tmp, code, 'utf8');
        fs.renameSync(tmp, file);
      } catch (e) {
        try { fs.unlinkSync(tmp); } catch { /* it never got written */ }
        throw e;
      }
      pending = null;
      persist({ installed: rel.version, notified: rel.version });
      showCard(app.doc, { title: `Revelation installed: ${rel.version}`, body: shortNotes(rel.notes) || rel.title, footer: 'Signature verified. BetterDiscord is reloading the plugin. Hail Eris.', ms: 23000 });
      return record('installed', `Installed ${rel.version}; signature verified. BetterDiscord reloads it on its own.`);
    } catch (e) {
      if (!alive(r)) return last;
      app.env.pineal('Revelation', e, { quiet: true });
      return record('error', `Install failed: ${e.message}. ${PINEAL}`);
    } finally {
      installing = false;
    }
  };

  return {
    check,
    install: () => install(),
    status: () => ({ mode: mode(), current, repo, keyed: Boolean(publicKey), pending, last, lastCheck: app.state.revelation?.lastCheck ?? null }),
    start() {
      // First automatic check 23 s after start (well clear of Discord's own startup), then every
      // 5 minutes we ask whether five hours have passed. Mode "off": the timers fire and do nothing.
      first = app.win.setTimeout(() => check(), 23_000);
      ticker = app.win.setInterval(() => check(), 5 * 60_000);
    },
    stop() {
      run++;
      app.win.clearTimeout(first); first = null;
      app.win.clearInterval(ticker); ticker = null;
    },
  };
}
