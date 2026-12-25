"""Headless smoke test: loads the built game, checks console errors, plays a little, screenshots."""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
# Uses system Chrome if present (Linux test box); otherwise Playwright's own Chromium (run: playwright install chromium)
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if os.path.exists("/usr/bin/google-chrome") else {}

ROOT = Path(__file__).resolve().parent.parent
GAME = (ROOT / "site" / "index.html").as_uri()
SHOTS = ROOT / "tests" / "shots"
errors = []

(Path(__file__).resolve().parent / "shots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=["--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    pg.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(GAME)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(SHOTS / "01_title.png"))
    pg.keyboard.press("h"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(SHOTS / "02_help.png"))
    pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
    pg.screenshot(path=str(SHOTS / "03_intro_f1.png"))
    pg.keyboard.press("Enter"); pg.wait_for_timeout(3500)
    pg.screenshot(path=str(SHOTS / "04_play_f1.png"))
    # walk right a bit and drop a fogger
    pg.keyboard.down("ArrowRight"); pg.wait_for_timeout(700); pg.keyboard.up("ArrowRight")
    pg.keyboard.press("Space"); pg.wait_for_timeout(400)
    pg.keyboard.down("ArrowDown"); pg.wait_for_timeout(500); pg.keyboard.up("ArrowDown")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=str(SHOTS / "05_fogger.png"))
    state = pg.evaluate("""() => { const G = WR.G; return {state: G.state, t: G.time.toFixed(1), score: G.score, px: G.player.tx, py: G.player.ty,
        active: WR.Game.activeRequests().map(p => [p.bed, p.state, p.need && p.need.type]), germs: G.germs.length, foggers: G.foggers.length,
        song: WR.Audio.current()}; }""")
    print("state after play:", state)
    b.close()

print("ERRORS:" if errors else "No console errors.")
for e in errors: print("  ", e)
sys.exit(1 if any('pageerror' in e or 'console.error' in e for e in errors) else 0)
