from pathlib import Path
from playwright.sync_api import sync_playwright
import os
# Uses system Chrome if present (Linux test box); otherwise Playwright's own Chromium (run: playwright install chromium)
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if os.path.exists("/usr/bin/google-chrome") else {}
ROOT = Path(__file__).resolve().parent.parent
SH = ROOT / "tests" / "shots"
(Path(__file__).resolve().parent / "shots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH)
    pg = b.new_page(viewport={"width": 1280, "height": 860})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((ROOT / "site" / "index.html").as_uri()); pg.wait_for_timeout(900)
    pg.screenshot(path=str(SH / "50_title_v3.png"))
    pg.evaluate("() => { WR.Game.newRun('relaxed', 5); WR.UI.showIntro(); }"); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    pg.evaluate("() => { for (let i=0;i<160;i++) WR.Game.update(0.05); WR.G.player.hands='contaminated'; WR.debug.teleport(6,6); WR.Game.placeFogger(); }")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=str(SH / "51_night_contaminated.png"))
    print("errors:", errs)
    b.close()
