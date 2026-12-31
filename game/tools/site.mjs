// Puts the finished website at the top of the repository, where GitHub Pages serves it:
// index.html and site/ (landing page), play/ (the game), download/ (the Android app, if one was just built).
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
const top = '../', apk = 'android/app/build/outputs/apk/release/app-release.apk'
for (const d of ['site', 'play']) rmSync(top + d, { recursive: true, force: true })
cpSync('dist-site', top, { recursive: true }); cpSync('dist', top + 'play', { recursive: true })
if (process.argv.includes('--apk') && existsSync(apk)) { mkdirSync(top + 'download', { recursive: true }); cpSync(apk, top + 'download/tidepool-pals.apk') }
writeFileSync(top + '.nojekyll', ''); console.log('Website is ready in the top folder. Commit and push to put it online.')
