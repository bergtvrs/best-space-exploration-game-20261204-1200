# Nusantara Deep Field — Survey Ship Merdeka-1

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bergtvrs/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bergtvrs/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**12 planets, 48 sites, 6 resources, 9 anomalies, 1 logbook** — a top-down 2D space
exploration game for the [best-space-exploration-game-20261204-1200 bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175, 50 places).

Fly survey ship **Merdeka-1** through the Merdeka star system: 12 planets on slow
elliptical orbits around one star, 48 sites (stations, ruins, asteroid fields,
moons). Newtonian flight — thrust, drift, and inertia you can feel, with the
star's gravity bending your course.

## The loop

Fly to a planet or site → hold **SPACE** to SCAN (progress ring) → the site is
revealed (resources + anomaly + logbook entry) → collect 6 resources
(**ORE, H2O, He-3, BIO, CRYO, RELIC**, big numbers in the HUD) → fuel runs low →
dock at home station **Stasiun Merdeka** ([E]) to refuel and sell your cargo.

**Win:** chart 12/12 planets + collect 1,200 resource units → MISSION COMPLETE
screen with final score and mission time.

## Decisions, not chores

- **Fuel & time are the decision:** every burn costs fuel; outer planets are
  richer but farther. The map rewards going further.
- **9 anomalies change your next move:** an alien signal opens a fuel-saving
  shortcut, an ancient artifact grants free fuel, an ion storm closes a sector,
  a gravity lens slingshots you to the next planet…
- **Hazards:** the asteroid belt (collision = hull −8), solar flares (warning +
  window), and the star's gravity well.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | thrust |
| A / D or ← / → | rotate |
| S / ↓ | brake |
| SPACE (hold) | SCAN |
| E | dock / collect at Stasiun Merdeka |
| M | big system map |
| P | pause |
| R | restart |
| Enter / click | start |

Title screen + mission briefing, MISSION COMPLETE screen, instant restart.
Simple WebAudio beeps (oscillator, no assets) for thrust, scan ticks, discovery
chimes, docking, flare warnings, and the completion fanfare.

## Tech

Vanilla canvas, no libraries, fully offline, no network calls, no copyrighted
assets. Deterministic seed=1; `?shot=<scene>&seed=1` stages the four
screenshot scenes (autopilot plays the real rules forward from a fresh world).

```
game/index.html        entry point
game/src/config.js     tuning + planets + resources + anomalies
game/src/random.js     mulberry32 seeded RNG
game/src/input.js      keyboard + mouse
game/src/world.js      star system, physics, scan, dock, anomalies, hazards, log
game/src/render.js     space, ship, big-number HUD, screens
game/src/shots.js      deterministic screenshot scenes + autopilot
game/src/main.js       boot, loop, state machine, sound, __shotReady
```

Serve locally with `node serve.ts`, then open http://localhost:8080.
