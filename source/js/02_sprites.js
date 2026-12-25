/* =========================================================================
   WARD RUNNER · 02 · Pixel-art sprites and tile painters
   Sprites are written as text grids (one character = one pixel, see WR.PAL).
   Half-width grids (8 chars) are mirrored into symmetric 16px sprites.
   ========================================================================= */
'use strict';
(function (WR) {
  const P = WR.PAL;

  const mirror = (rows) => rows.map((r) => r + r.split('').reverse().join(''));
  const withRows = (base, over) => base.map((r, i) => (over[i] !== undefined ? over[i] : r));

  /** Bake a text grid into a small canvas. `swap` remaps palette keys or hex colours. */
  function bake(rows, swap) {
    const h = rows.length;
    const w = Math.max.apply(null, rows.map((r) => r.length));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        let ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        if (swap && swap[ch]) ch = swap[ch];
        c.fillStyle = P[ch] || ch;
        c.fillRect(x, y, 1, 1);
      }
    });
    return cv;
  }
  function flipH(src) {
    const cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const c = cv.getContext('2d');
    c.translate(src.width, 0); c.scale(-1, 1); c.drawImage(src, 0, 0);
    return cv;
  }

  // ---------------------------------------------------------------- NURSE
  const NURSE_DOWN = mirror([
    '........', '....kkkk', '...kwwwG', '...kwwGG', '...kwwwG', '..khhhhh',
    '..khssss', '..khskss', '..khssss', '...ksssR', '...kttss', '..ktttts',
    '.kxttttt', '..kTTTTT', '..kTTTk.', '..kkkk..'
  ]);
  const NURSE_UP = mirror([
    '........', '....kkkk', '...kwwww', '...kwwww', '...kwwww', '..khhhhh',
    '..khhhhh', '..khhhhh', '..khhhhh', '...khhhh', '...ktttt', '..kttttt',
    '.kxttttt', '..kTTTTT', '..kTTTk.', '..kkkk..'
  ]);
  const LEGS_A = { 14: '...kTTk..kTTTk..', 15: '...kkk....kkkk..' };
  const LEGS_B = { 14: '..kTTTk..kTTk...', 15: '..kkkk....kkk...' };
  const NURSE_SIDE = [
    '................', '.....kkkkk......', '....kwwwwwk.....', '....kwwGwwk.....',
    '....kwGGGwk.....', '...khhhhhhk.....', '...khhsssssk....', '...khhssskssk...',
    '...khsssssssk...', '....kssssRk.....', '.....kttsk......', '....kttttttk....',
    '....ktttttxk....', '....kTTTTTk.....', '....kTTkTTk.....', '....kkk.kkk.....'
  ];
  const SIDE_A = { 14: '...kTTk.kTTk....', 15: '...kkk..kkk.....' };
  const SIDE_B = { 14: '.....kTTTk......', 15: '.....kkkk.......' };

  // ---------------------------------------------------------------- GERM
  const GERM_A = mirror([
    '........', '...G....', '....Gkkk', '....kggg', '...kgggg', '.G.kgggg',
    '..kgwwgg', '..kgwkgg', '..kggggg', '..kggkRR', '..kGgggg', '.G.kGGgg',
    '....kGGG', '....Gkkk', '...G....', '........'
  ]);
  const GERM_B = mirror([
    '........', '....G...', '.....kkk', '...Gkggg', '...kgggg', 'G..kgggg',
    '..kgwwgg', '..kgkwgg', '..kggggg', '..kggkRR', '..kGgggg', 'G..kGGgg',
    '...GkGGG', '.....kkk', '....G...', '........'
  ]);

  // ---------------------------------------------------------------- FOGGER
  const FOGGER = mirror([
    '........', '........', '......kk', '......kE', '.....kkk', '....kWWW',
    '....kkkk', '...kwwww', '...kbbbb', '...kbbbw', '...kbbww', '...kbbbw',
    '...kbbbb', '...kwwww', '....kkkk', '........'
  ]);

  // ---------------------------------------------------------------- BEDS
  const BED_OCC = [
    '..kkkkkkkkkkkk..', '..kEEEEEEEEEEk..', '..kWwwwwwwwwWk..',
    '..kww' + 'kkkkkk' + 'wwk..', '..kwk' + 'hhhhhh' + 'kwk..',
    '..kwk' + 'skssks' + 'kwk..', '..kwk' + 'SssssS' + 'kwk..',
    '..kbb' + 'kkkkkk' + 'bbk..', '..kBBBBBBBBBBk..', '..kbbbbbbbbbbk..',
    '..kbsbbbbbbsbk..', '..kbbbbbbbbbbk..', '..kbbbbbbbbbbk..', '..kBbbbbbbbbBk..',
    '..kEEEEEEEEEEk..', '..kk........kk..'
  ];
  const BED_EMPTY = withRows(BED_OCC, {
    3: '..kwwwwwwwwwwk..', 4: '..kwwwwwwwwwwk..', 5: '..kWwwwwwwwwWk..',
    6: '..kwwwwwwwwwwk..', 7: '..kwwwwwwwwwwk..', 8: '..kwwwwwwwwwwk..',
    9: '..kwwwwwwwwwwk..', 10: '..kBBBBBBBBBBk..'
  });

  // ---------------------------------------------------------------- ICONS 8x8
  const ICON_ROWS = {
    meds:     ['........', '........', '.kkkkkk.', 'krrrwwwk', 'kRrrwWwk', '.kkkkkk.', '........', '........'],
    iv:       ['..kkkk..', '.kBBBBk.', '.kBwBBk.', '.kBBBBk.', '.kbbbbk.', '..kkkk..', '...kk...', '...bb...'],
    dressing: ['........', '.kkkkkk.', 'kwwwwwwk', 'kwwmmwwk', 'kwwmmwwk', 'kwwwwwwk', '.kkkkkk.', '........'],
    oxygen:   ['...kk...', '..kEEk..', '..kggk..', '.kgggGk.', '.kgwgGk.', '.kgggGk.', '.kgggGk.', '..kkkk..'],
    tube:     ['..kkkk..', '..kwwk..', '..kwwk..', '..kppk..', '..kppk..', '..kppk..', '...kk...', '........'],
    heart:    ['.kk..kk.', 'krrkkrrk', 'krrrryrk', 'krrryrrk', '.krryrk.', '..krrk..', '...kk...', '........'],
    drop:     ['...kk...', '..kBBk..', '.kBBBBk.', '.kBwBBk.', '.kBBBbk.', '..kbbk..', '...kk...', '........'],
    coffee:   ['..o.o...', '...o.o..', '.kkkkk..', '.kwwwkkk', '.kwnwk.k', '.kwwwkkk', '..kkk...', '........'],
    range:    ['...kk...', '..kyyk..', 'kkkyykkk', 'kyyyyyyk', 'kyyyyyyk', 'kkkyykkk', '..kyyk..', '...kk...'],
    gloves:   ['.k.k.k..', 'kbkbkbk.', 'kbkbkbk.', 'kbbbbbkk', 'kbbbbbbk', 'kbbbbbk.', '.kbbbk..', '..kkk...'],
    fogmini:  ['...kk...', '..kEEk..', '..kkkk..', '.kwwwwk.', '.kbbwbk.', '.kbwwwk.', '.kwwwwk.', '..kkkk..'],
    check:    ['........', '......kk', '.....kgk', 'kk..kgk.', 'kgkkgk..', '.kggk...', '..kk....', '........']
  };

  // Skin / hair choices for patients (diverse ward)
  WR.SKINS = [['#f5c6a5', '#d9966b'], ['#e3b08a', '#c08458'], ['#c68c5c', '#9c6638'], ['#8d5a3b', '#6b4029'], ['#5e3b24', '#452a19']];
  WR.HAIRS = ['#2b1d14', '#5d3a1a', '#c9c9c9', '#a0522d', '#1a1a1a', '#d4a017', '#e8e8e8'];

  // ---------------------------------------------------------------- BAKED CACHE
  const S = {};
  WR.SPR = S;
  WR.bakeSprites = function () {
    const mk = (rows, swap) => bake(rows, swap);
    S.nurse = {
      down: [mk(NURSE_DOWN), mk(withRows(NURSE_DOWN, LEGS_A)), mk(NURSE_DOWN), mk(withRows(NURSE_DOWN, LEGS_B))],
      up: [mk(NURSE_UP), mk(withRows(NURSE_UP, LEGS_A)), mk(NURSE_UP), mk(withRows(NURSE_UP, LEGS_B))],
      right: [mk(NURSE_SIDE), mk(withRows(NURSE_SIDE, SIDE_A)), mk(NURSE_SIDE), mk(withRows(NURSE_SIDE, SIDE_B))]
    };
    S.nurse.left = S.nurse.right.map(flipH);
    // Contaminated hands: tint skin green on a copy
    const gSwap = { x: '#4ade3a' };
    S.nurseGerm = {
      down: [mk(NURSE_DOWN, gSwap), mk(withRows(NURSE_DOWN, LEGS_A), gSwap), mk(NURSE_DOWN, gSwap), mk(withRows(NURSE_DOWN, LEGS_B), gSwap)],
      up: [mk(NURSE_UP, gSwap), mk(withRows(NURSE_UP, LEGS_A), gSwap), mk(NURSE_UP, gSwap), mk(withRows(NURSE_UP, LEGS_B), gSwap)],
      right: [mk(NURSE_SIDE, gSwap), mk(withRows(NURSE_SIDE, SIDE_A), gSwap), mk(NURSE_SIDE, gSwap), mk(withRows(NURSE_SIDE, SIDE_B), gSwap)]
    };
    S.nurseGerm.left = S.nurseGerm.right.map(flipH);
    S.germ = [mk(GERM_A), mk(GERM_B)];
    S.superbug = [mk(GERM_A, { g: 'p', G: 'P', w: 'y' }), mk(GERM_B, { g: 'p', G: 'P', w: 'y' })];
    S.fogger = mk(FOGGER);
    S.icon = {};
    for (const k in ICON_ROWS) S.icon[k] = mk(ICON_ROWS[k]);
  };
  WR.bakeBed = function (occupied, blanket, blanketLight, skin, hair) {
    const swap = { b: blanket, B: blanketLight };
    if (occupied) { swap.s = skin[0]; swap.S = skin[1]; swap.h = hair; }
    return bake(occupied ? BED_OCC : BED_EMPTY, swap);
  };
  WR.spriteRows = { NURSE_DOWN, NURSE_UP, NURSE_SIDE, GERM_A, GERM_B, FOGGER, BED_OCC, BED_EMPTY, ICON_ROWS };

  // =================================================================
  // TILE PAINTERS (procedural) — used by the static-layer baker
  // =================================================================
  const OUT = '#3b4556';
  const TP = {};
  WR.TilePaint = TP;

  function shadow(c, x, y, w) {
    c.fillStyle = 'rgba(20,28,45,0.22)';
    c.fillRect(x + (16 - w) / 2, y + 14, w, 2);
  }

  TP.corridor = function (c, x, y, tx, ty, th) {
    c.fillStyle = (tx + ty) % 2 ? th.corr2 : th.corr1;
    c.fillRect(x, y, 16, 16);
    // speckles in the linoleum
    c.fillStyle = 'rgba(60,80,90,0.12)';
    for (let i = 0; i < 3; i++) {
      const hx = Math.floor(WR.hash(tx, ty, i) * 15), hy = Math.floor(WR.hash(ty, tx, i + 7) * 15);
      c.fillRect(x + hx, y + hy, 1, 1);
    }
    if (ty === 6) {                       // wayfinding line painted on the floor
      c.fillStyle = th.stripe;
      c.fillRect(x, y + 7, 16, 2);
    }
  };

  TP.room = function (c, x, y, tx, ty, th) {
    c.fillStyle = th.room;
    c.fillRect(x, y, 16, 16);
    c.fillStyle = th.roomLine;
    c.fillRect(x + 15, y, 1, 16);
    c.fillRect(x, y + 15, 16, 1);
  };

  TP.wall = function (c, x, y, tx, ty, th, isWall, below) {
    const front = !isWall(tx, ty + 1);
    c.fillStyle = th.wallTop; c.fillRect(x, y, 16, 16);
    c.fillStyle = 'rgba(255,255,255,0.6)';                 // bevel highlight (Bomberman block look)
    if (!isWall(tx, ty - 1)) c.fillRect(x, y + 1, 16, 1);
    if (!isWall(tx - 1, ty)) c.fillRect(x + 1, y, 1, front ? 10 : 16);
    c.fillStyle = OUT;
    if (!isWall(tx - 1, ty)) c.fillRect(x, y, 1, 16);
    if (!isWall(tx + 1, ty)) c.fillRect(x + 15, y, 1, 16);
    if (!isWall(tx, ty - 1)) c.fillRect(x, y, 16, 1);
    if (front) {
      c.fillStyle = th.wallFront; c.fillRect(x, y + 10, 16, 6);
      c.fillStyle = OUT; c.fillRect(x, y + 10, 16, 1);
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x, y + 15, 16, 1);
      if (ty === 0 && tx % 3 === 1) {            // window in the outer wall
        c.fillStyle = OUT; c.fillRect(x + 2, y + 2, 12, 8);
        c.fillStyle = '#7cc6f2'; c.fillRect(x + 3, y + 3, 10, 6);
        c.fillStyle = '#d7f0ff'; c.fillRect(x + 4, y + 4, 3, 1); c.fillRect(x + 4, y + 5, 1, 2);
        c.fillStyle = OUT; c.fillRect(x + 8, y + 3, 1, 6);
      }
      if (below === 'corridor') {                // wall handrail along corridors
        c.fillStyle = '#c79b5f'; c.fillRect(x, y + 12, 16, 1);
        c.fillStyle = '#8a6334'; c.fillRect(x, y + 13, 16, 1);
      }
    }
  };

  TP.door = function (c, x, y, tx, ty, th) {
    TP.room(c, x, y, tx, ty, th);
    c.fillStyle = OUT; c.fillRect(x, y, 2, 16); c.fillRect(x + 14, y, 2, 16);
    c.fillStyle = '#b9d7e8'; c.fillRect(x + 2, y, 2, 16); c.fillRect(x + 12, y, 2, 16); // slid-open glass
    c.fillStyle = '#e9f5fb'; c.fillRect(x + 2, y + 2, 1, 5); c.fillRect(x + 12, y + 2, 1, 5);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + 4, y + 7, 8, 2);
  };

  // Counter-style station with an icon and a 3x5 label
  TP.counter = function (c, x, y, accent, iconCv, label, topCol) {
    shadow(c, x, y, 16);
    c.fillStyle = OUT; c.fillRect(x + 1, y + 1, 14, 14);
    c.fillStyle = topCol || '#e2e8f0'; c.fillRect(x + 2, y + 2, 12, 7);
    c.fillStyle = '#ffffff'; c.fillRect(x + 2, y + 2, 12, 1);
    c.fillStyle = accent; c.fillRect(x + 2, y + 9, 12, 5);
    if (iconCv) c.drawImage(iconCv, x + 4, y + 1);
    if (label) WR.drawText(c, label, x + 8 - WR.textW(label) / 2 + 0.5, y + 9, '#ffffff');
  };

  TP.station = function (c, x, y, ch) {
    const I = WR.SPR.icon;
    switch (ch) {
      case 'P': TP.counter(c, x, y, '#16a34a', I.meds, 'RX'); break;
      case 'I': TP.counter(c, x, y, '#2563eb', I.iv, 'IV'); break;
      case 'W': TP.counter(c, x, y, '#ea7c0c', I.dressing, 'WND'); break;
      case 'O': TP.counter(c, x, y, '#15803d', I.oxygen, 'O2'); break;
      case 'L': TP.counter(c, x, y, '#8b3fd9', I.tube, 'LAB', '#ede4fb'); break;
      case 'X': TP.crashCart(c, x, y); break;
      case 'H': TP.sink(c, x, y); break;
      case 'N': TP.nurseStation(c, x, y); break;
    }
  };

  TP.crashCart = function (c, x, y) {
    shadow(c, x, y, 14);
    c.fillStyle = OUT; c.fillRect(x + 2, y + 1, 12, 14);
    c.fillStyle = '#ef4444'; c.fillRect(x + 3, y + 2, 10, 12);
    c.fillStyle = '#b91c1c'; c.fillRect(x + 3, y + 6, 10, 1); c.fillRect(x + 3, y + 9, 10, 1); c.fillRect(x + 3, y + 12, 10, 1);
    c.fillStyle = '#fca5a5'; c.fillRect(x + 7, y + 4, 2, 1); c.fillRect(x + 7, y + 7, 2, 1); c.fillRect(x + 7, y + 10, 2, 1);
    // defibrillator on top
    c.fillStyle = OUT; c.fillRect(x + 4, y + 0, 8, 4);
    c.fillStyle = '#fde047'; c.fillRect(x + 5, y + 1, 6, 2);
    c.fillStyle = '#16a34a'; c.fillRect(x + 6, y + 2, 1, 1); c.fillRect(x + 7, y + 1, 1, 1); c.fillRect(x + 8, y + 2, 1, 1);
  };

  TP.sink = function (c, x, y) {
    shadow(c, x, y, 16);
    c.fillStyle = OUT; c.fillRect(x + 1, y + 2, 14, 13);
    c.fillStyle = '#f8fafc'; c.fillRect(x + 2, y + 3, 12, 7);
    c.fillStyle = '#cbd5e1'; c.fillRect(x + 2, y + 10, 12, 4);
    c.fillStyle = '#94a3b8'; c.fillRect(x + 4, y + 5, 8, 4);
    c.fillStyle = '#60c5f1'; c.fillRect(x + 5, y + 6, 6, 2);
    c.fillStyle = '#e0f4ff'; c.fillRect(x + 6, y + 6, 2, 1);
    // tap
    c.fillStyle = '#64748b'; c.fillRect(x + 7, y + 2, 2, 3);
    c.fillStyle = OUT; c.fillRect(x + 6, y + 1, 4, 1);
    // soap / alcohol rub dispenser on front
    c.fillStyle = '#22c55e'; c.fillRect(x + 11, y + 11, 2, 2);
    c.fillStyle = '#0ea5e9'; c.fillRect(x + 3, y + 11, 2, 2);
  };

  TP.nurseStation = function (c, x, y) {
    shadow(c, x, y, 16);
    c.fillStyle = OUT; c.fillRect(x + 0, y + 2, 16, 13);
    c.fillStyle = '#c08a57'; c.fillRect(x + 1, y + 3, 14, 7);
    c.fillStyle = '#8a5a34'; c.fillRect(x + 1, y + 10, 14, 4);
    // monitor
    c.fillStyle = OUT; c.fillRect(x + 2, y + 1, 7, 6);
    c.fillStyle = '#38bdf8'; c.fillRect(x + 3, y + 2, 5, 3);
    c.fillStyle = '#22c55e'; c.fillRect(x + 3, y + 4, 1, 1); c.fillRect(x + 4, y + 3, 1, 1); c.fillRect(x + 5, y + 4, 1, 1); c.fillRect(x + 6, y + 3, 1, 1);
    // chart papers + phone
    c.fillStyle = '#ffffff'; c.fillRect(x + 10, y + 4, 4, 5);
    c.fillStyle = '#94a3b8'; c.fillRect(x + 11, y + 5, 2, 1); c.fillRect(x + 11, y + 7, 2, 1);
    c.fillStyle = '#ef4444'; c.fillRect(x + 2, y + 8, 3, 1);
    WR.drawText(c, '+', x + 6, y + 9, '#ffffff');
  };

  TP.chairs = function (c, x, y) {
    shadow(c, x, y, 14);
    for (const ox of [1, 9]) {
      c.fillStyle = OUT; c.fillRect(x + ox, y + 3, 6, 11);
      c.fillStyle = '#2563eb'; c.fillRect(x + ox + 1, y + 4, 4, 4);
      c.fillStyle = '#3b82f6'; c.fillRect(x + ox + 1, y + 8, 4, 5);
      c.fillStyle = '#93c5fd'; c.fillRect(x + ox + 1, y + 8, 4, 1);
    }
  };

  TP.plant = function (c, x, y) {
    shadow(c, x, y, 10);
    c.fillStyle = OUT; c.fillRect(x + 4, y + 9, 8, 6);
    c.fillStyle = '#c2703d'; c.fillRect(x + 5, y + 10, 6, 4);
    c.fillStyle = '#e08a50'; c.fillRect(x + 5, y + 10, 6, 1);
    c.fillStyle = '#2f8f46';
    c.fillRect(x + 3, y + 4, 4, 5); c.fillRect(x + 9, y + 4, 4, 5); c.fillRect(x + 6, y + 1, 4, 8);
    c.fillStyle = '#6dd36b';
    c.fillRect(x + 4, y + 5, 2, 2); c.fillRect(x + 10, y + 5, 2, 2); c.fillRect(x + 7, y + 2, 2, 3);
  };

  TP.curtain = function (c, x, y, th) {
    c.fillStyle = '#64748b'; c.fillRect(x, y + 0, 16, 1);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = (i % 4 < 2) ? th.curtain : th.curtainDark;
      c.fillRect(x + i, y + 1, 1, 14);
    }
    c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(x, y + 14, 16, 2);
  };

  TP.spill = function (c, x, y, tx, ty) {
    const r = WR.hash(tx, ty, 3);
    c.fillStyle = 'rgba(56,140,220,0.45)';
    c.fillRect(x + 3, y + 5, 10, 7); c.fillRect(x + 2, y + 7, 12, 3); c.fillRect(x + 5, y + 4, 5, 9);
    if (r > 0.5) c.fillRect(x + 11, y + 3, 3, 2);
    c.fillStyle = 'rgba(220,240,255,0.9)';
    c.fillRect(x + 5, y + 6, 3, 1); c.fillRect(x + 4, y + 7, 1, 1);
    // little yellow caution cone
    c.fillStyle = OUT; c.fillRect(x + 11, y + 9, 4, 6);
    c.fillStyle = '#facc15'; c.fillRect(x + 12, y + 10, 2, 4);
    c.fillStyle = OUT; c.fillRect(x + 12, y + 12, 2, 1);
  };

  TP.clutter = function (c, x, y, style, tx, ty) {
    const v = WR.hash(tx, ty, 11);
    shadow(c, x, y, 14);
    if (style === 'toys') {
      c.fillStyle = OUT; c.fillRect(x + 1, y + 6, 14, 9);
      c.fillStyle = '#f59e0b'; c.fillRect(x + 2, y + 7, 12, 7);
      c.fillStyle = '#fbbf24'; c.fillRect(x + 2, y + 7, 12, 1);
      c.fillStyle = '#ef4444'; c.fillRect(x + 3, y + 3, 4, 4);       // ball
      c.fillStyle = '#ffffff'; c.fillRect(x + 4, y + 4, 1, 1);
      c.fillStyle = '#8a5a3b'; c.fillRect(x + 9, y + 2, 5, 5);       // teddy
      c.fillStyle = '#5c3a24'; c.fillRect(x + 9, y + 1, 1, 1); c.fillRect(x + 13, y + 1, 1, 1);
      c.fillStyle = OUT; c.fillRect(x + 10, y + 3, 1, 1); c.fillRect(x + 12, y + 3, 1, 1);
      c.fillStyle = v > 0.5 ? '#3b82f6' : '#22c55e'; c.fillRect(x + 4, y + 9, 3, 3);
      c.fillStyle = '#a855f7'; c.fillRect(x + 9, y + 9, 3, 3);
    } else if (style === 'boxes') {
      c.fillStyle = OUT; c.fillRect(x + 1, y + 5, 14, 10); c.fillRect(x + 3, y + 1, 9, 5);
      c.fillStyle = '#c89b63'; c.fillRect(x + 2, y + 6, 12, 8); c.fillRect(x + 4, y + 2, 7, 4);
      c.fillStyle = '#e2b77d'; c.fillRect(x + 2, y + 6, 12, 1); c.fillRect(x + 4, y + 2, 7, 1);
      c.fillStyle = '#8b6b45'; c.fillRect(x + 7, y + 6, 2, 8); c.fillRect(x + 7, y + 2, 1, 4);
      c.fillStyle = '#ffffff'; c.fillRect(x + 3, y + 10, 3, 2);
    } else if (style === 'equipment') {
      c.fillStyle = OUT; c.fillRect(x + 1, y + 7, 14, 8);
      c.fillStyle = '#cbd5e1'; c.fillRect(x + 2, y + 8, 12, 6);
      c.fillStyle = OUT; c.fillRect(x + 3, y + 1, 9, 7);
      c.fillStyle = '#0f172a'; c.fillRect(x + 4, y + 2, 7, 5);
      c.fillStyle = '#22c55e';
      c.fillRect(x + 4, y + 4, 2, 1); c.fillRect(x + 6, y + 3, 1, 1); c.fillRect(x + 7, y + 5, 1, 1); c.fillRect(x + 8, y + 4, 3, 1);
      c.fillStyle = '#94a3b8'; c.fillRect(x + 13, y + 0, 1, 8);    // IV pole
      c.fillStyle = '#9bd3ff'; c.fillRect(x + 12, y + 1, 3, 3);
    } else {                                                      // linen cart
      c.fillStyle = OUT; c.fillRect(x + 1, y + 3, 14, 12);
      c.fillStyle = '#94a3b8'; c.fillRect(x + 2, y + 4, 12, 10);
      c.fillStyle = '#ffffff'; c.fillRect(x + 3, y + 2, 10, 4); c.fillRect(x + 3, y + 7, 10, 3);
      c.fillStyle = v > 0.5 ? '#60a5fa' : '#5eead4'; c.fillRect(x + 3, y + 4, 10, 1); c.fillRect(x + 3, y + 9, 10, 1);
      c.fillStyle = OUT; c.fillRect(x + 3, y + 1, 10, 1);
      c.fillStyle = '#1e293b'; c.fillRect(x + 2, y + 14, 2, 2); c.fillRect(x + 12, y + 14, 2, 2);
    }
  };
})(window.WR);
