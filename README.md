# GOŃ DZIADA!

Mobile-first pixel-art runner for our running club. Phaser 3 + Vite, all art and sound generated in code (no asset files). All in-game text is Polish.

## Run locally
```
npm install
npm run dev        # opens on http://localhost:5173 (also on your LAN – open it on your phone)
```
Dev shortcuts: `/#game` skips menu+intro, `/#intro` jumps to the intro. `/?canvas` forces the Canvas renderer.

## Tune the game
Everything is in `src/config.js`: speeds, interval length/count (4 fast + 4 slow), gap to Dziad, eggs, shoes boost, when the lights go out and the relay line appears.
`npm run sim` prints a quick balance check of how long a run lasts for good/bad players.

## Publish on GitHub Pages
1. Push this folder to a GitHub repo (branch `main`).
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and deploys on every push. The game appears at `https://<user>.github.io/<repo>/`.

Manual alternative: `npm run build`, then upload the `dist/` folder to any static host.

## Files
- `src/scenes/` Boot, Menu, Intro (cutscene), Game (runner + lights-out + ending)
- `src/sim.js` chase maths, `src/config.js` tunables, `src/art.js` pixel art, `src/audio.js` synth sounds
