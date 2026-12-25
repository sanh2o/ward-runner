/* =========================================================================
   WARD RUNNER · 01 · Palette, constants and the 3x5 pixel font
   Every other module hangs off the global WR namespace.
   ========================================================================= */
'use strict';
window.WR = window.WR || {};

(function (WR) {
  WR.VERSION = '1.0.1';
  WR.TILE = 16;          // pixels per tile (internal resolution)
  WR.COLS = 21;          // map width in tiles
  WR.ROWS = 13;          // map height in tiles
  WR.W = WR.TILE * WR.COLS;   // 336 px
  WR.H = WR.TILE * WR.ROWS;   // 208 px

  // One-letter palette keys used by the pixel-art sprites (02_sprites.js)
  WR.PAL = {
    k: '#1a1c2c',  // outline
    w: '#f4f4f4',  // white
    W: '#c2c8d0',  // light grey
    e: '#94a3b8',  // grey
    E: '#566c86',  // dark grey
    s: '#f5c6a5',  // skin
    x: '#f5c6a5',  // hands (turn green when contaminated)
    S: '#d9966b',  // skin shade
    h: '#5d3a1a',  // hair
    t: '#2ec4b6',  // scrubs teal
    T: '#1b8a80',  // scrubs dark teal
    r: '#e43b44',  // red
    R: '#a22633',  // dark red
    b: '#3b82f6',  // blue
    B: '#9bd3ff',  // light blue
    g: '#6dd36b',  // germ green
    G: '#2f8f46',  // dark green
    y: '#ffcd4a',  // yellow
    Y: '#e09a1a',  // dark yellow
    o: '#ff8c3a',  // orange
    p: '#b06ad8',  // purple
    P: '#6e3aa8',  // dark purple
    n: '#8a5a3b',  // coffee / wood
    N: '#5c3a24',  // dark wood
    m: '#ff7eb6',  // pink
    M: '#c2457e',  // dark pink
    c: '#6ee7f9',  // disinfectant cyan
    C: '#e0fbff'   // pale cyan
  };

  // Acuity (triage) colours — shared by renderer and HUD
  WR.ACUITY = {
    green:  { label: 'Routine', color: '#22c55e', dur: 80, pts: 100 },
    yellow: { label: 'Urgent',  color: '#f5b301', dur: 58, pts: 150 },
    red:    { label: 'Critical', color: '#ef4444', dur: 38, pts: 250 }
  };

  // ------------------------------------------------------------------
  // 3x5 bitmap font (classic arcade style) — used for in-canvas labels
  // ------------------------------------------------------------------
  WR.FONT = {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'],
    C: ['.##', '#..', '#..', '#..', '.##'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
    E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
    I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '.#.'],
    K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
    O: ['.#.', '#.#', '#.#', '#.#', '.#.'], P: ['##.', '#.#', '##.', '#..', '#..'],
    Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
    W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
    '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
    '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.'],
    '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '##.', '..#', '##.'],
    '6': ['.##', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'],
    '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '##.'],
    '+': ['...', '.#.', '###', '.#.', '...'], '-': ['...', '...', '###', '...', '...'],
    '!': ['.#.', '.#.', '.#.', '...', '.#.'], '?': ['##.', '..#', '.#.', '...', '.#.'],
    '.': ['...', '...', '...', '...', '.#.'], ':': ['...', '.#.', '...', '.#.', '...'],
    '/': ['..#', '..#', '.#.', '#..', '#..'], ' ': ['...', '...', '...', '...', '...'],
    '>': ['#..', '.#.', '..#', '.#.', '#..'], '<': ['..#', '.#.', '#..', '.#.', '..#'],
    '%': ['#.#', '..#', '.#.', '#..', '#.#'], "'": ['.#.', '.#.', '...', '...', '...']
  };

  // 5x7 font for the big title logo
  WR.FONT57 = {
    W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....']
  };
  WR.bigW = (str, scale) => String(str).length * 6 * scale - scale;
  WR.drawBig = function (ctx, str, x, y, color, scale, shadow) {
    str = String(str).toUpperCase();
    const passes = shadow ? [[shadow, scale], [color, 0]] : [[color, 0]];
    for (const [col, off] of passes) {
      ctx.fillStyle = col;
      let cx = x;
      for (const ch of str) {
        const g = WR.FONT57[ch] || WR.FONT57[' '];
        for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
          if (g[r][c] === '#') ctx.fillRect(cx + c * scale + off, y + r * scale + off, scale, scale);
        }
        cx += 6 * scale;
      }
    }
  };

  WR.textW = function (str, scale) { scale = scale || 1; return String(str).length * 4 * scale - scale; };

  /** Draw text with the 3x5 font. Optional 1-step drop shadow. */
  WR.drawText = function (ctx, str, x, y, color, scale, shadow) {
    scale = scale || 1;
    str = String(str).toUpperCase();
    x = Math.round(x); y = Math.round(y);
    const passes = shadow ? [[shadow, scale], [color, 0]] : [[color, 0]];
    for (const [col, off] of passes) {
      ctx.fillStyle = col;
      let cx = x;
      for (const ch of str) {
        const g = WR.FONT[ch] || WR.FONT['?'];
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 3; c++) {
            if (g[r][c] === '#') ctx.fillRect(cx + c * scale + off, y + r * scale + off, scale, scale);
          }
        }
        cx += 4 * scale;
      }
    }
  };

  // Small helpers used everywhere
  WR.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  WR.rand = (a, b) => a + Math.random() * (b - a);
  WR.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  WR.hash = (x, y, s) => {            // deterministic per-tile noise 0..1
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
})(window.WR);
