// Build-time constants, for tests that import src/ directly. build.mjs defines the same names;
// in source they are bare identifiers, so here they become globals.
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
globalThis.__ALLOW_NET_UPDATER__ = true;
globalThis.__RELEASE_REPO__ = 'L0remIpsec/betterDiscordia';
globalThis.__BDD_VERSION__ = pkg.version;
