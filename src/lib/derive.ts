import { addDays, fmt, hhmm, hours, mins, parse, relDay, ymd } from './dates'
import type { Check, Event, Lists, Need, Task } from './types'

/* Pure functions that turn records into what the screens show. */
export const occursOn = (e: Event, d: string) => {
  if (d < e.date) return false
  if (e.date === d) return true
  if (e.until) return d <= e.until
  const wd = parse(d).getDay()
  return e.repeat === 'daily' || (e.repeat === 'weekdays' && wd > 0 && wd < 6) || (e.repeat === 'weekly' && wd === parse(e.date).getDay())
}
export const eventsOn = (l: Event[], d: string) => l.filter((e) => occursOn(e, d)).sort((a, b) => a.start.localeCompare(b.start))
/** Events that really take time: no all-day entries and none marked as free. */
export const timedOn = (l: Event[], d: string) => eventsOn(l, d).filter((e) => !e.allDay && !e.free)
/** Hours covered by events; overlaps count once. */
export const busyHours = (l: Event[], d: string) => {
  let total = 0, end = 0
  for (const e of timedOn(l, d)) { const a = Math.max(mins(e.start), end), b = mins(e.end); if (b > a) { total += b - a; end = b } }
  return total / 60
}
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
export const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10)
export const checksOn = (l: Check[], d: string) => l.filter((c) => ymd(c.at) === d).sort((a, b) => a.at - b.at)

export interface Day { date: string; label: string; energy: number | null; stress: number | null; sleep: number | null; done: number; hours: number }
export const series = (d: Lists, from: string, n: number): Day[] => {
  const by = new Map<string, Check[]>(), done = new Map<string, number>()
  d.checks.forEach((c) => { const k = ymd(c.at); by.set(k, [...(by.get(k) ?? []), c]) })
  d.tasks.forEach((t) => { if (t.done && t.doneAt) { const k = ymd(t.doneAt); done.set(k, (done.get(k) ?? 0) + 1) } })
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(from, i), c = by.get(date) ?? []
    return { date, label: fmt(date, n > 7 ? { day: 'numeric', month: 'short' } : { weekday: 'short' }), energy: r1(mean(c.map((x) => x.energy))), stress: r1(mean(c.map((x) => x.stress))), sleep: r1(mean(c.flatMap((x) => (x.sleep === undefined ? [] : [x.sleep])))), done: done.get(date) ?? 0, hours: r1(busyHours(d.events, date))! }
  })
}
const SLOTS: [number, number][] = [[6, 9], [9, 12], [12, 15], [15, 18], [18, 21], [21, 24]]
/** Average energy by time of day over the last 21 full days. A slot needs three check-ins to count. */
export const pattern = (l: Check[]) => {
  const t = ymd(), from = addDays(t, -21)
  return SLOTS.map(([a, b]) => {
    const v = l.filter((c) => { const k = ymd(c.at), h = new Date(c.at).getHours(); return k >= from && k < t && h >= a && h < b })
    return { from: a, to: b, label: `${hhmm(a * 60)}–${hhmm((b % 24) * 60)}`, energy: v.length >= 3 ? r1(mean(v.map((c) => c.energy))) : null, n: v.length }
  })
}
export const bestSlot = (l: Check[]) => {
  const p = pattern(l).filter((x) => x.energy !== null)
  return p.length >= 2 ? p.reduce((a, b) => (b.energy! > a.energy! ? b : a)) : null
}
const rank = { high: 0, normal: 1, low: 2 }
export const byUrgency = (a: Task, b: Task) => (a.due ?? '9').localeCompare(b.due ?? '9') || rank[a.priority] - rank[b.priority]
export const openTasks = (l: Task[]) => l.filter((t) => !t.done).sort(byUrgency)

/** The first free gap of `need` minutes on day `d`, between two hours. */
export const freeGap = (l: Event[], d: string, fromH: number, toH: number, need = 60, notBefore = 0) => {
  let at = Math.max(fromH * 60, Math.ceil(notBefore / 15) * 15)
  for (const e of timedOn(l, d)) { if (mins(e.end) <= at) continue; if (mins(e.start) - at >= need) break; at = Math.max(at, mins(e.end)) }
  return at + need <= toH * 60 ? at : null
}

export interface Insight { id: string; title: string; body: string; tone: 'good' | 'watch' | 'info' }
export const insights = (d: Lists): Insight[] => {
  const out: Insight[] = [], t = ymd()
  const best = bestSlot(d.checks)
  if (best) out.push({ id: 'best', tone: 'good', title: `Your energy peaks around ${best.label}`, body: `Average ${best.energy} of 10 from ${best.n} check-ins in the last 3 weeks. Put demanding work there.` })
  const m = series(d, addDays(t, -30), 30).filter((x) => x.sleep !== null && x.energy !== null)
  const long = m.filter((x) => x.sleep! >= 7), less = m.filter((x) => x.sleep! < 7)
  if (long.length >= 4 && less.length >= 4) {
    const a = mean(long.map((x) => x.energy!))!, b = mean(less.map((x) => x.energy!))!
    if (a - b >= 0.5) out.push({ id: 'sleep', tone: 'info', title: 'Longer sleep and higher energy go together', body: `Energy averages ${r1(a)} after 7 hours or more, and ${r1(b)} after less. This is a pattern, not proof of a cause.` })
  }
  const tom = busyHours(d.events, addDays(t, 1))
  if (tom >= 5) out.push({ id: 'heavy', tone: 'watch', title: `Tomorrow has ${hours(tom)} scheduled`, body: 'Keep a break free, and move anything that can wait.' })
  const s1 = mean(series(d, addDays(t, -6), 7).flatMap((x) => (x.stress === null ? [] : [x.stress]))), s0 = mean(series(d, addDays(t, -13), 7).flatMap((x) => (x.stress === null ? [] : [x.stress])))
  if (s1 !== null && s0 !== null && Math.abs(s1 - s0) >= 0.7) out.push(s1 > s0 ? { id: 'stress', tone: 'watch', title: 'Stress is higher than last week', body: `Average ${r1(s1)} in the last 7 days, ${r1(s0)} in the 7 days before.` } : { id: 'stress', tone: 'good', title: 'Stress is lower than last week', body: `Average ${r1(s1)} in the last 7 days, ${r1(s0)} in the 7 days before.` })
  return out
}
export interface Note { id: string; title: string; body: string; tone: 'info' | 'watch'; page: 'calendar' | 'tasks' | 'energy' | 'goals' }
/** The first stretch of more than two hours whose gaps are all under ten minutes. */
export const longStretch = (l: Event[], d: string, after = 0) => {
  let a = -1, b = -1
  for (const e of timedOn(l, d)) {
    if (mins(e.end) <= after) continue
    if (a >= 0 && mins(e.start) - b < 10) b = Math.max(b, mins(e.end)); else { a = mins(e.start); b = mins(e.end) }
    if (b - a > 120) return { from: a, to: b }
  }
  return null
}
export const notices = (d: Lists, now: number, needs: Need[] = []): Note[] => {
  const t = ymd(now), m = new Date(now).getHours() * 60 + new Date(now).getMinutes(), out: Note[] = []
  timedOn(d.events, t).forEach((e) => { const w = mins(e.start) - m; if (w >= 0 && w <= 60) out.push({ id: `e-${e.id}-${t}`, title: e.title, body: w ? `Starts in ${w} min, at ${e.start}` : 'Starts now', tone: 'info', page: 'calendar' }) })
  if (needs.includes('breaks')) { const s = longStretch(d.events, t, m); if (s) out.push({ id: `break-${t}-${s.from}`, title: 'More than 2 hours without a break', body: `From ${hhmm(s.from)} to ${hhmm(s.to)}. Can you move something?`, tone: 'watch', page: 'calendar' }) }
  if (needs.includes('prepare')) { const n = eventsOn(d.events, addDays(t, 1)).filter((e) => e.repeat === 'none' && !e.series); if (n.length) out.push({ id: `tom-${t}-${n.length}`, title: 'Tomorrow is different from usual', body: n.slice(0, 3).map((e) => (e.allDay ? e.title : `${e.start} ${e.title}`)).join(', '), tone: 'info', page: 'calendar' }) }
  const late = d.tasks.filter((x) => !x.done && x.due && x.due < t)
  if (late.length) out.push({ id: `late-${t}-${late.length}`, title: late.length === 1 ? '1 overdue task' : `${late.length} overdue tasks`, body: late.map((x) => x.title).slice(0, 2).join(', '), tone: 'watch', page: 'tasks' })
  if (m > 600 && !checksOn(d.checks, t).length) out.push({ id: `check-${t}`, title: 'No check-in yet today', body: 'It takes about ten seconds.', tone: 'info', page: 'energy' })
  d.goals.forEach((g) => { if (g.deadline && g.current < g.target && g.deadline >= t && g.deadline <= addDays(t, 7)) out.push({ id: `g-${g.id}-${g.deadline}`, title: g.title, body: `Deadline: ${relDay(g.deadline)}`, tone: 'watch', page: 'goals' }) })
  return out
}
export const nextEvents = (l: Event[], now: number, days: number, only?: (e: Event) => boolean) => {
  const t = ymd(now), m = new Date(now).getHours() * 60 + new Date(now).getMinutes(), out: { e: Event; date: string }[] = []
  for (let i = 0; i < days; i++) { const date = addDays(t, i); for (const e of eventsOn(l, date)) if ((i || mins(e.end) > m) && (!only || only(e)) && !(e.allDay && i && e.date !== date)) out.push({ e, date }) }
  return out
}
/** One plain sentence about what is still ahead today. */
export const daySummary = (d: Lists, now: number) => {
  const t = ymd(now), m = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  const e = timedOn(d.events, t).filter((x) => mins(x.end) > m).length, k = d.tasks.filter((x) => !x.done && x.due && x.due <= t).length
  const say = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
  return e || k ? `${[e && say(e, 'event'), k && say(k, 'task')].filter(Boolean).join(' and ')} left today` : 'Nothing left on your list for today'
}
export const LEVEL = (n: number) => (n <= 3 ? 'Low' : n <= 6 ? 'Medium' : 'High')
/** The numbers at the top of the dashboard. Averages come from the 7 days before today. */
export const overview = (d: Lists, t: string) => {
  const now = checksOn(d.checks, t), last = now[now.length - 1], week = series(d, addDays(t, -7), 7)
  const vs = (k: 'energy' | 'stress') => { const a = mean(week.flatMap((x) => (x[k] === null ? [] : [x[k]!]))); return last && a !== null ? r1(last[k] - a) : null }
  const done = d.tasks.filter((x) => x.done && x.doneAt && ymd(x.doneAt) === t).length, open = d.tasks.filter((x) => !x.done && x.due && x.due <= t).length
  return { last, energyVs: vs('energy'), stressVs: vs('stress'), nights: series(d, addDays(t, -6), 7), done, total: done + open }
}
