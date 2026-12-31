import { createStore } from './createStore'
import { makeExamples } from './examples'
import { use, type Db, type User } from './host'
import type { Coll, Event, Lists, Settings, WidgetPref } from './types'
import { toast } from './ui'

/* Data layer. Records live in the signed-in person's private space on the host,
   or in this browser's localStorage when there is no host. */
export const COLLS: Coll[] = ['tasks', 'events', 'checks', 'goals', 'chats']
const empty = (): Lists => ({ tasks: [], events: [], checks: [], goals: [], chats: [] })
export const defaultWidgets: WidgetPref[] = [
  { id: 'energy', on: true, wide: true }, { id: 'schedule', on: true, wide: false }, { id: 'tasks', on: true, wide: false },
  { id: 'insights', on: true, wide: false }, { id: 'upcoming', on: true, wide: false },
  { id: 'goals', on: true, wide: false }, { id: 'weekly', on: true, wide: false }, { id: 'mail', on: true, wide: false }, { id: 'skills', on: true, wide: true },
]
const defaults: Settings = { widgets: defaultWidgets, panel: true, sidebar: true, ctx: ['schedule', 'tasks', 'energy', 'goals'], examples: true, dismissed: [], look: 'contrast', lookSet: false, connect: { calendar: false, mail: false } }

type Sync = 'loading' | 'cloud' | 'local' | 'blocked'
export const store = createStore({ sync: 'loading' as Sync, failed: false, hostName: '', real: empty(), demo: empty(), ext: [] as Event[], lists: empty(), settings: defaults })

const merge = (real: Lists, demo: Lists, on: boolean, ext: Event[]): Lists => {
  const out = empty() as unknown as Record<Coll, unknown[]>
  for (const c of COLLS) out[c] = on ? [...demo[c], ...real[c]] : real[c]
  if (ext.length) out.events = [...out.events, ...ext]
  return out as unknown as Lists
}
const put = (p: { ext?: Event[]; real?: Lists; demo?: Lists; settings?: Settings }) => {
  const s = { ...store.get(), ...p }
  store.set({ ...p, lists: merge(s.real, s.demo, s.settings.examples, s.ext) })
}

// ---------- local copy ----------
const KEY = 'lifeos:v1'
const readLocal = (): { real: Lists; settings?: Settings } => {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) return { real: { ...empty(), ...d.real }, settings: d.settings } } catch { /* storage blocked */ }
  return { real: empty() }
}
const writeLocal = () => { try { const { real, settings } = store.get(); localStorage.setItem(KEY, JSON.stringify({ real, settings })) } catch { store.set({ failed: true }) } }

// ---------- hosted copy: one write at a time per document, latest value wins ----------
let db: Db | null = null
let root = ''
const pathOf = (c: Coll, id: string) => `${root}/lists/${c}/${id}`
const queue = new Map<string, object | null>()
const busy = new Set<string>()
async function drain(path: string) {
  if (busy.has(path) || !db) return
  busy.add(path)
  while (queue.has(path)) {
    const v = queue.get(path)!
    try {
      await (v ? db.doc(path).set(v) : db.doc(path).delete())
      if (queue.get(path) === v) queue.delete(path)
      if (!queue.size) store.set({ failed: false })
    } catch {
      if (!store.get().failed) toast('Could not save. Your change is still here.', undefined, 'error')
      store.set({ failed: true })
      break
    }
  }
  busy.delete(path)
}
export const retrySaves = () => { if (store.get().sync === 'local') { store.set({ failed: false }); writeLocal() } else [...queue.keys()].forEach(drain) }
const persist = (path: string, v: object | null) => {
  if (store.get().sync === 'cloud') { queue.set(path, v && JSON.parse(JSON.stringify(v))); void drain(path) } else writeLocal()
}

// ---------- public API ----------
export const setExternal = (ext: Event[]) => put({ ext })
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
type Item<C extends Coll> = Lists[C][number]
export function save<C extends Coll>(c: C, item: Item<C>) {
  const side = item.demo ? 'demo' : 'real'
  const lists = store.get()[side]
  const list = lists[c] as Item<C>[]
  const next = list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
  put({ [side]: { ...lists, [c]: next } })
  if (!item.demo) persist(pathOf(c, item.id), item)
}
export function remove<C extends Coll>(c: C, item: Item<C>) {
  const side = item.demo ? 'demo' : 'real'
  const lists = store.get()[side]
  put({ [side]: { ...lists, [c]: (lists[c] as Item<C>[]).filter((x) => x.id !== item.id) } })
  if (!item.demo) persist(pathOf(c, item.id), null)
}
export function removeWithUndo<C extends Coll>(c: C, item: Item<C>, label: string) {
  remove(c, item)
  toast(label, () => save(c, item))
}
export const setSettings = (p: Partial<Settings>) => {
  const settings = { ...store.get().settings, ...p }
  put({ settings })
  persist(`${root}/settings`, settings)
}
export const setExamples = (on: boolean) => { put({ demo: on ? makeExamples() : empty() }); setSettings({ examples: on }) }
export function eraseAll() {
  const { real } = store.get()
  for (const c of COLLS) for (const it of [...real[c]]) remove(c, it as never)
  put({ demo: empty() })
  // Replaces the whole document, so the profile and everything else in it is gone too.
  const settings = { ...defaults, examples: false }
  put({ settings })
  persist(`${root}/settings`, settings)
}

// ---------- start ----------
const fix = (s: Partial<Settings>): Settings => {
  const known = (s.widgets ?? []).filter((w) => defaultWidgets.some((d) => d.id === w.id))
  return { ...defaults, ...s, look: s.lookSet && s.look ? s.look : defaults.look, widgets: [...known, ...defaultWidgets.filter((d) => !known.some((w) => w.id === d.id))] }
}
const startLocal = () => {
  if (store.get().sync !== 'loading') return
  const l = readLocal()
  store.set({ sync: 'local' })
  const settings = fix(l.settings ?? {})
  put({ real: l.real, settings, demo: settings.examples ? makeExamples() : empty() })
}
/** With `own`, data comes from the app's own accounts. There is then no local copy: health data must not stay on a shared computer. */
export async function startStore(own?: { db: Db; user: User }) {
  if (!own && !window.claude) return startLocal()
  const giveUp = () => { if (store.get().sync === 'loading') { if (own) store.set({ sync: 'blocked' }); else startLocal() } }
  const timer = setTimeout(giveUp, own ? 20_000 : 12_000)
  const [d, user] = own ? [own.db, own.user] : await Promise.all([use<Db>('db'), use<User>('user')])
  const id = d && user ? await user.id().catch(() => null) : null
  if (!d || !id) { clearTimeout(timer); return giveUp() }
  user!.me().then((m) => store.set({ hostName: (m?.name || '').split(' ')[0] })).catch(() => {})
  root = `data/users/${id}`
  const got: Partial<Lists> & { settings?: Settings | null } = {}
  const begin = () => {
    if (db || !('settings' in got) || !COLLS.every((c) => got[c])) return
    clearTimeout(timer)
    db = d
    // Anything written while the private space was unreachable moves over now.
    const local = own ? { real: empty(), settings: undefined } : readLocal()
    const settings = fix(got.settings ?? local.settings ?? {})
    const real = empty() as unknown as Record<Coll, { id: string }[]>
    const moved: [string, object][] = []
    for (const c of COLLS) {
      const have = got[c] as { id: string }[]
      const extra = (local.real[c] as { id: string }[]).filter((x) => !have.some((y) => y.id === x.id))
      extra.forEach((x) => moved.push([pathOf(c, x.id), x]))
      real[c] = [...have, ...extra]
    }
    store.set({ sync: 'cloud', failed: false })
    put({ real: real as unknown as Lists, settings, demo: settings.examples ? makeExamples() : empty() })
    moved.forEach(([p, v]) => persist(p, v))
    try { localStorage.removeItem(KEY) } catch { /* storage blocked */ }
  }
  const bad = () => { if (store.get().sync === 'loading') { clearTimeout(timer); giveUp() } }
  for (const c of COLLS) {
    d.collection(`${root}/lists/${c}`).onSnapshot((s) => {
      if (s.metadata?.fromCache && !db) return
      let rows = s.docs.map((x) => ({ ...x.data(), id: x.id })) as { id: string }[]
      if (!db) { (got as Record<string, unknown>)[c] = rows; return begin() }
      for (const [p, v] of queue) {
        const pre = pathOf(c, '')
        if (!p.startsWith(pre)) continue
        const key = p.slice(pre.length)
        rows = rows.filter((r) => r.id !== key)
        if (v) rows.push(v as { id: string })
      }
      put({ real: { ...store.get().real, [c]: rows } as Lists })
    }, bad)
  }
  d.doc(`${root}/settings`).onSnapshot((s) => {
    if (s.metadata?.fromCache && !db) return
    const v = s.exists ? (s.data() as unknown as Settings) : null
    if (!db) { got.settings = v; return begin() }
    if (v && !queue.has(`${root}/settings`)) put({ settings: fix(v) })
  }, bad)
}
export const useLists = () => store.use().lists
export const useSettings = () => store.use().settings
