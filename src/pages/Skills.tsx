import clsx from 'clsx'
import { Bookmark, BookmarkCheck, ChevronDown, Copy, Phone, TriangleAlert, Maximize2, Minus, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge, Button, Checkbox, Chip, Field, Switch, Icon, IconButton, Input, Select, Textarea } from '../components/ui/controls'
import { Card, Empty, Modal, Progress } from '../components/ui/surfaces'
import { addDays, fmt, hhmm, mins, relDay, ymd } from '../lib/dates'
import { freeGap } from '../lib/derive'
import { putHot, useHot } from '../lib/hot'
import { broad, careFor, COMBOS, combosOf, emptySkills, search, EVIDENCE, forTopics, score, suggest, TOPICS, topicsOf, unknown, type Evidence, type Skill } from '../lib/skills'
import { save, setSettings, store, uid, useLists, useSettings } from '../lib/store'
import { startTimer } from '../lib/timer'
import type { Event, SkillData, Topic } from '../lib/types'
import { go, open, toast, ui } from '../lib/ui'

const useData = () => ({ ...emptySkills, ...useSettings().skills })
const update = (p: Partial<SkillData>) => setSettings({ skills: { ...emptySkills, ...store.get().settings.skills, ...p } })
/** Opens a new event in the next free gap, so the person only has to confirm. */
const plan = (title: string, min: number, kind: Event['kind']) => {
  const l = store.get().lists.events, d = new Date(), t = ymd(d), now = d.getHours() * 60 + d.getMinutes()
  const today = freeGap(l, t, 7, 21, min, now), at = today ?? freeGap(l, addDays(t, 1), 9, 21, min) ?? 540
  open({ t: 'event', item: { title, date: today === null ? addDays(t, 1) : t, start: hhmm(at), end: hhmm(at + min), kind } })
}
function Split() {
  const [f, set] = useHot('split', { task: '', a: '', b: '', c: '' }), steps = [f.a, f.b, f.c].map((x) => x.trim()).filter(Boolean)
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!steps.length) return; const t = ymd(), n = Date.now(); steps.forEach((s, i) => save('tasks', { id: uid(), title: s, notes: f.task.trim() ? `Step ${i + 1} of: ${f.task.trim()}` : undefined, due: t, priority: i ? 'normal' : 'high', done: false, createdAt: n + i })); set({ task: '', a: '', b: '', c: '' }); toast(steps.length === 1 ? '1 step added to today' : `${steps.length} steps added to today`) }}>
      <Field label="The big task">{(id) => <Input id={id} placeholder="Finish the report" value={f.task} onChange={(e) => set({ ...f, task: e.target.value })} />}</Field>
      <Field label="First step, two minutes">{(id) => <Input id={id} placeholder="Open the document" value={f.a} onChange={(e) => set({ ...f, a: e.target.value })} />}</Field>
      <Field label="Second step">{(id) => <Input id={id} value={f.b} onChange={(e) => set({ ...f, b: e.target.value })} />}</Field>
      <Field label="Third step">{(id) => <Input id={id} value={f.c} onChange={(e) => set({ ...f, c: e.target.value })} />}</Field>
      <Button type="submit" look="primary" disabled={!steps.length}>Add steps to today</Button>
    </form>
  )
}
const Minutes = ({ label, name, options, next }: { label: string; name: string; options: number[]; next?: { label: string; min: number } }) => (
  <div><p className="mb-2 text-sm text-ink-2">{label}</p><div className="flex flex-wrap gap-2">{options.map((m, i) => <Button key={m} look={i ? 'secondary' : 'primary'} onClick={() => startTimer(name, m, next)}>{m} min</Button>)}</div></div>
)
function Plans() {
  const { plans } = useData(), [f, set] = useHot('ifthen', { when: '', then: '' })
  return (
    <div className="space-y-3">
      {plans.length > 0 && <ul className="space-y-2">{plans.map((p) => <li key={p.id} className="flex items-center gap-2 rounded-control border border-line bg-side pl-3"><p className="flex-1 py-2 text-sm [overflow-wrap:anywhere]"><span className="text-ink-2">If</span> {p.when}, <span className="text-ink-2">then</span> {p.then}.</p><IconButton icon={Trash2} label="Delete plan" side="top" onClick={() => { update({ plans: plans.filter((x) => x.id !== p.id) }); toast('Plan deleted', () => update({ plans })) }} /></li>)}</ul>}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.when.trim() || !f.then.trim()) return; update({ plans: [...plans, { id: uid(), when: f.when.trim(), then: f.then.trim() }] }); set({ when: '', then: '' }); toast('Plan saved') }}>
        <Field label="If">{(id) => <Input id={id} placeholder="I sit down at my desk" value={f.when} onChange={(e) => set({ ...f, when: e.target.value })} />}</Field>
        <Field label="Then">{(id) => <Input id={id} placeholder="I open my task list" value={f.then} onChange={(e) => set({ ...f, then: e.target.value })} />}</Field>
        <Button type="submit" look="primary" disabled={!f.when.trim() || !f.then.trim()}>Save plan</Button>
      </form>
    </div>
  )
}
function Energy() {
  const { energy, limit } = useData(), t = ymd(), [f, set] = useHot('budget', { name: '', pts: '-3' })
  const spent = Math.max(0, -energy.filter((x) => x.day === t).reduce((a, x) => a + x.pts, 0))
  return (
    <div className="space-y-4">
      <div><p className="mb-2 flex items-center justify-between text-sm"><span className="text-ink-2">Used today</span><span className="font-mono">{spent} of {limit}</span></p><Progress value={spent / limit} label="Energy used today" budget />{spent > limit && <p role="status" className="mt-2 text-sm text-warning">This is more than your limit. What can wait until tomorrow?</p>}</div>
      <div className="flex items-center gap-1 text-sm"><span className="flex-1 text-ink-2">My limit per day</span><IconButton icon={Minus} label="Lower limit" side="top" disabled={limit <= 1} onClick={() => update({ limit: limit - 1 })} /><span className="w-8 text-center font-mono">{limit}</span><IconButton icon={Plus} label="Raise limit" side="top" onClick={() => update({ limit: limit + 1 })} /></div>
      {energy.length > 0 && <div><p className="mb-2 text-sm text-ink-2">Tap what is part of today</p><ul className="space-y-2">{energy.map((x) => <li key={x.id} className="flex items-center gap-1">
        <button type="button" aria-pressed={x.day === t} onClick={() => update({ energy: energy.map((y) => (y.id === x.id ? { ...y, day: y.day === t ? undefined : t } : y)) })} className={clsx('press flex min-h-11 flex-1 items-center gap-3 rounded-control border px-3 text-left text-sm', x.day === t ? 'border-active bg-cyan-muted' : 'border-line bg-side')}><span className="flex-1 [overflow-wrap:anywhere]">{x.name}</span><span className="font-mono">{x.pts > 0 ? `+${x.pts}` : x.pts}</span></button>
        <IconButton icon={Trash2} label={`Delete ${x.name}`} side="top" onClick={() => { update({ energy: energy.filter((y) => y.id !== x.id) }); toast('Activity deleted', () => update({ energy })) }} /></li>)}</ul></div>}
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim()) return; update({ energy: [...energy, { id: uid(), name: f.name.trim(), pts: +f.pts, day: t }] }); set({ ...f, name: '' }) }}>
        <div className="flex-[1_1_160px]"><Field label="Activity">{(id) => <Input id={id} placeholder="Meeting" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} />}</Field></div>
        <div className="flex-[1_1_150px]"><Field label="Energy">{(id) => <Select id={id} value={f.pts} onChange={(e) => set({ ...f, pts: e.target.value })} options={[['-5', 'Takes a lot'], ['-3', 'Takes some'], ['-1', 'Takes a little'], ['1', 'Gives a little'], ['3', 'Gives some'], ['5', 'Gives a lot']]} />}</Field></div>
        <Button type="submit" look="primary" disabled={!f.name.trim()}>Add</Button>
      </form>
    </div>
  )
}
function NeedCard() {
  const { card } = useData(), [v, set] = useHot('card', card), [big, setBig] = useState(false)
  return (
    <div className="space-y-3">
      <Field label="My card">{(id) => <Textarea id={id} rows={4} maxLength={400} value={v} onChange={(e) => set(e.target.value)} />}</Field>
      <div className="flex flex-wrap gap-2"><Button look="primary" icon={Maximize2} disabled={!v.trim()} onClick={() => setBig(true)}>Show large</Button><Button disabled={v === card || !v.trim()} onClick={() => { update({ card: v.trim() }); toast('Card saved') }}>Save card</Button><Button icon={Copy} onClick={() => navigator.clipboard.writeText(v).then(() => toast('Card copied'), () => toast('Copying was blocked', undefined, 'error'))}>Copy</Button></div>
      {big && <Modal title="My card" onClose={() => setBig(false)}><p className="display py-6 text-2xl font-semibold [overflow-wrap:anywhere] sm:text-3xl">{v}</p></Modal>}
    </div>
  )
}
function Change() {
  const [f, set] = useHot('change', { what: '', same: '', wrong: '' }), { profile } = useSettings(), on = profile?.needs.includes('prepare')
  const row = (k: keyof typeof f, label: string, ph: string) => <Field label={label}>{(id) => <Input id={id} placeholder={ph} value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value })} />}</Field>
  return (
    <div className="space-y-3">
      {row('what', 'What will be different?', 'New teacher on Monday')}{row('same', 'What stays the same?', 'Same room, same time')}{row('wrong', 'What do I do if it goes wrong?', 'Leave the room for 5 minutes')}
      <div className="flex flex-wrap gap-2"><Button look="primary" disabled={!f.what.trim()} onClick={() => { save('tasks', { id: uid(), title: `Prepare: ${f.what.trim()}`, notes: [f.same.trim() && `Stays the same: ${f.same.trim()}`, f.wrong.trim() && `If it goes wrong: ${f.wrong.trim()}`].filter(Boolean).join('\n'), due: ymd(), priority: 'normal', done: false, createdAt: Date.now() }); set({ what: '', same: '', wrong: '' }); toast('Saved in your tasks') }}>Save to tasks</Button><Button onClick={() => plan('Calm time after the change', 30, 'personal')}>Plan calm time</Button></div>
      {profile && !on && <Button look="ghost" onClick={() => { setSettings({ profile: { ...profile, needs: [...profile.needs, 'prepare'] } }); toast('LifeOS now warns you the day before') }}>Warn me the day before a change</Button>}
    </div>
  )
}
const useDraft = <T extends object>(k: string, v: T) => { const [f, set] = useHot(k, v); return [f, (p: Partial<T>) => set({ ...f, ...p })] as const }
function Activate() {
  const [f, set] = useDraft('activate', { what: '' })
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.what.trim()) { plan(f.what.trim(), 15, 'personal'); set({ what: '' }) } }}><Field label="My small thing">{(id) => <Input id={id} placeholder="Sit in the sun for 5 minutes" value={f.what} onChange={(e) => set({ what: e.target.value })} />}</Field><div className="flex flex-wrap gap-2"><Button type="submit" look="primary" disabled={!f.what.trim()}>Give it a time</Button><Button onClick={() => open({ t: 'check' })}>Enter my mood after it</Button></div></form>
}
const Message = ({ k, start, label }: { k: string; start: string; label: string }) => {
  const [v, set] = useHot(k, start)
  return <div className="space-y-3"><Field label={label}>{(id) => <Textarea id={id} rows={5} value={v} onChange={(e) => set(e.target.value)} />}</Field><Button look="primary" icon={Copy} disabled={!v.trim()} onClick={() => navigator.clipboard.writeText(v).then(() => toast('Message copied'), () => toast('Copying was blocked', undefined, 'error'))}>Copy message</Button></div>
}
function Worry() {
  const { worries = [] } = useData(), [f, set] = useDraft('worry', { text: '' })
  return (
    <div className="space-y-3">
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (f.text.trim()) { update({ worries: [...worries, { id: uid(), text: f.text.trim() }] }); set({ text: '' }) } }}><div className="flex-1"><Field label="A worry for later">{(id) => <Input id={id} value={f.text} onChange={(e) => set({ text: e.target.value })} />}</Field></div><Button type="submit" look="primary" disabled={!f.text.trim()}>Park it</Button></form>
      {worries.length > 0 && <ul className="space-y-2">{worries.map((w) => <li key={w.id} className="rounded-control border border-line bg-side p-3"><p className="text-sm [overflow-wrap:anywhere]">{w.text}</p><div className="mt-2 flex flex-wrap gap-2"><Button onClick={() => open({ t: 'task', item: { title: w.text } })}>Plan one step</Button><Button look="ghost" onClick={() => { update({ worries: worries.filter((x) => x.id !== w.id) }); toast('Let go', () => update({ worries })) }}>Let it go</Button></div></li>)}</ul>}
      <div className="flex flex-wrap gap-2"><Button onClick={() => startTimer('Worry time', 15)}>Start worry time, 15 min</Button><Button onClick={() => open({ t: 'event', item: { title: 'Worry time', start: '18:00', end: '18:15', kind: 'personal', repeat: 'daily' } })}>Plan it every day</Button></div>
    </div>
  )
}
function Ladder() {
  const { ladder = [] } = useData(), [f, set] = useDraft('ladder', { text: '', fear: '30' }), l = [...ladder].sort((a, b) => a.fear - b.fear), next = l.find((x) => !x.done)
  return (
    <div className="space-y-3">
      {l.length > 0 && <ol className="space-y-2">{l.map((x) => <li key={x.id} className={clsx('flex items-center gap-1 rounded-control border bg-side pl-1', x === next ? 'border-active' : 'border-line')}><Checkbox on={!!x.done} label={`${x.text} done`} onChange={() => update({ ladder: ladder.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) })} /><span className={clsx('flex-1 py-2 text-sm [overflow-wrap:anywhere]', x.done && 'text-ink-2 line-through')}>{x.text}{x === next && <span className="block text-xs text-cyan">Your next step</span>}</span><span className="font-mono text-sm text-ink-2">{x.fear}</span><IconButton icon={Trash2} label={`Delete ${x.text}`} side="top" onClick={() => { update({ ladder: ladder.filter((y) => y.id !== x.id) }); toast('Step deleted', () => update({ ladder })) }} /></li>)}</ol>}
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (f.text.trim()) { update({ ladder: [...ladder, { id: uid(), text: f.text.trim(), fear: +f.fear }] }); set({ text: '' }) } }}><div className="flex-[1_1_180px]"><Field label="Situation">{(id) => <Input id={id} placeholder="Make a phone call" value={f.text} onChange={(e) => set({ text: e.target.value })} />}</Field></div><div className="w-32"><Field label="Fear">{(id) => <Select id={id} value={f.fear} onChange={(e) => set({ fear: e.target.value })} options={[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => [String(n), String(n)])} />}</Field></div><Button type="submit" look="primary" disabled={!f.text.trim()}>Add</Button></form>
    </div>
  )
}
function Signs() {
  const d = useData(), [f, set] = useDraft('signs', d.signs ?? { up: '', down: '', act: '' })
  const row = (k: 'up' | 'down' | 'act', label: string, ph: string) => <Field label={label}>{(id) => <Textarea id={id} rows={2} placeholder={ph} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>
  return <div className="space-y-3">{row('up', 'When I go up', 'I sleep less, talk fast, start many things')}{row('down', 'When I go down', 'I cancel meetings, sleep a lot')}{row('act', 'Then I do this and call', 'Cancel evening plans, call my doctor')}<div className="flex flex-wrap gap-2"><Button look="primary" onClick={() => { update({ signs: f }); toast('Early signs saved') }}>Save my signs</Button><Button icon={Copy} onClick={() => navigator.clipboard.writeText(`When I go up: ${f.up}\nWhen I go down: ${f.down}\nThen: ${f.act}`).then(() => toast('Copied, ready to share'), () => toast('Copying was blocked', undefined, 'error'))}>Copy to share</Button></div></div>
}
function Rhythm() {
  const [f, set] = useDraft('rhythm', { up: '07:00', down: '22:00' })
  const add = () => { const t = ymd(); ([['Get up', f.up], ['Wind down', f.down]] as const).forEach(([title, at]) => save('events', { id: uid(), title, date: t, start: at, end: hhmm(Math.min(1439, mins(at) + 15)), kind: 'health', repeat: 'daily' })); toast('Added to every day') }
  return <div className="space-y-3"><div className="grid grid-cols-2 gap-4"><Field label="Get up">{(id) => <Input id={id} type="time" value={f.up} onChange={(e) => set({ up: e.target.value })} />}</Field><Field label="Wind down">{(id) => <Input id={id} type="time" value={f.down} onChange={(e) => set({ down: e.target.value })} />}</Field></div><Button look="primary" disabled={!f.up || !f.down} onClick={add}>Add both to every day</Button></div>
}
function Wait() {
  const [f, set] = useDraft('wait', { what: '' })
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.what.trim()) return; save('tasks', { id: uid(), title: `Decide: ${f.what.trim()}`, notes: 'Waited two days. Is my energy normal again? What does someone I trust say?', due: addDays(ymd(), 2), priority: 'normal', done: false, createdAt: Date.now() }); set({ what: '' }); toast('LifeOS asks you again in two days') }}><Field label="The idea or decision">{(id) => <Input id={id} value={f.what} onChange={(e) => set({ what: e.target.value })} />}</Field><Button type="submit" look="primary" disabled={!f.what.trim()}>Ask me again in two days</Button></form>
}
function Ground() {
  const { now } = ui.use(), [i, set] = useState(-1)
  const l = [`Today is ${fmt(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. Say it aloud.`, 'Press your feet into the floor.', 'Name 5 things you can see.', 'Name 4 things you can touch. Touch one.', 'Name 3 things you can hear.', 'Say: this is a memory. It is over. I am here.']
  if (i < 0) return <Button look="primary" onClick={() => set(0)}>Guide me, step by step</Button>
  return <div className="space-y-4"><p aria-live="polite" className="display text-xl font-semibold">{i < l.length ? l[i] : 'Well done. Be gentle with yourself now.'}</p><div className="flex gap-2">{i < l.length ? <Button look="primary" onClick={() => set(i + 1)}>Next</Button> : <Button onClick={() => set(0)}>Again</Button>}<Button look="ghost" onClick={() => set(-1)}>Stop</Button></div></div>
}
function Listen() {
  const [v, set] = useHot('listen', ''), [on, setOn] = useState(false), can = 'speechSynthesis' in window
  useEffect(() => () => { if (can) speechSynthesis.cancel() }, [can])
  if (!can) return <p className="text-sm text-ink-2">This browser cannot read aloud. Your phone can: look for “Read aloud” or “Speak screen” in its accessibility settings.</p>
  const play = () => {
    speechSynthesis.cancel()
    // Short parts, because some browsers stop in the middle of a long text.
    const parts = v.match(/[^.!?\n]+[.!?\n]*/g) ?? [v], de = / (der|die|das|und|ist|nicht|ein|ich) /i.test(` ${v} `) && !/ (the|and|is|of|to) /i.test(v)
    parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = de ? 'de-DE' : 'en-GB'; u.rate = 0.95; if (i === parts.length - 1) u.onend = () => setOn(false); u.onerror = (e) => { setOn(false); if (e.error !== 'canceled' && e.error !== 'interrupted') toast('Reading aloud did not work here', undefined, 'error') }; speechSynthesis.speak(u) })
    setOn(true)
  }
  return <div className="space-y-3"><Field label="Text">{(id) => <Textarea id={id} rows={5} value={v} onChange={(e) => set(e.target.value)} />}</Field>{on ? <Button onClick={() => { speechSynthesis.cancel(); setOn(false) }}>Stop</Button> : <Button look="primary" disabled={!v.trim()} onClick={play}>Read aloud</Button>}</div>
}
function Attacks() {
  const { attacks = [] } = useData(), [f, set] = useDraft('attack', { date: ymd(), hours: '', trigger: '', med: false }), t = ymd()
  const l = [...attacks].sort((a, b) => b.date.localeCompare(a.date)), month = l.filter((x) => x.date > addDays(t, -30)).length, days = new Set(l.filter((x) => x.med && x.date > addDays(t, -7)).map((x) => x.date)).size
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">Last 30 days: <span className="font-mono text-ink">{month}</span> {month === 1 ? 'attack' : 'attacks'}. Medicine in the last 7 days: on <span className="font-mono text-ink">{days}</span> {days === 1 ? 'day' : 'days'}.</p>
      {days > 2 && <p role="status" className="rounded-control border border-warning/40 bg-warning/10 p-3 text-sm">You took medicine on more than 2 days this week. Too many painkillers can cause more headaches. Please talk to your doctor or pharmacist.</p>}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.date) return; update({ attacks: [...attacks, { id: uid(), date: f.date, hours: Math.max(0, parseFloat(f.hours.replace(',', '.')) || 0), trigger: f.trigger.trim(), med: f.med }].slice(-400) }); set({ date: ymd(), hours: '', trigger: '', med: false }); toast('Attack saved') }}>
        <div className="grid grid-cols-2 gap-4"><Field label="Date">{(id) => <Input id={id} type="date" max={t} value={f.date} onChange={(e) => set({ date: e.target.value })} />}</Field><Field label="Hours">{(id) => <Input id={id} inputMode="decimal" placeholder="4" value={f.hours} onChange={(e) => set({ hours: e.target.value })} />}</Field></div>
        <Field label="What was different? (optional)">{(id) => <Input id={id} placeholder="Little sleep, no lunch" value={f.trigger} onChange={(e) => set({ trigger: e.target.value })} />}</Field>
        <Switch label="I took medicine" on={f.med} onChange={(med) => set({ med })} /><Button type="submit" look="primary">Save attack</Button>
      </form>
      {l.length > 0 && <ul className="divide-y divide-subtle">{l.slice(0, 8).map((x) => <li key={x.id} className="flex items-center gap-2 text-sm"><span className="flex-1 py-2">{relDay(x.date)}{x.hours ? `, ${x.hours} h` : ''}{x.med ? ', medicine' : ''}{x.trigger && <span className="block text-xs text-ink-2 [overflow-wrap:anywhere]">{x.trigger}</span>}</span><IconButton icon={Trash2} label="Delete attack" side="top" onClick={() => { update({ attacks: attacks.filter((y) => y.id !== x.id) }); toast('Attack deleted', () => update({ attacks })) }} /></li>)}</ul>}
    </div>
  )
}
function Pace() {
  const [f, set] = useDraft('pace', { what: '', min: '20' }), m = Math.max(1, Math.round((parseFloat(f.min.replace(',', '.')) || 0) / 2)), ok = parseFloat(f.min.replace(',', '.')) > 0
  return <div className="space-y-3"><div className="grid gap-4 sm:grid-cols-2"><Field label="Activity">{(id) => <Input id={id} placeholder="Vacuum" value={f.what} onChange={(e) => set({ what: e.target.value })} />}</Field><Field label="Goes well for, in minutes">{(id) => <Input id={id} inputMode="decimal" value={f.min} onChange={(e) => set({ min: e.target.value })} />}</Field></div>{ok && <><p className="text-sm">Start with <span className="font-mono font-semibold">{m}</span> {m === 1 ? 'minute' : 'minutes'}, then take a break.</p><Button look="primary" onClick={() => startTimer(f.what.trim() || 'Activity', m, { label: 'Break', min: 5 })}>Start {m} min</Button></>}</div>
}
function Picker({ list, start }: { list: string[]; start: string }) {
  const [got, set] = useState(''), l = list.map((x) => x.trim()).filter(Boolean)
  return <div className="space-y-3"><Button look="primary" disabled={l.length < 2} onClick={() => { const rest = l.filter((x) => x !== got); set(rest[Math.floor(Math.random() * rest.length)]) }}>{got ? 'Choose again' : start}</Button>{got && l.includes(got) && <p role="status" className="display text-xl font-semibold [overflow-wrap:anywhere]">{got}</p>}</div>
}
function Flex() {
  const { flex } = useData(), [f, set] = useDraft('flex', { frame: flex?.frame ?? '', options: (flex?.options ?? []).join('\n') }), options = f.options.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 8)
  return <div className="space-y-3"><Field label="The fixed part">{(id) => <Input id={id} placeholder="After breakfast, 20 minutes, at my desk" value={f.frame} onChange={(e) => set({ frame: e.target.value })} />}</Field><Field label="What I may do in it" hint="One thing per line">{(id, d) => <Textarea id={id} aria-describedby={d} rows={4} placeholder={'Practise piano\nLearn English\nTidy one shelf'} value={f.options} onChange={(e) => set({ options: e.target.value })} />}</Field><Button disabled={!f.frame.trim() || !options.length} onClick={() => { update({ flex: { frame: f.frame.trim(), options } }); toast('Frame saved') }}>Save</Button><Picker list={options} start="Choose for me today" /></div>
}
function Coin() {
  const [f, set] = useDraft('coin', { a: '', b: '' })
  return <div className="space-y-3"><div className="grid gap-4 sm:grid-cols-2"><Field label="Option 1">{(id) => <Input id={id} value={f.a} onChange={(e) => set({ a: e.target.value })} />}</Field><Field label="Option 2">{(id) => <Input id={id} value={f.b} onChange={(e) => set({ b: e.target.value })} />}</Field></div><Picker list={[f.a, f.b]} start="Let chance decide" /></div>
}
function Dose() {
  const [v, set] = useState<'' | 'much' | 'little'>('')
  return (
    <div className="space-y-4">
      <div role="group" aria-label="How is it now?" className="flex flex-wrap gap-2"><Chip on={v === 'much'} onClick={() => set('much')}>Too much</Chip><Chip on={v === 'little'} onClick={() => set('little')}>Too little</Chip></div>
      {v === 'much' && <div className="space-y-3"><p className="text-sm">Take one thing away: sound, light, people or the screen.</p><Minutes label="Start a quiet break" name="Quiet break" options={[10, 5, 20]} /></div>}
      {v === 'little' && <div className="space-y-3"><p className="text-sm">Add one thing: music, something for your hands, or a new place to sit.</p><Minutes label="Try it for" name="A little more input" options={[10, 5]} /></div>}
    </div>
  )
}
function Bridge() {
  const [f, set] = useDraft('bridge', { here: '', next: '' })
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.next.trim()) return; save('tasks', { id: uid(), title: f.next.trim(), notes: f.here.trim() ? `I stopped here: ${f.here.trim()}` : undefined, priority: 'normal', done: false, createdAt: Date.now() }); set({ here: '', next: '' }); toast('Saved in your tasks') }}><Minutes label="Warn me" name="Time to finish" options={[5, 10, 25]} next={{ label: 'Break', min: 5 }} /><Field label="I stopped here">{(id) => <Input id={id} placeholder="Page 12, second table" value={f.here} onChange={(e) => set({ here: e.target.value })} />}</Field><Field label="First step next time">{(id) => <Input id={id} placeholder="Fill in the last column" value={f.next} onChange={(e) => set({ next: e.target.value })} />}</Field><Button type="submit" look="primary" disabled={!f.next.trim()}>Save to tasks</Button></form>
}
const OPPOSITE = {
  shame: ['Shame', 'hide', 'Look up. Stay in the room, or tell one person who is kind to you.'], sad: ['Sadness', 'withdraw', 'Do one small thing, or send one short message.'],
  guilt: ['Guilt without a real mistake', 'apologise again and again', 'Do not apologise again. Go on with what you were doing.'], anger: ['Anger', 'attack', 'Step away for a while. Then speak quietly. In the study this did not clearly make anger weaker.'], fear: ['Fear without danger', 'avoid', 'Stay a little longer, in a small step. In the study this did not clearly make fear weaker.'],
} as const
function Opposite() {
  const [v, set] = useState<keyof typeof OPPOSITE>('shame'), o = OPPOSITE[v]
  return <div className="space-y-3"><Field label="What I feel">{(id) => <Select id={id} value={v} onChange={(e) => set(e.target.value as keyof typeof OPPOSITE)} options={Object.entries(OPPOSITE).map(([k, x]) => [k, x[0]])} />}</Field><p className="text-sm text-ink-2">It wants me to {o[1]}.</p><p aria-live="polite" className="display text-lg font-semibold">{o[2]}</p></div>
}
function Facts() {
  const [f, set] = useDraft('facts', { saw: '', think: '', other: '' })
  const row = (k: keyof typeof f, label: string, ph: string) => <Field label={label}>{(id) => <Textarea id={id} rows={2} placeholder={ph} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>
  return <div className="space-y-3">{row('saw', 'What a camera would have seen', 'She has not answered for five hours')}{row('think', 'What I think it means', 'She does not like me any more')}{row('other', 'Another possible reason', 'She is at work')}<p className="text-xs text-ink-2">This is not saved. It disappears when you close the app.</p><Button look="ghost" onClick={() => set({ saw: '', think: '', other: '' })}>Clear</Button></div>
}
function Guided({ lines, end }: { lines: string[]; end: string }) {
  const [i, set] = useState(-1)
  if (i < 0) return <Button look="primary" onClick={() => set(0)}>Guide me, step by step</Button>
  return <div className="space-y-4"><p aria-live="polite" className="display text-xl font-semibold">{lines[i] ?? end}</p><div className="flex gap-2">{i < lines.length ? <Button look="primary" onClick={() => set(i + 1)}>Next</Button> : <Button onClick={() => set(0)}>Again</Button>}<Button look="ghost" onClick={() => set(-1)}>Stop</Button></div></div>
}
function Log() {
  const { log = [] } = useData(), [f, set] = useDraft('log', { date: ymd(), what: '', seen: '' }), l = [...log].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="space-y-4">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!f.what.trim() || !f.date) return; update({ log: [...log, { id: uid(), date: f.date, what: f.what.trim(), seen: f.seen.trim() }].slice(-300) }); set({ date: ymd(), what: '', seen: '' }); toast('Saved in your notes') }}>
        <Field label="Date">{(id) => <Input id={id} type="date" max={ymd()} value={f.date} onChange={(e) => set({ date: e.target.value })} />}</Field>
        <Field label="What happened, and where?">{(id) => <Textarea id={id} rows={3} maxLength={1500} value={f.what} onChange={(e) => set({ what: e.target.value })} />}</Field>
        <Field label="Who saw it? (optional)">{(id) => <Input id={id} maxLength={200} value={f.seen} onChange={(e) => set({ seen: e.target.value })} />}</Field>
        <Button type="submit" look="primary" disabled={!f.what.trim() || !f.date}>Save note</Button>
      </form>
      {l.length > 0 && <><ul className="divide-y divide-subtle">{l.map((x) => <li key={x.id} className="flex items-start gap-2 text-sm"><span className="flex-1 whitespace-pre-line py-2 [overflow-wrap:anywhere]"><span className="block text-ink-2">{fmt(x.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span>{x.what}{x.seen && <span className="block text-xs text-ink-2">Seen by: {x.seen}</span>}</span><IconButton icon={Trash2} label="Delete note" side="top" onClick={() => { update({ log: log.filter((y) => y.id !== x.id) }); toast('Note deleted', () => update({ log })) }} /></li>)}</ul>
        <Button icon={Copy} onClick={() => navigator.clipboard.writeText([...l].reverse().map((x) => `${x.date}: ${x.what}${x.seen ? ` (seen by: ${x.seen})` : ''}`).join('\n\n')).then(() => toast('All notes copied'), () => toast('Copying was blocked', undefined, 'error'))}>Copy all notes</Button></>}
      <p className="text-xs text-ink-2">Only you can see these notes. They are not sent to the coach.</p>
    </div>
  )
}
const toPlan = () => { const p = store.get().settings.profile; if (p?.plan || p?.contact) go('energy'); else ui.set({ setup: 2 }) }
const ToolBox = ({ s }: { s: Skill }) => {
  switch (s.tool) {
    case 'flex': return <Flex />
    case 'coin': return <Coin />
    case 'dose': return <Dose />
    case 'bridge': return <Bridge />
    case 'opposite': return <Opposite />
    case 'facts': return <Facts />
    case 'log': return <Log />
    case 'stop': return <Guided end="Well done. You gave yourself time." lines={['Stop. Put the phone down. Do nothing yet.', 'Take one step back. Breathe out slowly.', 'What happened? Say it in one sentence.', 'What do you feel? Give it a name.', 'What will you still find right tomorrow? Do only that.']} />
    case 'night': return <Guided end="You can lie down again when you are ready." lines={['Switch on a small light.', 'Say: I am in my room. It was a dream. I am safe now.', 'Touch something soft or familiar.', 'Drink a little water, or look out of the window.', 'Listen to something calm for a few minutes.']} />
    case 'adapt': return <Message k="adapt" label="Message to my therapist" start="Hello, I am autistic. These things make therapy easier for me: written questions before we talk, a quiet room without strong smells, a clear plan for each session, and enough time to answer. I need to know before something changes. Can we try this?" />
    case 'box': return <Button look="primary" onClick={() => open({ t: 'task', item: { title: 'Pack my self-care box', notes: 'Soft blanket, music, photos, tea, one kind sentence to myself' } })}>Add “Pack my self-care box” to tasks</Button>
    case 'crisis': return <div className="flex flex-wrap gap-2"><Button look="primary" onClick={() => ui.set({ setup: 2 })}>Write my plan and my contact</Button>{(store.get().settings.profile?.plan || store.get().settings.profile?.contact) && <Button onClick={toPlan}>See my plan</Button>}</div>
    case 'asking': return <Message k="asking" label="My message" start="Yesterday you left early. I felt sad and unsure. Could you tell me next time before you go? That would help me." />
    case 'enough': return <Minutes label="How much time is it worth?" name="Good enough" options={[10, 25, 45]} />
    case 'less': return <div className="space-y-3"><Minutes label="Start a quiet break" name="Quiet break" options={[20, 10, 30]} /><Button onClick={() => plan('Wind down', 30, 'health')}>Plan time to wind down</Button></div>
    case 'money': return <Message k="money" label="Message to someone I trust" start="When my mood is very high, I sometimes spend too much. I want to plan ahead while I am well. If I want to spend more than 200 francs, can I talk to you first? Please ask me if I have slept enough." />
    case 'tell': return <Message k="tell" label="My message" start="I need your support. For some weeks, someone has been treating me badly again and again. I have written down what happened. It is hard for me to talk about it. Can we meet this week, and can you help me to make it stop?" />
    case 'noreply': return <Minutes label="Put the phone away for" name="Phone away" options={[10, 30, 60]} />
    case 'line': return <Message k="line" label="My sentence" start="Stop. I do not like that." />
    case 'activate': return <Activate />
    case 'touch': return <Message k="touch" label="My message" start="Hi, I am not doing so well at the moment. You do not have to do anything. It is just nice to hear from you." />
    case 'worry': return <Worry />
    case 'ladder': return <Ladder />
    case 'breathe': return <Minutes label="Start now" name="Slow breathing" options={[2, 5]} />
    case 'signs': return <Signs />
    case 'rhythm': return <Rhythm />
    case 'wait': return <Wait />
    case 'ground': return <Ground />
    case 'present': return <Button look="primary" onClick={() => open({ t: 'task', item: { title: 'Choose my object from today' } })}>Add to my tasks</Button>
    case 'delay': return <Minutes label="I wait now" name="The urge can wait" options={[5, 2, 10, 15]} />
    case 'reassure': return <Message k="reassure" label="Message to someone close" start="I want to ask less often if everything is all right. When I ask again, please do not answer yes or no. Please say: “That sounds like the OCD. I am here with you.” Thank you." />
    case 'listen': return <Listen />
    case 'voice': return <Button look="primary" onClick={() => open({ t: 'task' })}>Try it with a new task</Button>
    case 'adjust': return <Message k="adjust" label="My message" start="Hello, I work better when I get instructions spoken and in writing, with the most important points marked. A little more time for long texts also helps me. Can we try this for the next few weeks?" />
    case 'attack': return <div className="flex flex-wrap gap-2"><Button look="primary" onClick={() => startTimer('Rest in the dark', 60)}>Rest now, 60 min</Button></div>
    case 'attacks': return <Attacks />
    case 'pace': return <Pace />
    case 'gentle': return <div className="space-y-3"><Minutes label="Start now" name="Gentle movement" options={[5, 10, 15]} /><Button onClick={() => plan('Gentle movement', 15, 'health')}>Plan it in my calendar</Button></div>
    case 'split': return <Split />
    case 'timer': return <Minutes label="Start a block now" name="Focus time" options={[25, 15, 10, 5]} next={{ label: 'Break', min: 5 }} />
    case 'plan': return <Plans />
    case 'move': return <div className="space-y-3"><Minutes label="Start now" name="Movement" options={[10, 20, 30]} /><Button onClick={() => plan('Movement', 30, 'health')}>Plan it in my calendar</Button></div>
    case 'inbox': return <div className="flex flex-wrap gap-2"><Button look="primary" onClick={() => open({ t: 'task' })}>Write down a task</Button><Button onClick={() => open({ t: 'event' })}>Write down an appointment</Button></div>
    case 'pause': return <Minutes label="Wait before you decide" name="Pause" options={[1, 5, 10]} />
    case 'together': return <Button look="primary" onClick={() => plan('Work next to someone', 60, 'work')}>Plan a session</Button>
    case 'energy': return <Energy />
    case 'quiet': return <div className="space-y-3"><Minutes label="Start a quiet break" name="Quiet break" options={[10, 5, 20]} /><Button onClick={toPlan}>{store.get().settings.profile?.plan ? 'See my plan for hard moments' : 'Write my plan for hard moments'}</Button></div>
    case 'help': return <Button look="primary" onClick={() => open({ t: 'task', item: { title: 'Pack my sensory kit', notes: 'Ear defenders, headphones, dark glasses, something for my hands' } })}>Add “Pack my sensory kit” to tasks</Button>
    case 'change': return <Change />
    case 'unmask': return <Button look="primary" onClick={() => plan('Time for myself', 45, 'personal')}>Reserve 45 minutes</Button>
    case 'mindful': return <Minutes label="Start now" name="Attention exercise" options={[2, 5, 10]} />
    case 'card': return <NeedCard />
    case 'diary': return <div className="flex flex-wrap gap-2"><Button look="primary" onClick={() => open({ t: 'check' })}>Check in</Button><Button onClick={() => go('energy')}>See my patterns</Button></div>
  }
}
const HELP = ['No', 'A little', 'Yes'] as const
function SkillCard({ s, on, onToggle, because, topics }: { s: Skill; topics: Topic[]; on: boolean; onToggle(): void; because?: string }) {
  const d = useData(), kept = d.saved.includes(s.id), r = score(d, s.id), last = d.tries.filter((x) => x.id === s.id).pop()
  return (
    <li className={clsx('card card-hover overflow-hidden', on && '!border-active')}>
      <div className="flex items-start gap-1 p-4 sm:p-5">
        <button type="button" aria-expanded={on} onClick={onToggle} className="flex-1 rounded-control text-left">
          {because && <span className="mb-1 block text-sm font-medium text-cyan">Fits now</span>}
          <span className="display block text-lg font-semibold">{s.title}</span><span className="mt-1 block text-sm text-ink-2">{because ?? s.when}</span>
          <span className="mt-3 flex flex-wrap items-center gap-2"><Badge tone={EVIDENCE[s.evidence].tone}>{EVIDENCE[s.evidence].label}</Badge>{s.all && <Badge>{s.all.map((x) => TOPICS[x].label).join(' + ')}</Badge>}{r !== null && <span className="text-xs text-ink-2">{r >= 1.5 ? 'Helps you' : r >= 0.75 ? 'Helps you a little' : 'Did not help you'}</span>}<span className="ml-auto inline-flex items-center gap-1 text-sm text-ink-2">{on ? 'Close' : 'Show steps'}<Icon as={ChevronDown} size={16} className={clsx('transition duration-button', on && 'rotate-180')} /></span></span>
        </button>
        <IconButton icon={kept ? BookmarkCheck : Bookmark} label={kept ? 'Remove from my skills' : 'Keep in my skills'} active={kept} onClick={() => update({ saved: kept ? d.saved.filter((x) => x !== s.id) : [...d.saved, s.id] })} />
      </div>
      {on && <div className="space-y-5 border-t border-line p-4 sm:p-5">
        <ol className="space-y-3">{s.steps.map((x, i) => <li key={i} className="flex gap-3"><span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-muted font-mono text-sm text-violet-soft">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol>
        {careFor(s, topics).length > 0 && <div className="flex gap-3 rounded-control border border-warning/40 bg-warning/10 p-3 text-sm"><Icon as={TriangleAlert} className="mt-0.5 text-warning" /><div className="space-y-2">{careFor(s, topics).map((c) => <p key={c}>{c}</p>)}</div></div>}
        <div className="rounded-control border border-line bg-raised/60 p-4"><ToolBox s={s} /></div>
        <div><p className="mb-2 text-sm font-medium">Did it help?</p><div role="group" aria-label="Did it help?" className="flex flex-wrap gap-2">{HELP.map((h, i) => <Chip key={h} on={!!last && ymd(last.at) === ymd() && last.help === i} onClick={() => { const today = !!last && ymd(last.at) === ymd(); update({ tries: [...d.tries.filter((x) => !(today && x === last)), { id: s.id, at: Date.now(), help: i as 0 | 1 | 2 }].slice(-200) }); toast(i ? 'Saved. Helpful skills move up in your list.' : 'Saved. LifeOS suggests other skills first.') }}>{h}</Chip>)}</div></div>
        <div className="text-sm text-ink-2"><p className="font-medium text-ink">What we know</p><p className="mt-1 max-w-[65ch]">{s.why}</p><ul className="mt-2 space-y-1">{s.sources.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer" className="inline-block py-1 text-cyan underline underline-offset-2 hover:text-cyan-hover">{t}</a></li>)}</ul></div>
      </div>}
    </li>
  )
}
export function Skills() {
  const lists = useLists(), { profile } = useSettings(), d = useData(), { now } = ui.use(), topics = topicsOf(profile), combos = combosOf(topics)
  const [on, setOn] = useHot<string>('skillOpen', ''), [picked, setTab] = useHot<string>('skillTab', 'all'), [q, setQ] = useHot<string>('skillSearch', '')
  const tab = picked === 'mine' || combos.some((c) => c.id === picked && c.skills) || topics.includes(picked as Topic) ? picked : 'all', combo = combos.find((c) => c.id === tab)
  const now1 = topics.length ? suggest(lists, topics, d, now) : null, all = forTopics(topics), has = (s: Skill) => (combo ? s.all?.every((x) => combo.all.includes(x)) : tab === 'all' || s.topics.includes(tab as Topic))
  const list = all.filter((s) => (tab === 'mine' ? d.saved.includes(s.id) : has(s) && s.id !== now1?.skill.id)).sort((a, b) => (score(d, b.id) ?? 1) - (score(d, a.id) ?? 1) || broad(a) - broad(b))
  const other = unknown(profile), found = search(q, topics), looking = q.trim().length > 1
  const shown = looking ? found.topics : combo ? [] : tab === 'all' || tab === 'mine' ? topics : topics.filter((x) => x === tab), both = looking ? found.combos : combo ? [combo] : tab === 'all' ? combos : combos.filter((c) => c.all.includes(tab as Topic))
  const card = (s: Skill, because?: string) => <SkillCard key={s.id} s={s} topics={looking ? [...new Set([...topics, ...found.topics])] : topics} because={because} on={on === s.id} onToggle={() => setOn(on === s.id ? '' : s.id)} />
  const chips: [string, string][] = [['all', 'All'], ...combos.filter((c) => c.skills).map((c) => [c.id, c.label] as [string, string]), ...(topics.length > 1 ? topics.map((x) => [x, TOPICS[x].label] as [string, string]) : []), ['mine', `Mine ${all.filter((s) => d.saved.includes(s.id)).length}`]]
  const more = [...COMBOS.filter((c) => c.skills && !combos.includes(c)).map((c) => c.label), ...(Object.keys(TOPICS) as Topic[]).filter((x) => x !== 'other' && !topics.includes(x)).map((x) => TOPICS[x].label)]
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="max-w-[65ch] text-ink-2">Every person is different. Try one skill, rate it, and keep what helps you. These skills do not replace treatment or advice from a professional.</p>
      <Field label="Search all skills" hint="Also in German, for example Mobbing or AuDHS. A search does not change your profile.">{(id, h) => <div className="flex gap-2"><Input id={id} aria-describedby={h} type="search" enterKeyHint="search" placeholder="Borderline, bullying, sleep" value={q} onChange={(e) => setQ(e.target.value)} />{q && <Button onClick={() => setQ('')}>Clear</Button>}</div>}</Field>
      {!looking && topics.length > 0 && <div role="group" aria-label="Show" className="flex flex-wrap gap-2">{chips.map(([k, l]) => <Chip key={k} on={tab === k} onClick={() => setTab(k)}>{l}</Chip>)}</div>}
      {!looking && more.length > 0 && <details open={!topics.length} className="group"><summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control text-sm font-medium text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">Look at other topics<Icon as={ChevronDown} size={16} className="transition duration-button group-open:rotate-180" /></summary><div className="flex flex-wrap gap-2 pt-2">{more.map((l) => <Chip key={l} on={false} onClick={() => setQ(l)}>{l}</Chip>)}</div></details>}
      {!looking && !topics.length && <Card><Empty icon={Bookmark} title="Skills that fit you" body="Add a condition or an experience to your profile, and LifeOS suggests skills that fit the moment." action={<Button onClick={() => ui.set({ setup: 1 })}>Open my profile</Button>} /></Card>}
      {tab !== 'mine' || looking ? shown.length + both.length > 0 && <details key={looking ? 'q' : tab} open={shown.length + both.length === 1 || looking} className="card group p-4 sm:p-5"><summary className="flex min-h-7 cursor-pointer list-none items-center gap-2 rounded-control text-lg font-semibold [&::-webkit-details-marker]:hidden"><span className="flex-1">{looking ? 'What matters here' : 'What matters for you'}</span><Icon as={ChevronDown} size={16} className="text-ink-2 transition duration-button group-open:rotate-180" /></summary><dl className="mt-4 space-y-4 text-sm">{both.map((c) => <div key={c.id}><dt className="font-semibold text-violet-soft">{c.label}, together</dt><dd className="mt-1">{c.note}</dd></div>)}{shown.map((x) => <div key={x}><dt className="font-semibold">{x === 'other' ? other.join(', ') : TOPICS[x].label}</dt><dd className="mt-1">{TOPICS[x].needs}</dd><dd className="mt-1 text-ink-2">{TOPICS[x].help}</dd>{x === 'other' && <dd className="mt-3"><Button onClick={() => { putHot('coachDraft', `Which everyday skills could help with ${other.join(' and ')}? Please say how sure this is, and what I should ask my doctor.`); go('coach') }}>Ask the coach about it</Button></dd>}</div>)}</dl></details> : null}
      {looking ? <><p role="status" className="text-sm text-ink-2">{found.list.length === 1 ? '1 skill found' : `${found.list.length} skills found`}</p><ul className="space-y-4">{found.list.map((s) => card(s))}</ul></>
        : topics.length > 0 && <ul className="space-y-4">{tab !== 'mine' && now1 && has(now1.skill) && card(now1.skill, now1.because)}{list.map((s) => card(s))}</ul>}
      {looking && !found.list.length && <Card><Empty icon={Bookmark} title="Nothing found" body="Try another word, or ask the coach." action={<Button onClick={() => { putHot('coachDraft', `Which everyday skills could help with ${q.trim()}? Please say how sure this is, and what I should ask a professional.`); go('coach') }}>Ask the coach</Button>} /></Card>}
      {!looking && tab === 'mine' && !list.length && <Card><Empty icon={Bookmark} title="No skills kept yet" body="Tap the bookmark on a skill to keep it here." /></Card>}
      <Card title="If you are in danger or cannot go on"><p className="flex gap-3 text-sm"><Icon as={Phone} className="mt-0.5 text-cyan" /><span>In Switzerland, call <a className="font-semibold text-cyan underline" href="tel:144">144</a> in an emergency. To talk to someone, day and night, call <a className="font-semibold text-cyan underline" href="tel:143">143</a>, or <a className="font-semibold text-cyan underline" href="tel:147">147</a> if you are young. In the rest of Europe, the emergency number is 112.</span></p></Card>
      <Card title="What the labels mean"><dl className="space-y-3 text-sm">{(Object.keys(EVIDENCE) as Evidence[]).map((e) => <div key={e} className="flex flex-col items-start gap-1 sm:flex-row sm:gap-3"><dt className="sm:w-40 sm:shrink-0"><Badge tone={EVIDENCE[e].tone}>{EVIDENCE[e].label}</Badge></dt><dd className="text-ink-2">{EVIDENCE[e].means}</dd></div>)}</dl></Card>
    </div>
  )
}
