// Validates floor maps (size, reachability) and song channel lengths.
global.window = {};
require('../source/js/01_palette_font.js');
require('../source/js/03_chiptune_audio.js');
require('../source/js/04_hospital_floors.js');
const WR = window.WR;
const SOLID = new Set('#cBbPIWOLHXNEC*|'.split(''));
let ok = true;
for (const f of WR.FLOORS) {
  const m = f.map;
  const errs = [];
  if (m.length !== 13) errs.push('rows=' + m.length);
  m.forEach((r, i) => { if (r.length !== 21) errs.push(`row ${i} len ${r.length}: ${r}`); });
  // find start
  let sx, sy; m.forEach((r, y) => { const x = r.indexOf('@'); if (x >= 0) { sx = x; sy = y; } });
  if (sx === undefined) errs.push('no start');
  // BFS: clutter passable (destructible)
  const seen = new Set([sx + ',' + sy]); const q = [[sx, sy]];
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; const ch = (m[ny] || '')[nx]; if (ch === undefined) continue; const k = nx + ',' + ny; if (seen.has(k)) continue; if (SOLID.has(ch) && ch !== 'c') continue; seen.add(k); q.push([nx, ny]); } }
  const counts = {};
  m.forEach((r, y) => [...r].forEach((ch, x) => {
    counts[ch] = (counts[ch] || 0) + 1;
    if ('BPIWOLHXNE'.includes(ch)) {
      const adj = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => seen.has((x + dx) + ',' + (y + dy)));
      if (!adj) errs.push(`unreachable ${ch} at ${x},${y}`);
    }
  }));
  const stationFor = { meds: 'P', iv: 'I', dressing: 'W', oxygen: 'O', lab: 'L' };
  for (const n of f.needs) if (!counts[stationFor[n]]) errs.push('missing station for ' + n);
  if (f.codeEvents.length && !counts.X) errs.push('code events but no crash cart');
  console.log(`Floor ${f.id} ${f.name}: beds=${counts.B || 0} sinks=${counts.H || 0} clutter=${counts.c || 0} germs=${(counts.g || 0) + (counts.u || 0)} ${errs.length ? 'ERRORS: ' + errs.join(' | ') : 'OK'}`);
  if (errs.length) ok = false;
}
for (const [name, s] of Object.entries(WR.Audio._songs)) {
  const lens = s.chans.map(c => c.seq.reduce((a, e) => a + e.d, 0));
  const nulls = s.chans.flatMap(c => c.type === 'drum' ? [] : c.seq.filter(e => e.m === undefined || Number.isNaN(e.m)));
  const same = lens.every(l => l === lens[0]);
  console.log(`Song ${name}: lengths ${lens.join('/')} ${same ? 'OK' : 'MISMATCH'} ${nulls.length ? 'BAD NOTES' : ''}`);
  if (!same && s.loop !== false) ok = false;
}
process.exit(ok ? 0 : 1);
