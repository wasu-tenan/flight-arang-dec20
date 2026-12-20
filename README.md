# Sinta Larasati & the 24 Rings of Teluk Arang

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/wasu-tenan/flight-arang-dec20/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/wasu-tenan/flight-arang-dec20/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**12 airfields · 36 named places · 24 rings · 6 sorties · 9 instruments · 17 boats · 5 lighthouses · 11 windmills**

Sinta Larasati (callsign ARANG-9, Archipelago Mail Pilot Class 2, 4,812 hours)
flies the Kestrel-9 'Arang' — 1 × 210 hp Kencana flat-six, 118 kt cruise,
46 kt stall, 9,800 ft ceiling, 142 litres — over an invented archipelago,
threading gold target rings that hang over named places (Mercusuar Arang
214 ft, Gunung Tiga Saudara 6,214 ft, Jembatan Gantung Rani, Air Terjun
Sembilan 812 ft, Sawah Tangga Dewi 666 ft, Puncak Angin Ribut 5,402 ft …),
then landing on a lit strip. Chase view, aircraft in frame, 9 lit
instruments (airspeed, attitude, altimeter, turn, heading, vertical speed,
throttle, fuel, ring counter), altitude/speed/heading on the HUD, a mail
chart minimap, 64 islands, 17 boats, birds, clouds, and synthesized engine,
wind, ring-chime and touchdown sound. No image or audio files; every pixel
and tone is drawn or synthesized by the code.

## The 6 sorties

1. **Dawn Mail to Batu Layar** — TAR → BLY, 8 rings, wind 4 kt, par 3:10, cargo 38 letters + 2 kg quinine
2. **Senja Ferry Run** — KSJ → KNL, 12 rings, wind 7 kt, par 4:20, cargo 1 midwife + 14 kg rice
3. **The 24 Rings of Teluk Arang** — TAR → SOB, 24 rings, wind 9 kt, par 7:00, cargo the Governor's sealed chart tube
4. **Kapur Ridge Crossing** — GKP → BSG, 14 rings, wind 13 kt, par 5:00, cargo radio valves 6 kg
5. **Monsoon Edge** — PPB → PKB, 16 rings, wind 18 kt, par 5:30, cargo storm warnings for 9 villages
6. **Night Post over Ombak** — SOB → TAR, 18 rings, wind 6 kt, par 6:00, cargo 214 letters home

The 12 airfields run from Pasir Putih Beach Strip (9 ft, 900 m firm sand) to
Gunung Kapur Strip (1,640 ft, 610 m packed earth) and Selat Ombak Aerodrome
(63 ft, 1,280 m asphalt); dawn, morning, golden, noon, storm and dusk
palettes match each sortie's hour.

## Fly

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step.

- **1–6** pick a sortie, **Enter** takes off
- **←→↑↓ / WASD / mouse** bank and pitch
- **Shift / Ctrl** (or R / F, or mouse wheel) throttle
- **V** flaps (0/1/2), **G** gear, **C** camera zoom, **P** pause, **M** mute, **T** title
- Thread the gold ring for 300 + centre bonus + streak bonus; miss and the
  streak resets. After the last ring, land centred on the strip below
  92 kt with a gentle sink rate; stall below 46 kt and she drops.

Score, grade (S/A/B/C/D), best streak, fuel and time against par are
reported on the delivery screen.

## Layout

- `game/` — the playable game: `index.html` plus readable modules
  (`src/config.js` the 36 places / 12 airfields / 6 sorties,
  `src/world.js` deterministic islands/boats/clouds/rings,
  `src/flight.js` the flight model, `src/render.js` chase view + panel,
  `src/input.js`, `src/audio.js`, `src/main.js`)
- `screenshots/` — 4 real renders (`?shot=start|play|ring|land&seed=7`)
- `main.ts` — hands `game/` + `screenshots/` to `/output` with a dossier
- `vendor/makefun-game.ts` — the kit library, unchanged

MIT licensed. Original names, art, sounds and routes throughout.
