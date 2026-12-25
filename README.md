# Ward Runner: Hospital Shift

**Play:** https://sanh2o.github.io/ward-runner/

![Floor 3, the emergency department](docs/picture.webp)

A retro game about one nurse on six hospital floors. Answer the call bells with the right item, keep your hands clean, clear germs and clutter, then take the lift up and hand over. Every floor brings in something from real wards: hand hygiene, triage by urgency, blood samples that expire, Code Blue, the SBAR handover.

It is a game, not training material or medical advice.

## Controls

| Key | Action |
|---|---|
| Arrow keys or W, A, S, D | Move |
| Walk into something | Pick up, wash your hands, treat a patient, take the lift |
| Space or Z | Drop a disinfectant fogger |
| P or Esc | Pause |
| M, N | Music, sound effects |

Phones and tablets get buttons on the screen. In the relaxed mode nobody loses. The standard mode has three hearts per floor.

## What is in here

- `site/index.html`: the whole game in one file. Pictures, music and sounds are made by the code, so there is nothing to download.
- `source/`: the code. Rebuild with `python3 source/build_single_html.py`.
- `docs/`: the design document and a guide to making your own floors.
- `tests/`: `node tests/validate_data.js` checks the maps and the music. The Python scripts play the game in a browser (they need Playwright).

## Licence

MIT License.
