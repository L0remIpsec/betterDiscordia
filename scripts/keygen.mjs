// npm run keygen [-- --key <path>] [-- --passphrase] [-- --rotate] [-- --restore-public]
//
// Makes the Ed25519 key that signs betterDiscordia releases. Run it once, on your own machine.
//   - The PRIVATE key goes to ~/.betterDiscordia/release-key.pem by default (%USERPROFILE% on
//     Windows): your user profile, not the repo and not the project folder around it. Back it up
//     somewhere offline. Anyone holding it can push code into every Discord running the standard
//     build with Revelations set to "Install".
//     To encrypt it, set BDD_KEY_PASSPHRASE or pass --passphrase to be asked. npm run sign then
//     needs the same passphrase. Without one the file is plain; on Windows nothing but its location
//     protects it (file modes are not enforced there).
//   - The PUBLIC key is written into src/data/release-key.js, so the next build trusts it.
//
// It refuses to replace anything:
//   - a private key that already exists at that path;
//   - a public key already in src/data/release-key.js, even if the private key isn't on this
//     machine. Installed copies only trust the key they were built with; a new one locks every one
//     of them out of updates. If the key really is lost, --rotate starts over on purpose.
// --restore-public rewrites src/data/release-key.js from the private key you already have.
import { generateKeyPairSync, createPrivateKey, createPublicKey } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { keyPath, pubJsPath, PUB_RE, rawPublic, riskyLocation, passphrase, flag } from './_key.mjs';

const fail = (msg) => { console.error(msg); process.exit(1); };
const key = keyPath();
const pubJs = pubJsPath();

// Everything is checked before anything is written, so a failure never leaves half a key pair behind.
let js;
try { js = readFileSync(pubJs, 'utf8'); } catch { fail(`Can't read ${pubJs}. Nothing was written.`); }
const published = PUB_RE.exec(js)?.[1];
if (published === undefined) fail(`Couldn't find RELEASE_PUBLIC_KEY in ${pubJs}. Nothing was written.`);
const writePublic = (raw) => writeFileSync(pubJs, js.replace(PUB_RE, () => `export const RELEASE_PUBLIC_KEY = '${raw}';`));

if (existsSync(key)) {
  if (!flag('--restore-public')) {
    fail(`A key already exists at ${key}. Not overwriting it.
If src/data/release-key.js has lost its public half, put it back with: npm run keygen -- --restore-public
If you really mean to start over, move the old key away first and use --rotate: installed copies will then refuse every update signed with the new key until they're updated by hand.`);
  }
  const pem = readFileSync(key, 'utf8');
  let mine;
  try {
    const pass = pem.includes('ENCRYPTED') ? await passphrase({ required: true }) : null;
    mine = rawPublic(createPublicKey(createPrivateKey(pass ? { key: pem, passphrase: pass } : pem)));
  } catch (e) { fail(`Couldn't read the key at ${key}: ${e.message}`); }
  if (published && published !== mine && !flag('--rotate')) {
    fail(`${pubJs} holds a different public key (${published}) from the one in ${key} (${mine}).
Replacing it locks out every copy built with the old one. If that is what you mean, add --rotate.`);
  }
  writePublic(mine);
  console.log(`Public key ${mine} written to ${pubJs} from ${key}.`);
  process.exit(0);
}

if (published && !flag('--rotate')) {
  fail(`${pubJs} already holds a release public key (${published}), but there is no private key at ${key}.
Making a new pair would lock every installed copy out of updates: they only trust that key.
  - If the private key is somewhere else, point at it: npm run sign -- --key <path>  (or set BDD_SIGNING_KEY).
  - If it is really lost and you mean to start over: npm run keygen -- --rotate
Nothing was written.`);
}

let pass;
try { pass = await passphrase({ confirm: true }); } catch (e) { fail(`${e.message} Nothing was written.`); }

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const raw = rawPublic(publicKey);
const pem = privateKey.export(pass ? { format: 'pem', type: 'pkcs8', cipher: 'aes-256-cbc', passphrase: pass } : { format: 'pem', type: 'pkcs8' });
mkdirSync(dirname(key), { recursive: true, mode: 0o700 });
writeFileSync(key, pem, { mode: 0o600, flag: 'wx' });
try { writePublic(raw); } catch (e) {
  fail(`The private key is at ${key}, but writing ${pubJs} failed (${e.message}).
Fix that, then run: npm run keygen -- --restore-public`);
}

const risk = riskyLocation(key);
console.log(`Private key: ${key}  (keep it, back it up offline, never commit it)
             ${pass ? 'encrypted with your passphrase; npm run sign will need it' : 'NOT passphrase-protected: anyone who can read that file can sign releases'}
Public key:  ${raw}  (written to ${pubJs})
Next: npm run sign, then attach betterDiscordia.plugin.js and betterDiscordia.plugin.js.sig to the GitHub release.`);
if (risk) console.warn(`\nWarning: that path is ${risk}. Consider moving the key and pointing BDD_SIGNING_KEY at it.`);
