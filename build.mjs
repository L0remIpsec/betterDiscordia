// betterDiscordia build: bundles src/ into two BetterDiscord plugin files.
//
//   dist/betterDiscordia.plugin.js          standard: can check GitHub for Revelations (updates),
//                                           off by default, and install only signed releases
//   dist/betterDiscordia-offline.plugin.js  offline: the updater is compiled out entirely;
//                                           test/offline.test.js fails if any network code is left
//
// Both are the same plugin (@name betterDiscordia): install one or the other, not both.
import { build } from 'esbuild';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

// fileURLToPath, not URL.pathname: on Windows the latter is "/C:/…", which is not a path.
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const pkg = JSON.parse(readFileSync(here('./package.json'), 'utf8'));
const REPO = /github:(.+)$/.exec(pkg.repository ?? '')?.[1] ?? 'L0remIpsec/betterDiscordia';
const silent = process.argv.includes('--silent');

export const FLAVORS = [
  { file: 'betterDiscordia.plugin.js', flavor: 'standard', net: true,
    note: 'Revelations (updates from GitHub) are off until you turn them on.' },
  { file: 'betterDiscordia-offline.plugin.js', flavor: 'offline', net: false,
    note: 'Offline build: contains no network code at all.' },
];

const banner = ({ flavor, note }) => `/**
 * @name betterDiscordia
 * @author Thraxx
 * @description A comprehensive and unnecessary Discordian total conversion: five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple and 29 other things nobody needed. ${note} Hail Eris.
 * @version ${pkg.version}
 * @flavor ${flavor}
 * @source https://github.com/${REPO}
 * @license Kopyleft (All Rites Reversed)
 */
/* Built from src/ by build.mjs. Edit the source, not this file. Fnord. */`;

/**
 * The esbuild options for one flavour. test/offline.test.js builds with exactly these (in memory) to
 * check that dist/ is what the source builds to, and which source files ended up in each bundle.
 */
export const optionsFor = (f) => ({
  absWorkingDir: here('.'),
  entryPoints: [here('./src/plugin.js')],
  outfile: here(`./dist/${f.file}`),
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['chrome120'],
  charset: 'utf8',
  legalComments: 'none',
  // Syntax-only minifying: folds the __ALLOW_NET_UPDATER__ branches away (without it esbuild keeps
  // `if (false) …`), but keeps names and line breaks, so the output stays readable.
  minifySyntax: true,
  define: {
    __ALLOW_NET_UPDATER__: String(f.net),
    __RELEASE_REPO__: JSON.stringify(REPO),
    __BDD_VERSION__: JSON.stringify(pkg.version),
  },
  banner: { js: banner(f) },
  // BetterDiscord wants module.exports to be the plugin class itself.
  footer: { js: 'module.exports = module.exports.default;' },
});

// Build when run (npm run build), not when imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(here('./dist/'), { recursive: true });
  for (const f of FLAVORS) await build({ ...optionsFor(f), logLevel: silent ? 'warning' : 'info' });
}
