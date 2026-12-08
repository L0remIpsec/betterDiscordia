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
    return (this.app ?? createApp(globalThis.BdApi)).panel();
  }
}
