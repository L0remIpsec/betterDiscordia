// npm run deploy            copies dist/betterDiscordia.plugin.js into BetterDiscord's plugins folder
// npm run deploy:offline    copies the offline build there instead (under the same file name)
//
// BetterDiscord reloads the plugin as soon as the file changes, so this is the whole update.
// Either build goes in as betterDiscordia.plugin.js, so you never end up with two copies.
// Set BD_PLUGINS_DIR to use another folder.
import { copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { homedir, platform } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const offline = process.argv.includes('--offline');
const src = resolve(root, 'dist', offline ? 'betterDiscordia-offline.plugin.js' : 'betterDiscordia.plugin.js');

const defaultDir = () => {
  if (platform() === 'win32') return join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'BetterDiscord', 'plugins');
  if (platform() === 'darwin') return join(homedir(), 'Library', 'Application Support', 'BetterDiscord', 'plugins');
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'BetterDiscord', 'plugins');
};
const dir = resolve(process.env.BD_PLUGINS_DIR ?? defaultDir());

if (!existsSync(dir)) {
  console.error(`No BetterDiscord plugins folder at ${dir}. Is BetterDiscord installed? (Set BD_PLUGINS_DIR to point elsewhere.)`);
  process.exit(1);
}
const dest = join(dir, 'betterDiscordia.plugin.js');
copyFileSync(src, dest);
console.log(`Deployed the ${offline ? 'offline' : 'standard'} build to ${dest}. BetterDiscord reloads it on its own.`);
const stray = join(dir, 'betterDiscordia-offline.plugin.js');
if (existsSync(stray)) console.warn(`Note: ${stray} is also there. Two copies of the same plugin conflict; remove one.`);
