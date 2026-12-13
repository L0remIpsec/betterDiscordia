/**
 * betterDiscordia — core/revelation.js
 * Pure helpers for Revelations (updates): versions, picking a release, reading a plugin header,
 * and when the next check is due. No network here; bd/revelation.js does the fetching.
 */

/** How often an automatic check may run: five hours, as the Law requires. */
export const CHECK_EVERY_MS = 5 * 3600_000;

/** The release asset names. The offline build is never fetched by anything. */
export const ASSET = 'betterDiscordia.plugin.js';
export const SIG_ASSET = 'betterDiscordia.plugin.js.sig';

/**
 * May a Revelation be fetched from this address? Only GitHub, only over https: its API, its site,
 * and its download hosts (release files are served from *.githubusercontent.com).
 */
export function allowedUrl(url) {
  let u;
  try { u = new URL(String(url)); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return false;
  const host = u.hostname.toLowerCase();
  return host === 'api.github.com' || host === 'github.com' || host.endsWith('.githubusercontent.com');
}

/** "v0.7.0", "v.0.6", "0.6.1-beta" → [0, 7, 0]. Null if it isn't a version. */
export function parseVersion(tag) {
  const m = /^v?\.?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(String(tag ?? '').trim());
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)] : null;
}

/** Is version a newer than b? */
export function isNewer(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/**
 * The newest usable release from GitHub's release list. Pre-releases count (that's how this repo
 * publishes); drafts don't. Returns null if there is none.
 */
export function pickLatest(releases) {
  if (!Array.isArray(releases)) return null;
  let best = null;
  for (const r of releases) {
    if (!r || r.draft || !parseVersion(r.tag_name)) continue;
    if (!best || isNewer(r.tag_name, best.tag_name)) best = r;
  }
  if (!best) return null;
  const assets = Array.isArray(best.assets) ? best.assets : [];
  const asset = (name) => { const url = assets.find((a) => a?.name === name)?.browser_download_url; return typeof url === 'string' ? url : null; };
  return {
    version: parseVersion(best.tag_name).join('.'),
    tag: best.tag_name,
    title: best.name || best.tag_name,
    notes: String(best.body ?? '').trim(),
    page: best.html_url ?? null,
    pluginUrl: asset(ASSET),
    sigUrl: asset(SIG_ASSET),
  };
}

/** Read @name, @version and @flavor from a BetterDiscord plugin's meta comment. */
export function readHeader(code) {
  const head = String(code ?? '').slice(0, 2000);
  const tag = (k) => new RegExp(`^\\s*\\*\\s*@${k}\\s+(.+?)\\s*$`, 'm').exec(head)?.[1] ?? null;
  return { name: tag('name'), version: tag('version'), flavor: tag('flavor') };
}

/** Is an automatic check due? */
export function checkDue(lastCheck, now) {
  return !(typeof lastCheck === 'number' && now - lastCheck < CHECK_EVERY_MS && now >= lastCheck);
}

/** First few lines of release notes, for a card. */
export function shortNotes(notes, max = 300) {
  const t = String(notes ?? '').replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** base64 → bytes, without Buffer (runs in Discord). */
export function fromBase64(b64) {
  const bin = atob(String(b64).trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
