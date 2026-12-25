/* =========================================================================
   WARD RUNNER · 05 · Game engine: state, rules, entities
   Bomberman: grid maze, cross-shaped blasts, destructible clutter, power-ups.
   Lode Runner: finish every job on the floor → the exit (elevator) opens.
   Hospital rules: triage, hand hygiene, right item for the right patient,
   specimens, Code Blue, spills and clutter.
   ========================================================================= */
'use strict';
(function (WR) {
  const T = WR.TILE, COLS = WR.COLS, ROWS = WR.ROWS;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const SOLID = new Set('#cBbPIWOLHXNEC*|'.split(''));
  const STATION_ITEM = { P: 'meds', I: 'iv', W: 'dressing', O: 'oxygen', X: 'cart' };

  const ITEMS = {
    meds:     { label: 'Medication',     icon: 'meds',     emoji: '💊', from: 'the green RX counter (Pharmacy)' },
    iv:       { label: 'IV fluids',      icon: 'iv',       emoji: '💧', from: 'the blue IV counter' },
    dressing: { label: 'Wound dressing', icon: 'dressing', emoji: '🩹', from: 'the orange WND counter' },
    oxygen:   { label: 'Oxygen',         icon: 'oxygen',   emoji: '🫁', from: 'the dark-green O2 counter' },
    lab:      { label: 'Blood test',     icon: 'tube',     emoji: '🧪', from: 'the bedside (draw it, then take it to LAB)' },
    sample:   { label: 'Blood sample',   icon: 'tube',     emoji: '🧪', from: '' },
    cart:     { label: 'Crash cart',     icon: 'heart',    emoji: '⚡', from: 'the red crash cart' }
  };
  WR.ITEMS = ITEMS;

  const MODES = {
    relaxed:  { label: 'Relaxed',  drain: 0.55, germSpeed: 0.85, interval: 1.15, code: 1.5, sample: 1.5, hearts: false },
    standard: { label: 'Standard', drain: 1.0,  germSpeed: 1.0,  interval: 1.0,  code: 1.0, sample: 1.0, hearts: true }
  };
  WR.MODES = MODES;

  const POWERUPS = {
    coffee: { label: 'Coffee: walk faster', icon: 'coffee' },
    fogger: { label: 'Extra fogger: carry +1', icon: 'fogmini' },
    range:  { label: 'Stronger mix: blast +1 tile', icon: 'range' },
    gloves: { label: 'Gloves: 15 s germ shield', icon: 'gloves' }
  };
  WR.POWERUPS = POWERUPS;

  const G = {
    state: 'title', mode: 'relaxed', floorIdx: 0, score: 0,
    power: { foggers: 1, range: 2, speed: 0 },
    hintsShown: {}, map: null, patients: [], germs: [], foggers: [], blasts: [],
    items: [], particles: [], floats: [], spills: {}, time: 0, titleT: 0, shake: 0
  };
  WR.G = G;

  const key = (x, y) => x + ',' + y;
  const M = () => MODES[G.mode];
  const UI = (fn, ...a) => { if (WR.UI && WR.UI[fn]) WR.UI[fn](...a); };
  const sfx = (n) => WR.Audio && WR.Audio.sfx(n);
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? '#' : G.map[y][x];
  const fogAt = (x, y) => G.foggers.find((f) => f.tx === x && f.ty === y);
  const patientAt = (x, y) => G.patients.find((p) => p.tx === x && p.ty === y);

  function passable(x, y) {
    const ch = tileAt(x, y);
    if (SOLID.has(ch)) return false;
    if (fogAt(x, y)) return false;
    return true;
  }
  WR.passable = passable;

  function addScore(n, x, y, color) {
    G.score = Math.max(0, G.score + n);
    if (x !== undefined) floatText((n > 0 ? '+' : '') + n, x, y, color || (n > 0 ? '#ffe66d' : '#ff6b6b'));
  }
  function floatText(text, x, y, color) {
    x = WR.clamp(x, 1, WR.W - WR.textW(text) - 1);
    G.floats.push({ text, x, y: Math.max(8, y), color, life: 1.1 });
  }
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (speed || 40) * (0.4 + Math.random());
      G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, life: 0.4 + Math.random() * 0.4, color, size: Math.random() < 0.3 ? 2 : 1 });
    }
  }
  function hint(id, text) {
    if (G.hintsShown[id]) return;
    G.hintsShown[id] = true;
    UI('hint', text);
  }

  // ------------------------------------------------------------------ FLOOR SETUP
  function loadFloor(idx, preview) {
    const F = WR.FLOORS[idx];
    G.floorIdx = idx; G.floor = F; G.theme = WR.THEMES[F.theme];
    G.map = F.map.map((r) => r.split(''));
    G.germs = []; G.foggers = []; G.blasts = []; G.items = []; G.particles = []; G.floats = [];
    G.patients = []; G.spills = {};
    G.hasCart = F.map.some((r) => r.includes('X'));
    const names = F.names.slice().sort(() => Math.random() - 0.5);
    let sx = 1, sy = 4;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = G.map[y][x];
        if (ch === '@') { sx = x; sy = y; G.map[y][x] = '.'; }
        else if (ch === 'g' || ch === 'u') { G.map[y][x] = '.'; G.germs.push(newGerm(x, y, ch === 'u')); }
        else if (ch === '~') G.spills[key(x, y)] = { t: WR.rand(0, F.germSpawn * 0.5) };
        else if (ch === 'B') {
          const skin = WR.pick(WR.SKINS), hair = WR.pick(WR.HAIRS);
          G.patients.push({
            id: G.patients.length, bed: G.patients.length + 1, tx: x, ty: y, name: names[G.patients.length % names.length],
            state: 'idle', cooldown: WR.rand(0, 2), need: null, alert: 0, happy: 0,
            cv: WR.bakeBed(true, G.theme.blanket, G.theme.blanketLight, skin, hair)
          });
        }
      }
    }
    G.emptyBedCv = WR.bakeBed(false, G.theme.blanket, G.theme.blanketLight);
    G.player = {
      tx: sx, ty: sy, nx: sx, ny: sy, x: sx * T, y: sy * T, prog: 0, moving: false, dir: 'right', face: 'down',
      carrying: null, hands: 'clean', invuln: 0, gloves: 0, washT: 0, slipping: false, anim: 0, nudge: 0, lastBump: null
    };
    G.director = {
      regularQuota: F.quota, regularAssigned: 0, quota: F.quota + F.codeEvents.length,
      nextIn: F.firstDelay, codeQueue: F.codeEvents.slice(), spillIn: F.spillEvery || 0, firstNeed: true
    };
    G.stats = { done: 0, missed: 0, hai: 0, contacts: 0, clean: 0, washes: 0, germs: 0, clutter: 0, spills: 0, wrong: 0, contam: 0, codesSaved: 0, codesTotal: 0, resp: [], sinceDrop: 0 };
    G.hearts = 3; G.time = 0; G.elevatorOpen = false; G.elevAnim = 0; G.shake = 0;
    G.floorScore0 = G.score; G.powerAtStart = Object.assign({}, G.power);
    G.staticDirty = true;
    if (!preview) G.state = 'intro';
  }

  function newGerm(x, y, superbug) {
    return {
      tx: x, ty: y, nx: x, ny: y, x: x * T, y: y * T, prog: 0, moving: false, dir: 'left', wait: WR.rand(0.3, 1.2),
      kind: superbug ? 'super' : 'germ', hp: superbug ? 2 : 1, hitCd: 0, anim: Math.random() * 2
    };
  }

  // ------------------------------------------------------------------ PLAYER
  function playerSpeed() {
    const p = G.player;
    let s = 4.0 + 0.6 * G.power.speed;
    if (p.carrying && p.carrying.type === 'cart') s *= 0.85;
    if (p.slipping) s *= 1.5;
    return s;
  }
  function startMove(p, d, carry) {
    const [dx, dy] = DIRS[d];
    p.dir = d; p.face = d; p.nx = p.tx + dx; p.ny = p.ty + dy; p.moving = true; p.prog = carry || 0; p.lastBump = null;
  }

  function updatePlayer(dt) {
    const p = G.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.nudge = Math.max(0, p.nudge - dt);
    if (p.gloves > 0) { p.gloves -= dt; if (p.gloves <= 0) UI('msg', 'Gloves off: germs can contaminate your hands again.', 'warn'); }
    if (p.washT > 0) { p.washT -= dt; if (Math.random() < 0.5) burst(p.x + 8, p.y + 10, '#9bd3ff', 1, 20); return; }

    const tap = WR.Input ? WR.Input.takeTap() : null;
    let want = WR.Input ? WR.Input.dir : null;
    if (!want && tap && !p.moving) want = tap;
    if (!want) p.lastBump = null;
    let leftover = 0;
    if (p.moving) {
      p.anim += dt;
      if (!p.slipping && want && want === OPP[p.dir] && !fogAt(p.tx, p.ty)) {
        const ox = p.tx, oy = p.ty;
        p.tx = p.nx; p.ty = p.ny; p.nx = ox; p.ny = oy; p.prog = 1 - p.prog; p.dir = want; p.face = want;
      }
      p.prog += playerSpeed() * dt;
      if (p.prog >= 1) {
        leftover = Math.min(0.5, p.prog - 1);
        p.tx = p.nx; p.ty = p.ny; p.moving = false; p.prog = 0;
        onArrive(p, leftover);
      }
    }
    if (!p.moving && want && !p.slipping) {
      p.face = want;
      const [dx, dy] = DIRS[want];
      const nx = p.tx + dx, ny = p.ty + dy;
      if (passable(nx, ny)) startMove(p, want, leftover);
      else {
        const bk = key(nx, ny) + want;
        if (p.lastBump !== bk) { p.lastBump = bk; p.nudge = 0.12; interact(nx, ny); }
      }
    }
    if (!p.moving) p.anim = 0;
    p.x = (p.tx + (p.nx - p.tx) * p.prog) * T;
    p.y = (p.ty + (p.ny - p.ty) * p.prog) * T;
    if (p.hands === 'contaminated' && Math.random() < dt * 6) burst(p.x + 8, p.y + 11, '#6dd36b', 1, 12);
  }

  function onArrive(p, leftover) {
    // power-up pickup
    const it = G.items.findIndex((i) => i.tx === p.tx && i.ty === p.ty);
    if (it >= 0) collectPower(G.items.splice(it, 1)[0]);
    // spills: slide one more tile
    if (tileAt(p.tx, p.ty) === '~') {
      const [dx, dy] = DIRS[p.dir];
      if (passable(p.tx + dx, p.ty + dy)) {
        if (!p.slipping) { sfx('slip'); hint('slip', 'Whoa, a spill! Wet floors make you slide. Fog it to clean it, because spills also breed germs.'); }
        startMove(p, p.dir, leftover); p.slipping = true; return;
      }
    }
    p.slipping = false;
  }

  function collectPower(item) {
    const p = G.player;
    const def = POWERUPS[item.type];
    if (item.type === 'coffee') G.power.speed = Math.min(3, G.power.speed + 1);
    if (item.type === 'fogger') G.power.foggers = Math.min(3, G.power.foggers + 1);
    if (item.type === 'range') G.power.range = Math.min(5, G.power.range + 1);
    if (item.type === 'gloves') p.gloves = 15;
    sfx('power'); addScore(50, p.x + 4, p.y - 4, '#7ee8fa');
    burst(p.x + 8, p.y + 8, '#ffe66d', 10, 50);
    UI('msg', 'Power-up: ' + def.label, 'good');
  }

  // ------------------------------------------------------------------ FOGGERS & BLASTS
  function placeFogger() {
    const p = G.player;
    if (G.state !== 'play' || p.washT > 0) return;
    let tx = p.tx, ty = p.ty;
    if (p.moving && p.prog > 0.5) { tx = p.nx; ty = p.ny; }
    if (G.foggers.length >= G.power.foggers) { sfx('bump'); UI('msg', 'Fogger still running: wait for it to burst (more foggers hide in clutter).', 'info'); return; }
    if (fogAt(tx, ty) || SOLID.has(tileAt(tx, ty))) return;
    G.foggers.push({ tx, ty, fuse: 2.0, t: 0 });
    sfx('place');
    hint('fogplaced', 'Fogger placed! Step out of the cross. The disinfectant bursts in a + shape and clears germs, clutter and spills.');
  }

  /** Which tiles a fogger will reach (pure: used for the preview and for the blast). */
  function blastReach(f) {
    const tiles = [{ tx: f.tx, ty: f.ty, part: 'c', hit: tileAt(f.tx, f.ty) === '~' ? 'spill' : null }];
    for (const d of Object.keys(DIRS)) {
      const [dx, dy] = DIRS[d];
      for (let r = 1; r <= G.power.range; r++) {
        const x = f.tx + dx * r, y = f.ty + dy * r;
        const ch = tileAt(x, y);
        if (ch === 'c') { tiles.push({ tx: x, ty: y, part: 'end', d, hit: 'clutter' }); break; }
        if (SOLID.has(ch)) break;
        const other = fogAt(x, y);
        if (other && other !== f) { tiles.push({ tx: x, ty: y, part: 'end', d, hit: 'fog', other }); break; }
        tiles.push({ tx: x, ty: y, part: r === G.power.range ? 'end' : 'mid', d, hit: ch === '~' ? 'spill' : null });
      }
    }
    return tiles;
  }

  function explode(f) {
    const i = G.foggers.indexOf(f);
    if (i < 0) return;
    const tiles = blastReach(f);
    G.foggers.splice(i, 1);
    let changed = false;
    for (const t of tiles) {
      if (t.hit === 'clutter') { G.map[t.ty][t.tx] = '.'; changed = true; clutterCleared(t.tx, t.ty); }
      else if (t.hit === 'fog') t.other.fuse = Math.min(t.other.fuse, 0.08);
      else if (t.hit === 'spill') {
        G.map[t.ty][t.tx] = '.'; delete G.spills[key(t.tx, t.ty)]; changed = true;
        G.stats.spills++; addScore(15, t.tx * T + 2, t.ty * T, '#7ee8fa');
      }
    }
    if (changed) G.staticDirty = true;
    G.blasts.push({ tiles, t: 0.55, max: 0.55, keys: new Set(tiles.map((t) => key(t.tx, t.ty))) });
    G.shake = 0.18;
    sfx('blast');
    tiles.forEach((t) => burst(t.tx * T + 8, t.ty * T + 8, '#e0fbff', 2, 30));
  }

  function clutterCleared(x, y) {
    const s = G.stats;
    s.clutter++; s.sinceDrop++;
    addScore(10, x * T + 2, y * T, '#ffffff');
    burst(x * T + 8, y * T + 8, '#cbd5e1', 8, 50);
    const chance = s.sinceDrop >= 3 ? 1 : 0.35;
    if (Math.random() < chance) {
      s.sinceDrop = 0;
      const pool = ['coffee', 'coffee', 'fogger', 'fogger', 'range', 'range', 'range', 'gloves', 'gloves'];
      G.items.push({ tx: x, ty: y, type: WR.pick(pool), t: 0 });
    }
    hint('clutter', 'Corridor cleared. Clutter blocks evacuation routes, and some piles hide power-ups ☕ ➕ 🧤.');
  }

  function hitGerm(g) {
    if (g.hitCd > 0) return;
    if (g.kind === 'super' && g.hp > 1) {
      g.hp--; g.hitCd = 0.8; sfx('shield');
      burst(g.x + 8, g.y + 8, '#b06ad8', 8, 40);
      floatText('1 MORE', g.x, g.y - 2, '#e9b8ff');
      hint('super', 'Superbug! Antimicrobial resistance means it survives one fog. Hit it again.');
      return;
    }
    G.germs.splice(G.germs.indexOf(g), 1);
    G.stats.germs++;
    addScore(g.kind === 'super' ? 60 : 25, g.x + 2, g.y, '#9be37f');
    burst(g.x + 8, g.y + 8, g.kind === 'super' ? '#b06ad8' : '#6dd36b', 12, 55);
    sfx('germ');
  }

  // ------------------------------------------------------------------ GERMS
  function chooseDir(g) {
    const opts = Object.keys(DIRS).filter((d) => passable(g.tx + DIRS[d][0], g.ty + DIRS[d][1]));
    if (!opts.length) return null;
    let choices = opts.filter((d) => d !== OPP[g.dir]);
    if (!choices.length) choices = opts;
    const chase = G.floor.chase + (g.kind === 'super' ? 0.25 : 0);
    if (Math.random() < chase) {
      const p = G.player;
      choices.sort((a, b) => {
        const da = Math.abs(g.tx + DIRS[a][0] - p.tx) + Math.abs(g.ty + DIRS[a][1] - p.ty);
        const db = Math.abs(g.tx + DIRS[b][0] - p.tx) + Math.abs(g.ty + DIRS[b][1] - p.ty);
        return da - db;
      });
      return choices[0];
    }
    if (choices.includes(g.dir) && Math.random() < 0.55) return g.dir;
    return WR.pick(choices);
  }

  function updateGerms(dt) {
    const p = G.player;
    const base = G.floor.germSpeed * M().germSpeed;
    for (const g of G.germs.slice()) {
      g.hitCd = Math.max(0, g.hitCd - dt); g.anim += dt;
      const speed = base * (g.kind === 'super' ? 1.25 : 1);
      if (g.moving) {
        if (fogAt(g.nx, g.ny) && g.prog < 0.5) {         // turn back from a fogger
          const ox = g.tx, oy = g.ty; g.tx = g.nx; g.ty = g.ny; g.nx = ox; g.ny = oy; g.prog = 1 - g.prog; g.dir = OPP[g.dir];
        }
        g.prog += speed * dt;
        if (g.prog >= 1) { g.tx = g.nx; g.ty = g.ny; g.moving = false; g.prog = 0; }
      }
      if (!g.moving) {
        g.wait -= dt;
        if (g.wait <= 0) {
          const d = chooseDir(g);
          if (d) { g.dir = d; g.nx = g.tx + DIRS[d][0]; g.ny = g.ty + DIRS[d][1]; g.moving = true; g.wait = Math.random() < 0.15 ? WR.rand(0.2, 0.6) : 0; }
          else g.wait = 0.4;
        }
      }
      g.x = (g.tx + (g.nx - g.tx) * g.prog) * T;
      g.y = (g.ty + (g.ny - g.ty) * g.prog) * T;
      // touch the nurse → contaminated hands
      if (Math.abs(g.x - p.x) < 10 && Math.abs(g.y - p.y) < 10) contaminate(g);
      if (!G.hintsShown.germ && Math.abs(g.tx - p.tx) + Math.abs(g.ty - p.ty) <= 4) {
        hint('germ', 'Germ nearby! If it touches you, your hands get contaminated. Press SPACE to drop a disinfectant fogger.');
      }
    }
  }

  function contaminate(g) {
    const p = G.player;
    if (p.invuln > 0) return;
    if (p.gloves > 0) { p.invuln = 1; sfx('shield'); floatText('GLOVES', p.x - 4, p.y - 6, '#9bd3ff'); return; }
    p.invuln = 1.5;
    if (g) { g.dir = OPP[g.dir]; }
    if (p.hands !== 'contaminated') {
      p.hands = 'contaminated'; G.stats.contam++;
      sfx('contam');
      UI('msg', 'Germ contact! Your hands are contaminated. Wash at a sink 🚰 before touching any patient.', 'bad');
      hint('contam', 'Contaminated hands spread infection. Walk into a sink 🚰 to wash them before your next patient.');
    }
  }

  // ------------------------------------------------------------------ PATIENTS & TASKS
  function pickAcuity() {
    const a = G.floor.acuity, r = Math.random();
    if (r < a.red) return 'red';
    if (r < a.red + a.yellow) return 'yellow';
    return 'green';
  }

  function assignNeed(p, type, acuity, label) {
    const dur = WR.ACUITY[acuity].dur / M().drain;
    p.need = { type, acuity, stab: 100, dur, label: label || ITEMS[type].label, t0: G.time };
    p.state = 'need'; p.alert = 1.2;
    sfx('call');
    const col = acuity === 'red' ? 'bad' : acuity === 'yellow' ? 'warn' : 'info';
    UI('msg', `Bed ${p.bed} · ${p.name}: ${p.need.label} (${WR.ACUITY[acuity].label})`, col);
    if (G.floorIdx === 0) hint('firstneed', `${p.name} in Bed ${p.bed} needs ${p.need.label}. Walk INTO ${ITEMS[type].from} to pick it up, then walk INTO the bed.`);
    if (type === 'lab') hint('lab', 'Blood test: walk into the bed to draw the sample, then deliver it to the purple LAB counter before it expires.');
  }

  function startCode(p, fromNeed) {
    p.state = 'code'; p.need = null; p.codeMax = 30 * M().code; p.codeT = p.codeMax; p.fromNeed = fromNeed;
    G.stats.codesTotal++;
    WR.Audio.play('code');
    sfx('alarm');
    UI('banner', `CODE BLUE · BED ${p.bed}`, 'red');
    UI('msg', `CODE BLUE in Bed ${p.bed}! Push the red crash cart ⚡ to ${p.name}, fast.`, 'bad');
    hint('code', 'Code Blue: walk into a red CRASH CART to grab it, then walk into the flashing bed before the timer runs out.');
  }

  function refreshMusic() {
    if (G.state !== 'play') return;
    const coding = G.patients.some((p) => p.state === 'code');
    WR.Audio.play(coding ? 'code' : G.floor.music);
  }

  function transfer(p, why) {
    if (G.player.carrying && G.player.carrying.pid === p.id) G.player.carrying = null;
    p.state = 'gone'; p.need = null; p.readmitT = 14;
    G.map[p.ty][p.tx] = 'b'; G.staticDirty = true;
    G.stats.missed++;
    sfx('sad');
    UI('msg', why === 'code'
      ? `Bed ${p.bed}: the crash cart did not arrive in time. ${p.name} was moved to the ICU team.`
      : `Bed ${p.bed}: ${p.name} deteriorated while waiting. The Rapid Response Team moved them to ICU.`, 'bad');
    floatText('TRANSFER', p.tx * T - 6, p.ty * T - 4, '#ff6b6b');
    loseHeart();
    refreshMusic();
  }

  // Bed turnover: housekeeping cleans the bed and a new patient is admitted
  function admit(p) {
    const used = new Set(G.patients.map((q) => q.name));
    const free = G.floor.names.filter((n) => !used.has(n));
    p.name = free.length ? WR.pick(free) : p.name;
    p.cv = WR.bakeBed(true, G.theme.blanket, G.theme.blanketLight, WR.pick(WR.SKINS), WR.pick(WR.HAIRS));
    p.state = 'idle'; p.cooldown = 3; p.need = null;
    G.map[p.ty][p.tx] = 'B'; G.staticDirty = true;
    UI('msg', `New admission: ${p.name} is settling into Bed ${p.bed}.`, 'info');
  }

  function loseHeart(n) {
    if (!M().hearts) return;
    G.hearts -= (n || 1);
    UI('flash');
    if (G.hearts <= 0) failFloor();
  }

  function updatePatients(dt) {
    for (const p of G.patients) {
      if (G.state !== 'play') return;
      p.alert = Math.max(0, p.alert - dt);
      p.happy = Math.max(0, p.happy - dt);
      if (p.state === 'idle') p.cooldown -= dt;
      else if (p.state === 'need') {
        p.need.stab -= dt * 100 / p.need.dur;
        if (p.need.stab <= 0) {
          if (G.hasCart) {
            UI('msg', `Bed ${p.bed}: ${p.name} deteriorated while waiting...`, 'bad');
            startCode(p, true);
          } else transfer(p, 'need');
        }
      } else if (p.state === 'code') {
        p.codeT -= dt;
        if (p.codeT <= 0) transfer(p, 'code');
      } else if (p.state === 'gone') {
        p.readmitT -= dt;
        if (p.readmitT <= 0) admit(p);
      }
    }
    // the sample in your hands is time-sensitive
    const c = G.player.carrying;
    if (c && c.type === 'sample') {
      c.t -= dt;
      if (c.t <= 0) {
        const p = G.patients[c.pid];
        G.player.carrying = null;
        if (p && p.state === 'sample') { p.state = 'need'; p.alert = 1; }
        sfx('wrong');
        UI('msg', `The blood sample for Bed ${p ? p.bed : '?'} sat too long and degraded. Redraw it.`, 'bad');
      }
    }
  }

  function updateDirector(dt) {
    const d = G.director, F = G.floor;
    const active = G.patients.filter((p) => p.state === 'need' || p.state === 'sample' || p.state === 'code').length;
    const regularDone = d.regularAssigned >= d.regularQuota;
    // scheduled Code Blue events (also fired early if the floor is otherwise finished)
    if (d.codeQueue.length && (G.time >= d.codeQueue[0] || (regularDone && active === 0 && G.time > 3))) {
      const idle = G.patients.filter((p) => p.state === 'idle');
      if (idle.length) { d.codeQueue.shift(); startCode(WR.pick(idle), false); }
      else d.codeQueue[0] = G.time + 4;
    }
    // regular care requests
    d.nextIn -= dt;
    if (!regularDone && active === 0 && d.nextIn > 1.2) d.nextIn = 1.2;
    if (!regularDone && d.nextIn <= 0) {
      if (active < F.maxActive) {
        const cand = G.patients.filter((p) => p.state === 'idle' && p.cooldown <= 0);
        if (cand.length) {
          const p = WR.pick(cand);
          let type = WR.pick(F.needs), acu = pickAcuity();
          if (d.firstNeed && G.floorIdx === 0) { type = 'meds'; acu = 'green'; }
          d.firstNeed = false;
          assignNeed(p, type, acu);
          d.regularAssigned++;
          d.nextIn = F.interval * M().interval * WR.rand(0.8, 1.2);
        } else d.nextIn = 1;
      } else d.nextIn = 1.5;
    }
    // random spills
    if (F.spillEvery) {
      d.spillIn -= dt;
      if (d.spillIn <= 0) { d.spillIn = F.spillEvery * WR.rand(0.8, 1.2); makeSpill(); }
    }
    // all done → the elevator opens (Lode Runner's exit ladder)
    const carryingSample = G.player.carrying && G.player.carrying.type === 'sample';
    if (!G.elevatorOpen && regularDone && !d.codeQueue.length && active === 0 && !carryingSample) {
      G.elevatorOpen = true;
      sfx('ding');
      UI('banner', 'ALL CARE DONE · TAKE THE ELEVATOR', 'green');
      UI('msg', 'Every request is handled. Head to the elevator ➜ for handover.', 'good');
    }
  }

  function makeSpill() {
    const p = G.player;
    if (Object.keys(G.spills).length >= 4) return;
    const cands = [];
    for (let y = 4; y <= 8; y++) for (let x = 1; x < COLS - 1; x++) {
      if (G.map[y][x] !== '.' || fogAt(x, y)) continue;
      if (Math.abs(x - p.tx) + Math.abs(y - p.ty) < 3) continue;
      if (G.items.some((i) => i.tx === x && i.ty === y)) continue;
      cands.push([x, y]);
    }
    if (!cands.length) return;
    const [x, y] = WR.pick(cands);
    G.map[y][x] = '~'; G.spills[key(x, y)] = { t: 0 }; G.staticDirty = true;
    sfx('spill');
    UI('msg', 'A visitor spilled a drink in the corridor: slip hazard, and germs breed in it. Fog it clean.', 'warn');
  }

  function updateSpills(dt) {
    const F = G.floor;
    for (const k in G.spills) {
      const s = G.spills[k];
      s.t += dt;
      if (s.t >= F.germSpawn) {
        s.t = 0;
        const [x, y] = k.split(',').map(Number);
        const p = G.player;
        if (G.germs.length < F.maxGerms && !fogAt(x, y) && !(p.tx === x && p.ty === y)) {
          G.germs.push(newGerm(x, y, false));
          burst(x * T + 8, y * T + 8, '#6dd36b', 6, 30);
        }
      }
    }
  }

  // ------------------------------------------------------------------ INTERACTION
  function handHygieneCheck(p, x, y) {
    const pl = G.player, s = G.stats;
    s.contacts++;
    let hai = false;
    if (pl.hands === 'clean') {
      s.clean++; addScore(50, x, y - 8, '#7ee8fa'); sfx('clean');
      floatText('CLEAN', x - 2, y - 14, '#7ee8fa');
    } else if (pl.hands === 'used') {
      UI('msg', 'Tip: you went patient-to-patient without washing. Clean hands between patients (WHO moments 1 and 4).', 'warn');
    } else {
      hai = true; s.hai++;
      const extra = G.floor.immuno ? 2 : 1;
      addScore(-50 * extra, x, y - 8);
      UI('msg', `Infection passed on! Contaminated hands gave ${p.name} a hospital-acquired infection (HAI).` + (G.floor.immuno ? ' Low immunity: double impact.' : ''), 'bad');
      floatText('HAI!', x, y - 14, '#ff6b6b');
      loseHeart(extra);
    }
    if (pl.hands !== 'contaminated') pl.hands = 'used';
    hint('usedhands', 'After touching a patient your hands count as "used". Wash at a sink 🚰 before the next patient for a +50 clean-hands bonus.');
    return hai;
  }

  function interact(x, y) {
    const ch = tileAt(x, y), pl = G.player;
    const carrying = pl.carrying;
    if (STATION_ITEM[ch]) {
      const item = STATION_ITEM[ch];
      if (carrying && carrying.type === 'sample') { sfx('wrong'); UI('msg', 'You are holding a blood sample. Deliver it to the LAB first.', 'warn'); return; }
      if (carrying && carrying.type === item) { UI('msg', `You already have ${ITEMS[item].label}.`, 'info'); return; }
      pl.carrying = { type: item };
      sfx('pickup');
      burst(x * T + 8, y * T + 4, '#ffffff', 5, 30);
      const wanted = G.patients.filter((p) => (p.state === 'need' && p.need.type === item) || (item === 'cart' && p.state === 'code'));
      UI('msg', `Picked up ${ITEMS[item].emoji} ${ITEMS[item].label}` + (wanted.length ? ` for Bed ${wanted.map((p) => p.bed).join(', ')}.` : '. Nobody needs it right now.'), wanted.length ? 'good' : 'info');
      return;
    }
    switch (ch) {
      case 'L':
        if (carrying && carrying.type === 'sample') {
          const p = G.patients[carrying.pid];
          pl.carrying = null;
          if (p && p.state === 'sample') completeTask(p, x * T, y * T, 'Lab result back');
        } else UI('msg', 'Laboratory: bring blood samples here, drawn at the bedside.', 'info');
        return;
      case 'H':
        pl.hands = 'clean'; pl.washT = 0.45; G.stats.washes++;
        sfx('wash'); burst(x * T + 8, y * T + 6, '#9bd3ff', 10, 35);
        UI('msg', 'Hands clean 🧼 (about 20 seconds of soap in real life, or an alcohol rub).', 'good');
        return;
      case 'N': {
        const list = G.patients.filter((p) => p.state === 'need' || p.state === 'code' || p.state === 'sample')
          .sort((a, b) => order(a) - order(b))
          .map((p) => p.state === 'code' ? `Bed ${p.bed} CODE BLUE` : p.state === 'sample' ? `Bed ${p.bed} sample → LAB` : `Bed ${p.bed} ${p.need.label} (${WR.ACUITY[p.need.acuity].label})`);
        UI('msg', list.length ? 'Nurse station board: ' + list.join(' · ') : 'Nurse station board: no open requests. Nice work.', 'info');
        return;
      }
      case 'E':
        if (G.elevatorOpen) finishFloor();
        else {
          const left = G.director.quota - G.stats.done - G.stats.missed;
          sfx('bump'); UI('msg', `Elevator locked until handover: ${left} care request${left === 1 ? '' : 's'} still open.`, 'info');
        }
        return;
      case 'B': return bedInteract(x, y);
      case 'b': UI('msg', 'Empty bed, freshly made.', 'info'); return;
      case 'C': UI('msg', 'Waiting area chairs.', 'info'); return;
      case 'c': sfx('bump'); hint('clutterbump', 'Clutter blocks the corridor. Clear it with a fogger (SPACE).'); return;
      default: sfx('bump');
    }
  }
  function order(p) { return p.state === 'code' ? -1 : p.state === 'sample' ? 3 : ({ red: 0, yellow: 1, green: 2 })[p.need.acuity]; }

  function bedInteract(x, y) {
    const p = patientAt(x, y), pl = G.player, c = pl.carrying;
    if (!p) return;
    const px = x * T, py = y * T;
    if (p.state === 'idle') { UI('msg', `${p.name} is resting comfortably.`, 'info'); return; }
    if (p.state === 'sample') { UI('msg', `Bed ${p.bed}: sample already drawn. Take it to the LAB.`, 'info'); return; }
    if (p.state === 'code') {
      if (c && c.type === 'cart') {
        pl.carrying = null;
        G.stats.codesSaved++;
        addScore(500, px - 2, py - 10, '#ffe66d');
        UI('banner', 'PATIENT STABILISED', 'green');
        UI('msg', `ROSC! Return of circulation. Great teamwork, ${p.name} is stable.`, 'good');
        completeTask(p, px, py, null, true);
        refreshMusic();
      } else { sfx('wrong'); UI('msg', `CODE BLUE: bring the red crash cart ⚡ to Bed ${p.bed}!`, 'bad'); }
      return;
    }
    // state === 'need'
    const need = p.need;
    if (need.type === 'lab') {
      if (c && c.type === 'sample') { UI('msg', 'Deliver the sample you are holding to the LAB first.', 'warn'); return; }
      if (c) UI('msg', `Put down ${ITEMS[c.type].label} to free your hands. Drawing blood for Bed ${p.bed}.`, 'info');
      const hai = handHygieneCheck(p, px, py);
      pl.carrying = { type: 'sample', pid: p.id, t: 40 * M().sample, max: 40 * M().sample };
      p.state = 'sample';
      sfx('pickup');
      UI('msg', `Sample drawn and labelled for Bed ${p.bed}. Take it to the purple LAB counter.`, 'good');
      if (hai) queueInfection(p);
      return;
    }
    if (c && c.type === need.type) {
      const hai = handHygieneCheck(p, px, py);
      pl.carrying = null;
      UI('msg', `✓ ${need.label} given to ${p.name} (Bed ${p.bed}). Right patient, right item.`, 'good');
      completeTask(p, px, py);
      if (hai) queueInfection(p);
      return;
    }
    if (c) {
      G.stats.wrong++; sfx('wrong'); addScore(-20, px, py - 8);
      UI('msg', `Wrong item: Bed ${p.bed} needs ${ITEMS[need.type].emoji} ${need.label}, not ${ITEMS[c.type].label}. Right patient, right drug!`, 'bad');
      return;
    }
    UI('msg', `Bed ${p.bed} · ${p.name} needs ${ITEMS[need.type].emoji} ${need.label}. Get it from ${ITEMS[need.type].from}.`, 'info');
  }

  function queueInfection(p) {
    // the HAI becomes an extra job: antibiotics
    p.pendingHAI = true;
  }

  function completeTask(p, px, py, label, wasCode) {
    const s = G.stats;
    s.done++;
    if (!wasCode && p.need) {
      const pts = WR.ACUITY[p.need.acuity].pts + Math.round(p.need.stab);
      s.resp.push(G.time - p.need.t0);
      addScore(pts, px - 2, py - 10);
    } else if (p.state === 'sample') {
      addScore(150, px - 2, py - 10);
    }
    sfx('treat');
    burst(px + 8, py + 4, '#ff7eb6', 8, 30);
    if (label) UI('msg', `${label} for Bed ${p.bed}. ✓`, 'good');
    p.state = 'idle'; p.need = null; p.happy = 2; p.cooldown = WR.rand(5, 9);
    if (p.pendingHAI) {
      p.pendingHAI = false;
      G.director.quota++;
      assignNeed(p, 'meds', 'yellow', 'Antibiotics (infection)');
    }
  }

  // ------------------------------------------------------------------ FLOOR END
  function computeReport() {
    const s = G.stats;
    const compliance = s.contacts ? s.clean / s.contacts : 1;
    const avgResp = s.resp.length ? s.resp.reduce((a, b) => a + b, 0) / s.resp.length : 0;
    return { compliance, avgResp, stats: s, floor: G.floor, time: G.time, hearts: G.hearts, mode: G.mode };
  }

  function finishFloor() {
    if (G.state !== 'play') return;
    G.state = 'report';
    const r = computeReport();
    const s = G.stats;
    r.stars = 1 + (r.compliance >= 0.8 ? 1 : 0) + (s.missed === 0 && s.hai === 0 ? 1 : 0);
    r.clearBonus = 300 + (M().hearts ? Math.max(0, G.hearts) * 100 : 0);
    G.score += r.clearBonus;
    r.floorScore = G.score - G.floorScore0;
    r.total = G.score;
    WR.Save.recordFloor(G.floorIdx, r.stars, G.score);
    sfx('ding');
    WR.Audio.play('clear');
    UI('showReport', r);
  }

  function failFloor() {
    if (G.state !== 'play') return;
    G.state = 'fail';
    const r = computeReport();
    WR.Audio.play('fail');
    UI('showFail', r);
  }

  // ------------------------------------------------------------------ FX
  function updateFx(dt) {
    for (const pt of G.particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 60 * dt; }
    G.particles = G.particles.filter((pt) => pt.life > 0);
    for (const f of G.floats) { f.life -= dt; f.y -= 14 * dt; }
    G.floats = G.floats.filter((f) => f.life > 0);
    for (const it of G.items) it.t += dt;
    G.shake = Math.max(0, G.shake - dt);
    if (G.elevatorOpen) G.elevAnim = Math.min(1, G.elevAnim + dt * 1.5);
  }

  // ------------------------------------------------------------------ MAIN UPDATE
  function update(dt) {
    if (G.state !== 'play') { updateFx(dt); G.titleT += dt; return; }
    G.time += dt;
    if (WR.Input && WR.Input.take('fog')) placeFogger();
    updatePlayer(dt);
    if (G.state !== 'play') return;
    updateGerms(dt);
    for (const f of G.foggers.slice()) { f.fuse -= dt; f.t += dt; if (f.fuse <= 0) explode(f); }
    for (const b of G.blasts) {
      b.t -= dt;
      for (const g of G.germs.slice()) {
        if (b.keys.has(key(Math.round(g.x / T), Math.round(g.y / T)))) hitGerm(g);
      }
    }
    G.blasts = G.blasts.filter((b) => b.t > 0);
    updatePatients(dt);
    if (G.state !== 'play') return;
    updateDirector(dt);
    updateSpills(dt);
    updateFx(dt);
  }

  // ------------------------------------------------------------------ PUBLIC API
  WR.Game = {
    G, update, loadFloor, placeFogger, blastReach,
    prepareTitle() { loadFloor(0, true); G.state = 'title'; G.titleT = 0; },
    newRun(mode, floorIdx) {
      G.mode = mode; G.score = 0; G.power = { foggers: 1, range: 2, speed: 0 };
      loadFloor(floorIdx || 0);
    },
    beginPlay() {
      G.state = 'play';
      WR.Audio.play('start', () => { if (G.state === 'play') refreshMusic(); });
    },
    retryFloor() {
      G.score = G.floorScore0; G.power = Object.assign({}, G.powerAtStart);
      loadFloor(G.floorIdx);
    },
    nextFloor() {
      if (G.floorIdx + 1 < WR.FLOORS.length) { loadFloor(G.floorIdx + 1); return true; }
      G.state = 'complete';
      return false;
    },
    pause(on) {
      if (on && G.state === 'play') { G.state = 'paused'; return true; }
      if (!on && G.state === 'paused') { G.state = 'play'; return true; }
      return false;
    },
    activeRequests() {
      return G.patients.filter((p) => p.state === 'need' || p.state === 'code' || p.state === 'sample');
    }
  };

  // Test / debug hooks (harmless; used by the automated tests)
  WR.debug = {
    G,
    finishAll() {
      G.director.regularAssigned = G.director.regularQuota; G.director.codeQueue = [];
      for (const p of G.patients) if (p.state !== 'idle' && p.state !== 'gone') { p.state = 'idle'; p.need = null; G.stats.done++; }
      G.player.carrying = null;
    },
    teleport(x, y) { const p = G.player; p.tx = p.nx = x; p.ty = p.ny = y; p.moving = false; p.prog = 0; p.x = x * T; p.y = y * T; },
    interact, explode, assignNeed, startCode
  };
})(window.WR);
