# Ward Runner: Game Design Document

**Version:** 1.0 (3 Dec 2026) · **Genre:** retro grid-maze action-puzzle · **Platform:** any modern browser (desktop keyboard or touch)

---

## 1. Design pillars

| # | Pillar | What it means in the game |
|---|---|---|
| 1 | **Nostalgia** | 16 px pixel art, 336×208 internal resolution scaled with crisp pixels, NES-style 4-channel chiptune, stage-intro cards, "collect everything then exit" loop |
| 2 | **Easy pace** | Slow germs, long patient timers, no death (only contaminated hands), a yellow glow shows where to go next, Relaxed mode with no fail state |
| 3 | **Simple controls** | Arrows/WASD + one action button (Space). Everything else happens by walking **into** things |
| 4 | **Real-world goals** | Every mechanic maps to real ward practice: hand hygiene, triage, 5 Rights, specimens, Code Blue, clutter and spill safety, SBAR handover |

---

## 2. The fusion: what comes from where

| Source | Borrowed element | How it appears in Ward Runner |
|---|---|---|
| **Bomberman** | Grid maze with pillar blocks | Central corridor "arena" with structural columns between two rows of patient rooms (a double-loaded hospital corridor) |
| Bomberman | Bomb with a + shaped blast | **Disinfectant fogger**: 2 s fuse, + shaped burst; clears germs, clutter and spills; never hurts you or patients |
| Bomberman | Soft blocks hiding power-ups | **Clutter** (linen carts, toy boxes, cardboard, equipment) blocks corridors; 35% hide a power-up (guaranteed by the 3rd) |
| Bomberman | Power-ups | ☕ Coffee (speed), 🧴 extra fogger, ➕ bigger blast, 🧤 gloves (15 s germ shield) |
| Bomberman | Wandering enemies | **Germs** (green) and **superbugs** (purple, need two fogs) |
| **Lode Runner** | Collect all gold, then the exit appears | Finish every care request, then the **elevator** opens (blinking ">>" arrow) |
| Lode Runner | Guards that drift toward you | Germs pick random turns but sometimes steer toward the nurse (chase % rises per floor) |
| Lode Runner | Built-in level editor | Floors are plain text grids in `04_hospital_floors.js` (see `Level_Editing_Guide.md`) |
| Lode Runner | Puzzle-like single-screen levels | Each floor fits one screen; route planning (station → sink → bed) is the puzzle |
| **Hospital** | Floor plan | Patient rooms top and bottom, nurse station core, sinks, supply counters, elevator, wayfinding line on the floor |

---

## 3. Core loop (one floor = one shift)

1. A call bell rings: a patient's speech bubble shows the need and its urgency colour.
2. Walk into the matching counter to pick the item up (you carry one item at a time).
3. Wash at a sink (bonus) and walk into the bed to give it.
4. Use foggers to keep germs, clutter and spills under control.
5. When every request on the floor is resolved, the elevator opens. Walk into it for the **SBAR handover report**, then go up a floor.

---

## 4. Mechanics and their real-world basis

| Mechanic | Rule in the game | Real-world practice it teaches |
|---|---|---|
| **Need bubbles** | Icon = item needed; border colour = acuity (🟢 routine, 🟡 urgent, 🔴 critical) | Triage by urgency, not arrival order (e.g. the 5-level ESI used in many EDs) |
| **Stability bar** | Drains under the bed: 80 s green, 58 s yellow, 38 s red (Standard; Relaxed ×1.8) | Patients deteriorate if care is delayed |
| **Deterioration** | Bar empties → Rapid Response transfer to ICU (or a Code Blue on floors with a crash cart) | Rapid Response Teams / escalation |
| **Bed turnover** | 14 s after a transfer, a new patient is admitted to that bed | Bed management keeps wards moving |
| **Right item** | Wrong item = −20 and a "Right patient, right drug!" warning | Medication "5 Rights": patient, drug, dose, route, time |
| **Hand states** | 🧼 clean → ✋ used (after any patient contact) → 🦠 contaminated (germ touch) | WHO "5 Moments for Hand Hygiene" |
| **Clean-hands bonus** | +50 when you touch a patient with clean hands | Hand hygiene compliance |
| **HAI** | Treating with contaminated hands: −50 (−100 on Oncology), loses a heart, and adds an extra "Antibiotics" task | Healthcare-associated infections and their cost |
| **Blood tests** | Walk into the bed to draw the sample, deliver it to LAB within 40 s (Relaxed 60 s) or it degrades | Specimen labelling at the bedside; turnaround time |
| **Code Blue** | Grab the red crash cart (you walk 15% slower pushing it), reach the bed within 30 s (Relaxed 45 s); +500 | Cardiac-arrest response; know where the crash cart is |
| **Superbug** | Survives one fog | Antimicrobial resistance |
| **Spills** | You slide one extra tile; every ~20 s a spill can breed a germ | Slips/trips are among the most common staff injuries; wet areas harbour germs |
| **Clutter** | Blocks corridors | Clear egress routes (fire safety) and cleanable surfaces |
| **Nurse station** | Walk into it for a board of open requests, sorted by urgency | Charge-nurse board / situational awareness |
| **Night shift** | Lights down; call lights glow by urgency | Fewer staff at night, fatigue, answering call lights |
| **Handover** | End-of-floor report written as SBAR | SBAR: Situation, Background, Assessment, Recommendation |

---

## 5. The six floors

| # | Floor | Needs | Requests | Max at once | New idea | Music |
|---|---|---|---|---|---|---|
| 1 | General Ward | 💊 💧 | 6 | 2 | Basics + coach tips | Ward (F major, 100 bpm) |
| 2 | Pediatrics | 💊 💧 🩹 | 8 | 2 | Toy clutter, spills | Ward |
| 3 | Emergency Dept | 💊 💧 🩹 🫁 | 10 | 3 | Triage (25% red), waiting room, curtained bays | Bustle (E minor, 124 bpm) |
| 4 | Oncology & Lab | 💊 💧 🩹 🧪 | 10 | 3 | Specimens, low immunity (infections cost double) | Bustle |
| 5 | Intensive Care | 💊 💧 🫁 🧪 | 8 + 2 Code Blue | 3 | Crash carts, superbug, deterioration → Code Blue | Night (A minor, 84 bpm) |
| 6 | Night Shift | all five | 11 + 1 Code Blue | 3 | Darkness, glowing call lights, everything combined | Night |

---

## 6. Modes, scoring and stars

| Setting | Relaxed (default) | Standard |
|---|---|---|
| Patient timers | ×1.8 longer | Normal |
| Germ speed | ×0.85 | Normal |
| Time between requests | ×1.15 | Normal |
| Code Blue / sample timers | ×1.5 | Normal |
| Care-quality hearts | Not used (no fail state) | 3 per floor; lose one per transfer or infection; 0 = replay the floor |

| Action | Points |
|---|---|
| Treat: routine / urgent / critical | 100 / 150 / 250, plus up to +100 for speed (remaining stability) |
| Clean-hands contact | +50 |
| Germ / superbug cleared | +25 / +60 |
| Clutter / spill cleared | +10 / +15 |
| Power-up | +50 |
| Code Blue save | +500 |
| Wrong item | −20 |
| Infection (HAI) | −50 (−100 on Oncology) |
| Floor clear | +300 (+100 per heart left in Standard) |

**Stars per floor:** ★ finish · ★ hand hygiene ≥ 80% · ★ no transfers and no infections.
**Final ranks:** Nursing Student → Staff Nurse (6,000) → Charge Nurse (11,000) → Nurse Manager (16,000) → Chief Nursing Officer (21,000).

---

## 7. Audio

| Cue | Use | Character |
|---|---|---|
| `title` | Title, game complete | C-major fanfare, 120 bpm |
| `ward` | Floors 1, 2 | Easy-going stroll, F major, 100 bpm, soft drums |
| `bustle` | Floors 3, 4 | Upbeat E minor, 124 bpm |
| `night` | Floors 5, 6 | Mellow triangle-lead lullaby, A minor, 84 bpm |
| `code` | Any active Code Blue | Urgent D minor, 150 bpm |
| `start` / `clear` / `fail` | Jingles | Stage start, handover, shift review |

All music is original and generated live with the Web Audio API: pulse 25% lead, pulse 12.5% arpeggio, triangle bass, noise drums. About 20 sound effects (call bell, pickup, wash, blast, alarm, elevator ding…).

---

## 8. Ease-of-play helpers

- **Yellow glow** around the counter you need next, or the bed that wants what you are holding.
- **Blast preview:** a faint cyan + shows where a fogger will burst.
- **Coach box:** one-time contextual tips (first request, first germ, first spill, first Code Blue…).
- **Tap buffer:** a quick key tap always moves exactly one tile; holding keeps walking.
- **Bump-once:** walking into a counter triggers it once per press (no message spam).
- **Auto-pause** when the tab is hidden; progress and settings saved in the browser.

---

## 9. Ideas for v2

| Idea | Notes |
|---|---|
| In-game level editor | Lode Runner-style: paint tiles, test, export the text grid |
| Two-player co-op | Second nurse on IJKL, shared floor |
| Patient mobility | Escort a patient to X-ray; fall-risk patients who wander |
| Medication timing | Scheduled meds due at a set clock time (the "right time" Right) |
| Isolation rooms | Gown up at the door before entering |
| Endless "Locum" mode | Random floor from the six layouts, rising difficulty |
