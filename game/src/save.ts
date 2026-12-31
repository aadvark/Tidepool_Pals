import type { Saved } from './engine'
export interface Save { v: 1; stars: number[]; best: number[]; sound: boolean; music: boolean; buzz: boolean; run?: { level: number; game: Saved } }
const KEY = 'tidepool-pals'
const fresh = (): Save => ({ v: 1, stars: [], best: [], sound: true, music: true, buzz: true })
export let save: Save = fresh()
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.v === 1) save = { ...save, ...s } } catch { /* private browsing: play without saving */ }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* as above */ } }
export const reset = () => { const { sound, music, buzz } = save; save = { ...fresh(), sound, music, buzz }; store() }
