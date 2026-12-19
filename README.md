# THERMAL THIEF: no engine — steal lift from rival gliders over Vardane Vale, 12 sorties, 24 rivals, 18 refits, 20 feats

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kimikuman12/thermal-thief-v1b/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kimikuman12/thermal-thief-v1b/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A glider with **no engine**. Every metre of altitude is stolen: climb only inside
rising air — 36 named thermals, ridge lift, stork kettles — or tailgate one of the
24 rival gliders and rob the lift out of their wake. Altitude is currency: spend it
to reach the next ring, dive for speed, or sink to a forced landing in the patchwork
fields of **Vardane Vale**. Optimal play inverts the flight genre — rivals are not
obstacles, they are moving fuel stations.

![Core loop: banking in the Stork Stair thermal, stealing Mara Voss's wake](screenshots/1-core.png)

## How to play

- **← → / A D** bank, **↑ ↓ / W S** pitch (trade altitude ↔ speed), **SPACE** dive brake, mouse steers too.
- **1** season map, **2** hangar, **3** feat wall, **ESC** menu, **ENTER** fly.
- Circle inside a labelled thermal to climb; the vario sings faster the stronger the lift.
- Sit behind and below a rival to steal their wake (**WAKE +2.1 STEALING** readout) —
  often the fastest climb on the course, and the only one when thermals decay.
- Thread the orange rings in order. The HUD shows glide ratio needed vs. what your
  wing has: push for the far ring on sinking air, or divert to near lift and lose time.
- Land at the named strip with height to spare for an **S** grade; land short and it
  is a forced landing in a field.

## What's in the game

- **12 sorties** across Vardane Vale (First Theft → Thief's Crown), each with named
  legs, wind, thermal strength, ring sequence, rival count and par height. Unlock in order.
- **24 rival gliders** — named pilots with distinct wing colours, thermal-centring
  skill and pace; they circle lift, race the ring line, and can be beaten (or robbed).
- **36 named thermals** — columns, dust devils, ridge lift and bird kettles that drift
  with the wind, decay, and re-form; stork flocks mark the kettles.
- **18 wing refits** in the hangar (Wake Scoop, Thief's Wing, Carbon Skin…), each with
  a real numeric effect on sink, glide, turn, wake-steal or lift sense, bought with feat points.
- **20 feats** (Wake Robber, Grand Larceny, Threadbare, Crown Thief…) checked against
  your flight stats; season log, grades and refits persist in `localStorage`.
- Energy flight model (altitude ↔ speed, sink polar, bank penalty), lit instrument
  strip (altimeter, vario, speed, heading, height bank), glide-ratio-to-ring HUD,
  landing grading, WebAudio vario bleeps and ring chimes. No network, no libraries.

## Run it

Open `game/index.html` in a desktop browser (or serve the folder:
`python3 -m http.server` then visit `game/`). To build the make.fun dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes out/dossier.json
```

Screenshots are rendered by `tools/render_screenshots.py` (same staged scenes and HUD
as the game) and capped at 4 × 256 KiB. MIT licensed — see `LICENSE`.
