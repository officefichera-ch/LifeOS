import { createStore } from './createStore'
import { addDays, hhmm, monday, ymd } from './dates'
import { use } from './host'
import { setExternal, setSettings, store } from './store'
import type { Event } from './types'

/* Google Calendar and Gmail, read through the viewer's own Claude connectors. Nothing is copied into LifeOS storage. */
interface Result { payload?: unknown; content?: { type: string; text?: string }[]; cache?: { storedAt: number } }
type Ev = { type: 'data'; result: Result } | { type: 'error'; error: { code: string; message: string } }
interface Mcp { watchTool(s: string, t: string, i: unknown, h: (e: Ev) => void, o?: object): () => void; invalidate(s?: string): Promise<void> }
export type LinkId = 'calendar' | 'mail'
export interface Mail { id: string; from: string; subject: string; date: string; url: string }
type State = { status: 'off' | 'loading' | 'on' | 'error'; error: string; at: number }
const off: State = { status: 'off', error: '', at: 0 }
export const links = createStore({ avail: 'checking' as 'checking' | 'on' | 'off', calendar: off, mail: off, mails: [] as Mail[], more: false })
export const LINKS: Record<LinkId, { server: string; label: string; what: string }> = {
  calendar: { server: 'Google Calendar', label: 'Google Calendar', what: 'Shows your appointments. LifeOS only reads them.' },
  mail: { server: 'Gmail', label: 'Gmail', what: 'Shows your latest unread mail. The coach never sees it.' },
}
let mcp: Mcp | null = null
let stops: Partial<Record<LinkId, (() => void)[]>> = {}

const why = (code: string, label: string) => {
  switch (code) {
    case 'needs_reauth': return `Sign in to ${label} again in your Claude connector settings.`
    case 'server_not_connected': case 'server_not_found': return `Add ${label} in your Claude connector settings first.`
    case 'not_granted': case 'consent_required': case 'approval_required': return `LifeOS is not allowed to read ${label} yet. Connect it again to allow it.`
    case 'blocked_by_policy': case 'capability_disabled': case 'held_export': case 'self_only': return `${label} is not available for this account.`
    default: return `${label} did not answer. Try again in a moment.`
  }
}
const DENIED = ['needs_reauth', 'server_not_connected', 'server_not_found', 'not_granted', 'consent_required', 'blocked_by_policy', 'capability_disabled', 'held_export', 'self_only', 'user_changed']
const body = (r: Result): Record<string, unknown> => {
  if (r.payload && typeof r.payload === 'object') return r.payload as Record<string, unknown>
  try { return JSON.parse(r.content?.find((c) => c.type === 'text')?.text ?? '{}') } catch { return {} }
}
interface GEvent { id: string; status?: string; summary?: string; location?: string; htmlLink?: string; recurringEventId?: string; transparency?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }
export const toEvent = (g: GEvent): Event | null => {
  if (g.status === 'cancelled' || !g.start || !g.end) return null
  const base = { id: 'g-' + g.id, title: String(g.summary || 'Busy'), kind: 'personal' as const, repeat: 'none' as const, series: !!g.recurringEventId, free: g.transparency === 'transparent', place: g.location ? String(g.location) : undefined, ext: g.htmlLink && /^https:\/\//.test(g.htmlLink) ? g.htmlLink : 'https://calendar.google.com/' }
  if (g.start.date) return { ...base, date: g.start.date, until: addDays(g.end.date ?? addDays(g.start.date, 1), -1), start: '00:00', end: '23:59', allDay: true }
  const a = new Date(g.start.dateTime!), b = new Date(g.end.dateTime!)
  if (isNaN(+a) || isNaN(+b)) return null
  const at = (d: Date) => hhmm(d.getHours() * 60 + d.getMinutes()), same = ymd(a) === ymd(b)
  return { ...base, date: ymd(a), start: at(a), end: same ? at(b) : '23:59' }
}
const patch = (id: LinkId, p: Partial<State>) => links.set({ [id]: { ...links.get()[id], ...p } })
const fail = (id: LinkId, code: string) => {
  patch(id, { status: 'error', error: why(code, LINKS[id].label) })
  if (DENIED.includes(code)) { if (id === 'calendar') setExternal([]); else links.set({ mails: [] }) }
}
function startCalendar() {
  const from = addDays(monday(ymd()), -14), parts = new Map<number, Event[]>()
  // Two-week windows keep every answer well below the connector's page limit.
  stops.calendar = Array.from({ length: 6 }, (_, i) => {
    const a = addDays(from, i * 14)
    return mcp!.watchTool(LINKS.calendar.server, 'list_events', { startTime: a + 'T00:00:00', endTime: addDays(a, 14) + 'T00:00:00', orderBy: 'startTime', pageSize: 250 }, (e) => {
      if (e.type === 'error') return fail('calendar', e.error.code)
      const list = body(e.result).events
      parts.set(i, (Array.isArray(list) ? (list as GEvent[]) : []).flatMap((g) => toEvent(g) ?? []))
      setExternal([...new Map([...parts.values()].flat().map((x) => [x.id, x])).values()])
      patch('calendar', { status: 'on', error: '', at: e.result.cache?.storedAt ?? Date.now() })
    }, { cache: { staleTime: 3e5 }, refetchInterval: 9e5 })
  })
}
function startMail() {
  stops.mail = [mcp!.watchTool(LINKS.mail.server, 'search_threads', { query: 'in:inbox is:unread category:primary', pageSize: 6 }, (e) => {
    if (e.type === 'error') return fail('mail', e.error.code)
    const b = body(e.result), t = Array.isArray(b.threads) ? (b.threads as { id: string; viewUrl?: string; messages?: Record<string, unknown>[] }[]) : []
    links.set({ more: !!b.nextPageToken || t.length > 5, mails: t.slice(0, 5).map((x) => { const m = x.messages?.[x.messages.length - 1] ?? {}, n = m.addressDisplayNames as { emailAddress: string; displayName?: string }[] | undefined
      return { id: x.id, from: String(n?.find((y) => y.emailAddress === m.sender)?.displayName || m.sender || 'Unknown sender'), subject: String(m.subject || 'No subject'), date: String(m.date ?? ''), url: /^https:\/\//.test(x.viewUrl ?? '') ? x.viewUrl! : 'https://mail.google.com/' } }) })
    patch('mail', { status: 'on', error: '', at: e.result.cache?.storedAt ?? Date.now() })
  }, { cache: { staleTime: 3e5 }, refetchInterval: 9e5 })]
}
export function connect(id: LinkId, on: boolean) {
  setSettings({ connect: { ...store.get().settings.connect, [id]: on } })
  stops[id]?.forEach((f) => f()); stops[id] = undefined
  if (!on || !mcp) { patch(id, off); if (id === 'calendar') setExternal([]); else links.set({ mails: [], more: false }); return }
  patch(id, { status: 'loading', error: '' })
  if (id === 'calendar') startCalendar(); else startMail()
}
export async function startLinks() {
  mcp = window.claude ? await use<Mcp>('mcp') : null
  links.set({ avail: mcp ? 'on' : 'off' })
  if (!mcp) return
  const run = () => { const c = store.get().settings.connect; (['calendar', 'mail'] as LinkId[]).forEach((id) => { if (c[id] && !stops[id]) { patch(id, { status: 'loading' }); if (id === 'calendar') startCalendar(); else startMail() } }) }
  if (store.get().sync !== 'loading') return run()
  const t = setInterval(() => { if (store.get().sync !== 'loading') { clearInterval(t); run() } }, 200)
}
