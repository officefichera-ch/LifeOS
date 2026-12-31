import clsx from 'clsx'
import { CalendarDays, Lightbulb, Lock, Mail, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, Chip, Field, Icon, Input, Select, Switch, Textarea } from '../components/ui/controls'
import { WEEKDAYS, fmt } from '../lib/dates'
import { dropHot, useHot } from '../lib/hot'
import { connect, links, LINKS, type LinkId } from '../lib/links'
import { forTopics, topicsOf } from '../lib/skills'
import { DIAGNOSES, emptyProfile, NEEDS, STATUS } from '../lib/needs'
import { setExamples, setSettings, store } from '../lib/store'
import type { Need, Profile } from '../lib/types'
import { ui } from '../lib/ui'
import { useName } from '../components/shell/Shell'

export function Connections() {
  const l = links.use(), { connect: c } = store.use().settings
  if (l.avail === 'off') return <p className="text-sm text-ink-2">Google Calendar and Gmail connect when LifeOS is open in Claude.</p>
  return (
    <ul className="space-y-1">{(['calendar', 'mail'] as LinkId[]).map((id) => (
      <li key={id} className="flex flex-wrap items-center gap-3 py-2">
        <span className="grid h-11 w-11 place-items-center rounded-control bg-raised text-ink-2"><Icon as={id === 'mail' ? Mail : CalendarDays} /></span>
        <div className="flex-[1_1_180px]"><p className="text-sm font-medium">{LINKS[id].label}</p><p role={l[id].status === 'error' ? 'alert' : undefined} className={clsx('text-xs', l[id].status === 'error' ? 'text-error' : 'text-ink-2')}>{c[id] && l[id].status === 'on' ? `Connected, updated at ${fmt(l[id].at, { hour: '2-digit', minute: '2-digit' })}` : c[id] && l[id].error ? l[id].error : LINKS[id].what}</p></div>
        {c[id] && l[id].status === 'error' && <Button onClick={() => connect(id, true)}>Try again</Button>}
        <Button look={c[id] ? 'ghost' : 'secondary'} disabled={l.avail === 'checking'} loading={c[id] && l[id].status === 'loading'} onClick={() => connect(id, !c[id])}>{c[id] ? 'Disconnect' : 'Connect'}</Button>
      </li>
    ))}</ul>
  )
}
const TITLES = ['Welcome', 'Your health', 'What you need', 'Your work', 'Connect your apps', 'What the coach may know']
/** Guided profile. Every step is optional, and each one is saved when the person moves on. */
export function Setup({ first }: { first: boolean }) {
  const s = store.use(), shown = useName(), step = ui.use().setup ?? 0
  const [p, set] = useHot<Profile>('setup', s.settings.profile ?? emptyProfile), [name, setName] = useHot('setupName', shown), [own, setOwn] = useState(''), [err, setErr] = useState('')
  const [keep, setKeep] = useState(false), head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { head.current?.focus(); head.current?.closest('.overflow-y-auto')?.scrollTo(0, 0) }, [step])
  const work = (w: Partial<Profile['work']>) => set({ ...p, work: { ...p.work, ...w } }), flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])
  const add = () => { const v = own.trim(); if (v && !p.diagnoses.some((d) => d.toLowerCase() === v.toLowerCase())) set({ ...p, diagnoses: [...p.diagnoses, v.slice(0, 80)] }); setOwn('') }
  const done = (q: Profile) => { setSettings({ name: name.trim() || undefined, profile: { ...q, done: true } }); if (first && !keep && s.settings.examples) setExamples(false); dropHot('setup'); dropHot('setupName'); ui.set({ setup: null }) }
  const move = (n: number) => {
    let q = p
    if (step === 1 && own.trim()) { q = { ...p, diagnoses: [...p.diagnoses, own.trim().slice(0, 80)] }; set(q); setOwn('') }
    if (step === 3 && ['job', 'apprentice', 'school'].includes(p.work.status) && n > step && !(p.work.end > p.work.start)) return setErr('The end must be later than the start.')
    setErr('')
    setSettings({ name: name.trim() || undefined, profile: q })
    if (n >= TITLES.length) done(q); else ui.set({ setup: n })
  }
  const area = (k: 'health' | 'helps' | 'hard' | 'plan', label: string, ph: string) => <Field label={label}>{(id) => <Textarea id={id} rows={3} placeholder={ph} value={p[k]} onChange={(e) => set({ ...p, [k]: e.target.value })} />}</Field>
  return (
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
      <div className="flex-1 overflow-y-auto"><div className="mx-auto max-w-xl px-4 py-6 sm:py-12">
        <p className="text-sm text-ink-2">Step {step + 1} of {TITLES.length}</p>
        <div aria-hidden className="mt-2 flex gap-1.5">{TITLES.map((t, i) => <span key={t} className={clsx('h-1 flex-1 rounded-full transition duration-card', i < step ? 'bg-violet' : i === step ? 'bg-cyan shadow-glow' : 'bg-line')} />)}</div>
        <h1 ref={head} tabIndex={-1} className="mb-2 mt-6 text-3xl font-bold outline-none">{TITLES[step]}</h1>
        <div className="space-y-5">
          {step === 0 && <><p className="text-ink-2">LifeOS can fit you better when it knows a little about you. You can leave out anything, and change it later in your profile.</p>
            <Field label="What should LifeOS call you?">{(id) => <Input id={id} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <p className="flex gap-3 rounded-control border border-line bg-surface p-4 text-sm text-ink-2"><Icon as={Lock} />{s.sync === 'cloud' ? 'Your answers are saved in your private space. Other people cannot see them, even if you share the app.' : 'Your answers stay in this browser.'}</p></>}
          {step === 1 && <><p className="text-ink-2">Do you have a diagnosis or an experience, such as trauma or bullying, that LifeOS should consider? This is optional. LifeOS does not diagnose or treat.</p>
            <div role="group" aria-label="Diagnoses and experiences" className="flex flex-wrap gap-2">{DIAGNOSES.map((d) => <Chip key={d} on={p.diagnoses.includes(d)} onClick={() => set({ ...p, diagnoses: flip(p.diagnoses, d) })}>{d}</Chip>)}</div>
            {p.diagnoses.some((d) => !DIAGNOSES.includes(d)) && <ul className="flex flex-wrap gap-2">{p.diagnoses.filter((d) => !DIAGNOSES.includes(d)).map((d) => <li key={d}><button type="button" aria-label={`Remove ${d}`} onClick={() => set({ ...p, diagnoses: flip(p.diagnoses, d) })} className="inline-flex min-h-11 items-center gap-2 rounded-control border border-cyan bg-cyan-muted px-4 text-left text-sm font-medium text-cyan [overflow-wrap:anywhere]">{d}<Icon as={X} size={16} /></button></li>)}</ul>}
            {topicsOf(p).length > 0 && <p className="flex gap-3 rounded-control border border-violet/50 bg-violet-muted/60 p-3 text-sm"><Icon as={Lightbulb} className="text-violet-soft" />{forTopics(topicsOf(p)).length} skills fit your choice. You find them on the Skills page, with sources.</p>}
            <Field label="Something else">{(id) => <div className="flex gap-2"><Input id={id} value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} /><Button icon={Plus} disabled={!own.trim()} onClick={add}>Add</Button></div>}</Field>
            {area('health', 'How does it affect your day? (optional)', 'For example: noise makes me tired quickly')}</>}
          {step === 2 && <><p className="text-ink-2">Choose what helps you. Each choice changes how LifeOS works.</p>
            <div className="divide-y divide-subtle card px-4">{(Object.keys(NEEDS) as Need[]).map((n) => <Switch key={n} label={NEEDS[n].label} hint={NEEDS[n].does} on={p.needs.includes(n)} onChange={() => set({ ...p, needs: flip(p.needs, n) })} />)}</div>
            {area('helps', 'What helps you? (optional)', 'For example: a quiet place, clear tasks, music')}{area('hard', 'What is hard for you? (optional)', 'For example: sudden changes, long calls')}
            {area('plan', 'What should you do when it gets too much? (optional)', 'For example: go outside for 10 minutes, then drink water')}
            <Field label="Who can you contact then? (optional)" hint="Shown with your plan on the Energy page. Never sent to the coach.">{(id, d) => <Input id={id} aria-describedby={d} value={p.contact} onChange={(e) => set({ ...p, contact: e.target.value })} />}</Field></>}
          {step === 3 && <><p className="text-ink-2">LifeOS marks your working hours in your day and calendar.</p>
            <Field label="Your situation">{(id) => <Select id={id} value={p.work.status} onChange={(e) => work({ status: e.target.value as Profile['work']['status'] })} options={Object.entries(STATUS)} />}</Field>
            {['job', 'apprentice', 'school'].includes(p.work.status) && <>
              <div className="grid gap-4 sm:grid-cols-2"><Field label={p.work.status === 'school' ? 'School' : 'Company'}>{(id) => <Input id={id} value={p.work.place} onChange={(e) => work({ place: e.target.value })} />}</Field><Field label={p.work.status === 'school' ? 'Subject' : 'Your role'}>{(id) => <Input id={id} value={p.work.role} onChange={(e) => work({ role: e.target.value })} />}</Field></div>
              <Field label="Workload">{(id) => <Select id={id} value={p.work.load} onChange={(e) => work({ load: +e.target.value })} options={[100, 90, 80, 70, 60, 50, 40, 30, 20, 10].map((n) => [String(n), `${n} %`])} />}</Field>
              <div><p className="mb-1.5 text-sm font-medium text-ink-2">Days</p><div role="group" aria-label="Working days" className="grid grid-cols-7 gap-1">{WEEKDAYS.map(([n, l]) => <button key={n} type="button" aria-pressed={p.work.days.includes(n)} onClick={() => work({ days: flip(p.work.days, n) })} className={clsx('h-11 rounded-md border text-sm transition duration-button', p.work.days.includes(n) ? 'border-cyan bg-cyan-muted text-cyan' : 'border-line bg-surface text-ink-2')}>{l}</button>)}</div></div>
              <div className="grid grid-cols-2 gap-4"><Field label="Start">{(id) => <Input id={id} type="time" value={p.work.start} onChange={(e) => work({ start: e.target.value })} />}</Field><Field label="End" error={err}>{(id, d) => <Input id={id} aria-describedby={d} type="time" value={p.work.end} onChange={(e) => work({ end: e.target.value })} />}</Field></div></>}
            {p.work.status && <Field label="What matters at work? (optional)">{(id) => <Textarea id={id} rows={3} placeholder="For example: written instructions, a break every hour" value={p.work.notes} onChange={(e) => work({ notes: e.target.value })} />}</Field>}</>}
          {step === 4 && <><p className="text-ink-2">Bring your calendar and mail into your day. Claude asks you for permission first.</p><div className="card px-4 py-2"><Connections /></div></>}
          {step === 5 && <><p className="text-ink-2">The coach is an AI. It answers better with more details, and it works without them too. What you switch on is sent to Claude when you write to the coach.</p>
            <div className="divide-y divide-subtle card px-4">{(['health', 'work'] as const).map((k) => <Switch key={k} label={k === 'health' ? 'Health and needs' : 'Work'} hint={k === 'health' ? 'Your diagnoses, what helps, what is hard and your plan' : 'Your job, workload and working hours'} on={s.settings.ctx.includes(k)} onChange={() => setSettings({ ctx: flip(s.settings.ctx, k) })} />)}{first && s.settings.examples && <Switch label="Keep the example data for now" hint="You can clear it later" on={keep} onChange={setKeep} />}</div></>}
        </div>
      </div></div>
      <footer className="border-t border-line bg-side/80 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"><div className="mx-auto flex max-w-xl items-center gap-2">
        {step > 0 && <Button look="ghost" onClick={() => move(step - 1)}>Back</Button>}<span className="flex-1" />
        {step < TITLES.length - 1 && <Button look="ghost" onClick={() => done(p)}>{first ? 'Skip the rest' : 'Save and close'}</Button>}
        <Button look="primary" onClick={() => move(step + 1)}>{step === TITLES.length - 1 ? (first ? 'Start LifeOS' : 'Save profile') : 'Continue'}</Button>
      </div></footer>
    </div>
  )
}
