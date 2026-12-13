/**
 * betterDiscordia — data/release-key.js
 * The public half of Thraxx's release signing key (raw Ed25519, base64). Written by `npm run keygen`.
 *
 * Empty means no key has been made yet: the standard build can then only *tell* you a Revelation
 * is out; it will not install anything it cannot verify. The offline build never reads this file.
 */
export const RELEASE_PUBLIC_KEY = 'sOD0NKxeRFZsGG3qGy+rqzS77OqwFPM2XsiSWFD/0I0=';
