from pathlib import Path
from playwright.sync_api import sync_playwright
import os
# Uses system Chrome if present (Linux test box); otherwise Playwright's own Chromium (run: playwright install chromium)
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if os.path.exists("/usr/bin/google-chrome") else {}
ROOT = Path(__file__).resolve().parent.parent
(Path(__file__).resolve().parent / "shots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH)
    ctx = b.new_context(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((ROOT / "site" / "index.html").as_uri()); pg.wait_for_timeout(700)
    pg.screenshot(path=str(ROOT / "tests/shots/60_phone_landscape_title.png"))
    pg.tap("[data-act=start]"); pg.wait_for_timeout(300); pg.tap("[data-act=go]"); pg.wait_for_timeout(2500)
    pg.screenshot(path=str(ROOT / "tests/shots/61_phone_landscape_play.png"))
    print("touch class:", pg.evaluate("() => document.body.className"), "state:", pg.evaluate("() => WR.G.state"), "errors:", errs)
    pg.keyboard.press("p"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(ROOT / "tests/shots/62_phone_pause.png"))
    b.close()
