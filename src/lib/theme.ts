import type { Ctx, Kind, WidgetId } from './types'

const v = (n: string) => `rgb(var(--${n}))`
/** Token references for SVG charts, which cannot use Tailwind classes. */
export const color = { cyan: v('cyan'), blue: v('blue'), violet: v('violet'), success: v('success'), warning: v('warning'), error: v('error'), line: 'rgb(var(--line) / var(--line-a))', violetSoft: v('violet-soft'), ink: v('ink'), ink2: v('ink-2'), ink3: v('ink-3'), surface: v('surface') }

const out = [0.2, 0.7, 0.2, 1] as const
export const motionTokens = {
  micro: { duration: 0.15, ease: out }, button: { duration: 0.18, ease: out },
  card: { duration: 0.24, ease: out }, page: { duration: 0.3, ease: out },
  /** Gauges and bars filling up when they first appear. */
  draw: { duration: 0.7, ease: out },
}

export const KINDS: Record<Kind, { label: string; dot: string; block: string }> = {
  work: { label: 'Work', dot: 'bg-blue', block: 'bg-blue/20 border-blue/40' },
  personal: { label: 'Personal', dot: 'bg-violet', block: 'bg-violet/25 border-violet/50' },
  health: { label: 'Health', dot: 'bg-success', block: 'bg-success/15 border-success/40' },
  learning: { label: 'Learning', dot: 'bg-warning', block: 'bg-warning/15 border-warning/40' },
}
export const CTX: Record<Ctx, { label: string; hint: string }> = {
  schedule: { label: 'Schedule', hint: 'Events for the next 7 days' },
  tasks: { label: 'Tasks', hint: 'Open tasks and what you finished this week' },
  energy: { label: 'Energy and stress', hint: 'Check-in scores and sleep, last 14 days' },
  goals: { label: 'Goals', hint: 'Goals, progress and deadlines' },
  notes: { label: 'Check-in notes', hint: 'Mood, activities and the personal text from your check-ins' },
  work: { label: 'Work', hint: 'Job, workload and working hours' },
  health: { label: 'Health and needs', hint: 'Diagnoses, needs, and which skills helped you' },
}
export const WIDGETS: Record<WidgetId, string> = {
  energy: 'Energy and day', schedule: 'Daily schedule', upcoming: 'Upcoming appointments', tasks: 'Tasks',
  insights: 'Insights', goals: 'Goals', weekly: 'This week', mail: 'Unread mail', skills: 'Skill for now',
}
