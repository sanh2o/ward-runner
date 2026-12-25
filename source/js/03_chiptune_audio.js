/* =========================================================================
   WARD RUNNER · 03 · Chiptune audio (Web Audio API, no audio files)
   An NES-style 4-channel sequencer: pulse lead, pulse arpeggio,
   triangle bass and noise drums. All melodies are original.
   ========================================================================= */
'use strict';
(function (WR) {
  let ctx = null, master, musicBus, sfxBus, noiseBuf;
  const waves = {};
  let musicOn = true, sfxOn = true;
  let current = null;        // currently playing song state
  let wanted = null;         // song requested before audio was unlocked
  let wantedEnd = null;
  let timer = null;

  // ------------------------------------------------------------ notes
  const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function midi(name) {
    const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(name);
    if (!m) return null;
    return (parseInt(m[2], 10) + 1) * 12 + SEMI[m[1]];
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /** "A4:1 C5:2 R:1" → [{m, d}] (d in eighth notes) */
  function seq(str) {
    return str.trim().split(/\s+/).map((tok) => {
      const [n, d] = tok.split(':');
      return { m: n === 'R' ? null : midi(n), d: parseFloat(d || '1') };
    });
  }
  const TRIADS = {
    C: ['C', 'E', 'G'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Dm: ['D', 'F', 'A'], Am: ['A', 'C', 'E'],
    Em: ['E', 'G', 'B'], Bb: ['Bb', 'D', 'F'], D: ['D', 'F#', 'A'], B: ['B', 'D#', 'F#'], A: ['A', 'C#', 'E'],
    Gm: ['G', 'Bb', 'D'], E: ['E', 'G#', 'B']
  };
  /** Bass line: per bar, a pattern over 8 eighths. R=root, O=octave, 5=fifth, -=rest, H=half-note root */
  function bass(chords, oct, pattern) {
    const out = [];
    for (const ch of chords) {
      const root = midi(TRIADS[ch][0] + oct);
      for (const p of pattern) {
        if (p === '-') out.push({ m: null, d: 1 });
        else if (p === 'R') out.push({ m: root, d: 1 });
        else if (p === 'O') out.push({ m: root + 12, d: 1 });
        else if (p === '5') out.push({ m: root + 7, d: 1 });
        else if (p === 'H') out.push({ m: root, d: 4 });
        else if (p === 'W') out.push({ m: root, d: 8 });
      }
    }
    return out;
  }
  /** Arpeggio: chord tones cycling in eighths */
  function arp(chords, oct, order) {
    const out = [];
    order = order || [0, 1, 2, 1, 0, 1, 2, 1];
    for (const ch of chords) {
      const t = TRIADS[ch];
      const base = midi(t[0] + oct);
      const tones = t.map((n) => { let m = midi(n + oct); while (m < base) m += 12; return m; });
      for (const i of order) out.push({ m: tones[i], d: 1 });
    }
    return out;
  }
  /** Drums: one character per eighth. K kick, S snare, H hat, X kick+hat, - rest */
  function drums(patternBars) { return patternBars.join('').split('').map((c) => ({ m: c === '-' ? null : c, d: 1 })); }
  const rep = (a, n) => { let o = []; for (let i = 0; i < n; i++) o = o.concat(a); return o; };

  // ------------------------------------------------------------ SONGS
  // bpm counts quarter notes; every event duration is in eighths.
  const SONGS = {};

  // Title — bright fanfare in C major
  (function () {
    const ch = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'];
    SONGS.title = {
      bpm: 120, chans: [
        { type: 'p25', vol: 0.10, seq: seq(
          'G4:1 C5:1 E5:1 G5:1 C6:2 G5:2  A5:2 F5:1 A5:1 C6:2 A5:2  B5:1 A5:1 G5:1 D5:1 G5:2 B5:2  C6:3 G5:1 E5:2 C5:2 ' +
          'A4:1 C5:1 E5:1 A5:1 G5:2 E5:2  F5:1 E5:1 D5:1 C5:1 D5:2 F5:2  E5:1 F5:1 G5:2 A5:1 B5:1 D6:2  C6:4 R:2 G4:1 B4:1') },
        { type: 'p125', vol: 0.035, seq: arp(ch, 4) },
        { type: 'tri', vol: 0.22, seq: bass(ch, 2, 'RO5ORO5O') },
        { type: 'drum', vol: 0.07, seq: drums(rep(['KHSHKHSH'], 7).concat(['KKSHKSSS'])) }
      ]
    };
  })();

  // Ward — easy-going stroll in F major (floors 1, 2, 4)
  (function () {
    const ch = ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C'];
    SONGS.ward = {
      bpm: 100, chans: [
        { type: 'p25', vol: 0.095, seq: seq(
          'A4:1 C5:1 F5:2 E5:1 C5:1 A4:2  D5:2 F5:1 E5:1 D5:2 A4:2  Bb4:1 D5:1 F5:2 G5:1 F5:1 D5:2  C5:2 E5:1 G5:1 C6:3 R:1 ' +
          'A5:2 G5:1 F5:1 C5:2 F5:2  E5:2 C5:1 A4:1 C5:2 E5:2  D5:1 Bb4:1 D5:1 F5:1 G5:2 E5:2  F5:3 R:1 C5:1 D5:1 E5:2') },
        { type: 'p125', vol: 0.035, seq: seq(
          'F4:4 A4:4 D4:4 F4:4 D4:4 F4:4 E4:4 G4:4 F4:4 A4:4 C4:4 E4:4 D4:4 Bb3:4 C4:4 E4:4') },
        { type: 'tri', vol: 0.22, seq: bass(ch, 2, 'RO5ORO5O') },
        { type: 'drum', vol: 0.055, seq: drums(rep(['K-H-S-H-'], 8)) }
      ]
    };
  })();

  // Bustle — upbeat E minor for the Emergency Dept and Lab
  (function () {
    const ch = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B'];
    SONGS.bustle = {
      bpm: 124, chans: [
        { type: 'p25', vol: 0.09, seq: seq(
          'E5:1 R:1 E5:1 G5:1 B5:2 A5:1 G5:1  E5:2 G5:1 E5:1 C5:2 D5:2  D5:1 R:1 D5:1 G5:1 B5:2 A5:1 G5:1  F#5:3 E5:1 D5:2 A4:2 ' +
          'B4:1 E5:1 G5:1 B5:1 A5:1 G5:1 F#5:1 E5:1  G5:2 E5:1 C5:1 E5:2 G5:2  A5:1 G5:1 E5:1 C5:1 D5:2 F#5:2  E5:3 R:1 B4:1 D#5:1 F#5:2') },
        { type: 'p125', vol: 0.03, seq: arp(ch, 4, [0, 1, 2, 1, 2, 1, 0, 1]) },
        { type: 'tri', vol: 0.22, seq: bass(ch, 2, 'RORORO5O') },
        { type: 'drum', vol: 0.065, seq: drums(rep(['KHSHKKSH'], 7).concat(['KHSHKSSS'])) }
      ]
    };
  })();

  // Night — mellow A minor lullaby (ICU and Night Shift)
  (function () {
    const ch = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'Am'];
    SONGS.night = {
      bpm: 84, chans: [
        { type: 'tri', vol: 0.20, seq: seq(
          'E5:2 A4:2 C5:2 B4:2  A4:4 F4:2 A4:2  G4:2 C5:2 E5:2 D5:2  D5:4 B4:2 G4:2 ' +
          'E5:2 A5:2 G5:2 E5:2  F5:3 E5:1 C5:2 A4:2  E5:2 D5:2 C5:2 B4:2  A4:6 R:2') },
        { type: 'p125', vol: 0.03, seq: arp(ch, 4, [0, 2, 1, 2, 0, 2, 1, 2]) },
        { type: 'tri', vol: 0.18, seq: bass(ch, 2, 'H---H---'.replace(/-/g, '')) },
        { type: 'drum', vol: 0.03, seq: drums(rep(['--H---H-'], 8)) }
      ]
    };
  })();

  // Code Blue — urgent D minor loop
  (function () {
    const ch = ['Dm', 'Bb', 'C', 'A'];
    SONGS.code = {
      bpm: 150, chans: [
        { type: 'p25', vol: 0.085, seq: seq(
          'D5:1 A5:1 D5:1 A5:1 D5:1 A5:1 F5:1 E5:1  D5:1 Bb5:1 D5:1 Bb5:1 D5:1 Bb5:1 A5:1 G5:1 ' +
          'E5:1 C6:1 E5:1 C6:1 E5:1 C6:1 Bb5:1 A5:1  C#6:2 A5:2 E5:2 C#5:2') },
        { type: 'p50', vol: 0.025, seq: arp(ch, 4, [0, 0, 1, 1, 2, 2, 1, 1]) },
        { type: 'tri', vol: 0.24, seq: bass(ch, 2, 'RORORORO') },
        { type: 'drum', vol: 0.075, seq: drums(['KHSHKHSH', 'KHSHKHSH', 'KHSHKHSH', 'KHSHKSSS']) }
      ]
    };
  })();

  // Jingles (no loop)
  SONGS.start = { bpm: 132, loop: false, chans: [
    { type: 'p25', vol: 0.11, seq: seq('C5:1 E5:1 G5:1 C6:3 R:2') },
    { type: 'tri', vol: 0.22, seq: seq('C3:2 G3:2 C3:4') },
    { type: 'drum', vol: 0.07, seq: drums(['K-S-K---']) }
  ] };
  SONGS.clear = { bpm: 140, loop: false, chans: [
    { type: 'p25', vol: 0.11, seq: seq('G4:1 C5:1 E5:1 G5:1 C6:2 E6:2  D6:1 C6:1 B5:1 D6:1 C6:4') },
    { type: 'p125', vol: 0.04, seq: seq('E4:1 G4:1 C5:1 E5:1 G5:2 C6:2  F5:1 E5:1 D5:1 F5:1 E5:4') },
    { type: 'tri', vol: 0.22, seq: seq('C3:4 E3:2 G3:2  G2:4 C3:4') },
    { type: 'drum', vol: 0.07, seq: drums(['K-H-S-H-', 'K-S-X---']) }
  ] };
  SONGS.fail = { bpm: 96, loop: false, chans: [
    { type: 'p25', vol: 0.10, seq: seq('E5:2 D5:2 C5:2 B4:2  A4:4 R:4') },
    { type: 'tri', vol: 0.2, seq: seq('A2:4 E2:4 A2:4 R:4') }
  ] };

  WR.SONG_LIST = Object.keys(SONGS);

  // ------------------------------------------------------------ engine
  function pulseWave(duty) {
    const n = 48, real = new Float32Array(n), imag = new Float32Array(n);
    for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ctx.createPeriodicWave(real, imag);
  }

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.55 : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.7 : 0; sfxBus.connect(master);
    waves.p125 = pulseWave(0.125); waves.p25 = pulseWave(0.25); waves.p50 = pulseWave(0.5);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 25);
  }

  function osc(type) {
    const o = ctx.createOscillator();
    if (type === 'tri') o.type = 'triangle';
    else if (type === 'sine') o.type = 'sine';
    else if (type === 'sq') o.type = 'square';
    else o.setPeriodicWave(waves[type] || waves.p50);
    return o;
  }

  function tone(dest, type, f, t, dur, vol, sustain) {
    const o = osc(type);
    o.frequency.setValueAtTime(f, t);
    const g = ctx.createGain();
    const gate = Math.max(0.03, dur * 0.88);
    const sus = vol * (sustain == null ? 0.6 : sustain);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.linearRampToValueAtTime(sus, t + Math.min(0.1, gate * 0.5));
    g.gain.setValueAtTime(sus, t + gate);
    g.gain.linearRampToValueAtTime(0.0001, t + gate + 0.03);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + gate + 0.06);
  }

  function noise(dest, t, dur, vol, filterType, freq, q) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filterType || 'highpass'; f.frequency.value = freq || 1000;
    if (q) f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
    return f;
  }

  function drum(dest, kind, t, vol) {
    if (kind === 'K' || kind === 'X') {
      const o = osc('sine'); const g = ctx.createGain();
      o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(vol * 2.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.18);
    }
    if (kind === 'S') {
      noise(dest, t, 0.12, vol * 1.3, 'highpass', 1400);
      tone(dest, 'tri', 190, t, 0.05, vol, 0.2);
    }
    if (kind === 'H' || kind === 'X') noise(dest, t, 0.04, vol * 0.7, 'highpass', 7000);
  }

  function tick() {
    if (!ctx || !current) return;
    const song = current.song;
    const unit = 30 / song.bpm;              // seconds per eighth note
    const ahead = ctx.currentTime + 0.15;
    let finished = true;
    for (const c of current.chans) {
      while (!c.done && c.t < ahead) {
        if (c.i >= c.ch.seq.length) {
          if (current.loop) c.i = 0; else { c.done = true; break; }
        }
        const ev = c.ch.seq[c.i++];
        const dur = ev.d * unit;
        if (ev.m != null) {
          if (c.ch.type === 'drum') drum(current.gain, ev.m, c.t, c.ch.vol);
          else tone(current.gain, c.ch.type, hz(ev.m), c.t, dur, c.ch.vol, c.ch.type === 'tri' ? 0.9 : 0.6);
        }
        c.t += dur;
      }
      if (!c.done) finished = false;
    }
    if (finished && !current.loop) {
      const endAt = Math.max.apply(null, current.chans.map((c) => c.t));
      if (ctx.currentTime >= endAt) {
        const cb = current.onEnd;
        current = null;
        if (cb) cb();
      }
    }
  }

  function stopSong() {
    if (!current) return;
    const g = current.gain;
    try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } catch (e) { /* ignore */ }
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignore */ } }, 400);
    current = null;
  }

  function play(name, onEnd) {
    wanted = name; wantedEnd = onEnd || null;
    if (!ctx) return;
    if (current && current.name === name && current.loop) return;
    stopSong();
    const song = SONGS[name];
    if (!song) return;
    const g = ctx.createGain(); g.gain.value = 1; g.connect(musicBus);
    const start = ctx.currentTime + 0.06;
    current = {
      name, song, gain: g, loop: song.loop !== false, onEnd,
      chans: song.chans.map((ch) => ({ ch, i: 0, t: start, done: false }))
    };
  }

  // ------------------------------------------------------------ SFX
  function blip(type, f1, f2, t, dur, vol) {
    const o = osc(type); const g = ctx.createGain();
    o.frequency.setValueAtTime(f1, t);
    if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function notes(type, list, step, vol, t0) {
    list.forEach((n, i) => blip(type, hz(midi(n)), null, t0 + i * step, step * 1.4, vol));
  }

  function sfx(name) {
    if (!ctx || !sfxOn) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case 'pickup': blip('p25', 880, 1320, t, 0.07, 0.12); blip('p25', 1320, 1760, t + 0.06, 0.07, 0.1); break;
      case 'treat': notes('p25', ['C6', 'E6', 'G6', 'C7'], 0.055, 0.1, t); break;
      case 'clean': notes('p125', ['E6', 'B6'], 0.06, 0.08, t); break;
      case 'wrong': blip('sq', 170, 120, t, 0.12, 0.08); blip('sq', 150, 100, t + 0.13, 0.14, 0.08); break;
      case 'place': blip('tri', 320, 140, t, 0.12, 0.3); break;
      case 'blast': {
        const f = noise(sfxBus, t, 0.45, 0.35, 'lowpass', 3000);
        f.frequency.exponentialRampToValueAtTime(200, t + 0.4);
        blip('sine', 130, 40, t, 0.3, 0.35);
        break;
      }
      case 'germ': blip('sq', 700, 120, t, 0.12, 0.07); break;
      case 'shield': blip('p50', 1200, 600, t, 0.1, 0.07); break;
      case 'contam': blip('p25', 440, 330, t, 0.14, 0.1); blip('p25', 330, 200, t + 0.13, 0.2, 0.1); break;
      case 'wash': noise(sfxBus, t, 0.35, 0.12, 'bandpass', 2600, 1.2); notes('sine', ['E6', 'B6'], 0.08, 0.1, t + 0.3); break;
      case 'power': notes('p25', ['G5', 'B5', 'D6', 'G6'], 0.05, 0.1, t); break;
      case 'alarm': for (let i = 0; i < 3; i++) { blip('p50', 880, 880, t + i * 0.36, 0.17, 0.08); blip('p50', 660, 660, t + i * 0.36 + 0.18, 0.17, 0.08); } break;
      case 'ding': blip('sine', 1318, 1318, t, 0.8, 0.18); blip('sine', 1046, 1046, t + 0.18, 0.9, 0.16); break;
      case 'slip': blip('sine', 300, 1000, t, 0.25, 0.14); break;
      case 'call': blip('sine', 1568, 1568, t, 0.18, 0.09); blip('sine', 2093, 2093, t + 0.1, 0.25, 0.07); break;
      case 'select': blip('p25', 660, 660, t, 0.05, 0.08); break;
      case 'sad': blip('tri', 440, 330, t, 0.25, 0.25); blip('tri', 330, 220, t + 0.22, 0.35, 0.25); break;
      case 'spill': noise(sfxBus, t, 0.2, 0.15, 'bandpass', 900, 2); blip('sine', 500, 200, t, 0.2, 0.08); break;
      case 'bump': blip('tri', 120, 90, t, 0.06, 0.18); break;
      case 'save': notes('p25', ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], 0.06, 0.1, t); break;
    }
  }

  // ------------------------------------------------------------ public API
  WR.Audio = {
    unlock() {
      init();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (ctx && wanted && !current) play(wanted, wantedEnd);
    },
    play,
    stop() { wanted = null; stopSong(); },
    sfx,
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
    setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05); },
    setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.05); },
    current() { return current ? current.name : null; },
    _songs: SONGS
  };
})(window.WR);
