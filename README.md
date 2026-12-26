# The Journey (beta)

An adventure on a lonely island: sail there, find out what works, and repair what the storm has broken.
An installable web app (PWA) that also works offline. Made with three.js, for phones and computers.

**Play:** https://hamed13t-creator.github.io/The-Journey-Beta/

- One game, no separate modes: a mission waits at the top of the screen, and the island stays open while it waits.
- The player says who they are (5 to 8, 9 to 14, 15 to 18, over 18); words and riddles follow that.
- Everything is saved on the device. No account, no ads, nothing is sent anywhere.

## Develop
```
npm install
npm run dev      # local server
npm test         # rules, without 3D
npm run build    # dist/ and the offline service worker
npm run e2e      # a robot plays the whole game (needs Playwright with Chromium)
```

Code map: `src/island/` the frame (menu, profile, people, sound), `src/terrain/` the island, `src/stage/` what every scene uses,
and one folder for each part of the story: `favour`, `crossing`, `landing`, `house`, `memory`, `firstday`, `repairs`, `secondday`, `thirdday`, `freedays`.
Pictures and models: `public/art/CREDITS.md`.

## Deploy
Every push to `main` runs the tests and publishes to GitHub Pages (`.github/workflows/deploy.yml`).
