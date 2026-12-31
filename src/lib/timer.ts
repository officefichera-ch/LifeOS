import { createStore } from './createStore'
import { putHot, readHot } from './hot'
/** One timer for the whole app. It keeps running when the page changes. */
export interface Run { label: string; end: number; total: number; next?: { label: string; min: number } }
export const timer = createStore({ run: null as Run | null, now: Date.now() })
let tick = 0
const beat = () => { clearInterval(tick); if (timer.get().run) tick = window.setInterval(() => { timer.set({ now: Date.now() }); if (timer.get().now >= timer.get().run!.end) clearInterval(tick) }, 500) }
export const startTimer = (label: string, min: number, next?: Run['next']) => { const run = { label, end: Date.now() + min * 6e4, total: min * 6e4, next }; timer.set({ run, now: Date.now() }); putHot('timer', run); beat() }
export const stopTimer = () => { timer.set({ run: null }); putHot('timer', null); beat() }
/** Continues a timer after the hosted page reloaded for a new version. */
export const resumeTimer = () => { const run = readHot().timer as Run | null; if (run) { timer.set({ run, now: Date.now() }); beat() } }
