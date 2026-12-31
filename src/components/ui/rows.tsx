import clsx from 'clsx'
import { Flag, MapPin, Pencil, Repeat2 } from 'lucide-react'
import { relDay, ymd } from '../../lib/dates'
import { removeWithUndo, save } from '../../lib/store'
import { KINDS } from '../../lib/theme'
import type { Event, Task } from '../../lib/types'
import { open, toast } from '../../lib/ui'
import { Trash2 } from 'lucide-react'
import { Badge, Checkbox, Icon, IconButton } from './controls'

export const openEvent = (e: Event) => open(e.ext ? { t: 'external', item: e } : { t: 'event', item: e })
export const toggleTask = (t: Task) => { save('tasks', { ...t, done: !t.done, doneAt: t.done ? undefined : Date.now() }); if (!t.done) toast('Task done', () => save('tasks', t)) }
export const TaskRow = ({ t, full }: { t: Task; full?: boolean }) => {
  const late = !t.done && t.due && t.due < ymd()
  return (
    <li className="group flex items-center rounded-control transition duration-micro hover:bg-raised/60">
      <Checkbox on={t.done} onChange={() => toggleTask(t)} label={t.title} />
      <button type="button" onClick={() => open({ t: 'task', item: t })} className="flex min-h-11 flex-1 items-center gap-2 rounded-control py-1.5 pr-2 text-left">
        <span className="flex-1"><span className={clsx('block text-sm [overflow-wrap:anywhere]', t.done && 'text-ink-2 line-through')}>{t.title}</span>{full && t.notes && <span className="line-clamp-1 text-xs text-ink-2">{t.notes}</span>}</span>
        {t.area === 'work' && <Badge>Work</Badge>}{t.priority === 'high' && !t.done && <Badge tone="watch" icon={Flag}>High</Badge>}
        {t.due && !t.done && <span className={clsx('shrink-0 text-xs', late ? 'text-error' : 'text-ink-2')}>{late ? 'Late: ' : ''}{relDay(t.due)}</span>}
      </button>
      {full && <span className="hidden sm:flex"><IconButton icon={Pencil} label="Edit task" onClick={() => open({ t: 'task', item: t })} /><IconButton icon={Trash2} label="Delete task" onClick={() => removeWithUndo('tasks', t, 'Task deleted')} /></span>}
    </li>
  )
}
export const EventRow = ({ e, date, past, live, plain, tight }: { tight?: boolean; plain?: boolean; e: Event; date?: string; past?: boolean; live?: boolean }) => (
  <li>
    <button type="button" onClick={() => openEvent(e)} className={clsx('flex w-full items-center gap-3 rounded-control px-2 text-left', tight ? 'min-h-11 py-0.5 md:min-h-10' : 'min-h-12 py-1.5', 'transition duration-micro hover:bg-raised/60', live && 'border border-active bg-cyan-muted/60', past && 'text-ink-2')}>
      <span className="w-[5.5ch] shrink-0 font-mono text-sm leading-tight">{e.allDay ? <span className="font-sans text-xs text-ink-2">All day</span> : <>{e.start}<span className="block text-xs text-ink-2">{e.end}</span></>}</span>
      <span className={clsx('h-8 w-1 shrink-0 rounded-full', KINDS[e.kind].dot, past && 'opacity-40')} />
      <span className="flex-1"><span className="block text-sm font-medium [overflow-wrap:anywhere]">{e.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">{date && <span>{relDay(date)}</span>}<span>{e.ext ? 'Google Calendar' : KINDS[e.kind].label}</span>{e.place && <span className="inline-flex items-center gap-1"><Icon as={MapPin} size={16} className="h-3 w-3" />{e.place}</span>}{(e.repeat !== 'none' || e.series) && <Repeat2 size={12} aria-label="Repeats" />}</span></span>
      {live && <Badge tone="info">Now</Badge>}{e.important && !live && !plain && <Badge tone="watch" icon={Flag}>Important</Badge>}
    </button>
  </li>
)
