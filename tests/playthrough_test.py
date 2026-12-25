"""Scripted playthrough of all 6 floors with a 'bot' nurse (uses debug hooks to bump into things).
Verifies: tasks flow, lab samples, code blue, elevator, reports, completion; screenshots each floor."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
# Uses system Chrome if present (Linux test box); otherwise Playwright's own Chromium (run: playwright install chromium)
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if os.path.exists("/usr/bin/google-chrome") else {}

ROOT = Path(__file__).resolve().parent.parent
GAME = (ROOT / "site" / "index.html").as_uri()
SHOTS = ROOT / "tests" / "shots"
errors = []

BOT = r"""
window.__bot = {
  find(ch){ const o=[]; WR.G.map.forEach((r,y)=>r.forEach((c,x)=>{ if(c===ch) o.push([x,y]); })); return o; },
  adj(x,y){ for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) if (WR.passable(x+dx,y+dy)) return [x+dx,y+dy]; return null; },
  use(x,y){ const a=this.adj(x,y); if(!a) return false; WR.debug.teleport(a[0],a[1]); WR.debug.interact(x,y); return true; },
  useChar(ch){ const t=this.find(ch)[0]; return t ? this.use(t[0],t[1]) : false; },
  sim(sec){ for(let i=0;i<sec*20;i++) WR.Game.update(0.05); },
  step(wash){
    const G=WR.G, ST={meds:'P',iv:'I',dressing:'W',oxygen:'O'};
    const act = WR.Game.activeRequests().sort((a,b)=> (a.state==='code'?-1:0)-(b.state==='code'?-1:0));
    for (const p of act){
      if (G.state!=='play') return;
      if (p.state==='code'){ this.useChar('X'); this.use(p.tx,p.ty); }
      else if (p.state==='need' && p.need.type==='lab'){ if(wash) this.useChar('H'); G.player.washT=0; this.use(p.tx,p.ty); this.useChar('L'); }
      else if (p.state==='need'){ this.useChar(ST[p.need.type]); if(wash) this.useChar('H'); G.player.washT=0; this.use(p.tx,p.ty); }
      else if (p.state==='sample'){ this.useChar('L'); }
    }
  },
  runFloor(maxSec, wash){
    const G=WR.G;
    for (let s=0; s<maxSec && G.state==='play'; s++){ this.sim(1); this.step(wash); if (G.elevatorOpen){ this.useChar('E'); break; } }
    return { state:G.state, time:Math.round(G.time), done:G.stats.done, quota:G.director.quota, missed:G.stats.missed, hai:G.stats.hai,
             codes:G.stats.codesSaved+'/'+G.stats.codesTotal, clean:G.stats.clean+'/'+G.stats.contacts, score:G.score, hearts:G.hearts };
  }
};
"""

(Path(__file__).resolve().parent / "shots").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=["--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    pg.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(GAME); pg.wait_for_timeout(800)
    pg.screenshot(path=str(SHOTS / "10_title_v2.png"))
    pg.evaluate(BOT)
    # Standard mode run through all floors
    pg.evaluate("() => { WR.Save.data.mode='standard'; }")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(300)  # title -> intro (mode from save)
    for floor in range(1, 7):
        pg.keyboard.press("Enter"); pg.wait_for_timeout(200)   # intro -> play
        pg.evaluate("() => __bot.sim(1)")
        # let real-time frames show a populated board, then screenshot mid-floor
        pg.evaluate("() => { __bot.sim(8); }")
        if floor == 4:  # show a sample in hand
            pg.evaluate("() => { const p = WR.G.patients.find(q=>q.state==='idle'); if (p) { WR.debug.assignNeed(p,'lab','yellow'); __bot.use(p.tx,p.ty); } }")
        if floor == 5:
            pg.evaluate("() => { const p = WR.G.patients.find(q=>q.state==='idle'); if (p) WR.debug.startCode(p,false); WR.G.director.quota++; }")
        if floor in (1, 2):
            pg.evaluate("() => { __bot.useChar('P'); }")
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(SHOTS / f"2{floor}_floor{floor}_play.png"))
        res = pg.evaluate("() => __bot.runFloor(400, true)")
        print(f"Floor {floor}:", res)
        pg.wait_for_timeout(400)
        if floor in (1, 5):
            pg.screenshot(path=str(SHOTS / f"3{floor}_floor{floor}_report.png"))
        if res["state"] != "report":
            print("  !! floor did not reach report"); break
        pg.keyboard.press("Enter"); pg.wait_for_timeout(300)  # report -> next intro / complete
    pg.screenshot(path=str(SHOTS / "40_after_last.png"))
    final = pg.evaluate("() => ({state: WR.G.state, score: WR.G.score, save: WR.Save.data})")
    print("Final:", final)
    # Fail path: standard mode, ignore patients on floor 1
    pg.evaluate("() => { WR.Game.newRun('standard', 0); WR.UI.showIntro(); }")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    fail = pg.evaluate("() => { for (let i=0;i<400 && WR.G.state==='play';i++) __bot.sim(1); return {state: WR.G.state, missed: WR.G.stats.missed, hearts: WR.G.hearts}; }")
    print("Fail path:", fail)
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(SHOTS / "41_fail.png"))
    # Relaxed: no hearts lost, bed turnover keeps the floor finishable
    pg.evaluate("() => { WR.Game.newRun('relaxed', 0); WR.UI.showIntro(); }")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    rel = pg.evaluate("() => { __bot.sim(150); const r1 = {missed: WR.G.stats.missed, hearts: WR.G.hearts, gone: WR.G.patients.filter(p=>p.state==='gone').length}; const r2 = __bot.runFloor(400, false); return [r1, r2]; }")
    print("Relaxed neglect then finish:", rel)
    b.close()

print("ERRORS:" if errors else "No console errors.")
for e in errors[:20]: print("  ", e)
