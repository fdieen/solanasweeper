# SolanaSweeper Shorts pipeline

Code-rendered YouTube Shorts (1080x1920, 9:16, English, no voice-over: on-screen text + code-made music and SFX) in the SolanaSweeper style: dark background, green #14F195 / purple #9945FF, mascot SOL-E (a small robot), Space Grotesk + JetBrains Mono. Built on cinecode Quick mode (https://github.com/sarpstar/cinecode, cloned automatically).

## Files
- `brand.js`: shared brand kit. Helpers (all coordinates in world units, y from -0.89 to +0.89, x from -0.5 to +0.5):
  `rr`, `mono(g,str,x,y,size,color)`, `sans(...)`, `headline(g,t,t0,lines,y,size)` (words in `*stars*` turn green, lines rise in staggered),
  `nebula(g,S,t)` background, `solE(g,S,x,y,s,t,o)` mascot, `tokenCard`, `solCoin`, `walletIcon`, `pill`, `endCard(g,S,t,t0,promise)` (logo + solanasweeper.com + one-line promise).
- `specs/example-rent.js`, `example-check.js`, `example-dust.js`: the three published Shorts. Each spec has
  `// META TITLE / DURATION / BPM` lines, `CUES` (scene start times), `SCENES` (each with a `draw(g,k,t,S)` function, k = 0..1 progress in the scene),
  `SFX`, `ARRANGEMENT` (music sections), and its own scene draw functions.
- `build.py <spec> <film-dir> <kit>`: composes film.html from cinecode's Quick template + brand + spec.
- `make_short.sh <spec.js> <new-work-dir> [stills|final]`: whole run. `stills` = 5 JPGs in `<dir>/review/stills-N/` (seconds); `final` = `<dir>/short.mp4` (master) and `<dir>/upload.mp4` (< 3.8 MB, for uploading through the browser). A final takes about 2 minutes. Always use a new, empty work dir per Short.

## Making a new Short
1. Copy the example closest to the idea to `specs/<slug>.js`. Change META TITLE, the headline texts, numbers, list items and scene timings; reuse the brand helpers and existing draw functions. Keep 20-30 s, a hook in the first 2 s, 4-6 scenes, end on `endCard`.
2. `./make_short.sh specs/<slug>.js /tmp/shorts/<slug> stills`, then LOOK at every still (Read the JPGs): text inside the frame, no overlaps, readable, nothing cut off. Fix and repeat.
3. `./make_short.sh specs/<slug>.js /tmp/shorts/<slug> final`. Check 3 frames of short.mp4 with ffmpeg (-ss before -i).
4. The cinecode warnings "NOT DELIVERED (music never chosen…)" and the Space Grotesk taste note are expected for this house style; ignore them.

## Facts allowed on screen (do not invent others)
- Each empty token account locks rent: up to 0.00204 SOL for accounts opened before September 2026, about 0.00075 SOL for new ones since 9 December 2026.
- You can check a wallet on solanasweeper.com without connecting it.
- Fun Mode closes empty accounts (10% fee on the rent reclaimed). Pro Mode also sells dust through Jupiter instead of burning it (2.55% fee on the sale). Stablecoins are never burned.
- Non-custodial, no own smart contract, open source.
No user counts, earnings promises, prices or "guaranteed" claims. Link as plain text: solanasweeper.com
