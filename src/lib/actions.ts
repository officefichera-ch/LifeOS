import { addDays, hhmm, mins, parse, relDay, ymd } from './dates'
import { checksOn } from './derive'
import type { Tool } from './host'
import { ACTIVITIES, MOODS } from './mood'
import { DIAGNOSES, emptyProfile, NEEDS, STATUS } from './needs'
import { remove, save, setSettings, store, uid } from './store'
import type { Check, Event, Goal, Kind, Lists, Need, Person, Profile, Repeat, Settings, Task } from './types'
import { go, PAGES, type Page } from './ui'

/* What the coach can do in the app. Every change says what it did and how to take it back. */
export type Report = (text: string, undo: () => void) => void
type In = Record<string, unknown>
type Editable = 'tasks' | 'events' | 'goals'

const str = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max)
const given = (v: unknown) => v !== undefined && v !== null && v !== ''
const num = (v: unknown, lo: number, hi: number, name: string) => { const n = Number(v); if (!given(v) || !Number.isFinite(n) || n < lo || n > hi) throw new Error(`${name} must be a number from ${lo} to ${hi}.`); return n }
const date = (v: unknown, name = 'date') => { const s = str(v); if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || ymd(parse(s)) !== s) throw new Error(`${name} must be a real date, YYYY-MM-DD.`); return s }
const time = (v: unknown, name: string) => { const s = str(v); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new Error(`${name} must be HH:MM, 24 hours.`); return s }
const oneOf = <T extends string>(v: unknown, l: readonly T[], or: T): T => l.find((x) => x === v) ?? or
const KINDS = ['work', 'personal', 'health', 'learning'] as const satisfies readonly Kind[]
const REPEATS = ['none', 'daily', 'weekdays', 'weekly'] as const satisfies readonly Repeat[]
const PRIO = ['low', 'normal', 'high'] as const
const later = (start: string) => hhmm(Math.min(mins(start) + 60, 23 * 60 + 59))

/** Finds exactly one item by id or by name, so the coach never changes the wrong one. */
function find<C extends Editable>(c: C, ref: unknown): Lists[C][number] {
  const l = store.get().lists[c] as Lists[C][number][], q = str(ref).toLowerCase()
  if (!q) throw new Error('Say which item.')
  const same = l.filter((x) => x.id.toLowerCase() === q)
  const named = same.length ? same : l.filter((x) => x.title.toLowerCase() === q)
  const hit = named.length ? named : l.filter((x) => x.title.toLowerCase().includes(q))
  const open = c === 'tasks' && hit.length > 1 ? hit.filter((x) => !(x as Task).done) : hit
  if (open.length === 1) return open[0]
  throw new Error(open.length ? 'More than one item has this name. Nothing was changed. Ask the person which one, or use the id.' : 'No item with this name. Nothing was changed. Tell the person.')
}
const change = <C extends Editable>(c: C, old: Lists[C][number], next: Lists[C][number], report: Report, text: string) => { save(c, next); report(text, () => save(c, old)); return text }
const drop = <C extends Editable>(c: C, old: Lists[C][number], report: Report, word: string) => { remove(c, old); const text = `${word} deleted: ${old.title}`; report(text, () => save(c, old)); return text }

const S = { type: 'string' }, N = { type: 'number' }, B = { type: 'boolean' }, L = { type: 'array', items: S }
const D = { type: 'string', description: 'YYYY-MM-DD' }, T = { type: 'string', description: 'HH:MM, 24 hours' }
const pick = (l: readonly string[]) => ({ type: 'string', enum: [...l] })
const schema = (properties: object, required: string[] = []) => ({ type: 'object', properties, required })

export const actions = (report: Report): Tool[] => [
  { name: 'add_task', description: 'Adds one task. Call it once per task. Returns what was added.', inputSchema: schema({ title: S, due: D, priority: pick(PRIO), area: pick(['work', 'private']), notes: S }, ['title']),
    execute: (i) => {
      const title = str(i.title)
      if (!title) throw new Error('A title is needed.')
      const x: Task = { id: uid(), title, due: given(i.due) ? date(i.due, 'due') : undefined, priority: oneOf(i.priority, PRIO, 'normal'), area: i.area === 'work' || i.area === 'private' ? i.area : undefined, notes: str(i.notes, 2000) || undefined, done: false, createdAt: Date.now() }
      const text = `Task added: ${title}${x.due ? `, ${relDay(x.due)}` : ''}`
      save('tasks', x); report(text, () => remove('tasks', x)); return text
    } },
  { name: 'change_task', description: 'Changes, ticks off, reopens or deletes ONE existing task. Send only what changes. due "none" removes the date. Returns what was changed.', inputSchema: schema({ task: { type: 'string', description: 'id from the data, or the name' }, title: S, due: { type: 'string', description: 'YYYY-MM-DD or none' }, priority: pick(PRIO), area: pick(['work', 'private']), notes: S, done: B, delete: B }, ['task']),
    execute: (i) => {
      const old = find('tasks', i.task)
      if (i.delete === true) return drop('tasks', old, report, 'Task')
      const x: Task = { ...old }
      if (given(i.title)) x.title = str(i.title)
      if (given(i.due)) x.due = i.due === 'none' ? undefined : date(i.due, 'due')
      if (given(i.priority)) x.priority = oneOf(i.priority, PRIO, x.priority)
      if (i.area === 'work' || i.area === 'private') x.area = i.area
      if (given(i.notes)) x.notes = str(i.notes, 2000)
      if (typeof i.done === 'boolean') { x.done = i.done; x.doneAt = i.done ? Date.now() : undefined }
      return change('tasks', old, x, report, `${i.done === true ? 'Task done' : i.done === false ? 'Task open again' : 'Task changed'}: ${x.title}${given(i.due) ? `, ${x.due ? relDay(x.due) : 'no date'}` : ''}`)
    } },
  { name: 'add_event', description: 'Adds one appointment. Without end it lasts one hour. Returns what was added, and any clash.', inputSchema: schema({ title: S, date: D, start: T, end: T, kind: pick(KINDS), repeat: pick(REPEATS), place: S, important: B }, ['title', 'date', 'start']),
    execute: (i) => {
      const title = str(i.title), d = date(i.date), start = time(i.start, 'start'), end = given(i.end) ? time(i.end, 'end') : later(start)
      if (!title) throw new Error('A title is needed.')
      if (end <= start) throw new Error('end must be later than start on the same day.')
      const x: Event = { id: uid(), title, date: d, start, end, kind: oneOf(i.kind, KINDS, 'personal'), repeat: oneOf(i.repeat, REPEATS, 'none'), important: i.important === true, place: str(i.place) }
      const text = `Event added: ${title}, ${relDay(d)} ${start}–${end}`
      save('events', x); report(text, () => remove('events', x)); return text
    } },
  { name: 'change_event', description: 'Changes, moves or deletes ONE appointment made in LifeOS. For a repeating one this changes every repeat. Send only what changes. Returns what was changed.', inputSchema: schema({ event: { type: 'string', description: 'id from the data, or the name' }, title: S, date: D, start: T, end: T, kind: pick(KINDS), repeat: pick(REPEATS), place: S, important: B, delete: B }, ['event']),
    execute: (i) => {
      const old = find('events', i.event)
      if (old.ext) throw new Error('This one is from Google Calendar. LifeOS can only read it. The person has to change it there.')
      if (i.delete === true) return drop('events', old, report, 'Event')
      const x: Event = { ...old }
      if (given(i.title)) x.title = str(i.title)
      if (given(i.date)) x.date = date(i.date)
      if (given(i.start)) { x.start = time(i.start, 'start'); if (!given(i.end)) x.end = hhmm(Math.min(23 * 60 + 59, mins(x.start) + mins(old.end) - mins(old.start))) }
      if (given(i.end)) x.end = time(i.end, 'end')
      if (x.end <= x.start) throw new Error('end must be later than start on the same day.')
      if (given(i.kind)) x.kind = oneOf(i.kind, KINDS, x.kind)
      if (given(i.repeat)) x.repeat = oneOf(i.repeat, REPEATS, x.repeat)
      if (given(i.place)) x.place = str(i.place)
      if (typeof i.important === 'boolean') x.important = i.important
      return change('events', old, x, report, `Event changed: ${x.title}, ${relDay(x.date)} ${x.start}–${x.end}`)
    } },
  { name: 'check_in', description: 'Saves how the person is. A new check-in needs energy and stress, both said or confirmed by the person. With only mood, sleep, activities or note, it is added to the last check-in of that day. correct_last true changes the numbers of that last check-in instead; use it only when the person corrects a mistake. Returns what was saved.', inputSchema: schema({ energy: { type: 'number', description: '1 empty to 10 full' }, stress: { type: 'number', description: '1 calm to 10 very tense' }, mood: pick(MOODS), sleep: { type: 'number', description: 'hours last night' }, activities: { type: 'array', items: S, description: `Prefer: ${ACTIVITIES.join(', ')}` }, note: S, date: { type: 'string', description: 'YYYY-MM-DD, only if not today' }, time: T, correct_last: B }),
    execute: (i) => {
      const d = given(i.date) ? date(i.date) : ymd(), more: Partial<Check> = {}
      if (d > ymd()) throw new Error('A check-in cannot be in the future.')
      if (given(i.energy)) more.energy = Math.round(num(i.energy, 1, 10, 'energy'))
      if (given(i.stress)) more.stress = Math.round(num(i.stress, 1, 10, 'stress'))
      if (given(i.mood)) { const m = MOODS.findIndex((x) => x === i.mood); if (m < 0) throw new Error(`mood must be one of: ${MOODS.join(', ')}`); more.mood = m + 1 }
      if (given(i.sleep)) more.sleep = num(i.sleep, 0, 24, 'sleep')
      if (given(i.note)) more.note = str(i.note, 2000)
      const did = Array.isArray(i.activities) ? i.activities.map((x) => str(x, 80)).filter(Boolean).map((x) => ACTIVITIES.find((a) => a.toLowerCase() === x.toLowerCase()) ?? x) : []
      if (did.length) more.did = [...new Set(did)]
      if (!Object.keys(more).length) throw new Error('Nothing to save.')
      const said = [more.energy && `energy ${more.energy}`, more.stress && `stress ${more.stress}`, more.mood && `mood ${MOODS[more.mood - 1].toLowerCase()}`, more.sleep !== undefined && `sleep ${more.sleep} h`, more.did?.join(', ').toLowerCase(), more.note && 'note'].filter(Boolean).join(', ')
      if (more.energy && more.stress && i.correct_last !== true) {
        const at = given(i.time) || d !== ymd() ? parse(d).getTime() + mins(given(i.time) ? time(i.time, 'time') : '12:00') * 6e4 : Date.now()
        const x = { id: uid(), at: Math.min(at, Date.now()), ...more } as Check
        const text = `Check-in saved: ${said}`
        save('checks', x); report(text, () => remove('checks', x)); return text
      }
      if ((more.energy || more.stress) && i.correct_last !== true) throw new Error('A check-in needs both energy and stress from 1 to 10. Nothing was saved. Ask the person for the missing number.')
      const old = checksOn(store.get().lists.checks, d).pop()
      if (!old) throw new Error('There is no check-in on that day yet. A new one needs energy and stress from 1 to 10. Ask the person for the missing number.')
      const next: Check = { ...old, ...more, ...(more.did ? { did: [...new Set([...(old.did ?? []), ...more.did])] } : {}), ...(more.note && old.note ? { note: `${old.note}\n${more.note}` } : {}) }
      const text = `Check-in updated: ${said}`
      save('checks', next); report(text, () => save('checks', old)); return text
    } },
  { name: 'add_goal', description: 'Adds one goal that can be counted. Returns what was added.', inputSchema: schema({ title: S, target: N, unit: { type: 'string', description: 'for example books, km' }, current: N, step: { type: 'number', description: 'added per tap, usually 1' }, deadline: D }, ['title', 'target', 'unit']),
    execute: (i) => {
      const title = str(i.title), unit = str(i.unit, 40)
      if (!title || !unit) throw new Error('Needs a title and a unit.')
      const x: Goal = { id: uid(), title, unit, target: num(i.target, 0.01, 1e9, 'target'), current: given(i.current) ? num(i.current, 0, 1e9, 'current') : 0, step: given(i.step) ? num(i.step, 0.01, 1e9, 'step') : 1, deadline: given(i.deadline) ? date(i.deadline, 'deadline') : undefined, createdAt: Date.now() }
      const text = `Goal added: ${title}, ${x.target} ${unit}`
      save('goals', x); report(text, () => remove('goals', x)); return text
    } },
  { name: 'change_goal', description: 'Adds progress to ONE goal, changes it or deletes it. Use add for "I read 2 more books". Returns what was changed.', inputSchema: schema({ goal: { type: 'string', description: 'id from the data, or the name' }, add: { type: 'number', description: 'progress to add, or negative' }, current: N, target: N, title: S, unit: S, deadline: { type: 'string', description: 'YYYY-MM-DD or none' }, delete: B }, ['goal']),
    execute: (i) => {
      const old = find('goals', i.goal)
      if (i.delete === true) return drop('goals', old, report, 'Goal')
      const x: Goal = { ...old }
      if (given(i.current)) x.current = num(i.current, 0, 1e9, 'current')
      if (given(i.add)) x.current = Math.max(0, Math.round((x.current + num(i.add, -1e9, 1e9, 'add')) * 100) / 100)
      if (given(i.target)) x.target = num(i.target, 0.01, 1e9, 'target')
      if (given(i.title)) x.title = str(i.title)
      if (given(i.unit)) x.unit = str(i.unit, 40)
      if (given(i.deadline)) x.deadline = i.deadline === 'none' ? undefined : date(i.deadline, 'deadline')
      return change('goals', old, x, report, `Goal updated: ${x.title}, ${x.current} of ${x.target} ${x.unit}`)
    } },
  { name: 'fill_profile', description: 'Fills in the profile and display settings. Use only for what the person says about themselves or asks to change; never add a diagnosis they did not state. Health, helps, hard and plan texts are added to what is already there; other fields are replaced. Returns which fields were filled in.', inputSchema: schema({ name: { type: 'string', description: 'first name' }, last_name: S, birthday: D, city: S, email: S, phone: S, about_me: S,
      add_diagnoses: { ...L, description: `Own words are fine. Known: ${DIAGNOSES.join(', ')}` }, remove_diagnoses: L, about_health: S, what_helps: S, what_is_hard: S, plan_for_bad_moments: S,
      needs_on: { type: 'array', items: pick(Object.keys(NEEDS)), description: Object.entries(NEEDS).map(([k, n]) => `${k}: ${n.label}`).join('; ') }, needs_off: { type: 'array', items: pick(Object.keys(NEEDS)) },
      work_status: pick(Object.keys(STATUS).filter(Boolean)), work_place: S, work_role: S, workload_percent: N, work_days: { type: 'array', items: N, description: '0 Sunday to 6 Saturday' }, work_start: T, work_end: T, high_contrast: B }),
    execute: (i) => {
      const s = store.get().settings, p: Profile = structuredClone(s.profile ?? emptyProfile), next: Partial<Settings> = {}, did: string[] = []
      const add = (k: 'health' | 'helps' | 'hard' | 'plan', v: unknown, label: string) => { const t = str(v, 2000); if (t) { p[k] = p[k] ? `${p[k]}\n${t}` : t; did.push(label) } }
      const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 80)).filter(Boolean) : [])
      const low = (x: string) => x.toLowerCase()
      const plus = list(i.add_diagnoses).map((x) => DIAGNOSES.find((d) => low(d) === low(x)) ?? x), minus = list(i.remove_diagnoses).map(low)
      if (plus.length || minus.length) { p.diagnoses = [...p.diagnoses.filter((x) => !minus.includes(low(x))), ...plus.filter((x) => !p.diagnoses.some((y) => low(y) === low(x)))]; did.push('health') }
      add('health', i.about_health, 'about your health'); add('helps', i.what_helps, 'what helps'); add('hard', i.what_is_hard, 'what is hard'); add('plan', i.plan_for_bad_moments, 'plan for bad moments')
      const on = list(i.needs_on).filter((x) => Object.hasOwn(NEEDS, x)) as Need[], off = list(i.needs_off).filter((x) => Object.hasOwn(NEEDS, x)) as Need[]
      if (on.length || off.length) { p.needs = [...new Set([...p.needs, ...on])].filter((x) => !off.includes(x)); did.push([...on.map((n) => `${NEEDS[n].label} on`), ...off.map((n) => `${NEEDS[n].label} off`)].join(', ')) }
      const w = { ...p.work }
      if (given(i.work_status) && Object.hasOwn(STATUS, String(i.work_status))) w.status = i.work_status as Profile['work']['status']
      if (given(i.work_place)) w.place = str(i.work_place)
      if (given(i.work_role)) w.role = str(i.work_role)
      if (given(i.workload_percent)) w.load = num(i.workload_percent, 1, 100, 'workload_percent')
      if (Array.isArray(i.work_days)) w.days = [...new Set(i.work_days.map((x) => num(x, 0, 6, 'work_days')))]
      if (given(i.work_start)) w.start = time(i.work_start, 'work_start')
      if (given(i.work_end)) w.end = time(i.work_end, 'work_end')
      if (w.end <= w.start) throw new Error('work_end must be later than work_start.')
      if (JSON.stringify(w) !== JSON.stringify(p.work)) { p.work = w; did.push('work') }
      if (did.length) next.profile = p
      if (given(i.name)) { next.name = str(i.name, 80); did.push('name') }
      const who: Person = {}
      for (const [k, f, label, max] of [['last_name', 'last', 'last name', 80], ['city', 'city', 'where you live', 120], ['email', 'email', 'email', 200], ['phone', 'phone', 'phone', 40], ['about_me', 'about', 'about you', 500]] as const) if (given(i[k])) { who[f] = str(i[k], max); did.push(label) }
      if (given(i.birthday)) { who.born = date(i.birthday, 'birthday'); if (who.born > ymd() || who.born < '1900') throw new Error('birthday must be in the past.'); did.push('birthday') }
      if (Object.keys(who).length) next.person = { ...s.person, ...who }
      if (typeof i.high_contrast === 'boolean') { next.look = i.high_contrast ? 'contrast' : 'midnight'; next.lookSet = true; did.push(`high contrast ${i.high_contrast ? 'on' : 'off'}`) }
      if (!did.length) throw new Error('Nothing to fill in.')
      const back = Object.fromEntries(Object.keys(next).map((k) => [k, s[k as keyof Settings]])) as Partial<Settings>, text = `Filled in: ${did.join(', ')}`
      setSettings(next); report(text, () => setSettings(back)); return text
    } },
  { name: 'open_page', description: 'Opens a page of LifeOS, only when the person wants to see or go to it.', inputSchema: schema({ page: pick(PAGES) }, ['page']),
    execute: (i: In) => { const p = PAGES.find((x) => x === i.page); if (!p) throw new Error('Unknown page.'); go(p as Page); return 'The page is open.' } },
]
/** The next days with their weekday, so “on Friday” becomes the right date. */
export const calendarKey = () => Array.from({ length: 14 }, (_, n) => { const d = addDays(ymd(), n); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parse(d).getDay()]} ${d}` }).join(', ')
