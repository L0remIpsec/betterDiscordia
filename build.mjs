// betterDiscordia build: bundles src/ into one BetterDiscord plugin file.
import { build } from 'esbuild';
import { readFileSync, mkdirSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const banner = `/**
 * @name betterDiscordia
 * @author Thraxx
 * @description A comprehensive and unnecessary Discordian total conversion: five seasonal Looks, the Erisian tongue, ddate everywhere, Official Discordian Document numbers, fnords, the Golden Apple and 29 other things nobody needed. Hail Eris.
 * @version ${pkg.version}
 * @license Kopyleft (All Rites Reversed)
 */
/* Built from src/ by build.mjs. Edit the source, not this file. Fnord. */`;

mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
await build({
  entryPoints: [new URL('./src/plugin.js', import.meta.url).pathname],
  outfile: new URL('./dist/betterDiscordia.plugin.js', import.meta.url).pathname,
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['chrome120'],
  charset: 'utf8',
  legalComments: 'none',
  banner: { js: banner },
  // BetterDiscord wants module.exports to be the plugin class itself.
  footer: { js: 'module.exports = module.exports.default;' },
  logLevel: 'info',
});
