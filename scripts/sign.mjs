// npm run sign [-- --key <path>]
//
// Signs both builds in dist/ with the release key and writes <file>.sig (base64 Ed25519) next to each.
// Before signing it checks that:
//   - the key matches the public key compiled into the standard build (src/data/release-key.js),
//     or installed copies would refuse the update;
//   - each file's @version is package.json's version, and its @flavor is the one its name says.
// Attach betterDiscordia.plugin.js and betterDiscordia.plugin.js.sig to the GitHub release (the
// offline pair too, for people who want to check that download by hand).
// The key is read from ~/.betterDiscordia/release-key.pem unless --key or BDD_SIGNING_KEY says
// otherwise. If it is encrypted, the passphrase comes from BDD_KEY_PASSPHRASE or is asked for.
import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, keyPath as resolveKeyPath, pubJsPath, PUB_RE, rawPublic, passphrase } from './_key.mjs';

const keyPath = resolveKeyPath();
const dist = resolve(process.env.BDD_DIST ?? resolve(root, 'dist'));
const pubJs = pubJsPath();
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const fail = (msg) => { console.error(msg); process.exit(1); };

let pem;
try { pem = readFileSync(keyPath, 'utf8'); } catch { fail(`No release key at ${keyPath}. Run npm run keygen first (once), or pass --key <path>.`); }
let key;
try {
  const pass = pem.includes('ENCRYPTED') ? await passphrase({ required: true }) : null;
  key = createPrivateKey(pass ? { key: pem, passphrase: pass } : pem);
} catch (e) { fail(`Couldn't read the release key at ${keyPath}: ${e.message}`); }
if (key.asymmetricKeyType !== 'ed25519') fail(`${keyPath} is a ${key.asymmetricKeyType} key, not Ed25519. Not signing.`);
const mine = rawPublic(createPublicKey(key));
const compiled = PUB_RE.exec(readFileSync(pubJs, 'utf8'))?.[1];
if (compiled !== mine) fail(`This key doesn't match the public key in ${pubJs}${compiled ? '' : ' (which is empty: run npm run keygen)'}.\nInstalled copies would refuse anything signed with it. Not signing.`);

for (const [file, flavor] of [['betterDiscordia.plugin.js', 'standard'], ['betterDiscordia-offline.plugin.js', 'offline']]) {
  const path = resolve(dist, file);
  const code = readFileSync(path);
  const head = code.subarray(0, 2000).toString('utf8');
  const version = /@version\s+(\S+)/.exec(head)?.[1];
  const fl = /@flavor\s+(\S+)/.exec(head)?.[1];
  if (version !== pkg.version) fail(`${file} says @version ${version}, package.json says ${pkg.version}. Rebuild first.`);
  if (fl !== flavor) fail(`${file} says @flavor ${fl}, expected ${flavor}.`);
  if (flavor === 'standard' && !code.includes(Buffer.from(mine))) fail(`${file} wasn't built with this public key. Rebuild (npm run sign builds first).`);
  const sig = sign(null, code, key);
  if (!verify(null, code, createPublicKey(key), sig)) fail(`Signature check failed for ${file}.`);
  writeFileSync(`${path}.sig`, `${sig.toString('base64')}\n`);
  console.log(`signed ${file} (${version}, ${flavor})`);
}
console.log(`\nAttach to the v${pkg.version} release on GitHub: betterDiscordia.plugin.js + .sig, betterDiscordia-offline.plugin.js + .sig.`);
