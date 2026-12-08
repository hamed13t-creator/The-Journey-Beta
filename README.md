# The Journey (beta)

> **Branch `claude/project-thread-ennf0x`: Living Island, phase 1 (water slice) in progress.**
> `index.html` is now the 3D island (three.js, code-built models ported from MyShop: fixed-angle camera,
> pan and pinch zoom, Auto/Light look, free placement with Turn, Move, Put away and Undo, saved on the device).
> The first beta below moved to `classic.html`. Code: `src/island/` (`world.ts` = rules and terrain, no 3D;
> `kit.ts` + `models.ts` = 3D models; `view.ts` = renderer, camera, picking; `game.ts` = the screen).
> Checks: `npm test` (unit) and `npm run e2e` (Playwright, software WebGL, portrait and landscape, screenshots in `e2e/shots/`).

A small island where children aged 6 to 10 help friendly creatures by solving maths "orders".
Correct deliveries grow the island's buildings. It is an installable, offline-first web app (PWA)
built for cheap Android phones (about 20 KB of code, no downloads during play).

**Play:** https://hamed13t-creator.github.io/The-Journey-Beta/

## What is in the beta
| Place | Skill | The child... |
|---|---|---|
| Sawmill | Place value (PV2) | builds a number like 34 from ten-rods and one-cubes |
| Bridge | Adding with carrying (ADDR) | adds two numbers, bundling ten ones into a ten |
| Garden | Multiplication as arrays (ARR) | plants rows × columns of flowers and types the total |

- **Built-in tutor (the brain):** checks every answer, names the mistake (e.g. forgot to carry),
  runs a no-punishment hint ladder (highlight digits → helper blocks → worked example and an easier
  order), and moves difficulty up or down per skill. Works fully offline.
- **Sessions:** 8 orders (3 from the newest place, 3 others, 2 revision). A new place opens when the
  previous building reaches stage 3. After a building is finished, extra deliveries earn stars.
- **Parents:** consent screen on first launch, daily play-time limit, parent area behind a grown-up
  question (progress per skill, most common mistake, settings, download/share the answer log, delete all data).
- **Privacy:** everything is stored on the device. The answer log has no name, age or device id.
- **Optional AI voice:** see [`worker/README.md`](worker/README.md). Off unless deployed and switched on.

## Develop
```
npm install
npm run dev      # local server
npm test         # 93 tests: generator, checker, hints, tiers, sessions, log format, AI safety
npm run build    # production build in dist/ (+ offline service worker)
```

Code map: `src/core/` is the tutor (pure TypeScript, a port of the Unity greybox's C# core; same seed
gives the same order on both). `src/game/` is the UI. `worker/` is the optional AI proxy.

## Deploy
Every push to `main` runs the tests and publishes to GitHub Pages (`.github/workflows/deploy.yml`).
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Answer log format (one JSON line per delivery)
```json
{"ts":"2026-12-06T20:10:00Z","player":"p-4f2a9c","session":5,"orderNo":2,"templateId":"ADDR","skillId":"math.add.regroup.2digit","tier":2,"seed":48213,"values":{"a":27,"b":15},"answer":32,"correct":false,"errorType":"FORGOT_CARRY","hintsUsed":1,"timeMs":18450,"attemptNo":1}
```
