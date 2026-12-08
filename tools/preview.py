"""
Screenshot every Look: loads the BUILT plugin into tools/mock-discord.html in a real Chrome,
with a fake BdApi, once per Look, and saves docs/looks/<id>.png (plus greyface.png, the plain page).

    npm run build && python tools/preview.py [path/to/chrome]

Needs: pip install playwright (and either `playwright install chromium` or a Chrome path).
The mock page is not Discord, and fonts are whatever this machine has: on Windows you get
the real Gabriola, Constantia, Bahnschrift, Ink Free and Consolas.
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLUGIN = (ROOT / "dist" / "betterDiscordia.plugin.js").read_text(encoding="utf-8")
PAGE = (ROOT / "tools" / "mock-discord.html").as_uri()
OUT = ROOT / "docs" / "looks"
LOOKS = ["chaos", "discord", "confusion", "bureaucracy", "aftermath", "tibs"]

FAKE_BD = """
(settings) => {
  const data = new Map([['betterDiscordia:settings', settings], ['betterDiscordia:state', { welcomed: true, lookAnnounced: settings.look_mode, appleDay: '9999' }]]);
  const host = document.createElement('bd-styles'); document.head.append(host);
  window.BdApi = {
    Data: { load: (n, k) => structuredClone(data.get(`${n}:${k}`)), save: (n, k, v) => data.set(`${n}:${k}`, structuredClone(v)) },
    DOM: {
      addStyle: (id, css) => { let s = document.getElementById(id); if (!s) { s = document.createElement('style'); s.id = id; host.append(s); } s.textContent = css; },
      removeStyle: (id) => document.getElementById(id)?.remove(),
    },
    UI: { showToast() {} },
    Webpack: { getByKeys: () => null, getStore: (n) => (n === 'UserStore' ? { getCurrentUser: () => ({ id: '999', username: 'thraxx' }) } : null) },
    Patcher: { before() {}, unpatchAll() {} },
    ContextMenu: { patch: () => () => {}, buildItem: (p) => p },
  };
}
"""

LOAD = """
(code) => {
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  window.__bdd = new module.exports({});
  window.__bdd.start();
}
"""


def main():
    chrome = sys.argv[1] if len(sys.argv) > 1 else None
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
        for look in [None, *LOOKS]:
            page = browser.new_page(viewport={"width": 1400, "height": 760})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(PAGE)
            settings = {"look_mode": look or "season", "eristic_intensity": 0 if look is None else 5, "enable_fnords": False, "golden_apple": False}
            page.evaluate(FAKE_BD, settings)
            page.evaluate(LOAD, PLUGIN)
            page.wait_for_timeout(400)
            name = look or "greyface"
            page.screenshot(path=str(OUT / f"{name}.png"))
            info = page.evaluate("""() => ({
              look: [...document.documentElement.classList].join(' '),
              sidebar: getComputedStyle(document.querySelector('.sidebar_c48ade')).backgroundColor,
              chat: getComputedStyle(document.querySelector('main[class*="chatContent"]')).backgroundImage.slice(0, 40),
              renamed: window.__bdd.app.tongue.stats.renamed,
            })""")
            errors = [e for e in errors if "not found" not in e]  # the fake BdApi has no Dispatcher or MessageActions
            print(name, json.dumps(info), "errors:", errors or "none")
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
