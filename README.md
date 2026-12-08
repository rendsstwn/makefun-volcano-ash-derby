# Volcano Ash Derby — Bromo Embers vs Kelud Rhinos

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/rendsstwn/makefun-volcano-ash-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/rendsstwn/makefun-volcano-ash-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 7-a-side soccer game that plays offline in a desktop browser from
static files — no build step, no network requests, no libraries. Two original
teams meet under twin volcanoes at dusk: the red Bromo Embers (you) against
the teal Kelud Rhinos, on a striped pitch with marked boxes, two netted goals,
a scoreboard and a 90-minute clock squeezed into 2:30 of play.

## Play

Serve `game/` with any static server and open `index.html`, for example:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

## Controls

- **WASD / arrow keys** — move the highlighted Ember
- **Shift** — sprint (drains the stamina bar; it refills off the ball)
- **J / Space** — pass to the best-placed teammate; tackle when defending
- **L** — through-ball into space ahead of a runner
- **Hold mouse (or K), release** — charge a shot, aimed at the cursor;
  overcharging lifts it and sprays the aim
- **Q** — switch player · **P** — pause · **R** — restart · **M** — mute
- **1 / 2 / 3** — difficulty: Friendly, League, Final

## What's inside

- Pressing and screening AI, diving goalkeepers, post rebounds, throw-ins,
  corners and goal kicks, goal celebrations with confetti and a crowd that
  reacts, live commentary ticker, full-time stats (shots, passes, tackles,
  possession), and synthesised WebAudio crowd, kicks and whistles.
- `game/src/config.js` — pitch geometry, kits, formations, commentary lines
- `game/src/world.js` — simulation: players, ball physics, team AI, rules
- `game/src/render.js` — stadium, pitch, players, scoreboard, overlays
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — generated match audio
- `game/src/main.js` — loop, menus, deterministic screenshot poses
- `main.ts` — hands `game/` and `screenshots/` in with a dossier

Entered in the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).
MIT licensed.
