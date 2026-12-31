// All sound is synthesised, so there are no audio files to download or license.
let ac: AudioContext | null = null, sfx: GainNode, mus: GainNode, timer = 0, next = 0, beat = 0
export const audio = { sound: true, music: true }
export function wake() { // browsers only allow sound after a tap
  try {
    if (!ac) {
      ac = new AudioContext(); sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(ac.destination); mus.connect(ac.destination)
      sfx.gain.value = 0.5
    }
    if (ac.state !== 'running' && !document.hidden) void ac.resume()
    apply()
  } catch { /* no audio on this device */ }
}
export function apply() {
  if (!ac) return
  mus.gain.setTargetAtTime(audio.music ? 0.16 : 0, ac.currentTime, 0.2)
  if (audio.music && !timer) { next = ac.currentTime + 0.1; timer = window.setInterval(tick, 120) }
  if (!audio.music && timer) { clearInterval(timer); timer = 0 }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) void ac?.suspend(); else if (ac) { void ac.resume(); next = Math.max(next, ac.currentTime + 0.1) } })
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
function note(n: number, t: number, len: number, vol: number, out: AudioNode, type: OscillatorType = 'sine', slide = 1) {
  const o = ac!.createOscillator(), g = ac!.createGain()
  o.type = type; o.frequency.setValueAtTime(hz(n), t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz(n) * slide, t + len)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02)
}
function wash(len: number, vol: number, from = 400, to = 3000) {
  const n = ac!.sampleRate * len, b = ac!.createBuffer(1, n, ac!.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(), t = ac!.currentTime
  s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(g).connect(sfx); s.start()
}
const SCALE = [0, 2, 4, 7, 9]
export function play(name: 'swap' | 'bad' | 'match' | 'h' | 'b' | 'r' | 'made' | 'tap' | 'win' | 'lose' | 'star' | 'clam' | 'pop' | 'flow', n = 0) {
  if (!ac || !audio.sound || ac.state !== 'running') return
  const t = ac.currentTime
  if (name === 'swap') note(72, t, 0.1, 0.2, sfx, 'sine', 1.3)
  if (name === 'tap') note(79, t, 0.07, 0.2, sfx)
  if (name === 'bad') { note(58, t, 0.12, 0.25, sfx, 'triangle', 0.8); note(55, t + 0.09, 0.14, 0.25, sfx, 'triangle', 0.8) }
  if (name === 'match') { const m = 67 + SCALE[n % 5] + 12 * Math.min(2, (n / 5) | 0); note(m, t, 0.28, 0.35, sfx); note(m + 12, t + 0.05, 0.2, 0.16, sfx); note(m + 7, t + 0.03, 0.22, 0.15, sfx, 'triangle') }
  if (name === 'h') wash(0.4, 0.5)
  if (name === 'b') { wash(0.45, 0.7, 1800, 200); note(45, t, 0.35, 0.6, sfx, 'sine', 0.5) }
  if (name === 'r') [0, 4, 7, 11, 14, 19].forEach((s, i) => note(72 + s, t + i * 0.05, 0.4, 0.2, sfx))
  if (name === 'made') [0, 7, 12].forEach((s, i) => note(76 + s, t + i * 0.05, 0.22, 0.2, sfx, 'triangle'))
  if (name === 'star') { note(76 + n * 4, t, 0.5, 0.35, sfx); note(88 + n * 4, t + 0.04, 0.4, 0.15, sfx) }
  if (name === 'win') [60, 64, 67, 72, 76, 79].forEach((m, i) => note(m, t + i * 0.09, 0.5, 0.28, sfx, 'triangle'))
  if (name === 'clam') { note(52, t, 0.1, 0.4, sfx, 'triangle'); note(83, t + 0.05, 0.25, 0.15, sfx) }
  if (name === 'pop') note(70 + Math.random() * 8, t, 0.09, 0.35, sfx, 'sine', 2)
  if (name === 'flow') wash(0.35, 0.22, 700, 1400)
  if (name === 'lose') [67, 64, 60].forEach((m, i) => note(m, t + i * 0.18, 0.4, 0.25, sfx, 'triangle'))
}
// A gentle island loop: plucked chords, soft bass and a melody that varies each time round.
const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74], [60, 64, 67], [64, 67, 71], [65, 69, 72], [67, 71, 74]]
const MEL = [76, -1, 79, -1, 81, 79, -1, 76, -1, 72, -1, 74, 76, -1, -1, -1, 77, -1, 81, -1, 84, 81, -1, 77, 79, -1, -1, 74, -1, 71, 74, -1]
// Every world plays the tune in its own key, speed and melody.
const TUNES = [MEL,
  [72, -1, 76, 79, -1, 76, -1, -1, 72, -1, 76, 81, -1, 79, -1, -1, 77, -1, 81, 84, -1, 81, -1, 77, 79, -1, 74, -1, 71, -1, -1, -1],
  [84, -1, -1, 79, -1, -1, 76, -1, 81, -1, -1, 76, -1, -1, 72, -1, 81, -1, 77, -1, -1, 84, -1, -1, 83, -1, 79, -1, -1, 74, -1, -1],
  [76, -1, -1, -1, 79, -1, 72, -1, 69, -1, -1, -1, 76, -1, -1, -1, 77, -1, -1, 76, 72, -1, -1, -1, 74, -1, -1, -1, 71, -1, -1, -1],
  [72, -1, 79, -1, -1, -1, 84, -1, -1, -1, 81, -1, 76, -1, -1, -1, 77, -1, 84, -1, -1, -1, 81, -1, 79, -1, -1, -1, 86, -1, 83, -1]]
const FEEL = [[0, 0.27], [2, 0.24], [-2, 0.29], [-5, 0.36], [-7, 0.33]]
let world = 0
export const setWorld = (w: number) => { if (w !== world) { world = w; beat = 0 } }
function tick() {
  if (!ac || ac.state !== 'running') return
  const [key, len] = FEEL[world]
  if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05
  while (next < ac.currentTime + 0.4) {
    const s = beat % 8, c = CH[((beat / 8) | 0) % CH.length].map(n => n + key), t = next + (s % 2 ? 0.03 : 0)
    if (s === 0 || s === 5) note(c[0] - 24, t, 0.7, 0.9, mus, 'sine')
    if ([0, 3, 4, 6, 7].includes(s)) c.forEach((m, i) => note(m, t + i * 0.012, 0.35, 0.28, mus, 'triangle'))
    const loop = (beat / 64) | 0, raw = TUNES[world][beat % 32], m = raw > 0 ? raw + key : -1
    if (m > 0 && loop % 3 !== 2) note(m, t, 0.5, 0.5, mus)
    beat++; next += len
  }
}
