import { Timer, X } from 'lucide-react'
import { startTimer, stopTimer, timer } from '../../lib/timer'
import { Button, Icon, IconButton } from './controls'

export function TimerBar() {
  const { run, now } = timer.use()
  if (!run) return null
  const left = Math.max(0, Math.ceil((run.end - now) / 1000)), done = !left
  return (
    <section aria-label="Timer" className="relative flex shrink-0 items-center gap-3 border-b border-active bg-cyan-muted/60 px-4 sm:px-6">
      <Icon as={Timer} className="text-cyan" />
      <p className="flex-1 py-3 text-sm"><span className="font-medium">{run.label}</span>{!done && <span className="ml-2 font-mono tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}<span role="status">{done && ' is finished.'}</span></p>
      {done && run.next && <Button onClick={() => startTimer(run.next!.label, run.next!.min)}>{run.next.label}, {run.next.min} min</Button>}
      <IconButton icon={X} label={done ? 'Close timer' : 'Stop timer'} onClick={stopTimer} />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-cyan" style={{ transform: `scaleX(${1 - left / (run.total / 1000)})` }} />
    </section>
  )
}
