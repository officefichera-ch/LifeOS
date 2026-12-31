import clsx from 'clsx'
import { motion } from 'framer-motion'
import { X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { color, motionTokens } from '../../lib/theme'
import { Icon, IconButton } from './controls'

export const Card = ({ title, action, children, className, note }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; note?: string }) => (
  <section className={clsx('card card-hover flex h-full flex-col p-4 sm:p-5', className)}>
    {(title || action) && (
      <header className={clsx('mb-3 flex items-center gap-2', action && 'min-h-9')}>
        <div className="flex-1"><h2 className="text-lg font-semibold">{title}</h2>{note && <p className="text-xs text-ink-2">{note}</p>}</div>
        {action}
      </header>
    )}
    {children}
  </section>
)
export const Stat = ({ label, value, unit, change, icon }: { label: string; value: string; unit?: string; change?: ReactNode; icon?: LucideIcon }) => (
  <div className="card card-hover p-4 sm:p-5">
    <p className="flex items-center gap-2 text-sm text-ink-2">{icon && <Icon as={icon} size={16} className="text-violet-soft" />}{label}</p>
    <p className="display mt-2 text-3xl font-bold tabular-nums">{value}{unit && <span className="ml-1 text-sm font-medium tracking-normal text-ink-2">{unit}</span>}</p>
    <div className="mt-1 text-xs text-ink-2">{change}</div>
  </div>
)
export const Progress = ({ value, label, budget }: { value: number; label: string; /** Full is a limit here, not a success. */ budget?: boolean }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.min(100, Math.round(value * 100))} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-line">
    <motion.div className={clsx('h-full rounded-full', value >= 1 ? (budget ? 'bg-warning' : 'bg-success') : 'bg-violet bg-accent')} initial={{ width: 0 }} animate={{ width: `${Math.min(1, value) * 100}%` }} transition={motionTokens.draw} />
  </div>
)
const ARC = 2 * Math.PI * 32
/** A gauge from 1 to 10. The number inside always says the same as the arc. */
export const Ring = ({ value, tone, small }: { small?: boolean; value: number | null; tone: 'energy' | 'stress' }) => (
  <span className={clsx('relative grid shrink-0 place-items-center', small ? 'h-14 w-14' : 'h-[76px] w-[76px]')}>
    <svg viewBox="0 0 76 76" className="absolute inset-0 -rotate-90" aria-hidden>
      <defs><linearGradient id={'ring-' + tone} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={tone === 'energy' ? color.cyan : color.violet} /><stop offset="1" stopColor={tone === 'energy' ? color.blue : color.violetSoft} />
      </linearGradient></defs>
      <circle cx="38" cy="38" r="32" fill="none" stroke={color.line} strokeWidth="7" />
      {value !== null && <motion.circle cx="38" cy="38" r="32" fill="none" stroke={`url(#ring-${tone})`} strokeWidth="7" strokeLinecap="round" strokeDasharray={ARC} initial={{ strokeDashoffset: ARC }} animate={{ strokeDashoffset: ARC * (1 - value / 10) }} transition={motionTokens.draw} />}
    </svg>
    <span className="display text-2xl font-bold tabular-nums">{value ?? '–'}</span>
  </span>
)
export const Empty = ({ icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) => (
  <div className="empty flex flex-1 items-center gap-4 py-3">
    <span className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-control border border-line bg-violet-muted text-violet-soft"><Icon as={icon} size={24} /></span>
    <div className="flex-1"><p className="font-semibold">{title}</p><p className="max-w-[46ch] text-sm text-ink-2">{body}</p>{action && <div className="mt-3">{action}</div>}</div>
  </div>
)
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={clsx('animate-pulse rounded-card bg-surface bg-card', className)} />

/** Native <dialog>: focus stays inside, Escape closes, focus returns. A bottom sheet on phones. */
export function Modal({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId()
  useEffect(() => { const back = document.activeElement as HTMLElement | null; ref.current?.showModal(); return () => back?.focus?.() }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => e.target === ref.current && onClose()}
      className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-bg/70 backdrop:backdrop-blur-sm">
      <div className="pointer-events-none flex h-full items-end justify-center sm:items-center sm:p-6">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={motionTokens.card}
          className="glass pointer-events-auto flex max-h-[90%] w-full flex-col rounded-t-panel sm:max-w-lg sm:rounded-panel">
          <header className="flex items-center gap-2 border-b border-subtle py-2 pl-5 pr-2"><h2 id={id} className="flex-1 text-lg font-semibold">{title}</h2><IconButton icon={X} label="Close" onClick={onClose} /></header>
          <div className="overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
        </motion.div>
      </div>
    </dialog>
  )
}
export function Popover({ trigger, label, children, className }: { trigger: (p: { onClick(): void; 'aria-expanded': boolean; 'aria-haspopup': 'dialog' }) => ReactNode; label: string; children: (close: () => void) => ReactNode; className?: string }) {
  const [on, set] = useState(false), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!on) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) set(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { set(false); box.current?.querySelector('button')?.focus() } }
    addEventListener('pointerdown', out); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', esc) }
  }, [on])
  return (
    <div ref={box} className="relative">
      {trigger({ onClick: () => set(!on), 'aria-expanded': on, 'aria-haspopup': 'dialog' })}
      {on && <motion.div role="dialog" aria-label={label} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={motionTokens.button} className={clsx('glass absolute right-0 top-full z-50 mt-2 rounded-card p-2', className)}>{children(() => set(false))}</motion.div>}
    </div>
  )
}
