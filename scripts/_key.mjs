// Shared by keygen.mjs and sign.mjs: where the release key lives and how it is unlocked.
import { homedir } from 'node:os';
import { resolve, dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
export const flag = (name) => process.argv.includes(name);

/**
 * The private key's default home: your user profile, not the repo and not the folder beside it.
 * A project folder gets zipped, synced, shared with tools and backed up; this key must not travel with it.
 */
export const DEFAULT_KEY = join(homedir(), '.betterDiscordia', 'release-key.pem');
export const keyPath = () => resolve(arg('--key') ?? process.env.BDD_SIGNING_KEY ?? DEFAULT_KEY);
export const pubJsPath = () => resolve(process.env.BDD_RELEASE_KEY_JS ?? resolve(root, 'src/data/release-key.js'));
export const PUB_RE = /export const RELEASE_PUBLIC_KEY = '([^']*)';/;

/** The raw 32-byte Ed25519 public key, base64: what the plugin compiles in. */
export const rawPublic = (publicKey) => publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');

/** Why this is a poor place for a private key, or null if it looks fine. */
export function riskyLocation(path) {
  const rel = relative(root, path);
  if (rel && !rel.startsWith('..') && !isAbsolute(rel)) return 'inside the repo folder, where it can be committed, zipped or shared by accident';
  if (/onedrive|dropbox|google ?drive|icloud|[\\/]desktop[\\/]|[\\/]documents[\\/]/i.test(path)) return 'in a folder that is often synced to the cloud or shared with other tools';
  return null;
}

function askHidden(question) {
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => { if (!muted) process.stderr.write(s); }; // don't echo what is typed
    rl.question(question, (answer) => { rl.close(); process.stderr.write('\n'); done(answer); });
    muted = true;
  });
}

/**
 * The key's passphrase, or null for none. From BDD_KEY_PASSPHRASE if set; otherwise asked for in the
 * terminal when --passphrase is given (keygen) or the key turns out to be encrypted (required).
 */
export async function passphrase({ confirm = false, required = false } = {}) {
  if (process.env.BDD_KEY_PASSPHRASE) return process.env.BDD_KEY_PASSPHRASE;
  if (!required && !flag('--passphrase')) return null;
  if (!process.stdin.isTTY) throw new Error('A passphrase is needed. Set BDD_KEY_PASSPHRASE, or run this in a terminal to be asked for it.');
  const first = await askHidden('Passphrase for the release key: ');
  if (!first) throw new Error('An empty passphrase is no passphrase.');
  if (confirm && (await askHidden('Again, to be sure: ')) !== first) throw new Error("The two passphrases don't match.");
  return first;
}
