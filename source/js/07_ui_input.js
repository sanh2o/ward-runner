/* =========================================================================
   WARD RUNNER · 07 · HUD, screens, saving, keyboard + touch input, main loop
   ========================================================================= */
'use strict';
(function (WR) {
  const G = WR.G;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ------------------------------------------------------------------ SAVE (browser storage, optional)
  const SAVE_KEY = 'wardRunner.v1';
  const save = { unlocked: 1, best: {}, hiscore: 0, mode: 'relaxed', music: true, sfx: true };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* storage unavailable */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  WR.Save = {
    data: save, persist,
    recordFloor(idx, stars, score) {
      save.unlocked = Math.max(save.unlocked, Math.min(WR.FLOORS.length, idx + 2));
      save.best[idx] = Math.max(save.best[idx] || 0, stars);
      save.hiscore = Math.max(save.hiscore, score);
      persist();
    }
  };

  // ------------------------------------------------------------------ INPUT
  const KEYDIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const held = [];
  const actions = new Set();
  let touchDir = null;
  let tapDir = null;            // a quick tap is never lost, even if released before the next frame
  WR.Input = {
    get dir() { return touchDir || held[held.length - 1] || null; },
    takeTap() { const d = tapDir; tapDir = null; return d; },
    take(a) { if (actions.has(a)) { actions.delete(a); return true; } return false; },
    clear() { held.length = 0; actions.clear(); touchDir = null; tapDir = null; }
  };

  // ------------------------------------------------------------------ UI STATE
  let titleFloor = 0;
  let bannerT = 0, flashT = 0;
  const msgLog = [];
  let coachTimer = null;
  const hudCache = {};

  function setHTML(el, html) { if (hudCache[el.id] !== html) { hudCache[el.id] = html; el.innerHTML = html; } }

  const UI = {
    msg(text, kind) {
      msgLog.unshift({ text, kind: kind || 'info' });
      msgLog.length = Math.min(msgLog.length, 3);
      $('ticker').innerHTML = msgLog.map((m, i) => `<div class="line msg-${m.kind}${i ? ' old' : ''}">${esc(m.text)}</div>`).join('');
    },
    hint(text) {
      const el = $('coach');
      el.innerHTML = `<span class="coach-tag">COACH</span> ${esc(text)}`;
      el.classList.add('show');
      clearTimeout(coachTimer);
      coachTimer = setTimeout(() => el.classList.remove('show'), 11000);
    },
    banner(text, color) {
      const el = $('banner');
      el.textContent = text; el.className = 'show ' + (color || 'teal');
      bannerT = 2.4;
    },
    flash() { flashT = 0.5; $('stage').classList.add('hurt'); },
    clearMessages() { msgLog.length = 0; $('ticker').innerHTML = ''; $('coach').classList.remove('show'); },

    // ------------------------------------------------ overlays
    show(html, cls) {
      const o = $('overlay');
      $('banner').className = ''; bannerT = 0;
      o.innerHTML = `<div class="panel ${cls || ''}">${html}</div>`;
      o.classList.remove('hidden');
      const sc = o.querySelector('.panel'); if (sc) sc.scrollTop = 0;
    },
    hide() { $('overlay').classList.add('hidden'); $('overlay').innerHTML = ''; },

    showTitle() {
      G.state = 'title';
      document.body.classList.add('on-title');
      const F = WR.FLOORS[titleFloor];
      const mode = WR.MODES[save.mode];
      const starsTotal = Object.values(save.best).reduce((a, b) => a + b, 0);
      const locked = titleFloor + 1 > save.unlocked;
      UI.show(`
        <div class="title-menu">
          <div class="menu-row"><span class="lbl">Mode</span>
            <button class="btn sel" data-act="mode-prev" aria-label="previous mode">◀</button>
            <span class="val">${mode.label}</span>
            <button class="btn sel" data-act="mode-next" aria-label="next mode">▶</button>
            <span class="desc">${save.mode === 'relaxed' ? 'Easy pace: patients wait longer, germs are slower, no hearts to lose.' : 'Classic: 3 care-quality hearts per floor; lose them all and you replay the floor.'}</span>
          </div>
          <div class="menu-row"><span class="lbl">Floor</span>
            <button class="btn sel" data-act="floor-prev" aria-label="previous floor">◀</button>
            <span class="val">${F.id}. ${esc(F.name)}${locked ? ' 🔒' : ''}</span>
            <button class="btn sel" data-act="floor-next" aria-label="next floor">▶</button>
            <span class="desc">${esc(F.dept)} · ${'★'.repeat(save.best[titleFloor] || 0)}${'☆'.repeat(3 - (save.best[titleFloor] || 0))}</span>
          </div>
          <div class="menu-actions">
            <button class="btn primary big" data-act="start"${locked ? ' disabled' : ''}>▶ Start shift</button>
            <button class="btn" data-act="help">How to play</button>
          </div>
          <div class="keys">Enter = start · ←/→ floor · ↑/↓ mode · H = how to play · M = music · N = sound</div>
          <div class="best">High score <b>${String(save.hiscore).padStart(6, '0')}</b> · Stars <b>${starsTotal}</b> / ${WR.FLOORS.length * 3} · Floors unlocked <b>${save.unlocked}</b> / ${WR.FLOORS.length}</div>
        </div>`, 'title-panel');
      WR.Audio.play('title');
    },

    showHelp() {
      G.state = 'help';
      UI.show(`
        <h2 class="retro">How to play</h2>
        <p class="lead">You are the nurse on shift. Patients call for care (speech bubbles). Fetch the right item, keep your hands clean, keep germs and clutter under control. When every request on the floor is done, the <b>elevator</b> opens: take it to hand over and go up a floor.</p>
        <div class="grid2">
          <div>
            <h3>Controls</h3>
            <table class="kpi">
              <tr><td>Move</td><td><kbd>←↑↓→</kbd> or <kbd>W A S D</kbd></td></tr>
              <tr><td>Use / pick up / give</td><td>Walk <b>into</b> a counter, sink, bed or elevator</td></tr>
              <tr><td>Disinfectant fogger</td><td><kbd>Space</kbd> or <kbd>Z</kbd></td></tr>
              <tr><td>Pause</td><td><kbd>P</kbd> or <kbd>Esc</kbd></td></tr>
              <tr><td>Music / sound</td><td><kbd>M</kbd> / <kbd>N</kbd></td></tr>
            </table>
            <h3>Where things are</h3>
            <table class="kpi">
              <tr><td>💊 Medication</td><td>Green <b>RX</b> counter</td></tr>
              <tr><td>💧 IV fluids</td><td>Blue <b>IV</b> counter</td></tr>
              <tr><td>🩹 Wound dressing</td><td>Orange <b>WND</b> counter</td></tr>
              <tr><td>🫁 Oxygen</td><td>Dark-green <b>O2</b> counter</td></tr>
              <tr><td>🧪 Blood test</td><td>Draw at the bed → purple <b>LAB</b></td></tr>
              <tr><td>⚡ Code Blue</td><td>Red <b>crash cart</b> → flashing bed</td></tr>
              <tr><td>🚰 Wash hands</td><td>White <b>sink</b></td></tr>
              <tr><td>📋 What's open?</td><td>Walk into the wooden <b>nurse station</b></td></tr>
            </table>
          </div>
          <div>
            <h3>Rules of the ward</h3>
            <ul>
              <li><b>Bubble colour = urgency.</b> 🟢 routine · 🟡 urgent · 🔴 critical. The bar under the bed drains; answer before it empties.</li>
              <li><b>Clean hands.</b> Touching a patient makes your hands "used". Wash before the next one for +50. A germ touch makes them <b>contaminated</b>: treating like that gives the patient an infection (HAI).</li>
              <li><b>Fogger</b> (Bomberman-style): bursts in a + shape after 2 s. It clears germs, clutter and spills, and never hurts you or patients.</li>
              <li><b>Clutter</b> blocks corridors and can hide power-ups: ☕ faster · 🧴 extra fogger · ➕ bigger blast · 🧤 15 s germ shield.</li>
              <li><b>Spills</b> make you slide and slowly breed germs.</li>
              <li><b>Yellow glow</b> shows where to go next (easy-pace helper).</li>
            </ul>
            <h3>Stars per floor</h3>
            <ul><li>★ Finish the floor</li><li>★ Hand hygiene 80% or better</li><li>★ No deteriorations and no infections</li></ul>
          </div>
        </div>
        <div class="menu-actions"><button class="btn primary" data-act="back">◀ Back (Enter)</button></div>`, 'wide');
    },

    showIntro() {
      document.body.classList.remove('on-title');
      const F = G.floor, mode = WR.MODES[G.mode];
      UI.clearMessages();
      UI.show(`
        <div class="eyebrow retro">Floor ${F.id} of ${WR.FLOORS.length} · ${esc(F.dept)} · ${mode.label} mode</div>
        <h2 class="retro big-title">${esc(F.name)}</h2>
        <div class="grid2">
          <div>
            <h3>Shift goals</h3>
            <ul class="goals">
              <li>Complete <b>${G.director.quota}</b> care requests${F.codeEvents.length ? ` (including <b>${F.codeEvents.length}</b> Code Blue)` : ''}. Then the elevator opens.</li>
              <li>★ Wash hands before patient contact (80%+)</li>
              <li>★ No deteriorations, no infections</li>
            </ul>
            <h3>New on this floor</h3>
            <ul>${F.newThings.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          </div>
          <div class="tip">
            <h3>🩺 Real world: ${esc(F.tipTitle)}</h3>
            <ul>${F.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          </div>
        </div>
        <div class="menu-actions"><button class="btn primary big" data-act="go">▶ Begin shift (Enter)</button></div>`, 'wide');
      WR.Audio.play(F.music);
    },

    showReport(r) {
      const s = r.stats, F = r.floor;
      const pct = Math.round(r.compliance * 100);
      const last = G.floorIdx + 1 >= WR.FLOORS.length;
      const rec = recommendation(r);
      UI.show(`
        <div class="eyebrow retro">Handover · Floor ${F.id} · ${esc(F.name)}</div>
        <h2 class="retro big-title">Shift complete <span class="stars">${'★'.repeat(r.stars)}<span class="dim">${'☆'.repeat(3 - r.stars)}</span></span></h2>
        <div class="grid2">
          <table class="kpi">
            <tr><th>Measure</th><th>Result</th></tr>
            <tr><td>Care requests met</td><td><b>${s.done}</b> / ${G.director.quota}</td></tr>
            <tr><td>Deteriorations (transfers)</td><td class="${s.missed ? 'bad' : 'good'}">${s.missed}</td></tr>
            <tr><td>Infections passed on (HAI)</td><td class="${s.hai ? 'bad' : 'good'}">${s.hai}</td></tr>
            <tr><td>Hand hygiene compliance</td><td class="${pct >= 80 ? 'good' : 'warn'}">${pct}% <span class="muted">(${s.clean}/${s.contacts} contacts)</span></td></tr>
            <tr><td>Average response time</td><td>${r.avgResp.toFixed(1)} s</td></tr>
            <tr><td>Code Blue saves</td><td>${s.codesTotal ? `${s.codesSaved} / ${s.codesTotal}` : 'none this shift'}</td></tr>
            <tr><td>Germs · clutter · spills cleared</td><td>${s.germs} · ${s.clutter} · ${s.spills}</td></tr>
            <tr><td>Wrong-item attempts</td><td class="${s.wrong ? 'warn' : ''}">${s.wrong}</td></tr>
            <tr><td>Floor score (incl. +${r.clearBonus} clear bonus)</td><td><b>${r.floorScore}</b></td></tr>
            <tr><td>Total score</td><td><b>${r.total}</b></td></tr>
          </table>
          <div class="tip sbar">
            <h3>SBAR handover</h3>
            <p><b>S</b>ituation: ${esc(F.name)} shift finished in ${fmtTime(r.time)}; ${s.done} of ${G.director.quota} requests met.</p>
            <p><b>B</b>ackground: ${esc(F.dept)}, ${G.patients.length} beds, ${s.codesTotal ? s.codesTotal + ' Code Blue call(s), ' : ''}${s.contam} germ contact(s).</p>
            <p><b>A</b>ssessment: hand hygiene ${pct}%, ${s.hai} infection(s), ${s.missed} deterioration(s).</p>
            <p><b>R</b>ecommendation: ${esc(rec)}</p>
          </div>
        </div>
        <div class="menu-actions">
          <button class="btn primary big" data-act="next">${last ? '🏁 Finish the game' : '▶ Next floor'} (Enter)</button>
          <button class="btn" data-act="retry">↻ Replay this floor</button>
        </div>`, 'wide');
    },

    showFail(r) {
      const s = r.stats;
      UI.show(`
        <div class="eyebrow retro">Shift review · Floor ${r.floor.id}</div>
        <h2 class="retro big-title">Care quality ran out</h2>
        <p class="lead">Your three care-quality hearts are gone. Hearts are lost when a patient deteriorates while waiting or picks up an infection from contaminated hands.</p>
        <table class="kpi">
          <tr><td>Care requests met</td><td>${s.done} / ${G.director.quota}</td></tr>
          <tr><td>Deteriorations</td><td class="bad">${s.missed}</td></tr>
          <tr><td>Infections (HAI)</td><td class="bad">${s.hai}</td></tr>
          <tr><td>Hand hygiene</td><td>${Math.round(r.compliance * 100)}%</td></tr>
        </table>
        <p class="lead">Recommendation: ${esc(recommendation(r))} You can also switch to <b>Relaxed</b> mode on the title screen.</p>
        <div class="menu-actions">
          <button class="btn primary big" data-act="retry">↻ Retry floor (Enter)</button>
          <button class="btn" data-act="title">Title screen</button>
        </div>`, 'wide');
    },

    showComplete() {
      G.state = 'complete';
      const total = G.score;
      const stars = Object.values(save.best).reduce((a, b) => a + b, 0);
      const ranks = [[0, 'Nursing Student'], [6000, 'Staff Nurse'], [11000, 'Charge Nurse'], [16000, 'Nurse Manager'], [21000, 'Chief Nursing Officer']];
      const rank = ranks.filter((rk) => total >= rk[0]).pop()[1];
      UI.show(`
        <div class="eyebrow retro">All six floors cleared</div>
        <h2 class="retro big-title">Shift over. Well done!</h2>
        <table class="kpi">
          <tr><td>Final score</td><td><b>${total}</b></td></tr>
          <tr><td>Rank</td><td><b>${rank}</b></td></tr>
          <tr><td>Stars earned (best per floor)</td><td>${stars} / ${WR.FLOORS.length * 3}</td></tr>
          <tr><td>High score</td><td>${save.hiscore}</td></tr>
        </table>
        <p class="lead">Real hospitals run on the same habits you just practised: clean hands, the right item for the right patient, sickest first, clear corridors and a solid handover.</p>
        <div class="menu-actions"><button class="btn primary big" data-act="title">▶ Title screen (Enter)</button></div>`, 'wide');
      WR.Audio.play('title');
    },

    showPause() {
      UI.show(`
        <h2 class="retro big-title">Paused</h2>
        <p class="lead">Floor ${G.floor.id} · ${esc(G.floor.name)} · ${fmtTime(G.time)} on shift</p>
        <div class="menu-actions">
          <button class="btn primary big" data-act="resume">▶ Resume (Enter / P)</button>
          <button class="btn" data-act="restart">↻ Restart floor</button>
          <button class="btn" data-act="title">Title screen</button>
        </div>
        <div class="keys">Move: arrows / WASD · Fogger: Space · Use: walk into things · M music · N sound</div>`, 'narrow');
    },

    updateHUD() {
      const playing = ['play', 'paused', 'intro', 'report', 'fail'].includes(G.state) && G.floor;
      $('hud').classList.toggle('hidden', !playing);
      if (!playing) return;
      const p = G.player, d = G.director, s = G.stats;
      setHTML($('hudFloor'), `<span class="k">FLOOR ${G.floor.id}</span>${esc(G.floor.name)}`);
      setHTML($('hudScore'), `<span class="k">SCORE</span>${String(G.score).padStart(6, '0')}`);
      setHTML($('hudCare'), WR.MODES[G.mode].hearts
        ? `<span class="k">CARE</span><span class="hearts">${'♥'.repeat(Math.max(0, G.hearts))}<span class="dim">${'♥'.repeat(Math.max(0, 3 - G.hearts))}</span></span>`
        : `<span class="k">MODE</span>Relaxed`);
      setHTML($('hudTasks'), `<span class="k">DONE</span>${s.done} / ${d.quota}${s.missed ? ` <span class="bad">· ${s.missed} transferred</span>` : ''}`);
      let hands;
      if (p.gloves > 0) hands = `<span class="good-blue">🧤 Gloves ${Math.ceil(p.gloves)}s</span>`;
      else if (p.hands === 'clean') hands = '<span class="good">🧼 Clean</span>';
      else if (p.hands === 'used') hands = '<span class="warn">✋ Used: wash</span>';
      else hands = '<span class="bad">🦠 Contaminated!</span>';
      setHTML($('hudHands'), `<span class="k">HANDS</span>${hands}`);
      const c = p.carrying;
      setHTML($('hudCarry'), `<span class="k">HOLDING</span>${c ? `${WR.ITEMS[c.type].emoji} ${WR.ITEMS[c.type].label}${c.type === 'sample' ? ` · ${Math.ceil(c.t)}s` : ''}` : '<span class="muted">empty hands</span>'}`);
      setHTML($('hudKit'), `<span class="k">KIT</span>🧴×${G.power.foggers} · ➕${G.power.range} · ☕${G.power.speed}`);
      $('btnMusic').classList.toggle('off', !WR.Audio.musicOn);
      $('btnSfx').classList.toggle('off', !WR.Audio.sfxOn);
    }
  };
  WR.UI = UI;

  function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }
  function recommendation(r) {
    const s = r.stats;
    if (s.hai) return `Wash straight after any germ contact: contaminated hands caused ${s.hai} infection(s).`;
    if (r.compliance < 0.8) return `Wash between every patient: compliance was ${Math.round(r.compliance * 100)}% (target 80%+).`;
    if (s.missed) return 'Triage harder: check bubble colours and answer red ones first.';
    if (s.wrong) return `Check the bubble before you grab: ${s.wrong} wrong-item attempt(s).`;
    if (s.contam > 2) return 'Use foggers earlier to keep germs away from your path.';
    return 'Excellent, safe shift. Keep the same habits on the next floor.';
  }

  // ------------------------------------------------------------------ ACTIONS
  function act(a) {
    WR.Audio.unlock();
    WR.Audio.sfx('select');
    switch (a) {
      case 'mode-prev': case 'mode-next': save.mode = save.mode === 'relaxed' ? 'standard' : 'relaxed'; persist(); UI.showTitle(); break;
      case 'floor-prev': titleFloor = (titleFloor + WR.FLOORS.length - 1) % WR.FLOORS.length; UI.showTitle(); break;
      case 'floor-next': titleFloor = (titleFloor + 1) % WR.FLOORS.length; UI.showTitle(); break;
      case 'start':
        if (titleFloor + 1 > save.unlocked) return;
        WR.Game.newRun(save.mode, titleFloor); UI.showIntro(); break;
      case 'help': UI.showHelp(); break;
      case 'back': UI.showTitle(); break;
      case 'go': UI.hide(); WR.Input.clear(); WR.Game.beginPlay();
        UI.msg(`Floor ${G.floor.id}: ${G.floor.name}. Wait for a call bell, then follow the bubbles.`, 'info'); break;
      case 'next':
        if (WR.Game.nextFloor()) UI.showIntro(); else UI.showComplete();
        break;
      case 'retry': case 'restart': WR.Game.retryFloor(); UI.showIntro(); break;
      case 'resume': if (WR.Game.pause(false)) { UI.hide(); WR.Audio.play(G.patients.some((p) => p.state === 'code') ? 'code' : G.floor.music); } break;
      case 'title': WR.Game.prepareTitle(); UI.showTitle(); break;
      case 'pause': togglePause(); break;
      case 'music': WR.Audio.setMusic(!WR.Audio.musicOn); save.music = WR.Audio.musicOn; persist(); break;
      case 'sfx': WR.Audio.setSfx(!WR.Audio.sfxOn); save.sfx = WR.Audio.sfxOn; persist(); break;
    }
  }
  function togglePause() {
    if (G.state === 'play') { WR.Game.pause(true); UI.showPause(); WR.Input.clear(); }
    else if (G.state === 'paused') act('resume');
  }
  function primary() {
    const b = document.querySelector('#overlay .btn.primary:not([disabled])');
    if (b) act(b.dataset.act);
  }

  // ------------------------------------------------------------------ EVENTS
  function onKeyDown(e) {
    WR.Audio.unlock();
    const code = e.code;
    const d = KEYDIR[code];
    if (d || code === 'Space') e.preventDefault();
    if (e.repeat && !d) return;
    if (code === 'KeyM') return act('music');
    if (code === 'KeyN') return act('sfx');
    if (G.state === 'play') {
      if (d) { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); held.push(d); if (!e.repeat) tapDir = d; }
      if (code === 'Space' || code === 'KeyZ') actions.add('fog');
      if (code === 'KeyP' || code === 'Escape') togglePause();
      return;
    }
    if (G.state === 'paused' && (code === 'KeyP' || code === 'Escape')) return togglePause();
    if (G.state === 'title') {
      if (code === 'ArrowLeft' || code === 'KeyA') return act('floor-prev');
      if (code === 'ArrowRight' || code === 'KeyD') return act('floor-next');
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') return act('mode-next');
      if (code === 'KeyH') return act('help');
    }
    if (G.state === 'help' && (code === 'Escape' || code === 'KeyH')) return act('back');
    if (code === 'Enter' || code === 'NumpadEnter' || (code === 'Space' && G.state !== 'title')) { e.preventDefault(); primary(); }
  }
  function onKeyUp(e) {
    const d = KEYDIR[e.code];
    if (d) { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); }
  }

  function setupTouch() {
    const pad = $('touch');
    const show = () => { document.body.classList.add('touch'); resize(); };
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) show();
    window.addEventListener('touchstart', show, { once: true, passive: true });
    pad.querySelectorAll('[data-dir]').forEach((b) => {
      const dir = b.dataset.dir;
      const down = (e) => { e.preventDefault(); WR.Audio.unlock(); touchDir = dir; tapDir = dir; b.classList.add('on'); };
      const up = (e) => { e.preventDefault(); if (touchDir === dir) touchDir = null; b.classList.remove('on'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
    $('tFog').addEventListener('pointerdown', (e) => { e.preventDefault(); WR.Audio.unlock(); if (G.state === 'play') actions.add('fog'); else primary(); });
    $('tPause').addEventListener('pointerdown', (e) => { e.preventDefault(); togglePause(); });
  }

  // ------------------------------------------------------------------ LAYOUT
  function resize() {
    const touch = document.body.classList.contains('touch');
    const landscape = window.innerWidth > window.innerHeight;
    const hudH = $('hud').offsetHeight || 40;
    const botH = touch ? 34 : 70;
    const side = touch && landscape ? 190 : 0;            // room for the D-pad and FOG button beside the screen
    const below = touch && !landscape ? 170 : 0;
    const availW = window.innerWidth - 24 - side * 2;
    const availH = window.innerHeight - hudH - botH - below - (touch ? 30 : 50);
    let sc = Math.min(availW / WR.W, availH / WR.H);
    sc = sc >= 1 ? Math.max(1, Math.floor(sc * 2) / 2) : Math.max(0.5, sc);
    if (sc >= 2) sc = Math.floor(sc);
    const w = Math.round(WR.W * sc), h = Math.round(WR.H * sc);
    const cv = $('game');
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    $('stage').style.width = w + 'px'; $('stage').style.height = h + 'px';
    document.documentElement.style.setProperty('--stage-w', Math.max(w, 320) + 'px');
    document.documentElement.style.setProperty('--sc', sc);
  }

  // ------------------------------------------------------------------ BOOT + LOOP
  function boot() {
    WR.bakeSprites();
    WR.Render.init($('game'));
    WR.Audio.setMusic(save.music !== false);
    WR.Audio.setSfx(save.sfx !== false);
    WR.Game.prepareTitle();
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerdown', () => WR.Audio.unlock(), { passive: true });
    $('overlay').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.dataset.act); });
    $('btnMusic').addEventListener('click', () => act('music'));
    $('btnSfx').addEventListener('click', () => act('sfx'));
    $('btnPause').addEventListener('click', () => togglePause());
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') togglePause(); });
    window.addEventListener('blur', () => { WR.Input.clear(); });
    window.addEventListener('resize', resize);
    setupTouch();
    UI.showTitle();
    resize();
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      WR.Game.update(dt);
      WR.Render.draw(now / 1000);
      UI.updateHUD();
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').className = ''; }
      if (flashT > 0) { flashT -= dt; if (flashT <= 0) $('stage').classList.remove('hurt'); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.WR);
