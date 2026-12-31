import { createStore } from './createStore'
import { dropHot } from './hot'
import type { Check, Event, Goal, Task } from './types'

export type Page = 'today' | 'calendar' | 'tasks' | 'energy' | 'skills' | 'goals' | 'analytics' | 'coach' | 'profile' | 'preferences'
export const PAGES: Page[] = ['today', 'calendar', 'tasks', 'energy', 'skills', 'goals', 'analytics', 'coach', 'profile', 'preferences']
export type ModalState =
  | { t: 'task'; item?: Partial<Task> } | { t: 'event'; item?: Partial<Event> } | { t: 'goal'; item?: Partial<Goal> }
  | { t: 'check'; item?: Partial<Check> } | { t: 'widgets' } | { t: 'external'; item: Event }
  | { t: 'confirm'; title: string; body: string; action: string; run: () => void }
export interface Toast { id: number; text: string; undo?: () => void; tone?: 'error' }

const fromHash = (): Page => { const h = location.hash.slice(1) as Page; return PAGES.includes(h) ? h : 'today' }
export const ui = createStore({ page: fromHash(), modal: null as ModalState | null, toasts: [] as Toast[], setup: null as number | null, now: Date.now() })

export const go = (page: Page) => { if (location.hash !== '#' + page) location.hash = page; ui.set({ page }) }
addEventListener('hashchange', () => ui.set({ page: fromHash() }))
setInterval(() => ui.set({ now: Date.now() }), 30_000)

export const open = (modal: ModalState) => { dropHot('form'); ui.set({ modal }) }
export const close = () => { dropHot('form'); ui.set({ modal: null }) }
let n = 0
export const dropToast = (id: number) => ui.set({ toasts: ui.get().toasts.filter((t) => t.id !== id) })
export const toast = (text: string, undo?: () => void, tone?: 'error') => {
  const id = ++n
  ui.set({ toasts: [...ui.get().toasts.slice(-2), { id, text, undo, tone }] })
  setTimeout(() => dropToast(id), undo ? 7000 : 4000)
}
