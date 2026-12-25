"""Keyboard-only test on Floor 1: walk to the RX counter, wash, treat the patient, fog a germ."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
# Uses system Chrome if present (Linux test box); otherwise Playwright's own Chromium (run: playwright install chromium)
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if os.path.exists("/usr/bin/google-chrome") else {}
ROOT = Path(__file__).resolve().parent.parent
KEY = {'up': 'ArrowUp', 'down': 'ArrowDown', 'left': 'ArrowLeft', 'right': 'ArrowRight'}
(Path(__file__).resolve().parent / "shots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=["--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(viewport={"width": 1280, "height": 860})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((ROOT / "site" / "index.html").as_uri()); pg.wait_for_timeout(600)
    pg.keyboard.press("Enter"); pg.wait_for_timeout(200); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    pos = lambda: tuple(pg.evaluate("() => [WR.G.player.tx, WR.G.player.ty, WR.G.player.moving]"))
    def step(d, n=1):
        for _ in range(n):
            x0, y0, _ = pos()
            pg.keyboard.press(KEY[d])          # quick tap = exactly one tile
            for _ in range(80):                # wait until the move has started and finished
                x, y, m = pos()
                if (x, y) != (x0, y0) and not m: break
                pg.wait_for_timeout(15)
    def bump(d):
        pg.keyboard.press(KEY[d]); pg.wait_for_timeout(150)
    # wait for the first request (always Meds on floor 1)
    for _ in range(100):
        if pg.evaluate("() => WR.Game.activeRequests().length"): break
        pg.wait_for_timeout(100)
    req = pg.evaluate("() => { const p = WR.Game.activeRequests()[0]; return {bed: p.bed, x: p.tx, y: p.ty, type: p.need.type}; }")
    print("first request:", req)
    # route: start (1,4) -> right x5 -> (6,4) -> up x2 -> (6,2) -> left -> (5,2) -> bump up into RX (5,1)
    step('right', 5); step('up', 2); step('left'); bump('up')
    print("holding:", pg.evaluate("() => WR.G.player.carrying && WR.G.player.carrying.type"), "at", pos()[:2])
    # wash at sink H (4,5): back to corridor (6,4)... go to (4,4) and bump down
    step('right'); step('down', 2); step('left', 2); bump('down')
    print("hands after sink:", pg.evaluate("() => WR.G.player.hands"))
    # navigate to the bed with BFS using WR.passable, then bump
    path = pg.evaluate("""(t) => {
      const G = WR.G, start=[G.player.tx,G.player.ty], dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
      const goalTiles = Object.entries(dirs).map(([d,[dx,dy]]) => [t.x-dx, t.y-dy, d]).filter(([x,y]) => WR.passable(x,y) || (x===start[0]&&y===start[1]));
      const q=[[start,[]]], seen=new Set([start.join(',')]);
      while(q.length){ const [[x,y],path]=q.shift();
        const g = goalTiles.find(([gx,gy])=>gx===x&&gy===y); if (g) return {path, last:g[2]};
        for (const [d,[dx,dy]] of Object.entries(dirs)){ const nx=x+dx, ny=y+dy, k=nx+','+ny; if(seen.has(k)||!WR.passable(nx,ny)||G.map[ny][nx]==='~') continue; seen.add(k); q.push([[nx,ny],path.concat(d)]); } }
      return null; }""", req)
    print("path:", ''.join(x[0] for x in path['path']), "then bump", path['last'])
    for d in path['path']: step(d)
    print("at", pos()[:2], "before bump")
    bump(path['last'])
    r = pg.evaluate("() => ({done: WR.G.stats.done, clean: WR.G.stats.clean, score: WR.G.score, hands: WR.G.player.hands, msg: document.getElementById('ticker').innerText.split('\\n')[0]})")
    print("after treating:", r)
    # fogger: drop one and step away; germ count before/after (germ is teleported next to it)
    pg.evaluate("() => { const g = WR.G.germs[0]; if (g) { const P = WR.G.player; g.tx=g.nx=P.tx; g.ty=g.ny=P.ty; g.x=g.tx*16; g.y=g.ty*16; g.moving=false; g.wait=5; } WR.G.player.invuln = 9; }")
    pg.keyboard.press("Space"); pg.wait_for_timeout(100)
    before = pg.evaluate("() => WR.G.germs.length")
    pg.wait_for_timeout(2600)
    print("germs before/after fog:", before, pg.evaluate("() => WR.G.germs.length"), "| germs cleared stat:", pg.evaluate("() => WR.G.stats.germs"))
    print("music:", pg.evaluate("() => WR.Audio.current()"), "| errors:", errs)
    b.close()
