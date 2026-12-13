/**
 * betterDiscordia — src/plugin.js
 * The BetterDiscord entry point. The meta header is added by build.mjs.
 */
import { createApp } from './bd/app.js';

export default class BetterDiscordia {
  constructor(meta) {
    this.meta = meta;
    this.app = null;
  }

  start() {
    this.app = createApp(globalThis.BdApi);
    this.app.start();
  }

  stop() {
    this.app?.stop();
    this.app = null;
  }

  getSettingsPanel() {
    // While disabled (or opened from the console), the panel gets a stopped app: it saves settings
    // and paints nothing. Each action looks up the running app, so a panel left open across a
    // reload never acts through the old one.
    return (this.app ?? createApp(globalThis.BdApi)).panel({ live: () => this.app });
  }
}
