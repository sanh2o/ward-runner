# Ward Runner: Level Editing Guide

Floors are plain text, like Lode Runner's built-in editor. Edit them in **`source/js/04_hospital_floors.js`**, then rebuild.

---

## 1. Workflow

| Step | Action |
|---|---|
| 1 | Open `source/js/04_hospital_floors.js` and find the floor in `WR.FLOORS` |
| 2 | Edit its `map` (13 rows × 21 characters) and/or its settings |
| 3 | Quick test: open `source/dev_index.html` in a browser (loads the source files directly) |
| 4 | Rebuild the single file: `cd source && python3 build_single_html.py` → updates `site/index.html` |
| 5 | Optional check: `node tests/validate_data.js` (row lengths, reachability, stations for every need) |

---

## 2. Tile legend

| Char | Tile | Blocks movement? | Notes |
|---|---|---|---|
| `#` | Wall | Yes | Rows 0, 3, 9, 12 and the outer columns form the building shell |
| `.` | Corridor floor | No | Row 6 shows the coloured wayfinding line |
| `_` | Room floor | No | Use inside rooms (rows 1–2 and 10–11) |
| `d` | Doorway | No | Put in rows 3 and 9 to connect rooms to the corridor |
| `c` | Clutter | Yes (until fogged) | May drop a power-up |
| `~` | Spill | No | Slippery; breeds germs every `germSpawn` seconds |
| `B` | Patient in bed | Yes | Reach it from an open neighbour tile |
| `b` | Empty bed | Yes | Decoration |
| `\|` | Curtain | Yes | ED-style bay divider |
| `C` | Waiting chairs | Yes | |
| `*` | Plant | Yes | |
| `P` | Pharmacy (RX) | Yes | Gives 💊 Medication |
| `I` | IV counter | Yes | Gives 💧 IV fluids |
| `W` | Wound-care counter | Yes | Gives 🩹 Wound dressing |
| `O` | Oxygen counter | Yes | Gives 🫁 Oxygen |
| `L` | Laboratory | Yes | Takes 🧪 blood samples |
| `X` | Crash cart | Yes | Gives ⚡ crash cart. Its presence turns deteriorations into Code Blues |
| `H` | Sink | Yes | Cleans hands |
| `N` | Nurse station | Yes | Shows the board of open requests |
| `E` | Elevator (exit) | Yes | Opens when the floor is done; keep it in an outer wall |
| `@` | Nurse start | No | Exactly one per map |
| `g` | Germ | No | Starting position |
| `u` | Superbug | No | Starting position; needs two fogs |

**Rules:** every row must be exactly 21 characters; 13 rows in total; every bed, counter, sink and the elevator needs at least one walkable neighbour that you can reach from `@` (clutter counts as reachable, because it can be fogged). Rows 1–2 and 10–11 are drawn as room floor; all other open rows are drawn as corridor.

---

## 3. Floor settings

| Field | Example | Meaning |
|---|---|---|
| `name`, `dept` | `'Emergency Dept'`, `'Emergency & Triage'` | Titles on the intro card and HUD |
| `theme` | `'er'` | Colours: `ward`, `peds`, `er`, `lab`, `icu`, `night` (night = lights down) |
| `music` | `'bustle'` | `ward`, `bustle`, `night` (also `title`, `code`) |
| `names` | `ADULTS` / `KIDS` | Patient name list |
| `needs` | `['meds','iv','lab']` | Request types; repeat one to make it more common |
| `quota` | `10` | Number of regular care requests on the floor |
| `maxActive` | `3` | Most open requests at once |
| `interval` | `6.5` | Seconds between new requests (±20%) |
| `firstDelay` | `2` | Seconds before the first call bell |
| `acuity` | `{ green: .35, yellow: .4, red: .25 }` | Urgency mix (should add to 1) |
| `immuno` | `true` | Infections cost double (Oncology) |
| `germSpeed`, `chase` | `1.6`, `0.25` | Germ tiles per second; chance a germ steers toward you |
| `maxGerms`, `germSpawn` | `3`, `22` | Germ cap; seconds for a spill to breed a germ |
| `spillEvery` | `32` | Seconds between new random spills (0 = none) |
| `codeEvents` | `[35, 95]` | Scheduled Code Blue times in seconds (needs an `X` on the map) |
| `newThings`, `tipTitle`, `tips` | text | Intro card: what's new and the real-world note |

---

## 4. Example: a small extra floor

```js
{
  id: 7, name: 'Day Surgery', dept: 'Pre-op & Recovery', theme: 'ward', music: 'ward', names: ADULTS,
  needs: ['iv', 'dressing', 'oxygen'], quota: 8, maxActive: 2, interval: 8, firstDelay: 2,
  acuity: { green: 0.5, yellow: 0.4, red: 0.1 },
  germSpeed: 1.5, chase: 0.2, maxGerms: 2, germSpawn: 25, spillEvery: 0, codeEvents: [],
  newThings: ['Recovery bay'], tipTitle: 'Safe recovery',
  tips: ['Patients waking from anaesthesia are checked often for breathing and pain.'],
  map: [
    '#####################',
    '#B_B#I_W#B_B#O_*#B_b#',
    '#___#___#___#___#___#',
    '##d###d###d###d###d##',
    '#@........c.........#',
    '#.#.H.#.#.N.#.#.#.#.#',
    '#...c...............E',
    '#.#.#.#.#.#.#.#.H.#.#',
    '#......g......c.....#',
    '##d###d###d###d###d##',
    '#___#___#___#___#___#',
    '#B_b#C_C#b_B#*_*#B_b#',
    '#####################'
  ]
}
```

Add it to the end of `WR.FLOORS`; the title screen, unlocks and stars pick it up automatically.
