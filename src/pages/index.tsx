import clsx from 'clsx'
import { Clock, Zap, ChevronLeft, ChevronRight, CircleCheck, Copy, Download, LayoutGrid, Pencil, Plus, Search, Target, Activity as Pulse, CalendarPlus, Minus } from 'lucide-react'
import { useState } from 'react'
import { ChartCard, Bars, Lines, S } from '../components/charts'
import { CheckForm } from '../components/forms'
import { bump, lanes, Overview, SidePanel, roughHeight, WIDGET } from '../components/widgets'
import { Button, Field, IconButton, Input, Select, Switch, Textarea, Tabs } from '../components/ui/controls'
import { EventRow, openEvent, TaskRow } from '../components/ui/rows'
import { Card, Empty, Progress, Stat } from '../components/ui/surfaces'
import { useMedia, useName } from '../components/shell/Shell'
import { Avatar, PhotoButtons } from '../components/ui/Avatar'
import { PERSON } from '../lib/person'
import { addDays, fmt, hhmm, hours, mins, monday, parse, relDay, short, ymd } from '../lib/dates'
import { busyHours, byUrgency, eventsOn, mean, timedOn, pattern, r1, series, type Day } from '../lib/derive'
import { account, cloud } from '../lib/account'
import { connect } from '../lib/links'
import { moodAndDid } from '../lib/mood'
import { topicsOf } from '../lib/skills'
import { NEEDS, STATUS, worksOn } from '../lib/needs'
import { Connections } from './Setup'
import { use, type Downloads } from '../lib/host'
import { useHot } from '../lib/hot'
import { eraseAll, save, setExamples, setSettings, store, uid, useLists, useSettings } from '../lib/store'
import { CTX, KINDS } from '../lib/theme'
import type { Ctx, Person, Settings, Task, WidgetPref } from '../lib/types'
import { go, open, toast, ui } from '../lib/ui'

export function Today() {
  const { widgets, panel: wanted, profile, connect: c } = store.use().settings, [all, setAll] = useHot('showAll', false)
  const calm = !!profile?.needs.includes('calm') && !all, panel = wanted && !calm
  const shown = widgets.filter((w) => w.on && (w.id !== 'mail' || c.mail) && (w.id !== 'skills' || topicsOf(profile).length > 0) && (!calm || ['energy', 'schedule', 'tasks'].includes(w.id)))
  const d = useLists(), now = ui.use().now, two = useMedia('(min-width:768px)'), three = useMedia('(min-width:1280px)') && panel
  // Each half card goes to the column with the most room, so no column ends in a large empty area.
  // `ends` is where the columns end, in pixels: left, right, and the side column under the coach.
  const blocks: WidgetPref[][][] = [], side: WidgetPref[] = [], ends = [190, 190, three ? 640 : Infinity]
  for (const w of shown) {
    const h = roughHeight(w.id, d, ymd(now), now) + 12
    if (w.wide || !two) { blocks.push([[w]]); ends[0] = ends[1] = Math.max(ends[0], ends[1]) + h; continue }
    const at = ends.indexOf(Math.min(...ends)); ends[at] += h
    if (at === 2) { side.push(w); continue }
    if (blocks[blocks.length - 1]?.length !== 2) blocks.push([[], []])
    blocks[blocks.length - 1][at].push(w)
  }
  const card = (w: WidgetPref) => { const W = WIDGET[w.id]; return <div key={w.id}><W /></div> }
  return (
    <div className={clsx('-mt-1 grid gap-3 [&_.card>header]:mb-2 [&_.card>header_button]:-my-1.5 [&_.card]:px-4 [&_.card]:py-3 [&_.empty]:py-1', panel && 'xl:grid-cols-[minmax(0,1fr)_320px]')}>
      <div className="space-y-3">
        <Overview />
        {blocks.map((b, i) => b.length === 1 ? card(b[0][0]) : <div key={i} className="grid grid-cols-2 items-start gap-3">{b.map((col, k) => <div key={k} className="space-y-3">{col.map(card)}</div>)}</div>)}
        {!shown.length && <Empty icon={LayoutGrid} title="Your dashboard is empty" body="Switch on the cards you want to see." />}
        <div className="flex justify-center xl:justify-start">{profile?.needs.includes('calm') && <Button look="ghost" onClick={() => setAll(!all)}>{all ? 'Show less' : 'Show everything'}</Button>}<Button look="ghost" icon={LayoutGrid} onClick={() => open({ t: 'widgets' })}>Customize dashboard</Button></div>
      </div>
      {panel && <div className="space-y-3"><SidePanel />{side.map(card)}</div>}
    </div>
  )
}

export function Calendar() {
  const { events } = useLists(), t = ymd(ui.use().now), wideScreen = useMedia('(min-width:1024px)')
  const [view, setView] = useHot<'month' | 'week'>('calView', 'month'), [day, setDay] = useHot('calDay', t)
  const first = day.slice(0, 8) + '01', start = view === 'month' ? monday(first) : monday(day)
  const shift = (n: number) => { if (view === 'week') return setDay(addDays(day, 7 * n)); const d = parse(first); d.setMonth(d.getMonth() + n); setDay(ymd(d)) }
  const weeks = Math.ceil((((parse(first).getDay() + 6) % 7) + new Date(parse(first).getFullYear(), parse(first).getMonth() + 1, 0).getDate()) / 7)
  const cells = Array.from({ length: view === 'month' ? weeks * 7 : 7 }, (_, i) => addDays(start, i))
  const agenda = (d: string) => { const l = eventsOn(events, d); return l.length ? <ol className="-mx-2">{l.map((e) => <EventRow key={e.id} e={e} />)}</ol> : null }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">{view === 'month' ? fmt(day, { month: 'long', year: 'numeric' }) : `${short(start)} – ${short(addDays(start, 6))}`}</h2>
        <span><Tabs label="Calendar view" value={view} onChange={setView} items={[['month', 'Month'], ['week', 'Week']]} /></span>
        <span className="flex"><IconButton icon={ChevronLeft} label={`Previous ${view}`} onClick={() => shift(-1)} /><Button look="ghost" onClick={() => setDay(t)} disabled={day === t}>Today</Button><IconButton icon={ChevronRight} label={`Next ${view}`} onClick={() => shift(1)} /></span>
        <Button look="primary" icon={Plus} className="ml-auto sm:ml-0" onClick={() => open({ t: 'event', item: { date: day } })}>Event</Button>
      </div>
      {view === 'month' ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="!p-2 sm:!p-4">
            <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-xs text-ink-2">{cells.slice(0, 7).map((d) => <span key={d}>{fmt(d, { weekday: 'short' })}</span>)}</div>
            <div className="grid grid-cols-7 gap-1">{cells.map((d) => { const l = eventsOn(events, d), h = busyHours(events, d); return (
              <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={d === day} aria-label={`${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${l.length} events, ${hours(h)} scheduled`}
                className={clsx('flex h-14 flex-col rounded-md border p-1 text-left transition duration-micro sm:h-24 sm:p-2', d === day ? 'border-active bg-cyan-muted bg-nav-active' : 'border-transparent bg-side hover:border-ink-3/50', d.slice(0, 7) !== day.slice(0, 7) && 'opacity-45')}>
                <span className={clsx('grid h-6 w-6 place-items-center rounded-full font-mono text-sm', d === t && 'bg-cyan bg-button font-semibold text-bg')}>{+d.slice(8)}</span>
                <span className="mt-1 hidden flex-1 overflow-hidden text-xs text-ink-2 sm:block">{l.filter((e) => e.repeat === 'none' && !e.series).slice(0, 2).map((e) => <span key={e.id} className="block truncate">{e.title}</span>)}</span>
                <span className="mt-auto h-1 rounded-full bg-line"><span className={clsx('block h-full rounded-full', h > 8 ? 'bg-warning' : 'bg-violet bg-accent')} style={{ width: `${Math.min(100, h * 10)}%` }} /></span>
              </button>) })}</div>
            <p className="px-1 pt-3 text-xs text-ink-2">The bar shows scheduled hours; full is 10 hours. It turns yellow above 8.</p>
          </Card>
          <Card title={relDay(day)} note={`${fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })}, ${hours(busyHours(events, day))} scheduled`}>
            {agenda(day) ?? <Empty icon={CalendarPlus} title="Nothing scheduled" body="This day is free." action={<Button icon={Plus} onClick={() => open({ t: 'event', item: { date: day } })}>Add event</Button>} />}
          </Card>
        </div>
      ) : wideScreen ? <WeekGrid days={cells} t={t} /> : (
        <div className="space-y-3">{cells.map((d) => <Card key={d} title={fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })} note={d === t ? 'Today' : undefined} action={<IconButton icon={Plus} label={`Add event on ${short(d)}`} onClick={() => open({ t: 'event', item: { date: d } })} />}>{agenda(d) ?? <p className="text-sm text-ink-2">Nothing scheduled</p>}</Card>)}</div>
      )}
    </div>
  )
}
function WeekGrid({ days, t }: { days: string[]; t: string }) {
  const { events } = useLists(), { now } = ui.use(), H = 48
  const all = days.map((d) => timedOn(events, d)), whole = days.map((d) => eventsOn(events, d).filter((e) => e.allDay || e.free)), p = store.use().settings.profile
  const from = Math.min(7, ...all.flat().map((e) => Math.floor(mins(e.start) / 60))), to = Math.max(21, ...all.flat().map((e) => Math.ceil(mins(e.end) / 60)))
  const m = new Date(now).getHours() * 60 + new Date(now).getMinutes()
  return (
    <Card className="!p-4">
      <div className="grid grid-cols-[48px_repeat(7,minmax(0,1fr))] gap-x-1">
        <span />{days.map((d) => <p key={d} className={clsx('pb-2 text-center text-sm', d === t ? 'font-semibold text-cyan' : 'text-ink-2')}>{fmt(d, { weekday: 'short', day: 'numeric' })}</p>)}
        {whole.some((l) => l.length) && <><span className="text-xs text-ink-2">All day</span>{whole.map((l, i) => <div key={i} className="space-y-1 pb-2">{l.slice(0, 3).map((e) => <button key={e.id} type="button" onClick={() => openEvent(e)} title={e.title} className={clsx('block w-full truncate rounded-sm border px-1.5 text-left text-xs', KINDS[e.kind].block)}>{e.title}</button>)}{l.length > 3 && <span className="text-xs text-ink-2">+{l.length - 3} more</span>}</div>)}</>}
        <div className="relative" style={{ height: (to - from) * H }}>{Array.from({ length: to - from }, (_, i) => <span key={i} className="absolute -translate-y-1/2 font-mono text-xs text-ink-2" style={{ top: i * H }}>{i ? hhmm((from + i) * 60) : ''}</span>)}</div>
        {days.map((d, i) => { const { rows, n } = lanes(all[i]); return (
          <div key={d} className="relative rounded-md bg-side" style={{ height: (to - from) * H }}>
            {Array.from({ length: to - from }, (_, k) => <button key={k} type="button" aria-label={`Add event ${short(d)} at ${hhmm((from + k) * 60)}`} onClick={() => open({ t: 'event', item: { date: d, start: hhmm((from + k) * 60), end: from + k === 23 ? '23:59' : hhmm((from + k + 1) * 60) } })} className="absolute inset-x-0 border-t border-subtle hover:bg-raised" style={{ top: k * H, height: H }} />)}
            {worksOn(p, parse(d).getDay()) && <span title="Work hours" className="pointer-events-none absolute inset-x-0 border-y border-dashed border-ink-3 bg-raised/50" style={{ top: Math.max(0, mins(p!.work.start) / 60 - from) * H, height: (Math.min(to, mins(p!.work.end) / 60) - Math.max(from, mins(p!.work.start) / 60)) * H }} />}
            {rows.map(({ e, lane }) => <button key={e.id} type="button" onClick={() => openEvent(e)} title={`${e.start}–${e.end} ${e.title}`} className={clsx('absolute overflow-hidden rounded-sm border bg-surface px-1.5 text-left text-xs transition duration-button hover:brightness-125', KINDS[e.kind].block)}
              style={{ top: ((mins(e.start) / 60) - from) * H + 1, height: Math.max(20, ((mins(e.end) - mins(e.start)) / 60) * H - 2), left: `${(lane / n) * 100}%`, width: `${100 / n}%` }}><span className="block truncate font-medium">{e.title}</span><span className="font-mono text-ink-2">{e.start}</span></button>)}
            {d === t && m >= from * 60 && m <= to * 60 && <span aria-hidden className="pointer-events-none absolute inset-x-0 h-0.5 bg-ink" style={{ top: (m / 60 - from) * H }} />}
          </div>) })}
      </div>
    </Card>
  )
}

export function Tasks() {
  const { tasks } = useLists(), t = ymd(ui.use().now)
  const [tab, setTab] = useHot<'open' | 'done'>('taskTab', 'open'), [q, setQ] = useHot('taskQ', ''), [v, set] = useHot('taskNew', ''), [due, setDue] = useHot('taskDue', 'today'), [area, setArea] = useHot<'all' | 'work' | 'private'>('taskArea', 'all')
  const hit = tasks.filter((x) => (area === 'all' || (x.area ?? 'private') === area) && (x.title + ' ' + (x.notes ?? '')).toLowerCase().includes(q.trim().toLowerCase()))
  const openL = hit.filter((x) => !x.done).sort(byUrgency), done = hit.filter((x) => x.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  const groups: [string, Task[]][] = tab === 'done' ? [['Finished', done.slice(0, 60)]] : [['Overdue', openL.filter((x) => x.due && x.due < t)], ['Today', openL.filter((x) => x.due === t)], ['Coming up', openL.filter((x) => x.due && x.due > t)], ['No date', openL.filter((x) => !x.due)]]
  const any = groups.some(([, l]) => l.length)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!v.trim()) return; save('tasks', { id: uid(), title: v.trim(), priority: 'normal', area: area === 'work' ? 'work' : 'private', due: due === 'today' ? t : due === 'tomorrow' ? addDays(t, 1) : undefined, done: false, createdAt: Date.now() }); set(''); setTab('open') }}>
        <Input className="!w-auto flex-[1_1_220px]" aria-label="New task" placeholder="What needs to be done?" value={v} onChange={(e) => set(e.target.value)} />
        <Select aria-label="Due" className="w-36" value={due} onChange={(e) => setDue(e.target.value)} options={[['today', 'Today'], ['tomorrow', 'Tomorrow'], ['none', 'No date']]} />
        <Button type="submit" look="primary" className="flex-1 sm:flex-none" disabled={!v.trim()}>Add task</Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs label="Task list" value={tab} onChange={setTab} items={[['open', `Open ${openL.length}`], ['done', `Done ${done.length}`]]} />
        <span><Tabs label="Area" value={area} onChange={setArea} items={[['all', 'All'], ['work', 'Work'], ['private', 'Private']]} /></span>
        <span className="relative flex-[1_1_160px]"><Search size={16} aria-hidden className="absolute left-3 top-3.5 text-ink-2" /><Input type="search" aria-label="Search tasks" placeholder="Search" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></span>
      </div>
      {groups.filter(([, l]) => l.length).map(([name, l]) => <Card key={name} title={`${name}`} note={`${l.length} ${l.length === 1 ? 'task' : 'tasks'}`} className="!h-auto"><ul className="-mx-2">{l.map((x) => <TaskRow key={x.id} t={x} full />)}</ul></Card>)}
      {!any && <Card><Empty icon={CircleCheck} title={q ? `No task matches “${q}”` : tab === 'done' ? 'Nothing finished yet' : 'No open tasks'} body={q ? 'Try a shorter word.' : tab === 'done' ? 'Finished tasks appear here.' : 'Add one above when something comes up.'} /></Card>}
    </div>
  )
}

export function Energy() {
  const d = useLists(), t = ymd(ui.use().now), days = series(d, addDays(t, -13), 14), pat = pattern(d.checks), known = pat.filter((p) => p.energy !== null)
  const plan = store.use().settings.profile, [all, setAll] = useState(false), log = [...d.checks].sort((a, b) => b.at - a.at)
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card title="How are you right now?" className="lg:col-span-5"><CheckForm inline onSaved={() => {}} /></Card>
      <div className="lg:col-span-7"><ChartCard title="Energy and stress" note="Daily average, last 14 days" series={[S.energy, S.stress]} data={days}><Lines data={days} series={[S.energy, S.stress]} /></ChartCard></div>
      <Card title="Energy by time of day" note="Average of the last 3 weeks" className="lg:col-span-5">
        {known.length ? <ul className="space-y-3">{pat.map((p) => <li key={p.label} className="flex items-center gap-3 text-sm"><span className="w-[11ch] shrink-0 font-mono">{p.label}</span>{p.energy === null ? <span className="text-ink-2">Needs {3 - p.n} more</span> : <><span className="h-2 flex-1 rounded-full bg-line"><span className={clsx('block h-full rounded-full', p.energy === Math.max(...known.map((k) => k.energy!)) ? 'bg-cyan' : 'bg-violet')} style={{ width: `${p.energy * 10}%` }} /></span><span className="w-8 text-right font-mono">{p.energy}</span></>}</li>)}</ul> : <Empty icon={Pulse} title="Not enough check-ins" body="Three check-ins in the same part of the day make a first average." />}
      </Card>
      <div className="lg:col-span-7"><ChartCard title="Sleep" note="Hours per night, last 14 days" series={[S.sleep]} data={days}><Bars data={days} serie={S.sleep} /></ChartCard></div>
      {plan && (plan.plan || plan.contact) && <Card title="When it gets too much" className="lg:col-span-12" action={<Button look="ghost" onClick={() => ui.set({ setup: 2 })}>Edit</Button>}>{plan.plan && <p className="max-w-[65ch] whitespace-pre-wrap">{plan.plan}</p>}{plan.contact && <p className="mt-2 text-ink-2">Person to contact: <span className="text-ink">{plan.contact}</span></p>}</Card>}
      <Card title="Check-ins" note={`${log.length} in total`} className="lg:col-span-12">
        {log.length ? <><ul className="-mx-2 grid lg:grid-cols-2 lg:gap-x-4">{log.slice(0, all ? 200 : 8).map((c) => <li key={c.id}><button type="button" onClick={() => open({ t: 'check', item: c })} className="flex min-h-12 w-full items-center gap-3 rounded-control px-2 text-left text-sm transition duration-micro hover:bg-raised/60">
          <span className="w-28 shrink-0"><span className="block">{relDay(ymd(c.at))}</span><span className="font-mono text-xs text-ink-2">{fmt(c.at, { hour: '2-digit', minute: '2-digit' })}</span></span>
          <span className="shrink-0 text-ink-2">Energy <span className="font-mono text-ink">{c.energy}</span></span><span className="shrink-0 text-ink-2">Stress <span className="font-mono text-ink">{c.stress}</span></span><span className="flex-1 truncate text-ink-2">{[...moodAndDid(c), c.note].filter(Boolean).join(' · ') || (c.sleep !== undefined ? `Sleep ${c.sleep} h` : '')}</span><Pencil size={16} aria-label="Edit" className="shrink-0 text-ink-3" /></button></li>)}</ul>
          {log.length > 8 && <div className="pt-2"><Button look="ghost" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show more'}</Button></div>}</> : <Empty icon={Pulse} title="No check-ins yet" body="Use the form above. Two or three a day give a clear picture." />}
      </Card>
    </div>
  )
}

export function Goals() {
  const { goals } = useLists(), t = ymd(ui.use().now)
  const l = [...goals].sort((a, b) => +(a.current >= a.target) - +(b.current >= b.target) || (a.deadline ?? '9').localeCompare(b.deadline ?? '9'))
  const pace = (g: (typeof goals)[number]) => {
    if (g.current >= g.target) return 'Reached'
    if (!g.deadline) return `${r1(g.target - g.current)} ${g.unit} to go`
    const n = Math.round((+parse(g.deadline) - +parse(t)) / 864e5)
    if (n < 0) return `Deadline passed on ${short(g.deadline)}`
    const w = Math.max(1, n / 7)
    return `${r1((g.target - g.current) / w)} ${g.unit} a week until ${short(g.deadline)}`
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center"><p className="flex-1 text-sm text-ink-2">{goals.filter((g) => g.current >= g.target).length} of {goals.length} reached</p><Button look="primary" icon={Plus} onClick={() => open({ t: 'goal' })}>Goal</Button></div>
      {l.length ? <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{l.map((g) => (
        <li key={g.id}><Card title={g.title} action={<IconButton icon={Pencil} label={`Edit ${g.title}`} onClick={() => open({ t: 'goal', item: g })} />}>
          <p className="display text-3xl font-bold tabular-nums">{g.current}<span className="ml-1 text-sm font-medium tracking-normal text-ink-2">of {g.target} {g.unit}</span></p>
          <div className="my-3"><Progress value={g.current / g.target} label={g.title} /></div><p className="mb-4 text-sm text-ink-2">{pace(g)}</p>
          <div className="mt-auto flex gap-2"><Button icon={Plus} className="flex-1" onClick={() => bump(g, g.step)}>Add {g.step}</Button><Button icon={Minus} aria-label={`Take ${g.step} ${g.unit} off`} disabled={!g.current} onClick={() => bump(g, -g.step)} /></div>
        </Card></li>))}</ul> : <Card><Empty icon={Target} title="No goals yet" body="Pick one thing you can count. Small steps are fine." action={<Button icon={Plus} onClick={() => open({ t: 'goal' })}>Add goal</Button>} /></Card>}
    </div>
  )
}

/** Weekly buckets keep long ranges readable. */
const byWeek = (l: Day[]): Day[] => { const out: Day[] = []; for (let i = 0; i < l.length; i += 7) { const w = l.slice(i, i + 7), av = (k: 'energy' | 'stress' | 'sleep') => r1(mean(w.flatMap((x) => (x[k] === null ? [] : [x[k]!])))); out.push({ date: w[0].date, label: short(w[0].date), energy: av('energy'), stress: av('stress'), sleep: av('sleep'), done: w.reduce((a, x) => a + x.done, 0), hours: r1(w.reduce((a, x) => a + x.hours, 0))! }) } return out }
export function Analytics() {
  const d = useLists(), t = ymd(ui.use().now), [rs, setR] = useHot<'7' | '28' | '91'>('range', '28'), n = +rs
  const cur = series(d, addDays(t, 1 - n), n), prev = series(d, addDays(t, 1 - 2 * n), n), data = n > 28 ? byWeek(cur) : cur, per = n > 28 ? 'week' : 'day'
  const av = (l: Day[], k: 'energy' | 'stress' | 'sleep') => mean(l.flatMap((x) => (x[k] === null ? [] : [x[k]!]))), sum = (l: Day[], k: 'done' | 'hours') => l.reduce((a, x) => a + x[k], 0)
  const delta = (a: number | null, b: number | null) => (a === null || b === null || !b ? 'No earlier data to compare' : Math.abs(a - b) < 0.05 ? 'Same as the period before' : `${a > b ? 'Up' : 'Down'} from ${r1(b)}`)
  return (
    <div className="space-y-4">
      <span className="inline-block"><Tabs label="Period" value={rs} onChange={setR} items={[['7', '7 days'], ['28', '4 weeks'], ['91', '3 months']]} /></span>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Zap} label="Average energy" value={String(r1(av(cur, 'energy')) ?? '–')} unit="/10" change={delta(av(cur, 'energy'), av(prev, 'energy'))} />
        <Stat icon={Pulse} label="Average stress" value={String(r1(av(cur, 'stress')) ?? '–')} unit="/10" change={delta(av(cur, 'stress'), av(prev, 'stress'))} />
        <Stat icon={CircleCheck} label="Tasks done" value={String(sum(cur, 'done'))} change={delta(sum(cur, 'done'), sum(prev, 'done'))} />
        <Stat icon={Clock} label="Scheduled" value={String(Math.round(sum(cur, 'hours')))} unit="h" change={delta(sum(cur, 'hours'), sum(prev, 'hours'))} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="lg:col-span-2"><ChartCard title="Energy and stress" note={`Average per ${per}, scale 1 to 10`} series={[S.energy, S.stress]} data={data}><Lines data={data} series={[S.energy, S.stress]} /></ChartCard></div>
        <ChartCard title="Tasks done" note={`Per ${per}`} series={[S.done]} data={data}><Bars data={data} serie={S.done} /></ChartCard>
        <ChartCard title="Workload" note={`Scheduled hours per ${per}`} series={[S.hours]} data={data}><Bars data={data} serie={S.hours} /></ChartCard>
        <div className="lg:col-span-2"><ChartCard title="Sleep" note={`Average hours per night${n > 28 ? ', by week' : ''}`} series={[S.sleep]} data={data}><Bars data={data} serie={S.sleep} /></ChartCard></div>
      </div>
    </div>
  )
}

/** Personal information. Only changed fields are kept as a draft, so nothing newer gets overwritten. */
function PersonalForm() {
  const { person = {} } = useSettings(), shown = useName(), [draft, set] = useHot<Record<string, string>>('person', {})
  const now: Record<string, string> = { ...person, name: shown, ...draft }, put = (k: string, v: string) => set({ ...draft, [k]: v })
  const submit = () => {
    const next: Person = { ...person }
    for (const k of [...PERSON.map((f) => f.key), 'about'] as (keyof Person)[]) if (k in draft) next[k] = draft[k].trim() || undefined
    setSettings({ person: next, ...('name' in draft ? { name: draft.name.trim() } : {}) }); set({}); toast('Personal information saved')
  }
  return (
    <Card title="Personal information" note="All of this is optional. Only you can see it, and it is not sent to the coach." action={<Button look="ghost" onClick={() => go('profile')}>Open my profile</Button>}>
      <div className="mb-5 flex flex-wrap items-center gap-4"><Avatar name={shown} className="h-20 w-20 text-2xl" /><PhotoButtons /></div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" hint="LifeOS calls you by this name">{(id, d) => <Input id={id} aria-describedby={d} autoComplete="given-name" maxLength={80} value={now.name} onChange={(e) => put('name', e.target.value)} />}</Field>
          {PERSON.map((f) => <Field key={f.key} label={f.label}>{(id) => <Input id={id} type={f.type} autoComplete={f.auto} maxLength={f.type === 'date' ? undefined : f.max} {...(f.type === 'date' ? { min: '1900-01-01', max: ymd() } : {})} value={now[f.key] ?? ''} onChange={(e) => put(f.key, e.target.value)} />}</Field>)}
        </div>
        <Field label="About you">{(id) => <Textarea id={id} rows={3} maxLength={500} placeholder="For example: I like music, astronomy and cooking" value={now.about ?? ''} onChange={(e) => put('about', e.target.value)} />}</Field>
        <Button type="submit" look="primary" disabled={!Object.keys(draft).length}>Save</Button>
      </form>
    </Card>
  )
}
export function Preferences() {
  const s = store.use(), set = s.settings, toggle = (c: Ctx, on: boolean) => setSettings({ ctx: on ? [...set.ctx, c] : set.ctx.filter((x) => x !== c) })
  const text = () => JSON.stringify({ exported: new Date().toISOString(), ...s.real, settings: s.settings }, null, 2)
  const copy = async () => { try { await navigator.clipboard.writeText(text()); toast('Data copied') } catch { toast('Copying was blocked by the browser', undefined, 'error') } }
  const down = async () => {
    if (window.claude) { const d = await use<Downloads>('downloads'); if (!d) return copy(); try { await d.save({ filename: 'lifeos-data.json', data: text() }) } catch { /* declined */ } return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()], { type: 'application/json' })); a.download = 'lifeos-data.json'; a.click(); URL.revokeObjectURL(a.href)
  }
  const { user } = account.use(), p = set.profile
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <PersonalForm />
      <Card title="Health, needs and work" note="Only you can see this." action={<Button onClick={() => ui.set({ setup: 0 })}>Edit</Button>}>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">{([['Health', p?.diagnoses.join(', ')], ['Needs', p?.needs.map((n) => NEEDS[n].label).join(', ')], ['Work', p?.work.status ? [STATUS[p.work.status], p.work.place].filter(Boolean).join(', ') : '']] as const).map(([k, v]) => <div key={k}><dt className="text-ink-2">{k}</dt><dd className="[overflow-wrap:anywhere]">{v || 'Nothing entered'}</dd></div>)}</dl>
      </Card>
      <Card title="Connections" note="LifeOS only reads. Nothing is copied."><Connections /></Card>
      <Card title="Account" note={user ? `Signed in as ${user.email}` : s.sync === 'cloud' ? 'You are signed in through your Claude account. Only you see your data.' : 'This version runs without an account.'}>
        {user && <div className="flex flex-wrap gap-2"><Button onClick={() => cloud().then((c) => c.auth.signOut()).then(() => location.reload(), (e) => toast((e as Error).message, undefined, 'error'))}>Sign out</Button><Button look="danger" onClick={() => open({ t: 'confirm', title: 'Delete your account?', body: 'This deletes your login and all your LifeOS data, including health details. It cannot be undone.', action: 'Delete account', run: () => { cloud().then((c) => c.auth.deleteAccount()).then(() => location.reload(), (e) => toast((e as Error).message, undefined, 'error')) } })}>Delete account</Button></div>}
      </Card>
      <Card title="What the coach may read" note="Applies to your next message">{(Object.keys(CTX) as Ctx[]).map((c) => <Switch key={c} label={CTX[c].label} hint={CTX[c].hint} on={set.ctx.includes(c)} onChange={(v) => toggle(c, v)} />)}</Card>
      <Card title="Display"><Switch label="Coach button on every page" hint="Ask questions, or tell it what to fill in" on={set.companion !== false} onChange={(v) => setSettings({ companion: v })} /><Switch label="High contrast" hint="Brighter text and stronger borders" on={set.look === 'contrast'} onChange={(v) => setSettings({ look: (v ? 'contrast' : 'midnight') as Settings['look'], lookSet: true })} />
        <div className="pt-2"><Button icon={LayoutGrid} onClick={() => { go('today'); open({ t: 'widgets' }) }}>Customize dashboard</Button></div></Card>
      <Card title="Your data" note={s.sync === 'cloud' ? 'Saved to your private space. Other people with a link to this app see only their own data.' : 'Saved in this browser only. Clearing browser data removes it.'}>
        <Switch label="Show example data" hint="Never saved, and never mixed into your export" on={set.examples} onChange={setExamples} />
        <div className="flex flex-wrap gap-2 pt-3"><Button icon={Download} onClick={down}>Download</Button><Button icon={Copy} onClick={copy}>Copy as JSON</Button><Button look="danger" onClick={() => open({ t: 'confirm', title: 'Delete all your data?', body: 'This removes every task, event, check-in, goal and coach chat, and your profile with all health details. It cannot be undone. Download a copy first if you may need it.', action: 'Delete everything', run: () => { connect('calendar', false); connect('mail', false); eraseAll(); toast('All data deleted') } })}>Delete everything</Button></div>
      </Card>
    </div>
  )
}
