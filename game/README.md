# Tidepool Pals

Cute match-three game. 100 levels in five worlds, each with its own animal guide.

    npm install
    npm run dev      # play locally
    npm test         # rules and all 100 levels
    npm run tune     # simulated players set the move limits and star targets
    npm run build    # finished site in dist/
    npm run single   # the same game as one HTML file
    npm run apk      # Android test build (needs Java 21 and the Android SDK)

- `src/engine.ts` game rules, no graphics. Returns a list of steps for each move.
- `src/levels.ts` (1 to 20) and `src/levels-more.ts` (21 to 100) the levels. After changing one, run `npm run tune`, then `npm test`.
- `src/board.ts` draws the board and animates the steps.
- `src/main.ts` screens, map, input. `src/audio.ts` sound and music. `src/save.ts` progress.
- `tools/play.mjs` plays the game in a real browser (build first with `npx vite build --mode test --outDir dist-test`; needs Playwright).
