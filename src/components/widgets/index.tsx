import clsx from 'clsx'
import { Activity, ArrowRight, CalendarPlus, CircleCheck, ListTodo, MessageSquareText, TrendingDown, TrendingUp, ExternalLink, Info, Lightbulb, Minus, Plus, Send, Sparkles, Target, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { coach, send, writeInsight } from '../../lib/coach'
import { addDays, fmt, hhmm, mins, monday, relDay, ymd } from '../../lib/dates'
import { bestSlot, busyHours, checksOn, eventsOn, freeGap, timedOn, insights, nextEvents, LEVEL, openTasks, overview, pattern, series } from '../../lib/derive'
import { putHot, useHot } from '../../lib/hot'
import { suggest, topicsOf } from '../../lib/skills'
import { save, setSettings, uid, useLists, useSettings } from '../../lib/store'
import { links } from '../../lib/links'
import { worksOn } from '../../lib/needs'
import { KINDS } from '../../lib/theme'
import type { Event, Goal, WidgetId } from '../../lib/types'
import { go, open, toast, ui } from '../../lib/ui'
import { Bars, DAY_FROM, DAY_TO, DayCurve, S } from '../charts'
import { MOODS } from '../../lib/mood'
import { Badge, Button, Icon, IconButton, Input } from '../ui/controls'
import { EventRow, openEvent, TaskRow } from '../ui/rows'
import { Card, Empty, Progress, Ring, Skeleton } from '../ui/surfaces'

const useToday = () => { const { now } = ui.use(); const d = new Date(now); return { now, t: ymd(d), m: d.getHours() * 60 + d.getMinutes() } }
const More = ({ page, label }: { page: Parameters<typeof go>[0]; label: string }) => <IconButton icon={ArrowRight} label={label} onClick={() => go(page)} />

/** Puts each event in the first lane that is free, so overlaps stay visible. */
export const lanes = (l: Event[]) => { const ends: number[] = []; const rows = l.map((e) => { let i = ends.findIndex((x) => x <= mins(e.start)); if (i < 0) i = ends.length; ends[i] = mins(e.end); return { e, lane: i } }); return { rows, n: Math.max(1, ends.length) } }

const Delta = ({ by, good }: { by: number | null; good: 'up' | 'down' }) => by === null ? <span className="text-ink-2">No average yet</span> : Math.abs(by) < 0.1 ? <span className="text-ink-2">As usual</span>
  : <span className={clsx('inline-flex items-center gap-1', (by > 0) === (good === 'up') ? 'text-success' : 'text-warning')}><Icon as={by > 0 ? TrendingUp : TrendingDown} size={16} />{Math.abs(by)} {by > 0 ? 'above' : 'below'} average</span>
const tile = 'card card-hover press flex w-full flex-col gap-1.5 !px-3 text-left sm:!px-4 lg:!px-3'
/** Key numbers and quick actions. Always first on the dashboard. */
export function Overview() {
  const d = useLists(), { t } = useToday(), o = overview(d, t), slept = o.nights[6].sleep, max = Math.max(8, ...o.nights.map((n) => n.sleep ?? 0)), now = checksOn(d.checks, t), mood = now.filter((c) => c.mood).pop()?.mood, did = [...new Set(now.flatMap((c) => c.did ?? []))]
  const gauge = (k: 'energy' | 'stress', label: string, by: number | null, good: 'up' | 'down') => (
    <button type="button" className={tile} onClick={() => open({ t: 'check' })} aria-label={`${label}: ${o.last ? `${o.last[k]} of 10, ${LEVEL(o.last[k])}` : 'no check-in today'}. Check in`}>
      <span className="text-sm font-medium text-ink-2">{label}</span>
      <span className="my-auto flex items-center gap-1.5 sm:gap-3 lg:gap-1.5"><Ring value={o.last?.[k] ?? null} tone={k} small /><span className="display flex-1 text-lg font-semibold">{o.last ? LEVEL(o.last[k]) : 'Check in'}</span></span>
      <span className="block text-xs">{o.last ? <Delta by={by} good={good} /> : <span className="text-ink-2">Nothing yet today</span>}</span>
    </button>
  )
  return (
    <section aria-label="Overview" className="grid gap-3 lg:grid-cols-2">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-span-2">
        {gauge('energy', 'Energy', o.energyVs, 'up')}{gauge('stress', 'Stress', o.stressVs, 'down')}
        <button type="button" className={tile} onClick={() => go('energy')} aria-label={`Sleep: ${slept === null ? 'not entered' : `${slept} hours`}. Open energy`}>
          <span className="text-sm font-medium text-ink-2">Sleep last night</span>
          <span className="display text-3xl font-bold tabular-nums">{slept ?? '–'}<span className="ml-1 text-sm font-medium tracking-normal text-ink-2">hours</span></span>
          <span aria-hidden className="mt-auto flex h-6 items-end gap-1.5">{o.nights.map((n, i) => <span key={n.date} className={clsx('flex-1 rounded-sm', n.sleep === null ? 'bg-line' : i === 6 ? 'bg-violet-soft' : 'bg-violet/60')} style={{ height: n.sleep === null ? 4 : `${(n.sleep / max) * 100}%` }} />)}</span>
        </button>
        <button type="button" className={tile} onClick={() => go('tasks')} aria-label={`Tasks today: ${o.done} of ${o.total} done. Open tasks`}>
          <span className="text-sm font-medium text-ink-2">Tasks today</span>
          <span className="display text-3xl font-bold tabular-nums">{o.done}<span className="ml-1 text-sm font-medium tracking-normal text-ink-2">of {o.total} done</span></span>
          <span className="mt-auto block w-full space-y-1.5"><span className="block text-xs text-ink-2">{!o.total ? 'Nothing planned' : o.done === o.total ? 'All done' : `${o.total - o.done} still open`}</span><Progress value={o.total ? o.done / o.total : 0} label="Tasks done today" /></span>
        </button>
      </div>
      <button type="button" className={clsx(tile, 'justify-center !gap-1 !py-2')} onClick={() => open({ t: 'check', item: o.last && !o.last.demo ? o.last : undefined })}>
        <span className="text-sm font-medium text-ink-2">Mood and activities today</span>
        <span className="flex flex-wrap items-center gap-2"><span className="display text-lg font-semibold">{mood ? MOODS[mood - 1] : 'Add your mood'}</span>{did.length ? did.map((a) => <Badge key={a} tone="info">{a}</Badge>) : <span className="text-xs text-ink-2">No activities yet</span>}</span>
      </button>
      <div role="group" aria-label="Quick actions" className="grid grid-cols-4 gap-2">
        {([['Check in', Activity, () => open({ t: 'check' })], ['Task', ListTodo, () => open({ t: 'task', item: { due: t } })], ['Event', CalendarPlus, () => open({ t: 'event', item: { date: t } })], ['Coach', MessageSquareText, () => go('coach')]] as const).map(([l, I, f], i) => (
          <button key={l} type="button" onClick={f} className={clsx('press flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-control text-sm font-semibold sm:min-h-12 sm:flex-row sm:gap-2 lg:flex-col lg:gap-0.5', i ? 'border border-line bg-surface hover:border-active hover:bg-raised' : 'bg-cyan bg-button text-bg hover:shadow-glow hover:brightness-105')}><Icon as={I} className={i ? 'text-cyan' : ''} />{l}</button>
        ))}
      </div>
    </section>
  )
}
function EnergyDay() {
  const d = useLists(), { t, m, now } = useToday()
  const mine = checksOn(d.checks, t), best = bestSlot(d.checks)
  const usual = pattern(d.checks).filter((p) => p.energy !== null).map((p) => ({ h: (p.from + p.to) / 2, usual: p.energy! }))
  const today = mine.map((c) => { const x = new Date(c.at); return { h: x.getHours() + x.getMinutes() / 60, today: c.energy } }).filter((x) => x.h >= DAY_FROM)
  const data = [...usual, ...today].sort((a, b) => a.h - b.h)
  const pct = (min: number) => ((Math.max(DAY_FROM * 60, min) - DAY_FROM * 60) / ((DAY_TO - DAY_FROM) * 60)) * 100
  const p = useSettings().profile, work = worksOn(p, new Date(now).getDay()) ? p!.work : null
  const { rows, n } = lanes(timedOn(d.events, t).filter((e) => mins(e.end) > DAY_FROM * 60))
  return (
    <section className="card card-hover">
      <header>
        <div className="flex items-center gap-4"><h2 className="flex-1 text-lg font-semibold">Your day</h2>{data.length > 0 && <p aria-hidden className="flex gap-4 text-xs text-ink-2"><span className="flex items-center gap-2"><span className="h-[3px] w-4 rounded-full bg-cyan" />Today</span><span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dotted border-ink-2" />Usual</span></p>}</div>
        <p className="text-sm text-ink-2">{best ? <>You usually have the most energy around <span className="whitespace-nowrap font-medium text-ink">{best.label}</span></> : 'After a few check-ins you see when your energy is highest'}</p>
      </header>
      {data.length ? <div className="mt-2 h-28 sm:h-32" role="img" aria-label={`Energy today: ${today.map((x) => `${x.today} at ${hhmm(x.h * 60)}`).join(', ') || 'no check-in yet'}`}><DayCurve data={data} now={m / 60} /></div> : <div className="h-3" />}
      <ol aria-label="Today’s events on the same time line" className="relative mt-1 border-t border-line" style={{ height: n * 30 + 6 }}>
        {work && <li className="absolute inset-y-0 border-x border-dashed border-ink-3 bg-raised/60" style={{ left: `${pct(mins(work.start))}%`, width: `${pct(mins(work.end)) - pct(mins(work.start))}%` }}><span className="sr-only">Work hours {work.start} to {work.end}</span></li>}
        {rows.map(({ e, lane }) => { const w = pct(mins(e.end)) - pct(mins(e.start)); return (
          <li key={e.id} className="absolute" style={{ left: `${pct(mins(e.start))}%`, width: `${w}%`, top: lane * 30 + 5 }}>
            <button type="button" onClick={() => openEvent(e)} aria-label={`${e.title}, ${e.start} to ${e.end}`} title={`${e.start}–${e.end} ${e.title}`} className={clsx('block h-[26px] w-full overflow-hidden rounded-md border px-1.5 text-left text-xs transition duration-button hover:brightness-125', KINDS[e.kind].block, mins(e.end) <= m && 'opacity-50')}>{w > 9 && <span className="block truncate">{e.title}</span>}</button>
          </li>) })}
        {m >= DAY_FROM * 60 && <li aria-hidden className="absolute inset-y-0 w-px bg-ink" style={{ left: `${pct(m)}%` }} />}
      </ol>
      <div aria-hidden className="relative h-5 font-mono text-xs text-ink-2">{[6, 9, 12, 15, 18, 21, 24].map((h) => <span key={h} className={clsx('absolute', h === 6 ? '' : h === 24 ? '-translate-x-full' : '-translate-x-1/2')} style={{ left: `${pct(h * 60)}%` }}>{String(h).padStart(2, '0')}</span>)}</div>
      {work && <p className="mt-1 text-xs text-ink-2">Dashed box: work, {work.start} to {work.end}</p>}
    </section>
  )
}
function Schedule() {
  const { events } = useLists(), { t, m } = useToday(), l = eventsOn(events, t)
  return (
    <Card title="Daily schedule" note={l.length ? `${busyHours(events, t).toFixed(1).replace('.0', '')} h scheduled` : undefined} action={<IconButton icon={Plus} label="Add event" onClick={() => open({ t: 'event', item: { date: t } })} />}>
      {l.length ? <ol className="-mx-2 space-y-0.5">{l.map((e) => <EventRow key={e.id} e={e} tight past={!e.allDay && mins(e.end) <= m} live={!e.allDay && mins(e.start) <= m && mins(e.end) > m} />)}</ol> : <Empty icon={CalendarPlus} title="A free day" body="Nothing is scheduled today." />}
    </Card>
  )
}
function Upcoming() {
  const { events } = useLists(), { now, t } = useToday(), l = nextEvents(events, now, 14, (e) => e.repeat === 'none' && !e.series).filter((x) => x.date > t).slice(0, 5)
  return <Card title="Upcoming appointments" action={<More page="calendar" label="Open calendar" />}>{l.length ? <ol className="-mx-2">{l.map(({ e, date }) => <EventRow key={e.id + date} e={e} date={date} tight />)}</ol> : <Empty icon={CalendarPlus} title="Nothing in the next 14 days" body="Single events appear here. Repeating ones stay in the calendar." />}</Card>
}
function Tasks() {
  const { tasks } = useLists(), { t } = useToday(), l = openTasks(tasks), done = tasks.filter((x) => x.done && x.doneAt && ymd(x.doneAt) === t).length
  const [v, set] = useHot('quick', '')
  return (
    <Card title="Tasks" note={`${l.length} open, ${done} done today`} action={<More page="tasks" label="Open all tasks" />}>
      <form className="mb-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { save('tasks', { id: uid(), title: v.trim(), priority: 'normal', due: t, done: false, createdAt: Date.now() }); set(''); toast('Task added for today') } }}>
        <Input aria-label="New task for today" placeholder="Add a task for today" value={v} onChange={(e) => set(e.target.value)} /><Button type="submit" disabled={!v.trim()}>Add</Button>
      </form>
      {l.length ? <ul className="-mx-2 md:[&>li]:-my-1">{l.slice(0, 5).map((x) => <TaskRow key={x.id} t={x} />)}</ul> : <Empty icon={CircleCheck} title="All done" body="There are no open tasks." />}
    </Card>
  )
}
const toneIcon = { good: [CircleCheck, 'text-success'], watch: [TriangleAlert, 'text-warning'], info: [Info, 'text-violet-soft'] } as const
function Insights() {
  const d = useLists(), { insight } = useSettings(), { avail } = coach.use(), l = insights(d).slice(0, 3)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const run = async () => { setBusy(true); setErr(''); try { setSettings({ insight: { text: await writeInsight(), at: Date.now() } }) } catch (e) { setErr((e as Error).message) } setBusy(false) }
  return (
    <Card title="Insights" note="Calculated from your own entries">
      {l.length ? <ul className="space-y-2">{l.map((i) => { const [I, c] = toneIcon[i.tone]; return <li key={i.id} className="flex gap-3"><Icon as={I} className={clsx('mt-0.5', c)} /><div><p className="text-sm font-medium">{i.title}</p><p className="text-sm text-ink-2">{i.body}</p></div></li> })}</ul>
        : <Empty icon={Sparkles} title="Patterns need a little data" body="Check in for about a week to see what affects your energy." />}
      {insight && Date.now() - insight.at < 1728e5 && <div className="mt-4 rounded-control border border-violet/40 bg-violet-muted/60 p-3"><p className="text-sm">{insight.text}</p><p className="mt-1 text-xs text-ink-2">Written by AI, {relDay(ymd(insight.at)).toLowerCase()} at {fmt(insight.at, { hour: '2-digit', minute: '2-digit' })}</p></div>}
      {err && <p role="alert" className="mt-3 text-sm text-error">{err}</p>}
      {avail === 'on' && <div className="mt-auto pt-3"><Button icon={Sparkles} loading={busy} onClick={run}>{busy ? 'Reading your data' : 'Write an AI insight'}</Button></div>}
    </Card>
  )
}
export const bump = (g: Goal, by: number) => { const current = Math.max(0, Math.round((g.current + by) * 100) / 100); save('goals', { ...g, current }); if (by > 0 && current >= g.target && g.current < g.target) toast(`Goal reached: ${g.title}`) }
function Goals() {
  const { goals } = useLists(), l = [...goals].sort((a, b) => +(a.current >= a.target) - +(b.current >= b.target)).slice(0, 4)
  return (
    <Card title="Goals" action={<More page="goals" label="Open goals" />}>
      {l.length ? <ul className="space-y-1">{l.map((g) => (
        <li key={g.id} className="flex items-center gap-1"><div className="flex-1"><p className="mb-1.5 flex justify-between gap-2 text-sm"><span className="font-medium">{g.title}</span><span className="shrink-0 font-mono text-ink-2">{g.current}/{g.target}</span></p><Progress value={g.current / g.target} label={g.title} /></div>
          <IconButton icon={Minus} label={`Take ${g.step} ${g.unit} off ${g.title}`} side="top" disabled={!g.current} onClick={() => bump(g, -g.step)} className="ml-1" /><IconButton icon={Plus} label={`Add ${g.step} ${g.unit} to ${g.title}`} side="top" onClick={() => bump(g, g.step)} /></li>
      ))}</ul> : <Empty icon={Target} title="No goals yet" body="Choose one thing you can count, such as books or kilometres." action={<Button icon={Plus} onClick={() => open({ t: 'goal' })}>Add goal</Button>} />}
    </Card>
  )
}
function Weekly() {
  const d = useLists(), { t } = useToday(), w = series(d, monday(t), 7)
  return (
    <Card title="This week" note={`${w.reduce((a, x) => a + x.done, 0)} tasks done, ${Math.round(w.reduce((a, x) => a + x.hours, 0))} h scheduled`} action={<More page="analytics" label="Open analytics" />}>
      <p className="text-sm text-ink-2">Scheduled hours per day</p>
      <div className="mt-1 h-28" role="img" aria-label={'Scheduled hours: ' + w.map((x) => `${x.label} ${x.hours}`).join(', ')}><Bars data={w} serie={S.hours} /></div>
    </Card>
  )
}
function MailList() {
  const { mails, more, mail } = links.use()
  return (
    <Card title="Unread mail" note={mail.status === 'on' ? (more ? 'The newest 5' : `${mails.length} unread`) : undefined}>
      {mail.status === 'error' ? <p role="alert" className="text-sm text-ink-2">{mail.error}</p> : mail.status === 'loading' ? <div role="status" aria-label="Loading mail" className="space-y-2"><Skeleton className="h-10 !bg-raised" /><Skeleton className="h-10 !bg-raised" /></div>
        : mails.length ? <ul className="-mx-2">{mails.map((x) => <li key={x.id}><a href={x.url} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-3 rounded-control px-2 py-1.5 transition duration-micro hover:bg-raised/60"><span className="flex-1"><span className="block truncate text-sm font-medium">{x.subject}</span><span className="block truncate text-xs text-ink-2">{x.from}{Date.parse(x.date) ? `, ${relDay(ymd(Date.parse(x.date)))}` : ''}</span></span><Icon as={ExternalLink} size={16} className="text-ink-2" /></a></li>)}</ul> : <Empty icon={CircleCheck} title="No unread mail" body="Your main inbox is clear." />}
    </Card>
  )
}
function SkillNow() {
  const d = useLists(), { profile, skills } = useSettings(), { now } = useToday(), s = suggest(d, topicsOf(profile), skills, now)
  if (!s) return <></>
  return (
    <Card title="Skill for now" action={<More page="skills" label="Open all skills" />}>
      <p className="display text-xl font-semibold">{s.skill.title}</p><p className="mt-1 text-sm text-ink-2">{s.because}</p>
      <p className="mt-2 text-sm"><span className="text-ink-2">First step: </span>{s.skill.steps[0]}</p>
      <div className="mt-3"><Button icon={Lightbulb} onClick={() => { putHot('skillOpen', s.skill.id); go('skills') }}>Show this skill</Button></div>
    </Card>
  )
}
/** Rough card heights in pixels. Only used to give each card the emptiest column. */
const rows = (n: number, most: number, each: number) => 80 + each * Math.max(1.5, Math.min(n, most))
export const roughHeight = (id: WidgetId, d: ReturnType<typeof useLists>, t: string, now: number) => ({
  energy: 270, weekly: 210, skills: 190, insights: 90 + 76 * Math.max(1, Math.min(3, insights(d).length)), mail: rows(links.get().mails.length, 5, 48),
  schedule: rows(eventsOn(d.events, t).length, 99, 42), upcoming: rows(nextEvents(d.events, now, 14, (e) => e.repeat === 'none' && !e.series).filter((x) => x.date > t).length, 5, 42),
  tasks: 48 + rows(openTasks(d.tasks).length, 5, 38), goals: rows(d.goals.length, 4, 48),
})[id]
export const WIDGET: Record<WidgetId, () => JSX.Element> = { energy: EnergyDay, schedule: Schedule, upcoming: Upcoming, tasks: Tasks, insights: Insights, goals: Goals, weekly: Weekly, mail: MailList, skills: SkillNow }

// ---------- side panel ----------
function AskCoach() {
  const { avail, live } = coach.use(), [v, set] = useHot('ask', '')
  const ask = (q: string) => { if (!q.trim()) return; coach.set({ chatId: '' }); go('coach'); void send(q.trim()); set('') }
  return (
    <section className="card relative overflow-hidden md:row-span-2 md:self-start xl:row-span-1">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 bg-[radial-gradient(closest-side,rgb(var(--violet)/.35),transparent)]" />
      <h2 className="flex items-center gap-3 text-lg font-semibold"><span aria-hidden className="orb h-8 w-8" />AI Coach</h2>
      {avail === 'off' ? <p className="mt-1 text-sm text-ink-2">The coach works when LifeOS is open in Claude and you allow it.</p> : <>
        <p className="mt-1 text-sm text-ink-2">Knows your schedule, tasks and energy. You choose what it reads.</p>
        <div className="mt-2 flex flex-col gap-1.5">{['Plan the rest of my day', 'What should I do first?', 'Where can I take a break?'].map((q) => <button key={q} type="button" disabled={avail !== 'on' || !!live} onClick={() => ask(q)} className="press min-h-11 rounded-control border border-line bg-side md:min-h-9 px-3 text-left text-sm hover:border-active hover:bg-raised disabled:opacity-50">{q}</button>)}</div>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(v) }}><Input aria-label="Ask the coach" placeholder="Ask anything" value={v} onChange={(e) => set(e.target.value)} /><IconButton type="submit" icon={Send} label="Send to coach" disabled={!v.trim() || avail !== 'on' || !!live} className="border border-line" /></form></>}
    </section>
  )
}
function Recommend() {
  const d = useLists(), { t, m } = useToday(), best = bestSlot(d.checks), task = openTasks(d.tasks).sort((a, b) => +(b.priority === 'high') - +(a.priority === 'high'))[0]
  let body = 'Add a task, and LifeOS looks for a good free hour for it.', act: null | { date: string; at: number } = null
  if (task) {
    const [a, b] = best ? [best.from, Math.min(24, best.to)] : [8, 20]
    for (let i = 0; i < 4 && !act; i++) { const date = addDays(t, i), at = freeGap(d.events, date, a, b, 60, i ? 0 : m); if (at !== null) act = { date, at } }
    body = act ? `“${task.title}” fits ${relDay(act.date).toLowerCase()} from ${hhmm(act.at)} to ${hhmm(act.at + 60)}. ${best ? 'You are free, and your energy is usually highest then.' : 'You are free at that time.'}` : `No free hour for “${task.title}” in your best time during the next days. Moving one event would make room.`
  }
  return (
    <Card title="Suggested next step">
      <p className="text-sm text-ink-2">{body}</p>
      <div className="mt-3">{task && act ? <Button icon={CalendarPlus} onClick={() => open({ t: 'event', item: { title: task.title, date: act!.date, start: hhmm(act!.at), end: hhmm(act!.at + 60) } })}>Reserve this hour</Button> : task ? <Button onClick={() => go('calendar')}>Open calendar</Button> : <Button icon={Plus} onClick={() => open({ t: 'task' })}>Add task</Button>}</div>
    </Card>
  )
}
function Important() {
  const { events } = useLists(), { now } = useToday(), l = nextEvents(events, now, 30, (e) => !!e.important).slice(0, 3)
  return <Card title="Important soon">{l.length ? <ol className="-mx-2">{l.map(({ e, date }) => <EventRow key={e.id + date} e={e} date={date} plain tight />)}</ol> : <p className="text-sm text-ink-2">Mark an event as important to keep it in view here.</p>}</Card>
}
export const SidePanel = () => <aside aria-label="Coach and suggestions" className="grid content-start gap-3 md:grid-cols-2 xl:grid-cols-1"><AskCoach /><Recommend /><Important /></aside>
