import { ChevronDown, ChevronUp, ExternalLink, GripVertical, Trash2 } from 'lucide-react'
import { Reorder, useDragControls } from 'framer-motion'
import { useState, type FormEvent, type ReactNode } from 'react'
import { fmt, ymd } from '../../lib/dates'
import { useHot } from '../../lib/hot'
import { defaultWidgets, removeWithUndo, save, setSettings, uid, useSettings } from '../../lib/store'
import { ACTIVITIES, MOODS } from '../../lib/mood'
import { Chip } from '../ui/controls'
import { KINDS, WIDGETS } from '../../lib/theme'
import type { Check, Event, Goal, Task, WidgetPref } from '../../lib/types'
import { close, toast, ui } from '../../lib/ui'
import { Button, Field, IconButton, Input, Select, Slider, Switch, Tabs, Textarea } from '../ui/controls'
import { Modal } from '../ui/surfaces'

const Foot = ({ onDelete, label, children }: { onDelete?: () => void; label: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2 pt-2">
    {onDelete && <Button look="danger" icon={Trash2} onClick={onDelete}>Delete</Button>}{children}
    <span className="flex-1" /><Button look="ghost" onClick={close}>Cancel</Button><Button look="primary" type="submit">{label}</Button>
  </div>
)
const Form = ({ onSubmit, children }: { onSubmit(): void; children: ReactNode }) => <form noValidate className="space-y-4" onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit() }}>{children}</form>

function TaskForm({ item = {} }: { item?: Partial<Task> }) {
  const [f, set] = useHot('form', { title: '', notes: '', due: '', priority: 'normal' as Task['priority'], area: 'private' as NonNullable<Task['area']>, ...item })
  const [err, setErr] = useState('')
  return (
    <Form onSubmit={() => {
      if (!f.title.trim()) return setErr('Write what needs to be done.')
      save('tasks', { ...(item as Task), id: item.id ?? uid(), done: item.done ?? false, createdAt: item.createdAt ?? Date.now(), title: f.title.trim(), notes: f.notes, due: f.due || undefined, priority: f.priority, area: f.area })
      close(); toast(item.id ? 'Task saved' : 'Task added')
    }}>
      <Field label="Task" error={err}>{(id, d) => <Input id={id} aria-describedby={d} autoFocus value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Due date (optional)">{(id) => <Input id={id} type="date" value={f.due} onChange={(e) => set({ ...f, due: e.target.value })} />}</Field>
        <Field label="Priority">{(id) => <Select id={id} value={f.priority} onChange={(e) => set({ ...f, priority: e.target.value as Task['priority'] })} options={[['high', 'High'], ['normal', 'Normal'], ['low', 'Low']]} />}</Field>
        <Field label="Area">{(id) => <Select id={id} value={f.area} onChange={(e) => set({ ...f, area: e.target.value as 'work' | 'private' })} options={[['private', 'Private'], ['work', 'Work']]} />}</Field>
      </div>
      <Field label="Notes (optional)">{(id) => <Textarea id={id} rows={3} value={f.notes} onChange={(e) => set({ ...f, notes: e.target.value })} />}</Field>
      <Foot label={item.id ? 'Save task' : 'Add task'} onDelete={item.id ? () => { close(); removeWithUndo('tasks', item as Task, 'Task deleted') } : undefined} />
    </Form>
  )
}
function EventForm({ item = {} }: { item?: Partial<Event> }) {
  const [f, set] = useHot('form', { title: '', date: ymd(), start: '09:00', end: '10:00', kind: 'work' as Event['kind'], repeat: 'none' as Event['repeat'], important: false, place: '', ...item })
  const [err, setErr] = useState<{ title?: string; time?: string }>({})
  return (
    <Form onSubmit={() => {
      const e = { title: f.title.trim() ? undefined : 'Give the event a name.', time: !f.date || !f.start || !f.end ? 'Fill in date, start and end.' : f.end <= f.start ? 'The end must be later than the start.' : undefined }
      setErr(e); if (e.title || e.time) return
      save('events', { ...(item as Event), id: item.id ?? uid(), title: f.title.trim(), date: f.date, start: f.start, end: f.end, kind: f.kind, repeat: f.repeat, important: f.important, place: f.place.trim() })
      close(); toast(item.id ? 'Event saved' : 'Event added')
    }}>
      <Field label="Event" error={err.title}>{(id, d) => <Input id={id} aria-describedby={d} autoFocus value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} />}</Field>
      <Field label="Date" error={err.time}>{(id) => <Input id={id} type="date" value={f.date} onChange={(e) => set({ ...f, date: e.target.value })} />}</Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Start">{(id) => <Input id={id} type="time" value={f.start} onChange={(e) => set({ ...f, start: e.target.value })} />}</Field>
        <Field label="End">{(id) => <Input id={id} type="time" value={f.end} onChange={(e) => set({ ...f, end: e.target.value })} />}</Field>
        <Field label="Type">{(id) => <Select id={id} value={f.kind} onChange={(e) => set({ ...f, kind: e.target.value as Event['kind'] })} options={Object.entries(KINDS).map(([k, v]) => [k, v.label])} />}</Field>
        <Field label="Repeats">{(id) => <Select id={id} value={f.repeat} onChange={(e) => set({ ...f, repeat: e.target.value as Event['repeat'] })} options={[['none', 'Never'], ['daily', 'Every day'], ['weekdays', 'Mon to Fri'], ['weekly', 'Every week']]} />}</Field>
      </div>
      <Field label="Place (optional)">{(id) => <Input id={id} value={f.place} onChange={(e) => set({ ...f, place: e.target.value })} />}</Field>
      <Switch label="Important" hint="Shows it in the “Important soon” list" on={!!f.important} onChange={(v) => set({ ...f, important: v })} />
      {item.id && f.repeat !== 'none' && <p className="text-sm text-ink-2">Saving or deleting changes every repeat of this event.</p>}
      <Foot label={item.id ? 'Save event' : 'Add event'} onDelete={item.id ? () => { close(); removeWithUndo('events', item as Event, 'Event deleted') } : undefined} />
    </Form>
  )
}
function GoalForm({ item = {} }: { item?: Partial<Goal> }) {
  const [f, set] = useHot('form', { title: item.title ?? '', unit: item.unit ?? '', target: String(item.target ?? ''), current: String(item.current ?? 0), step: String(item.step ?? 1), deadline: item.deadline ?? '' })
  const [err, setErr] = useState<{ title?: string; target?: string }>({})
  const num = (s: string) => parseFloat(s.replace(',', '.'))
  return (
    <Form onSubmit={() => {
      const e = { title: f.title.trim() ? undefined : 'Give the goal a name.', target: num(f.target) > 0 ? undefined : 'Enter a number above 0.' }
      setErr(e); if (e.title || e.target) return
      save('goals', { ...(item as Goal), id: item.id ?? uid(), createdAt: item.createdAt ?? Date.now(), title: f.title.trim(), unit: f.unit.trim(), target: num(f.target), current: Math.max(0, num(f.current) || 0), step: num(f.step) > 0 ? num(f.step) : 1, deadline: f.deadline || undefined })
      close(); toast(item.id ? 'Goal saved' : 'Goal added')
    }}>
      <Field label="Goal" error={err.title}>{(id, d) => <Input id={id} aria-describedby={d} autoFocus placeholder="Read 12 books" value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} />}</Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Target" error={err.target}>{(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" value={f.target} onChange={(e) => set({ ...f, target: e.target.value })} />}</Field>
        <Field label="Unit">{(id) => <Input id={id} placeholder="books" value={f.unit} onChange={(e) => set({ ...f, unit: e.target.value })} />}</Field>
        <Field label="Done so far">{(id) => <Input id={id} inputMode="decimal" value={f.current} onChange={(e) => set({ ...f, current: e.target.value })} />}</Field>
        <Field label="One step adds">{(id) => <Input id={id} inputMode="decimal" value={f.step} onChange={(e) => set({ ...f, step: e.target.value })} />}</Field>
      </div>
      <Field label="Deadline (optional)">{(id) => <Input id={id} type="date" value={f.deadline} onChange={(e) => set({ ...f, deadline: e.target.value })} />}</Field>
      <Foot label={item.id ? 'Save goal' : 'Add goal'} onDelete={item.id ? () => { close(); removeWithUndo('goals', item as Goal, 'Goal deleted') } : undefined} />
    </Form>
  )
}
const local = (ms: number) => { const d = new Date(ms); return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
export function CheckForm({ item = {}, onSaved, inline }: { item?: Partial<Check>; onSaved(): void; inline?: boolean }) {
  const start = { energy: item.energy ?? 5, stress: item.stress ?? 5, sleep: item.sleep === undefined ? '' : String(item.sleep), note: item.note ?? '', mood: item.mood ?? 0, did: (item.did ?? []).filter((x) => ACTIVITIES.includes(x)), other: (item.did ?? []).filter((x) => !ACTIVITIES.includes(x)).join(', '), at: item.at ? local(item.at) : '' }
  const [f, set] = useHot(inline ? 'check' : 'form', start)
  const [err, setErr] = useState('')
  const row = (k: 'energy' | 'stress', label: string, lo: string, hi: string, tone: string) => (
    <Field label={label}>{(id) => <>
      <div className="flex items-center gap-4"><Slider id={id} tone={tone} value={f[k]} text={`${f[k]} of 10`} onChange={(n) => set({ ...f, [k]: n })} /><output htmlFor={id} className="w-8 shrink-0 display text-right text-2xl font-bold tabular-nums">{f[k]}</output></div>
      <div className="-mt-2 flex justify-between pr-12 text-xs text-ink-2"><span>{lo}</span><span>{hi}</span></div></>}</Field>
  )
  return (
    <Form onSubmit={() => {
      const sleep = f.sleep === '' ? undefined : parseFloat(f.sleep.replace(',', '.'))
      if (sleep !== undefined && !(sleep >= 0 && sleep <= 24)) return setErr('Enter hours between 0 and 24.')
      setErr('')
      const at = f.at ? new Date(f.at).getTime() : Date.now()
      const did = [...new Set([...f.did, ...f.other.split(',').map((x) => x.trim().slice(0, 80)).filter(Boolean)])]
      save('checks', { ...(item as Check), id: item.id ?? uid(), at: Number.isFinite(at) ? Math.min(at, Date.now()) : Date.now(), energy: f.energy, stress: f.stress, sleep, note: f.note.trim() || undefined, mood: f.mood || undefined, did: did.length ? did : undefined })
      set({ ...start, at: '', sleep: '', note: '', mood: 0, did: [], other: '' }); toast('Check-in saved'); onSaved()
    }}>
      {row('energy', 'Energy', 'Empty', 'Full', 'text-cyan')}{row('stress', 'Stress', 'Calm', 'Very tense', 'text-violet')}
      <div><p className="mb-1.5 text-sm font-medium text-ink-2">Mood (optional)</p><div role="group" aria-label="Mood" className="flex flex-wrap gap-2">{MOODS.map((m, i) => <Chip key={m} on={f.mood === i + 1} onClick={() => set({ ...f, mood: f.mood === i + 1 ? 0 : i + 1 })}>{m}</Chip>)}</div></div>
      <div><p className="mb-1.5 text-sm font-medium text-ink-2">{item.id ? 'Activities that day (optional)' : 'What did you do today? (optional)'}</p><div role="group" aria-label="Activities" className="flex flex-wrap gap-2">{ACTIVITIES.map((a) => <Chip key={a} on={f.did.includes(a)} onClick={() => set({ ...f, did: f.did.includes(a) ? f.did.filter((x) => x !== a) : [...f.did, a] })}>{a}</Chip>)}</div></div>
      <Field label="Other activity (optional)">{(id) => <Input id={id} placeholder="For example: cooking, swimming" value={f.other} onChange={(e) => set({ ...f, other: e.target.value })} />}</Field>
      <Field label="Sleep last night, in hours (optional)" error={err}>{(id, d) => <Input id={id} aria-describedby={d} inputMode="decimal" placeholder="7.5" value={f.sleep} onChange={(e) => set({ ...f, sleep: e.target.value })} />}</Field>
      <Field label="Note (optional)" hint="Private. The coach reads mood, activities and notes only if you switch on “Check-in notes”.">{(id, d) => <Textarea id={id} aria-describedby={d} rows={2} value={f.note} onChange={(e) => set({ ...f, note: e.target.value })} />}</Field>
      {item.id && <Field label="Time">{(id) => <Input id={id} type="datetime-local" value={f.at} onChange={(e) => set({ ...f, at: e.target.value })} />}</Field>}
      {inline ? <Button look="primary" type="submit" className="w-full">Save check-in</Button> : <Foot label="Save check-in" onDelete={item.id ? () => { close(); removeWithUndo('checks', item as Check, 'Check-in deleted') } : undefined} />}
    </Form>
  )
}

function WidgetRow({ w, i, n, change, move }: { w: WidgetPref; i: number; n: number; change(p: Partial<WidgetPref>): void; move(d: number): void }) {
  const drag = useDragControls()
  return (
    <Reorder.Item value={w} dragListener={false} dragControls={drag} className="rounded-control border border-line bg-surface p-2">
      <div className="flex items-center">
        <span onPointerDown={(e) => drag.start(e)} className="grid h-11 w-8 cursor-grab touch-none place-items-center text-ink-3" title="Drag to reorder"><GripVertical size={20} strokeWidth={1.75} aria-hidden /></span>
        <div className="flex-1 pl-1"><Switch label={WIDGETS[w.id]} on={w.on} onChange={(on) => change({ on })} /></div>
        <span className="flex"><IconButton icon={ChevronUp} label={`Move ${WIDGETS[w.id]} up`} side="top" disabled={!i} onClick={() => move(-1)} /><IconButton icon={ChevronDown} label={`Move ${WIDGETS[w.id]} down`} side="top" disabled={i === n - 1} onClick={() => move(1)} /></span>
      </div>
      <div className="hidden pl-9 md:block">
        <span><Tabs label={`Width of ${WIDGETS[w.id]}`} value={w.wide ? 'full' : 'half'} onChange={(v) => change({ wide: v === 'full' })} items={[['half', 'Half'], ['full', 'Full width']]} /></span>
      </div>
    </Reorder.Item>
  )
}
function WidgetsForm() {
  const saved = useSettings()
  const [list, setList] = useState(saved.widgets)
  const [panel, setPanel] = useState(saved.panel)
  const move = (i: number, d: number) => { const l = [...list]; [l[i], l[i + d]] = [l[i + d], l[i]]; setList(l) }
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">Drag a card or use the arrows. Switch off what you do not need.</p>
      <Reorder.Group axis="y" values={list} onReorder={setList} className="space-y-2">
        {list.map((w, i) => <WidgetRow key={w.id} w={w} i={i} n={list.length} move={(d) => move(i, d)} change={(p) => setList(list.map((x) => (x.id === w.id ? { ...x, ...p } : x)))} />)}
      </Reorder.Group>
      <Switch label="Side panel" hint="Coach, next step and important events" on={panel} onChange={setPanel} />
      <div className="flex gap-2"><Button look="ghost" onClick={() => { setList(defaultWidgets); setPanel(true) }}>Reset</Button><span className="flex-1" /><Button look="ghost" onClick={close}>Cancel</Button><Button look="primary" onClick={() => { setSettings({ widgets: list, panel }); close(); toast('Dashboard saved') }}>Save layout</Button></div>
    </div>
  )
}
export function Modals() {
  const m = ui.use().modal
  if (!m) return null
  const title = { task: m.t === 'task' && m.item?.id ? 'Edit task' : 'New task', event: m.t === 'event' && m.item?.id ? 'Edit event' : 'New event', goal: m.t === 'goal' && m.item?.id ? 'Edit goal' : 'New goal', check: m.t === 'check' && m.item?.id ? 'Edit check-in' : 'Check in', widgets: 'Customize dashboard', external: m.t === 'external' ? m.item.title : '', confirm: m.t === 'confirm' ? m.title : '' }[m.t]
  return (
    <Modal key={m.t} title={title} onClose={close}>
      {m.t === 'task' && <TaskForm item={m.item} />}{m.t === 'event' && <EventForm item={m.item} />}{m.t === 'goal' && <GoalForm item={m.item} />}
      {m.t === 'check' && <CheckForm item={m.item} onSaved={close} />}{m.t === 'widgets' && <WidgetsForm />}
      {m.t === 'external' && <div className="space-y-4"><dl className="space-y-1 text-ink-2"><dd>{fmt(m.item.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {m.item.allDay ? 'all day' : `${m.item.start} to ${m.item.end}`}</dd>{m.item.place && <dd className="[overflow-wrap:anywhere]">{m.item.place}</dd>}</dl><p className="text-sm text-ink-2">This comes from Google Calendar. Change it there and LifeOS follows.</p><a href={m.item.ext} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-raised px-4 text-sm font-medium transition duration-button hover:border-ink-3"><ExternalLink size={16} strokeWidth={1.75} aria-hidden />Open in Google Calendar</a></div>}
      {m.t === 'confirm' && <div className="space-y-4"><p className="text-ink-2">{m.body}</p><div className="flex justify-end gap-2"><Button look="ghost" autoFocus onClick={close}>Cancel</Button><Button look="danger" onClick={() => { m.run(); close() }}>{m.action}</Button></div></div>}
    </Modal>
  )
}
