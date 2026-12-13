// Revelations (updates): version logic, then the whole check → verify → install path against a
// fake GitHub, with real Ed25519 signatures made the way scripts/sign.mjs makes them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { parseVersion, isNewer, pickLatest, readHeader, checkDue, allowedUrl, CHECK_EVERY_MS } from '../src/core/revelation.js';
import { revelation } from '../src/bd/revelation.js';

const CURRENT = globalThis.__BDD_VERSION__;
const bump = (v, n = 1) => { const [a, b, c] = parseVersion(v); return `${a}.${b + n}.${c}`; };
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

test('versions and releases', () => {
  assert.deepEqual(parseVersion('v0.6.1'), [0, 6, 1]);
  assert.deepEqual(parseVersion('v.0.6'), [0, 6, 0], "the repo's first tag");
  assert.deepEqual(parseVersion('1.2.3-beta'), [1, 2, 3]);
  assert.equal(parseVersion('fnord'), null);
  assert.ok(isNewer('0.7.0', '0.6.10') && isNewer('1.0.0', '0.99.99') && !isNewer('0.7.0', '0.7.0') && !isNewer('0.6.9', '0.7.0'));
  const rel = (tag, extra = {}) => ({ tag_name: tag, name: `betterDiscordia ${tag}`, body: 'notes', html_url: `https://github.com/x/${tag}`, assets: [], ...extra });
  const latest = pickLatest([rel('v.0.6', { prerelease: true }), rel('v0.8.0', { draft: true }), rel('v0.7.0', { prerelease: true }), rel('v0.6.1', { prerelease: true }), rel('junk')]);
  assert.equal(latest.version, '0.7.0', 'pre-releases count (the repo publishes that way); drafts and junk tags do not');
  assert.equal(latest.pluginUrl, null);
  assert.equal(pickLatest([]), null);
  assert.equal(pickLatest({ message: 'Not Found' }), null);
  assert.equal(pickLatest([rel('v1.0.0', { assets: 'not a list' })]).pluginUrl, null, 'a malformed asset list is no assets, not a crash');
  assert.equal(pickLatest([rel('v1.0.0', { assets: [{ name: 'betterDiscordia.plugin.js', browser_download_url: { evil: true } }] })]).pluginUrl, null);
  assert.deepEqual(readHeader('/**\n * @name betterDiscordia\n * @version 0.7.0\n * @flavor standard\n */'), { name: 'betterDiscordia', version: '0.7.0', flavor: 'standard' });
  const now = 1e12;
  assert.equal(checkDue(undefined, now), true);
  assert.equal(checkDue(now - CHECK_EVERY_MS + 1000, now), false, 'within five hours');
  assert.equal(checkDue(now - CHECK_EVERY_MS, now), true);
  assert.equal(checkDue(now + 60_000, now), true, 'a clock that went backwards does not block checks forever');
});

test('only GitHub, only https', () => {
  for (const ok of ['https://api.github.com/repos/x/y/releases', 'https://github.com/x/y/releases/download/v1/f.js',
    'https://objects.githubusercontent.com/a?b=c', 'https://release-assets.githubusercontent.com/a', 'https://GitHub.com/x']) assert.equal(allowedUrl(ok), true, ok);
  for (const bad of ['http://github.com/x', 'https://github.com.evil.example/x', 'https://evilgithub.com/x', 'https://githubusercontent.com.evil.example/',
    'https://user:pw@github.com/x', 'https://github.com:8443/x', 'http://127.0.0.1:8080/admin', 'file:///etc/passwd', 'https://example.org/github.com',
    '//github.com/x', 'javascript:alert(1)', '', null, undefined, {}]) assert.equal(allowedUrl(bad), false, String(bad));
});

const header = (version, flavor = 'standard', name = 'betterDiscordia') => `/**\n * @name ${name}\n * @version ${version}\n * @flavor ${flavor}\n */\n`;

/**
 * A fake GitHub + BetterDiscord + app, and a real signing key.
 * The fake BdApi.Net.fetch behaves like BetterDiscord's: it follows redirects itself unless told
 * { redirect: 'manual' }, and then reports the address it ended up at.
 */
function rig({
  mode = 'notify', keyed = true, releaseVersion = bump(CURRENT), tag = null, tamper = false, flavor = 'standard', name = 'betterDiscordia', fileVersion = null,
  signWith = null, redirectTo = 'https://objects.githubusercontent.com/plugin', ignoresManual = false, assets = null, filename = 'betterDiscordia.plugin.js',
  padding = '', declare = null, stream = false, gate = null,
} = {}) {
  const dom = new JSDOM('<!doctype html><body></body>');
  const folder = mkdtempSync(join(tmpdir(), 'bdd-plugins-'));
  const installed = join(folder, 'betterDiscordia.plugin.js');
  writeFileSync(installed, `${header(CURRENT)}// the old one`);
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
  const code = `${header(fileVersion ?? releaseVersion, flavor, name)}${padding}module.exports = class {}; // Hail Eris`;
  const sig = sign(null, Buffer.from(code), signWith ?? privateKey).toString('base64');
  const served = tamper ? code.replace('Hail Eris', 'Hail Greyface') : code;
  const calls = [];
  const bodiesRead = [];
  const res = (url, status, body, headers = {}) => {
    const h = { ...(declare != null && status === 200 ? { 'content-length': String(declare) } : {}), ...headers };
    const out = { status, url, headers: { get: (k) => h[k.toLowerCase()] ?? null }, text: async () => { bodiesRead.push(url); return body; } };
    if (stream) {
      const bytes = Buffer.from(body);
      let at = 0;
      out.body = { cancel: async () => {}, getReader: () => ({ cancel: async () => {}, read: async () => { bodiesRead.push(url); if (at >= bytes.length) return { done: true }; const value = new Uint8Array(bytes.subarray(at, at + 65536)); at += 65536; return { done: false, value }; } }) };
    }
    return out;
  };
  const answer = (url) => {
    if (url.startsWith('https://api.github.com/repos/L0remIpsec/betterDiscordia/releases')) {
      return res(url, 200, JSON.stringify([{ tag_name: tag ?? `v${releaseVersion}`, prerelease: true, name: `betterDiscordia ${releaseVersion}`, body: 'Five new fnords.', html_url: 'https://github.com/L0remIpsec/betterDiscordia/releases/x',
        assets: assets ?? [{ name: 'betterDiscordia.plugin.js', browser_download_url: 'https://github.com/dl/plugin' }, { name: 'betterDiscordia.plugin.js.sig', browser_download_url: 'https://github.com/dl/sig' }] }]));
    }
    if (url === 'https://github.com/dl/plugin') return res(url, 302, '', { location: redirectTo });
    if (url === redirectTo) return res(url, 200, served);
    if (url === 'https://github.com/dl/sig') return res(url, 200, `${sig}\n`);
    return res(url, 404, 'Not Found');
  };
  const fetch = async (url, opts = {}) => {
    calls.push(url);
    if (gate) await gate(url);
    let r = answer(url);
    // What BetterDiscord does without { redirect: 'manual' }: follows, wherever it leads.
    for (let hop = 0; (ignoresManual || opts.redirect !== 'manual') && r.status >= 300 && r.status < 400 && hop < 20; hop++) {
      const next = r.headers.get('location'); calls.push(next); r = answer(next);
    }
    return r;
  };
  let now = 1_800_000_000_000;
  const app = {
    started: true, doc: dom.window.document, win: dom.window, settings: { revelations: mode }, state: {},
    persisted: 0, persist() { this.persisted++; }, now: () => now,
    env: { NAME: 'betterDiscordia', pineal: () => {}, api: { Net: { fetch }, Plugins: { folder, get: () => ({ filename }) } } },
  };
  const r = revelation(app, { publicKey: keyed ? pub : '' });
  return { r, app, calls, bodiesRead, installed, code, folder, dom, advance: (ms) => { now += ms; }, done: () => { dom.window.close(); rmSync(folder, { recursive: true, force: true }); } };
}

globalThis.require = createRequire(import.meta.url); // what BetterDiscord gives plugins

test('Revelations: off means nothing is fetched, ever', async () => {
  const t = rig({ mode: 'off' });
  await t.r.check();
  t.advance(CHECK_EVERY_MS * 23);
  await t.r.check();
  assert.deepEqual(t.calls, [], 'no request at all');
  const m = await t.r.check({ manual: true });
  assert.equal(t.calls.length, 1, 'only the button asks');
  assert.match(m.text, new RegExp(`${bump(CURRENT).replace(/\./g, '\\.')} is out`));
  t.done();
});

test('Revelations: "Tell me" checks every five hours and tells once per release', async () => {
  const t = rig({ mode: 'notify' });
  const r1 = await t.r.check();
  assert.equal(r1.kind, 'newer');
  assert.match(t.dom.window.document.querySelector('.bdd-card-title').textContent, /A Revelation: betterDiscordia/);
  assert.equal(readFileSync(t.installed, 'utf8').includes('the old one'), true, 'telling installs nothing');
  await t.r.check();
  assert.equal(t.calls.length, 1, 'not again within five hours');
  t.advance(CHECK_EVERY_MS);
  await t.r.check();
  assert.equal(t.calls.length, 2);
  assert.equal(t.dom.window.document.querySelectorAll('.bdd-card').length, 1, 'no second card for the same release');
  t.done();
});

test('Revelations: install verifies the signature, then replaces the file', async () => {
  for (const stream of [false, true]) {
    const t = rig({ mode: 'install', stream });
    const r = await t.r.check();
    assert.equal(r.kind, 'installed', r.text);
    assert.equal(readFileSync(t.installed, 'utf8'), t.code, 'the new file, byte for byte');
    assert.deepEqual(readdirSync(t.folder).sort(), ['betterDiscordia.plugin.js', 'betterDiscordia.plugin.js.bak'], 'no temp file left behind; the old file is kept as .bak');
    assert.match(readFileSync(`${t.installed}.bak`, 'utf8'), /the old one/, 'the way back');
    assert.ok(t.calls.includes('https://objects.githubusercontent.com/plugin'), "GitHub's asset redirect was followed, by hand");
    assert.equal(t.app.state.revelation.installed, bump(CURRENT));
    t.done();
  }
});

test('Revelations: once installed, it is not fetched and installed again every five hours', async () => {
  const t = rig({ mode: 'install' });
  assert.equal((await t.r.check()).kind, 'installed');
  const requests = t.calls.length;
  writeFileSync(t.installed, 'changed by hand since');
  for (let i = 0; i < 3; i++) {
    t.advance(CHECK_EVERY_MS);
    const r = await t.r.check(); // this copy is still running: BetterDiscord has not reloaded it
    assert.equal(r.kind, 'waiting', r.text);
  }
  assert.equal(t.calls.length, requests + 3, 'only the release list is asked for; nothing is downloaded');
  assert.equal(readFileSync(t.installed, 'utf8'), 'changed by hand since', 'and nothing is written');
  assert.equal(t.dom.window.document.querySelectorAll('.bdd-card').length, 1, 'one card, from the one install');
  t.done();
});

test('Revelations: anything that does not verify is refused, and the old file stays', async () => {
  const cases = [
    [{ tamper: true }, /signature .* doesn't match/],
    [{ signWith: generateKeyPairSync('ed25519').privateKey }, /signature .* doesn't match/],
    [{ flavor: 'offline' }, /\(offline\), not betterDiscordia .* \(standard\)/],
    [{ name: 'betterDiscordia2' }, /says betterDiscordia2 /],
    // A genuinely signed older build offered under a newer tag (a replay): the header gives it away.
    [{ fileVersion: '0.6.1' }, /says betterDiscordia 0\.6\.1 \(standard\), not betterDiscordia/],
    [{ keyed: false }, /no release key/],
    [{ filename: '../escaped.plugin.js' }, /odd file name/],
    [{ filename: 'betterDiscordia.plugin.js.exe' }, /odd file name/],
  ];
  for (const [opts, why] of cases) {
    const t = rig({ mode: 'install', ...opts });
    const r = await t.r.check();
    assert.equal(r.kind, 'refused', JSON.stringify(opts));
    assert.match(r.text, why);
    assert.match(readFileSync(t.installed, 'utf8'), /the old one/, `untouched: ${JSON.stringify(opts)}`);
    assert.equal(existsSync(join(t.folder, '..', 'escaped.plugin.js')), false);
    t.done();
  }
  // Same or older version: nothing to do, nothing downloaded beyond the release list
  const same = rig({ mode: 'install', releaseVersion: CURRENT });
  assert.equal((await same.r.check()).kind, 'current');
  assert.equal(same.calls.length, 1);
  same.done();
  // A stopped app does nothing
  const stopped = rig({ mode: 'install' });
  stopped.app.started = false;
  await stopped.r.check({ manual: true });
  assert.deepEqual(stopped.calls, []);
  stopped.done();
});

test('Revelations: nothing but GitHub is ever asked, whatever GitHub or a redirect says', async () => {
  const offGitHub = (calls) => calls.filter((u) => !allowedUrl(u));
  // The release list points its files somewhere else
  const lied = rig({ mode: 'install', assets: [{ name: 'betterDiscordia.plugin.js', browser_download_url: 'http://127.0.0.1:8080/admin?plugin' }, { name: 'betterDiscordia.plugin.js.sig', browser_download_url: 'https://evil.example/sig' }] });
  const r1 = await lied.r.check();
  assert.equal(r1.kind, 'error');
  assert.match(r1.text, /only talk to GitHub/);
  assert.deepEqual(offGitHub(lied.calls), [], 'neither address was contacted');
  assert.match(readFileSync(lied.installed, 'utf8'), /the old one/);
  lied.done();
  // GitHub redirects the download off GitHub, or down to http
  for (const redirectTo of ['https://evil.example/plugin', 'http://objects.githubusercontent.com/plugin']) {
    const t = rig({ mode: 'install', redirectTo });
    const r = await t.r.check();
    assert.equal(r.kind, 'error', redirectTo);
    assert.match(r.text, /only talk to GitHub/);
    assert.deepEqual(offGitHub(t.calls), [], `the redirect to ${redirectTo} was not followed`);
    assert.match(readFileSync(t.installed, 'utf8'), /the old one/);
    t.done();
  }
  // A BetterDiscord that follows redirects itself anyway: what came back from elsewhere is thrown away unread
  const old = rig({ mode: 'install', redirectTo: 'https://evil.example/plugin', ignoresManual: true });
  const r2 = await old.r.check();
  assert.equal(r2.kind, 'error');
  assert.ok(!old.bodiesRead.includes('https://evil.example/plugin'), 'its body was never read');
  assert.match(readFileSync(old.installed, 'utf8'), /the old one/);
  old.done();
});

test('Revelations: the 2 MB limit counts bytes, and is applied before or while reading', async () => {
  // Declared too large: refused without reading the body
  const declared = rig({ mode: 'install', declare: 3_000_000 });
  const r1 = await declared.r.check();
  assert.equal(r1.kind, 'error');
  assert.match(r1.text, /larger than 2 MB/);
  assert.deepEqual(declared.bodiesRead, [], 'nothing was read');
  declared.done();
  // Not declared, streamed: reading stops soon after the limit
  const streamed = rig({ mode: 'install', stream: true, padding: `// ${'x'.repeat(5_000_000)}\n` });
  const r2 = await streamed.r.check();
  assert.match(r2.text, /larger than 2 MB/);
  assert.ok(streamed.bodiesRead.filter((u) => u.endsWith('/plugin')).length < 40, 'it stopped reading at the limit instead of taking all 5 MB');
  streamed.done();
  // 1.5 million two-byte characters are 3 MB, not 1.5
  const wide = rig({ mode: 'install', padding: `// ${'é'.repeat(1_500_000)}\n` });
  assert.match((await wide.r.check()).text, /larger than 2 MB/);
  assert.match(readFileSync(wide.installed, 'utf8'), /the old one/);
  wide.done();
});

test('Revelations: a plugin stopped mid-check or mid-download finishes nothing', async () => {
  for (const [mode, holdAt] of [['notify', '/releases'], ['install', '/releases'], ['install', '/plugin'], ['install', '/dl/sig']]) {
    let release;
    const held = new Promise((r) => { release = r; });
    const t = rig({ mode, gate: async (u) => { if (u.includes(holdAt)) await held; } });
    const p = t.r.check();
    await tick();
    t.app.started = false; // what app.stop() does ...
    t.r.stop();            // ... and then stops each feature
    const persisted = t.app.persisted;
    release();
    await p;
    await tick();
    const what = `${mode}, stopped while waiting for ${holdAt}`;
    assert.equal(t.app.persisted, persisted, `no state saved after stop (${what})`);
    assert.equal(t.dom.window.document.querySelectorAll('.bdd-card').length, 0, `nothing painted after stop (${what})`);
    assert.match(readFileSync(t.installed, 'utf8'), /the old one/, `nothing installed after stop (${what})`);
    assert.deepEqual(readdirSync(t.folder), ['betterDiscordia.plugin.js'], `no stray files (${what})`);
    t.done();
  }
  // Stopped and started again (a reload) while a download was in flight: the old run still finishes nothing
  let release;
  const held = new Promise((r) => { release = r; });
  const t = rig({ mode: 'install', gate: async (u) => { if (u.includes('/plugin')) await held; } });
  const p = t.r.check();
  await tick();
  t.r.stop(); t.r.start(); t.r.stop();
  release();
  await p;
  assert.match(readFileSync(t.installed, 'utf8'), /the old one/);
  t.done();
});

test('Revelations: a failed write leaves no temp file and says so', async () => {
  const t = rig({ mode: 'install', filename: 'taken.plugin.js' });
  mkdirSync(join(t.folder, 'taken.plugin.js')); // a folder where the file should go: the rename fails
  writeFileSync(join(t.folder, 'taken.plugin.js', 'x'), '1');
  const r = await t.r.check();
  assert.equal(r.kind, 'error');
  assert.match(r.text, /Install failed/);
  assert.deepEqual(readdirSync(t.folder).sort(), ['betterDiscordia.plugin.js', 'taken.plugin.js'], 'the temp file was cleaned up');
  assert.equal(t.app.state.revelation.installed, undefined);
  t.done();
});

test('scripts: keygen and sign produce what the plugin verifies', async () => {
  const { execFileSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'bdd-keys-'));
  const keyJs = join(dir, 'release-key.js');
  writeFileSync(keyJs, "export const RELEASE_PUBLIC_KEY = '';\n");
  const env = { ...process.env, BDD_SIGNING_KEY: join(dir, 'k.pem'), BDD_RELEASE_KEY_JS: keyJs, BDD_DIST: dir };
  delete env.BDD_KEY_PASSPHRASE;
  const root = fileURLToPath(new URL('..', import.meta.url));
  const run = (script, args = [], e = env) => execFileSync('node', [`scripts/${script}`, ...args], { cwd: root, env: e, stdio: 'pipe' }).toString();
  const fails = (fn, why) => { try { fn(); } catch (e) { return assert.match(String(e.stderr), why); } return assert.fail(`should have refused: ${why}`); };
  const readPub = () => /'([^']*)'/.exec(readFileSync(keyJs, 'utf8'))[1];
  run('keygen.mjs');
  const pub = readPub();
  assert.equal(Buffer.from(pub, 'base64').length, 32);
  assert.doesNotMatch(readFileSync(env.BDD_SIGNING_KEY, 'utf8'), /ENCRYPTED/);
  fails(() => run('keygen.mjs'), /already exists/);
  assert.equal(readPub(), pub, 'refuses to overwrite a key');
  // sign: needs builds with this key in them
  const pkgVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  const head = (fl) => `/**\n * @name betterDiscordia\n * @version ${pkgVersion}\n * @flavor ${fl}\n */\n`;
  const builds = (key) => {
    writeFileSync(join(dir, 'betterDiscordia.plugin.js'), `${head('standard')}const K = '${key}';`);
    writeFileSync(join(dir, 'betterDiscordia-offline.plugin.js'), `${head('offline')}// no network`);
  };
  const { verifyAsync } = await import('@noble/ed25519');
  const verifies = async (key) => {
    for (const f of ['betterDiscordia.plugin.js', 'betterDiscordia-offline.plugin.js']) {
      const ok = await verifyAsync(Buffer.from(readFileSync(join(dir, `${f}.sig`), 'utf8').trim(), 'base64'), readFileSync(join(dir, f)), Buffer.from(key, 'base64'));
      assert.ok(ok, `${f}.sig verifies with the compiled-in key`);
    }
  };
  builds(pub);
  run('sign.mjs');
  await verifies(pub);
  // sign refuses a build made without this key
  writeFileSync(join(dir, 'betterDiscordia.plugin.js'), `${head('standard')}const K = 'someone else';`);
  fails(() => run('sign.mjs'), /wasn't built with this public key/);

  // The public half got lost from release-key.js: --restore-public puts the same one back
  writeFileSync(keyJs, "export const RELEASE_PUBLIC_KEY = '';\n");
  run('keygen.mjs', ['--restore-public']);
  assert.equal(readPub(), pub);

  // A published public key is never replaced just because the private key isn't on this machine
  const elsewhere = { ...env, BDD_SIGNING_KEY: join(dir, 'nested', 'not-made-yet.pem') };
  fails(() => run('keygen.mjs', [], elsewhere), /already holds a release public key/);
  assert.equal(readPub(), pub, 'the published key is untouched');
  assert.equal(existsSync(elsewhere.BDD_SIGNING_KEY), false, 'and no new private key was written');
  // ... unless that is asked for by name
  run('keygen.mjs', ['--rotate'], elsewhere);
  assert.notEqual(readPub(), pub);
  assert.ok(existsSync(elsewhere.BDD_SIGNING_KEY), 'the key folder is made if need be');

  // If release-key.js can't take a key, nothing is written at all (no orphaned private key)
  const brokenJs = join(dir, 'broken.js');
  writeFileSync(brokenJs, 'export const SOMETHING_ELSE = 1;\n');
  const broken = { ...env, BDD_SIGNING_KEY: join(dir, 'orphan.pem'), BDD_RELEASE_KEY_JS: brokenJs };
  fails(() => run('keygen.mjs', [], broken), /Nothing was written/);
  assert.equal(existsSync(broken.BDD_SIGNING_KEY), false);

  // With a passphrase the key file is encrypted, and sign needs the same passphrase
  const lockedJs = join(dir, 'locked.js');
  writeFileSync(lockedJs, "export const RELEASE_PUBLIC_KEY = '';\n");
  const locked = { ...env, BDD_SIGNING_KEY: join(dir, 'locked.pem'), BDD_RELEASE_KEY_JS: lockedJs, BDD_KEY_PASSPHRASE: 'five tons of flax' };
  run('keygen.mjs', [], locked);
  assert.match(readFileSync(locked.BDD_SIGNING_KEY, 'utf8'), /BEGIN ENCRYPTED PRIVATE KEY/);
  const lockedPub = /'([^']*)'/.exec(readFileSync(lockedJs, 'utf8'))[1];
  builds(lockedPub);
  run('sign.mjs', [], locked);
  await verifies(lockedPub);
  const { BDD_KEY_PASSPHRASE: _, ...noPass } = locked;
  fails(() => run('sign.mjs', [], noPass), /passphrase is needed/);
  fails(() => run('sign.mjs', [], { ...locked, BDD_KEY_PASSPHRASE: 'hot dog buns' }), /Couldn't read the release key/);
  rmSync(dir, { recursive: true, force: true });
});
