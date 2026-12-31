import { addDays, parse, ymd } from './dates'
import type { Check, Event, Lists, Task } from './types'

/** Believable example records around today. Always marked `demo`, never saved. */
export function makeExamples(): Lists {
  const t = ymd()
  const wave = (i: number, k: number) => Math.sin(i * k + 1) // repeatable variation
  const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)))
  const checks: Check[] = []
  for (let i = 45; i >= 0; i--) {
    const day = parse(addDays(t, -i)), weekend = [0, 6].includes(day.getDay())
    const sleep = Math.round((7.1 + wave(i, 1.7) * 1.2 + (weekend ? 0.5 : 0)) * 2) / 2
    const slots: [number, number][] = [[8, 6], [11, 8], [15, 5.2], [20, 4.4]]
    slots.forEach(([h, base], s) => {
      const at = new Date(day); at.setHours(h, (i * 7 + s * 11) % 40)
      if (at.getTime() > Date.now()) return
      if (i && (i + s) % 4 === 3) return
      checks.push({ id: `x-c${i}-${s}`, demo: true, at: +at, energy: clamp(base + (sleep - 7) * 1.1 + wave(i + s, 2.3) * 0.8), stress: clamp((weekend ? 3 : 5) - (sleep - 7) * 0.8 + wave(i + s, 1.3) * 1.4), mood: Math.max(2, Math.min(5, Math.round((base + (sleep - 7) * 1.1) / 2))), ...(s === 0 ? { sleep } : {}), ...(s === 1 ? { did: [weekend ? 'Family' : 'Work'] } : s === 3 ? { did: ['Walk'] } : {}) })
    })
  }
  const e = (id: string, title: string, d: number, start: string, end: string, kind: Event['kind'], extra: Partial<Event> = {}): Event => ({ id: 'x-e' + id, demo: true, title, date: addDays(t, d), start, end, kind, repeat: 'none', ...extra })
  const events = [
    e('1', 'Team check-in', -42, '09:00', '09:30', 'work', { repeat: 'weekdays' }),
    e('2', 'Focus block: project report', 0, '10:00', '12:00', 'work'),
    e('3', 'Walk outside', -40, '12:30', '13:00', 'health', { repeat: 'daily' }),
    e('4', 'Planning with Lena', 0, '14:00', '15:00', 'work', { place: 'Room 2' }),
    e('5', 'English practice', -21, '18:30', '19:15', 'learning', { repeat: 'weekly' }),
    e('6', 'Dentist', 2, '08:15', '09:00', 'health', { important: true, place: 'Station street 4' }),
    e('7', 'Dinner with friends', 3, '19:00', '22:00', 'personal'),
    e('8', 'Project report due', 5, '16:00', '16:30', 'work', { important: true }),
    e('9', 'Online course, module 4', 1, '17:30', '19:00', 'learning'),
    e('10', 'Workshop', 1, '13:00', '16:30', 'work'),
    e('11', 'Swimming', -20, '17:30', '18:30', 'health', { repeat: 'weekly' }),
  ]
  const task = (i: number, title: string, due: number | null, priority: Task['priority'], doneDay?: number): Task => ({
    id: 'x-t' + i, demo: true, title, priority, createdAt: +parse(addDays(t, -12)), done: doneDay !== undefined, ...(due === null ? {} : { due: addDays(t, due) }),
    ...(doneDay !== undefined ? { doneAt: +parse(addDays(t, doneDay)) + 6e7 } : {}),
  })
  const names = ['Answer open emails', 'Book train tickets', 'Tidy desk', 'Back up laptop', 'Read chapter 3', 'Update project board', 'Pay invoice', 'Plan next week']
  const tasks = [
    task(1, 'Write summary for the report', 0, 'high'), task(2, 'Send the workshop agenda', 0, 'normal'), task(3, 'Renew library card', -1, 'normal'),
    task(4, 'Prepare questions for the dentist', 2, 'low'), task(5, 'Finish course exercises', 4, 'normal'), task(6, 'Sort holiday photos', null, 'low'),
    ...Array.from({ length: 38 }, (_, i) => { const d = -Math.floor(i * 0.9); return task(20 + i, names[i % names.length], d, 'normal', i ? d : -1) }).filter((x) => x.doneAt! < Date.now()),
  ]
  const g = (i: number, title: string, unit: string, target: number, current: number, step: number, dl: number) => ({ id: 'x-g' + i, demo: true, title, unit, target, current, step, deadline: addDays(t, dl), createdAt: +parse(addDays(t, -30)) })
  return { checks, events, tasks, goals: [g(1, 'Read 12 books', 'books', 12, 7, 1, 90), g(2, 'Finish the online course', 'modules', 10, 3, 1, 45), g(3, 'Walk 100 km', 'km', 100, 64, 5, 30)], chats: [] }
}
