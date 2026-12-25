/* =========================================================================
   WARD RUNNER · 04 · Hospital floors (levels) — Lode Runner-style text maps
   Edit these grids to design your own floors. Legend (see docs/Level_Editing_Guide.md):
     #  wall            .  corridor         _  room floor      d  doorway
     c  clutter (fog it, may hide a power-up)                  ~  spill (slippery, breeds germs)
     B  patient in bed  b  empty bed        |  curtain         C  waiting chairs   *  plant
     P  pharmacy (RX)   I  IV fluids        W  wound dressing  O  oxygen
     L  laboratory      X  crash cart       H  hand-wash sink  N  nurse station
     E  elevator (exit) @  nurse start      g  germ            u  superbug
   Every map is 21 columns x 13 rows.
   ========================================================================= */
'use strict';
(function (WR) {
  const THEMES = {
    ward:  { room: '#f3ead3', roomLine: '#e3d7b9', corr1: '#d9ede7', corr2: '#cde5de', stripe: '#3aa894', wallTop: '#c4cfdc', wallFront: '#8193aa', blanket: '#3b82f6', blanketLight: '#9bd3ff', curtain: '#93c5fd', curtainDark: '#60a5fa', clutter: 'linen', bg: '#0e1a2b' },
    peds:  { room: '#fde8ef', roomLine: '#f4cddb', corr1: '#e4f1fb', corr2: '#d7e9f7', stripe: '#f59e0b', wallTop: '#cfd0ea', wallFront: '#9097c4', blanket: '#ec4899', blanketLight: '#fbcfe8', curtain: '#fbcfe8', curtainDark: '#f9a8d4', clutter: 'toys', bg: '#1b1530' },
    er:    { room: '#fbe7e3', roomLine: '#f0cfc8', corr1: '#e8ebf0', corr2: '#dde1e8', stripe: '#ef4444', wallTop: '#cdd2da', wallFront: '#8d95a3', blanket: '#64748b', blanketLight: '#cbd5e1', curtain: '#f9a8d4', curtainDark: '#ec4899', clutter: 'boxes', bg: '#1f1214' },
    lab:   { room: '#efe7fb', roomLine: '#ddd0f3', corr1: '#e2efe9', corr2: '#d6e8e0', stripe: '#a855f7', wallTop: '#cdd0e2', wallFront: '#9097b5', blanket: '#7c3aed', blanketLight: '#ddd6fe', curtain: '#c4b5fd', curtainDark: '#a78bfa', clutter: 'boxes', bg: '#160f24' },
    icu:   { room: '#e3f1fb', roomLine: '#c9e2f3', corr1: '#e1e8ef', corr2: '#d5dee8', stripe: '#0ea5e9', wallTop: '#c4d3e0', wallFront: '#7f97ad', blanket: '#0ea5e9', blanketLight: '#bae6fd', curtain: '#7dd3fc', curtainDark: '#38bdf8', clutter: 'equipment', bg: '#0b1824' },
    night: { room: '#e7e1cf', roomLine: '#d4ccb4', corr1: '#d3dbe4', corr2: '#c8d1dc', stripe: '#6366f1', wallTop: '#b9c3d0', wallFront: '#7a889b', blanket: '#4f46e5', blanketLight: '#c7d2fe', curtain: '#a5b4fc', curtainDark: '#818cf8', clutter: 'linen', bg: '#070b18', night: true }
  };

  const ADULTS = ['Mr. Rao', 'Ms. Chen', 'Mrs. Patel', 'Mr. Okafor', 'Ms. Garcia', 'Mr. Singh', 'Mrs. Novak', 'Mr. Haddad',
    'Ms. Kim', 'Mr. Murphy', 'Mrs. Joshi', 'Mr. Dubois', 'Ms. Ito', 'Mr. Mensah', 'Mrs. Kulkarni', 'Mr. Lindqvist'];
  const KIDS = ['Aarav, 6', 'Mia, 8', 'Leo, 5', 'Zara, 9', 'Kabir, 7', 'Emma, 4', 'Noah, 10', 'Ananya, 6'];

  WR.FLOORS = [
    {
      id: 1, name: 'General Ward', dept: 'Medical-Surgical', theme: 'ward', music: 'ward', names: ADULTS,
      needs: ['meds', 'iv'], quota: 6, maxActive: 2, interval: 9, firstDelay: 2.5,
      acuity: { green: 0.65, yellow: 0.35, red: 0 },
      germSpeed: 1.5, chase: 0.15, maxGerms: 2, germSpawn: 26, spillEvery: 0, codeEvents: [],
      newThings: ['💊 Medication', '💧 IV fluids', '🚰 Hand hygiene', '🧴 Disinfectant fogger'],
      tipTitle: 'Clean hands, right meds',
      tips: [
        'Hand hygiene is one of the most effective ways to prevent healthcare-associated infections (HAIs).',
        'WHO "5 Moments": before touching a patient, before a clean/aseptic task, after body-fluid exposure risk, after touching a patient, after touching their surroundings.',
        'Medication safety follows the "5 Rights": right patient, right drug, right dose, right route, right time.'
      ],
      map: [
        '#####################',
        '#B_b#P_I#B_b#*_*#b_B#',
        '#___#___#___#___#___#',
        '##d###d###d###d###d##',
        '#@........c.........#',
        '#.#.H.#.#.N.#.#.#.#.#',
        '#...c.......~.......E',
        '#.#.#.#.#.#.#.#.H.#.#',
        '#......g......c.....#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B_b#C_C#b_B#*_*#B_b#',
        '#####################'
      ]
    },
    {
      id: 2, name: 'Pediatrics', dept: "Children's Ward", theme: 'peds', music: 'ward', names: KIDS,
      needs: ['meds', 'iv', 'dressing'], quota: 8, maxActive: 2, interval: 8, firstDelay: 2.5,
      acuity: { green: 0.5, yellow: 0.45, red: 0.05 },
      germSpeed: 1.5, chase: 0.2, maxGerms: 3, germSpawn: 22, spillEvery: 38, codeEvents: [],
      newThings: ['🩹 Wound dressing', '🧸 Toy clutter in corridors', '💦 Spills (slippery, breed germs)'],
      tipTitle: 'Clear corridors, quick responses',
      tips: [
        'Clutter in corridors is a trip hazard and can block evacuation routes. Keep hallways clear.',
        'Children can compensate well and then worsen quickly, so answer their calls promptly.',
        'Slips, trips and falls are among the most common injuries to hospital staff. Report and clean spills fast.'
      ],
      map: [
        '#####################',
        '#B_B#P_W#B_b#I_*#B_b#',
        '#___#___#___#___#___#',
        '##d###d###d###d###d##',
        '#@..c.....c...c....g#',
        '#.#.H.#c#.N.#.#.#c#.#',
        '#.c.....~.....c.....E',
        '#.#.#.#.#c#.#.#.H.#.#',
        '#..c..g......c....~.#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B_b#C_*#B_b#C_C#b_B#',
        '#####################'
      ]
    },
    {
      id: 3, name: 'Emergency Dept', dept: 'Emergency & Triage', theme: 'er', music: 'bustle', names: ADULTS,
      needs: ['meds', 'iv', 'dressing', 'oxygen'], quota: 10, maxActive: 3, interval: 6.5, firstDelay: 2,
      acuity: { green: 0.35, yellow: 0.4, red: 0.25 },
      germSpeed: 1.6, chase: 0.25, maxGerms: 3, germSpawn: 22, spillEvery: 32, codeEvents: [],
      newThings: ['🫁 Oxygen', '🔴 Triage: red bubbles drain fastest', '🪑 Waiting room'],
      tipTitle: 'Triage: sickest first',
      tips: [
        'Emergency departments treat by urgency, not arrival order. Many use the 5-level Emergency Severity Index (ESI).',
        'Red = critical, yellow = urgent, green = routine. Check the colour of each bubble before you choose.',
        'Oxygen is a prescribed treatment too: it is given to reach a target oxygen level, not "just in case".'
      ],
      map: [
        '#####################',
        '#B|b|B|B#P_O#B|B|b|B#',
        '#_______#___#_______#',
        '##d###d###d###d###d##',
        '#@.....c.......c...g#',
        '#.#.H.#.#.N.#.#.#.H.#',
        '#..c.....~.....c....E',
        '#.C.C.C.#.#.#.#.I.#.#',
        '#.......g...~.......#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B_W#C*C#B_b#*_*#B_b#',
        '#####################'
      ]
    },
    {
      id: 4, name: 'Oncology & Lab', dept: 'Cancer Care', theme: 'lab', music: 'bustle', names: ADULTS,
      needs: ['meds', 'iv', 'lab', 'lab', 'dressing'], quota: 10, maxActive: 3, interval: 7, firstDelay: 2,
      acuity: { green: 0.4, yellow: 0.45, red: 0.15 }, immuno: true,
      germSpeed: 1.6, chase: 0.3, maxGerms: 3, germSpawn: 20, spillEvery: 34, codeEvents: [],
      newThings: ['🧪 Blood tests: draw at the bed, deliver to LAB', '⏱ Samples expire if you dawdle', '🛡 Low immunity: infections cost double'],
      tipTitle: 'Protect the vulnerable, mind the clock',
      tips: [
        'Chemotherapy can lower white blood cells (neutropenia), so infections hit these patients harder.',
        'Specimens are time-sensitive: label at the bedside and get them to the lab promptly, or they may need a redraw.',
        'A sample in your hands means you should finish that job before picking up anything else.'
      ],
      map: [
        '#####################',
        '#B_B#L_L#B_b#P_I#B_b#',
        '#___#___#___#___#___#',
        '##d###d###d###d###d##',
        '#@...c.....c.....c..#',
        '#.#.H.#.#.N.#c#.#.H.#',
        '#.c....~......c..g..E',
        '#.#.#.#c#.#.H.#.#.#.#',
        '#...g.....c.....~...#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B_b#W_*#B_B#C_*#b_B#',
        '#####################'
      ]
    },
    {
      id: 5, name: 'Intensive Care', dept: 'ICU', theme: 'icu', music: 'night', names: ADULTS,
      needs: ['meds', 'iv', 'oxygen', 'lab'], quota: 8, maxActive: 3, interval: 7.5, firstDelay: 2,
      acuity: { green: 0.2, yellow: 0.5, red: 0.3 },
      germSpeed: 1.6, chase: 0.35, maxGerms: 3, germSpawn: 22, spillEvery: 0, codeEvents: [35, 95],
      newThings: ['⚡ Code Blue: push the red crash cart to the bed', '🟣 Superbug: needs two fogs', '💔 Unanswered patients crash'],
      tipTitle: 'Code Blue: every second counts',
      tips: [
        'A Code Blue is a patient in cardiac or respiratory arrest. Fast CPR and early defibrillation give the best chance of survival.',
        'Know where the crash cart is before you need it. Teams check it every shift.',
        'Antimicrobial resistance makes "superbugs" harder to clear. Here it takes two fogs.'
      ],
      map: [
        '#####################',
        '#B__#P_O#B__#I_W#__B#',
        '#___#___#___#___#___#',
        '##d###d###d###d###d##',
        '#@.....c......c.....#',
        '#.#.H.#.X.N.#.#.X.#.#',
        '#..c...~.......c..u.E',
        '#.#.#.H.#.#c#.#.#.H.#',
        '#....g......c.......#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B__#O_L#__B#C_*#B__#',
        '#####################'
      ]
    },
    {
      id: 6, name: 'Night Shift', dept: 'Whole Hospital · 3 a.m.', theme: 'night', music: 'night', names: ADULTS,
      needs: ['meds', 'iv', 'dressing', 'oxygen', 'lab'], quota: 11, maxActive: 3, interval: 6.5, firstDelay: 2,
      acuity: { green: 0.35, yellow: 0.45, red: 0.2 },
      germSpeed: 1.65, chase: 0.35, maxGerms: 4, germSpawn: 20, spillEvery: 28, codeEvents: [60],
      newThings: ['🌙 Lights down: follow the glowing call lights', '🧩 Everything you have learned, all at once'],
      tipTitle: 'Night shift: pace yourself',
      tips: [
        'Nights have fewer staff for the same patients. Fatigue raises the risk of errors, so work steadily rather than rushing.',
        'Call lights glow in the dark. Answer the reddest first.',
        'End every shift with a clear handover. SBAR = Situation, Background, Assessment, Recommendation.'
      ],
      map: [
        '#####################',
        '#B_b#P_I#B_B#L_W#B_b#',
        '#___#___#___#___#___#',
        '##d###d###d###d###d##',
        '#@..c....g...c....u.#',
        '#.#.H.#c#.N.#.#.X.#.#',
        '#.c....~...c....~...E',
        '#.#.X.#.#.#c#.H.#.#.#',
        '#...c..g.......c..g.#',
        '##d###d###d###d###d##',
        '#___#___#___#___#___#',
        '#B_B#O_*#b_B#C_C#B_b#',
        '#####################'
      ]
    }
  ];
  WR.THEMES = THEMES;
})(window.WR);
