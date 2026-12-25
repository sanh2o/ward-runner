/* =========================================================================
   WARD RUNNER · 06 · Renderer (canvas 336x208, scaled up with crisp pixels)
   ========================================================================= */
'use strict';
(function (WR) {
  const T = WR.TILE, COLS = WR.COLS, ROWS = WR.ROWS;
  const OUT = '#1a1c2c';
  let cv, ctx, st, stx, lc, lcx;
  const G = WR.G;

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function floorType(x, y) {
    if (y === 1 || y === 2 || y === 10 || y === 11) return 'room';
    return 'corr';
  }
  function isWall(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
    const ch = G.map[y][x];
    return ch === '#' || ch === 'E';
  }

  // ------------------------------------------------------------------ STATIC LAYER
  function bakeStatic() {
    const TP = WR.TilePaint, th = G.theme;
    stx.clearRect(0, 0, WR.W, WR.H);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = G.map[y][x], px = x * T, py = y * T;
        if (ch === '#' || ch === 'E') {
          const below = (y + 1 < ROWS && !isWall(x, y + 1)) ? (floorType(x, y + 1) === 'corr' && G.map[y + 1][x] !== 'd' ? 'corridor' : 'room') : null;
          TP.wall(stx, px, py, x, y, th, isWall, below);
          continue;
        }
        if (ch === 'd') { TP.door(stx, px, py, x, y, th); continue; }
        if (floorType(x, y) === 'room') TP.room(stx, px, py, x, y, th);
        else TP.corridor(stx, px, py, x, y, th);
        switch (ch) {
          case 'c': TP.clutter(stx, px, py, th.clutter, x, y); break;
          case '~': TP.spill(stx, px, py, x, y); break;
          case 'B': {
            const p = G.patients.find((q) => q.tx === x && q.ty === y);
            stx.drawImage(p ? p.cv : G.emptyBedCv, px, py);
            break;
          }
          case 'b': stx.drawImage(G.emptyBedCv, px, py); break;
          case 'C': TP.chairs(stx, px, py); break;
          case '*': TP.plant(stx, px, py); break;
          case '|': TP.curtain(stx, px, py, th); break;
          case 'P': case 'I': case 'W': case 'O': case 'L': case 'X': case 'H': case 'N':
            TP.station(stx, px, py, ch); break;
        }
      }
    }
    G.staticDirty = false;
  }

  // ------------------------------------------------------------------ DYNAMIC PIECES
  function drawElevator(t) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (G.map[y][x] !== 'E') continue;
      const px = x * T, py = y * T, a = G.elevAnim;
      ctx.fillStyle = OUT; ctx.fillRect(px + 1, py, 14, 16);
      ctx.fillStyle = '#fde68a'; ctx.fillRect(px + 2, py + 2, 12, 14);          // lit interior
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(px + 2, py + 13, 12, 3);
      const w = Math.round(6 * (1 - a));
      ctx.fillStyle = '#b8c4d2'; ctx.fillRect(px + 2, py + 2, w, 14); ctx.fillRect(px + 14 - w, py + 2, w, 14);
      ctx.fillStyle = '#e2e8f0'; if (w > 1) { ctx.fillRect(px + 3, py + 3, 1, 10); ctx.fillRect(px + 15 - w, py + 3, 1, 10); }
      ctx.fillStyle = '#64748b'; if (w > 0) { ctx.fillRect(px + 1 + w, py + 2, 1, 14); ctx.fillRect(px + 14 - w, py + 2, 1, 14); }
      // indicator light + LIFT sign on the wall above
      const on = G.elevatorOpen;
      ctx.fillStyle = on ? (Math.floor(t * 4) % 2 ? '#22c55e' : '#86efac') : '#ef4444';
      ctx.fillRect(px + 6, py, 4, 2);
      WR.drawText(ctx, 'LIFT', px + 1, py - 9, on ? '#16a34a' : '#64748b');
      if (on) {                                                             // bouncing arrow
        const bx = px - 13 + Math.round(Math.sin(t * 8) * 2);
        WR.drawText(ctx, '>>', bx, py + 5, '#16a34a', 1, '#ffffff');
      }
    }
  }

  function pulseRect(x, y, color, t) {
    const a = 0.45 + 0.4 * Math.sin(t * 7);
    ctx.globalAlpha = a; ctx.fillStyle = color;
    ctx.fillRect(x - 1, y - 1, 18, 1); ctx.fillRect(x - 1, y + 16, 18, 1);
    ctx.fillRect(x - 1, y - 1, 1, 18); ctx.fillRect(x + 16, y - 1, 1, 18);
    ctx.globalAlpha = 1;
  }

  // Gentle guidance: glow what you need next (easy-pace assist)
  function drawGuides(t) {
    const pl = G.player, c = pl.carrying;
    const act = WR.Game.activeRequests();
    if (!act.length) return;
    const STATION = { meds: 'P', iv: 'I', dressing: 'W', oxygen: 'O' };
    const glowChars = new Set(), glowBeds = [];
    if (!c) {
      for (const p of act) {
        if (p.state === 'code') glowChars.add('X');
        else if (p.state === 'need' && STATION[p.need.type]) glowChars.add(STATION[p.need.type]);
        else if (p.state === 'need' && p.need.type === 'lab') glowBeds.push(p);
      }
    } else if (c.type === 'sample') glowChars.add('L');
    else {
      for (const p of act) {
        if ((p.state === 'need' && p.need.type === c.type) || (c.type === 'cart' && p.state === 'code')) glowBeds.push(p);
      }
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (glowChars.has(G.map[y][x])) pulseRect(x * T, y * T, '#facc15', t);
    for (const p of glowBeds) pulseRect(p.tx * T, p.ty * T, '#facc15', t);
  }

  function drawSpillBubbles(t) {
    for (const k in G.spills) {
      const s = G.spills[k];
      const frac = s.t / G.floor.germSpawn;
      if (frac < 0.65) continue;
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = '#6dd36b';
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.5 + i * 0.33) % 1;
        ctx.fillRect(x * T + 4 + i * 3, y * T + 10 - Math.round(ph * 8), 1, 1);
      }
    }
  }

  function drawItems(t) {
    for (const it of G.items) {
      const px = it.tx * T, py = it.ty * T;
      const bob = Math.round(Math.sin(t * 5 + it.tx) * 1.5);
      ctx.fillStyle = OUT; ctx.fillRect(px + 2, py + 2 + bob, 12, 12);
      ctx.fillStyle = Math.floor(t * 6) % 2 ? '#fef08a' : '#fde047'; ctx.fillRect(px + 3, py + 3 + bob, 10, 10);
      ctx.drawImage(WR.SPR.icon[WR.POWERUPS[it.type].icon], px + 4, py + 4 + bob);
    }
  }

  // Faint preview of the + blast zone (easy-pace helper; also shows a fogger hidden under the nurse)
  function drawBlastPreview(t) {
    for (const f of G.foggers) {
      const urgency = 1 - WR.clamp(f.fuse / 2, 0, 1);
      ctx.fillStyle = `rgba(56,214,240,${0.10 + 0.16 * urgency + 0.06 * Math.sin(t * 12)})`;
      for (const tl of WR.Game.blastReach(f)) ctx.fillRect(tl.tx * T + 1, tl.ty * T + 1, 14, 14);
    }
  }

  function drawFoggers(t) {
    for (const f of G.foggers) {
      const px = f.tx * T, py = f.ty * T;
      const squash = Math.sin(f.t * (6 + (2 - f.fuse) * 10)) > 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(20,28,45,0.25)'; ctx.fillRect(px + 4, py + 14, 8, 2);
      ctx.drawImage(WR.SPR.fogger, px, py - squash);
      if (Math.sin(f.t * (8 + (2 - f.fuse) * 14)) > 0) { ctx.fillStyle = '#ef4444'; ctx.fillRect(px + 7, py + 2 - squash, 2, 1); }
      if (Math.random() < 0.3) G.particles.push({ x: px + 8, y: py + 2, vx: WR.rand(-6, 6), vy: -12, life: 0.4, color: '#e0fbff', size: 1 });
    }
  }

  function drawBlasts() {
    for (const b of G.blasts) {
      const k = b.t / b.max;
      for (const tl of b.tiles) {
        const px = tl.tx * T, py = tl.ty * T;
        ctx.fillStyle = `rgba(110,231,249,${0.25 + 0.45 * k})`;
        ctx.fillRect(px, py, 16, 16);
        const horiz = tl.d === 'left' || tl.d === 'right';
        const w = Math.max(2, Math.round(10 * k));
        const half = Math.floor((16 - w) / 2);
        ctx.fillStyle = `rgba(224,251,255,${0.5 + 0.5 * k})`;
        if (tl.part === 'c') { ctx.fillRect(px + half, py, w, 16); ctx.fillRect(px, py + half, 16, w); }
        else if (horiz) ctx.fillRect(px + (tl.part === 'end' && tl.d === 'left' ? 3 : 0), py + half, tl.part === 'end' ? 13 : 16, w);
        else ctx.fillRect(px + half, py + (tl.part === 'end' && tl.d === 'up' ? 3 : 0), w, tl.part === 'end' ? 13 : 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + ((tl.tx * 7 + Math.floor(k * 10)) % 13) + 1, py + ((tl.ty * 5 + Math.floor(k * 13)) % 13) + 1, 2, 2);
      }
    }
  }

  function drawShadow(x, y) { ctx.fillStyle = 'rgba(20,28,45,0.22)'; ctx.fillRect(x + 3, y + 14, 10, 2); }

  function drawPlayer(t) {
    const p = G.player;
    const set = p.hands === 'contaminated' ? WR.SPR.nurseGerm : WR.SPR.nurse;
    const frames = set[p.face] || set.down;
    const idx = p.moving ? Math.floor(p.anim * 9) % 4 : 0;
    let x = Math.round(p.x), y = Math.round(p.y) - (idx % 2 === 1 ? 1 : 0);
    if (p.nudge > 0) { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.face]; x += d[0] * 2; y += d[1] * 2; }
    drawShadow(Math.round(p.x), Math.round(p.y));
    const flicker = p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0;
    if (!flicker) ctx.drawImage(frames[idx], x, y - 1);
    if (p.gloves > 0) {                                    // glove shield sparkles
      for (let i = 0; i < 4; i++) {
        const a = t * 4 + i * Math.PI / 2;
        ctx.fillStyle = '#9bd3ff';
        ctx.fillRect(x + 8 + Math.round(Math.cos(a) * 9), y + 8 + Math.round(Math.sin(a) * 9), 1, 1);
      }
    }
  }

  function drawGerms(g) {
    const frames = g.kind === 'super' ? WR.SPR.superbug : WR.SPR.germ;
    const f = frames[Math.floor(g.anim * 4) % 2];
    const x = Math.round(g.x), y = Math.round(g.y) + (Math.floor(g.anim * 4) % 2);
    drawShadow(Math.round(g.x), Math.round(g.y));
    if (g.hitCd > 0 && Math.floor(g.hitCd * 16) % 2) return;
    ctx.drawImage(f, x, y - 1);
    if (g.kind === 'super' && g.hp > 1) {
      ctx.fillStyle = '#ffe66d';
      for (let i = 0; i < 6; i++) {
        const a = g.anim * 2 + i * Math.PI / 3;
        ctx.fillRect(x + 8 + Math.round(Math.cos(a) * 8), y + 8 + Math.round(Math.sin(a) * 8), 1, 1);
      }
    }
  }

  function bubble(x, y, border, iconCv) {
    ctx.fillStyle = OUT; ctx.fillRect(x, y, 12, 12); ctx.fillRect(x + 5, y + 12, 2, 2);
    ctx.fillStyle = border; ctx.fillRect(x + 1, y + 1, 10, 10); ctx.fillRect(x + 5, y + 11, 2, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 2, 8, 8);
    if (iconCv) ctx.drawImage(iconCv, x + 2, y + 2);
  }
  function bar(x, y, frac, color) {
    ctx.fillStyle = OUT; ctx.fillRect(x, y, 14, 3);
    ctx.fillStyle = '#334155'; ctx.fillRect(x + 1, y + 1, 12, 1);
    ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round(12 * WR.clamp(frac, 0, 1))), 1);
  }

  function drawPatientOverlays(t) {
    const I = WR.SPR.icon;
    for (const p of G.patients) {
      const px = p.tx * T, py = p.ty * T;
      const bounce = p.alert > 0 ? -Math.round(Math.abs(Math.sin(p.alert * 10)) * 3) : 0;
      if (p.state === 'need') {
        const acu = WR.ACUITY[p.need.acuity];
        const st = p.need.stab;
        const border = (p.need.acuity === 'red' && Math.floor(t * 5) % 2) ? '#ffffff' : acu.color;
        bubble(px + 2, py - 12 + bounce, border, I[WR.ITEMS[p.need.type].icon]);
        bar(px + 1, py + 13, st / 100, st > 60 ? '#22c55e' : st > 30 ? '#f5b301' : '#ef4444');
      } else if (p.state === 'sample') {
        bubble(px + 2, py - 12, '#a855f7', I.check);
        WR.drawText(ctx, 'LAB', px + 2, py + 11, Math.floor(t * 3) % 2 ? '#7c3aed' : '#ffffff', 1, OUT);
      } else if (p.state === 'code') {
        if (Math.floor(t * 6) % 2) { ctx.fillStyle = 'rgba(239,68,68,0.45)'; ctx.fillRect(px, py, 16, 16); }
        bubble(px + 2, py - 12 - (Math.floor(t * 6) % 2), '#ef4444', I.heart);
        bar(px + 1, py + 13, p.codeT / p.codeMax, '#ef4444');
      } else if (p.happy > 0) {
        const yy = py - 4 - Math.round((2 - p.happy) * 6);
        ctx.globalAlpha = Math.min(1, p.happy);
        ctx.fillStyle = '#ff7eb6'; ctx.fillRect(px + 6, yy, 2, 2); ctx.fillRect(px + 9, yy, 2, 2); ctx.fillRect(px + 6, yy + 1, 5, 2); ctx.fillRect(px + 7, yy + 3, 3, 1);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawCarry() {
    const p = G.player, c = p.carrying;
    if (!c) return;
    const x = Math.round(p.x) + 3, y = Math.round(p.y) - 11;
    ctx.fillStyle = OUT; ctx.fillRect(x - 1, y - 1, 12, 12);
    ctx.fillStyle = c.type === 'sample' ? '#ede4fb' : '#ffffff'; ctx.fillRect(x, y, 10, 10);
    ctx.drawImage(WR.SPR.icon[WR.ITEMS[c.type].icon], x + 1, y + 1);
    if (c.type === 'sample') {                                   // sample freshness bar
      ctx.fillStyle = OUT; ctx.fillRect(x - 1, y + 11, 12, 3);
      ctx.fillStyle = c.t / c.max > 0.35 ? '#a855f7' : '#ef4444';
      ctx.fillRect(x, y + 12, Math.round(10 * c.t / c.max), 1);
    }
  }

  function drawParticles() {
    for (const pt of G.particles) {
      ctx.globalAlpha = WR.clamp(pt.life * 2, 0, 1);
      ctx.fillStyle = pt.color; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    for (const f of G.floats) {
      ctx.globalAlpha = WR.clamp(f.life * 2, 0, 1);
      WR.drawText(ctx, f.text, f.x, f.y, f.color, 1, OUT);
    }
    ctx.globalAlpha = 1;
  }

  function hole(x, y, r) {
    const g = lcx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    lcx.fillStyle = g; lcx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function drawNight(t) {
    lcx.globalCompositeOperation = 'source-over';
    lcx.clearRect(0, 0, WR.W, WR.H);
    lcx.fillStyle = 'rgba(5,8,34,0.74)'; lcx.fillRect(0, 0, WR.W, WR.H);
    lcx.globalCompositeOperation = 'destination-out';
    const p = G.player;
    hole(p.x + 8, p.y + 8, 62);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const ch = G.map[y][x];
      if (ch === 'N') hole(x * T + 8, y * T + 8, 36);
      else if (ch === 'H' || ch === 'X' || 'PIWOL'.includes(ch)) hole(x * T + 8, y * T + 8, 16);
      else if (ch === 'E') hole(x * T + 8, y * T + 8, G.elevatorOpen ? 40 : 18);
    }
    for (const q of G.patients) {
      if (q.state === 'need' || q.state === 'sample') hole(q.tx * T + 8, q.ty * T + 4, 24);
      if (q.state === 'code') hole(q.tx * T + 8, q.ty * T + 8, 34);
    }
    for (const f of G.foggers) hole(f.tx * T + 8, f.ty * T + 8, 18);
    for (const b of G.blasts) for (const tl of b.tiles) hole(tl.tx * T + 8, tl.ty * T + 8, 14);
    ctx.drawImage(lc, 0, 0);
    // glowing call lights
    ctx.globalCompositeOperation = 'lighter';
    for (const q of G.patients) {
      if (q.state !== 'need' && q.state !== 'code') continue;
      const col = q.state === 'code' ? '#ef4444' : WR.ACUITY[q.need.acuity].color;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 5 + q.id);
      ctx.fillStyle = col; ctx.fillRect(q.tx * T - 2, q.ty * T - 2, 20, 20);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------------ TITLE SCREEN
  function drawTitle(t) {
    ctx.drawImage(st, 0, 0);
    ctx.fillStyle = 'rgba(8,14,30,0.78)'; ctx.fillRect(0, 0, WR.W, WR.H);
    // logo (5x7 font, two-tone, drop shadow)
    const title = 'WARD RUNNER', sc = 3, w = WR.bigW(title, sc);
    const x0 = Math.round((WR.W - w) / 2) + 8, y0 = 12;
    WR.drawBig(ctx, title, x0, y0, '#2ec4b6', sc, '#04121f');
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y0 + 4 * sc, WR.W, 3 * sc); ctx.clip();
    WR.drawBig(ctx, title, x0, y0, '#a7f3d0', sc);
    ctx.restore();
    const sub = 'HOSPITAL SHIFT', w2 = WR.bigW(sub, 2);
    WR.drawBig(ctx, sub, Math.round((WR.W - w2) / 2) + 8, y0 + 27, '#ffe66d', 2, '#04121f');
    // first-aid badge: white cross on green (a red cross on white is a protected emblem)
    const cx = x0 - 20, cy = y0 + 3;
    ctx.fillStyle = '#2f8f46'; ctx.fillRect(cx, cy, 14, 14);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 5, cy + 2, 4, 10); ctx.fillRect(cx + 2, cy + 5, 10, 4);
    // parade: nurse with an IV bag, chased by germs, chasing back with a fogger
    const lane = 70, span = WR.W + 120;
    const phase = (t * 46) % span;
    const forward = Math.floor((t * 46) / span) % 2 === 0;
    const nx = forward ? phase - 40 : WR.W + 40 - phase;
    const frames = WR.SPR.nurse[forward ? 'right' : 'left'];
    ctx.drawImage(frames[Math.floor(t * 9) % 4], Math.round(nx), lane - (Math.floor(t * 9) % 2));
    ctx.drawImage(WR.SPR.icon.iv, Math.round(nx) + 4, lane - 10);
    for (let i = 0; i < 3; i++) {
      const gx = forward ? nx - 28 - i * 20 : nx + 28 + i * 20;
      const sp = i === 2 ? WR.SPR.superbug : WR.SPR.germ;
      ctx.drawImage(sp[Math.floor(t * 4 + i) % 2], Math.round(gx), lane + (Math.floor(t * 4 + i) % 2));
    }
    ctx.fillStyle = 'rgba(46,196,182,0.35)'; ctx.fillRect(0, lane + 17, WR.W, 1);
  }

  // ------------------------------------------------------------------ MAIN DRAW
  WR.Render = {
    init(canvas) {
      cv = canvas; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      st = makeCanvas(WR.W, WR.H); stx = st.getContext('2d');
      lc = makeCanvas(WR.W, WR.H); lcx = lc.getContext('2d');
    },
    draw(t) {
      if (!G.map) return;
      if (G.staticDirty) bakeStatic();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = G.theme.bg; ctx.fillRect(0, 0, WR.W, WR.H);
      if (G.state === 'title' || G.state === 'help') { drawTitle(t); return; }
      const sh = G.shake > 0 ? Math.round(WR.rand(-1, 1) * 2) : 0;
      ctx.setTransform(1, 0, 0, 1, sh, sh ? Math.round(WR.rand(-1, 1)) : 0);
      ctx.drawImage(st, 0, 0);
      drawSpillBubbles(t);
      drawElevator(t);
      if (G.state === 'play' || G.state === 'paused') drawGuides(t);
      drawItems(t);
      drawBlastPreview(t);
      drawFoggers(t);
      drawBlasts();
      const ents = G.germs.map((g) => ({ y: g.y, g })).concat([{ y: G.player.y + 0.5, p: true }]).sort((a, b) => a.y - b.y);
      for (const e of ents) e.p ? drawPlayer(t) : drawGerms(e.g);
      if (G.theme.night) drawNight(t);
      if (G.state !== 'intro') drawPatientOverlays(t);
      drawCarry();
      drawParticles();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (G.state === 'intro' || G.state === 'paused' || G.state === 'report' || G.state === 'fail' || G.state === 'complete') {
        ctx.fillStyle = 'rgba(8,14,30,0.55)'; ctx.fillRect(0, 0, WR.W, WR.H);
      }
    }
  };
})(window.WR);
