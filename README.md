<div align="center">

<img src="media/social.png" alt="Tidepool Pals: a cute match-three puzzle game" width="820">

# Tidepool Pals

A cute match-three puzzle game with 100 levels in five underwater worlds.

**[Visit the website](https://aadvark.github.io/Tidepool_Pals/)** &nbsp;·&nbsp; **[Play in your browser](https://aadvark.github.io/Tidepool_Pals/play/)** &nbsp;·&nbsp; **[Download for Android](https://github.com/aadvark/Tidepool_Pals/raw/main/download/tidepool-pals.apk)**

</div>

## The game

Swap neighbouring pals to line up three or more. Bigger matches make power pals, and every star you win brings colour back to the reef. It's free, with no ads and no sign-up. Progress is saved on your device, and the game works offline.

| Match | Makes | What it does |
|---|---|---|
| Four in a line | Wave | Clears a row or column |
| Five in an L or T | Splash | Clears everything around it |
| Five in a row | Rainbow pearl | Clears every pal of one colour |

## Five worlds, five guides

| Levels | World | Guide | New challenge |
|---|---|---|---|
| 1 to 20 | Sunny Shallows | Pip the otter | Buried sand |
| 21 to 40 | Kelp Garden | Saffy the seahorse | Kelp that holds pals still |
| 41 to 60 | Pearl Grotto | Inky the octopus | Clams that take two matches to open |
| 61 to 80 | Moonlight Lagoon | Luna the axolotl | Bubbles that spread |
| 81 to 100 | The Deep Glow | Glim the anglerfish | Currents that move whole rows |

<p align="center">
<img src="media/world-1.png" width="19%" alt="Sunny Shallows level"> <img src="media/world-2.png" width="19%" alt="Kelp Garden level"> <img src="media/world-3.png" width="19%" alt="Pearl Grotto level"> <img src="media/world-4.png" width="19%" alt="Moonlight Lagoon level"> <img src="media/world-5.png" width="19%" alt="The Deep Glow level">
</p>

## Install on Android

1. [Download the APK](https://github.com/aadvark/Tidepool_Pals/raw/main/download/tidepool-pals.apk) (3 MB, Android 7 or newer).
2. Open the file. If Android asks, allow installs from your browser.
3. Tap **Install**.

This is an early test version. It isn't on Google Play yet, so Android may show a warning first.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
cd game
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Runs the game locally |
| `npm run site:dev` | Runs the landing page locally |
| `npm test` | Checks the rules and all 100 levels |
| `npm run build` | Builds the game into `game/dist/` |
| `npm run site` | Rebuilds the website: landing page and game |
| `npm run tune` | Sets move limits and star targets with simulated players |
| `npm run single` | Packs the game into one HTML file |
| `npm run apk` | Builds the Android app (needs Java 21 and the Android SDK) |

## Update the website

GitHub Pages serves the top folder of the `main` branch. Run `npm run site`, then commit and push. To replace the Android download too, run `npm run apk` first, then `npm run site -- --apk`.

`index.html`, `site/` and `play/` are built files. Make changes in `game/` instead.

## Project layout

```text
index.html, site/     landing page (built)
play/                 the game (built)
download/             Android app
media/                screenshots
mockup/               original plan and mockup
game/
  src/engine.ts       rules, with no graphics
  src/levels*.ts      the 100 levels
  src/board.ts        draws and animates the board
  src/main.ts         screens, map and input
  src/audio.ts        sound and music
  landing/            landing page source
  tools/              tuning, icons, website and browser play-through
  test/               rules and level tests
  android/            Android project
```

After changing a level, run `npm run tune` and then `npm test`.

## Signing Android builds

Put your test key at `game/android/test.keystore`. Git ignores it. Without it, the build uses your computer's debug key, and the result won't install over the version offered here. A Play Store release needs its own private key. Never commit either one.
