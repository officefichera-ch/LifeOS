import clsx from 'clsx'
import { motion } from 'framer-motion'
import { Check, ChevronDown, LoaderCircle, type LucideIcon } from 'lucide-react'
import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { motionTokens } from '../../lib/theme'

export const Icon = ({ as: I, size = 20, className }: { as: LucideIcon; size?: 16 | 20 | 24; className?: string }) => <I size={size} strokeWidth={1.75} aria-hidden className={clsx('shrink-0', className)} />

const looks = {
  primary: 'bg-cyan bg-button text-bg font-semibold hover:shadow-glow hover:brightness-105 active:brightness-95',
  secondary: 'border border-line bg-raised text-ink hover:border-active hover:bg-line active:bg-raised',
  ghost: 'text-ink-2 hover:bg-line hover:text-ink active:bg-raised',
  danger: 'border border-error/40 bg-error/10 text-error hover:bg-error/20 active:bg-error/10',
}
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks; icon?: LucideIcon; loading?: boolean }
export const Button = forwardRef<HTMLButtonElement, BtnProps>(({ look = 'secondary', icon, loading, children, className, disabled, type = 'button', ...p }, ref) => (
  <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} {...p}
    className={clsx('inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium transition duration-button ease-out active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100', looks[look], className)}>
    {loading ? <Icon as={LoaderCircle} size={16} className="animate-spin" /> : icon && <Icon as={icon} size={16} />}
    {children}
  </button>
))
export const Tooltip = ({ text, children, side = 'bottom' }: { text: string; children: ReactNode; side?: 'bottom' | 'right' | 'top' }) => (
  <span className="group/tip relative inline-flex">
    {children}
    <span aria-hidden className={clsx('glass pointer-events-none absolute z-40 hidden w-max max-w-56 rounded-md px-2 py-1 text-xs text-ink [@media(hover:hover)]:group-hover/tip:block group-has-[:focus-visible]/tip:block group-has-[[aria-expanded=true]]/tip:!hidden',
      side === 'right' ? 'left-full top-1/2 ml-2 -translate-y-1/2' : side === 'top' ? 'bottom-full right-0 mb-1' : 'right-0 top-full mt-1')}>{text}</span>
  </span>
)
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; active?: boolean; side?: 'bottom' | 'right' | 'top' }>(({ icon, label, active, side, className, ...p }, ref) => (
  <Tooltip text={label} side={side}>
    <button ref={ref} type="button" aria-label={label} {...p} className={clsx('relative inline-grid h-11 w-11 place-items-center rounded-control transition duration-button active:scale-95 disabled:cursor-not-allowed disabled:opacity-40', active ? 'bg-cyan-muted text-cyan' : 'text-ink-2 hover:bg-line hover:text-ink', className)}>
      <Icon as={icon} />{p.children}
    </button>
  </Tooltip>
))

export const Field = ({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string, describedBy?: string) => ReactNode }) => {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink-2">{label}</label>
      {children(id, error || hint ? id + 'h' : undefined)}
      {(error || hint) && <p id={id + 'h'} role={error ? 'alert' : undefined} className={clsx('text-xs', error ? 'text-error' : 'text-ink-2')}>{error || hint}</p>}
    </div>
  )
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => <input ref={ref} {...p} className={clsx('field h-11 [color-scheme:dark]', className)} />)
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => <textarea ref={ref} {...p} className={clsx('field py-2.5', className)} />)
export const Select = ({ options, className, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { options: [string, string][] }) => (
  <span className={clsx('relative block', className)}>
    <select {...p} className="field h-11 appearance-none pr-9">{options.map(([v, l]) => <option key={v} value={v} className="bg-side">{l}</option>)}</select>
    <Icon as={ChevronDown} size={16} className="pointer-events-none absolute right-3 top-3.5 text-ink-2" />
  </span>
)
export const Slider = ({ id, value, onChange, min = 1, max = 10, step = 1, tone = 'text-cyan', text }: { id: string; value: number; onChange(n: number): void; min?: number; max?: number; step?: number; tone?: string; text: string }) => (
  <input id={id} type="range" className={tone} min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(+e.target.value)}
    ref={(el) => { el?.style.setProperty('--fill', `${((value - min) / (max - min)) * 100}%`) }} />
)
export const Switch = ({ on, onChange, label, hint }: { on: boolean; onChange(v: boolean): void; label: string; hint?: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="group flex min-h-11 w-full items-center gap-3 rounded-control py-1.5 text-left">
    <span className="flex-1"><span className="block text-sm font-medium">{label}</span>{hint && <span className="block text-xs text-ink-2">{hint}</span>}</span>
    <span className={clsx('flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition duration-button', on ? 'border-transparent bg-cyan bg-accent' : 'border-ink-3 bg-side group-hover:border-ink-2')}>
      <span className={clsx('h-4 w-4 rounded-full transition duration-button', on ? 'translate-x-4 bg-ink shadow-card' : 'bg-ink-2')} />
    </span>
  </button>
)
export const Checkbox = ({ on, onChange, label }: { on: boolean; onChange(): void; label: string }) => (
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={onChange} className="group grid h-11 w-11 shrink-0 place-items-center rounded-control">
    <span className={clsx('grid h-[22px] w-[22px] place-items-center rounded-sm border transition duration-micro', on ? 'border-success bg-success text-bg' : 'border-ink-3 group-hover:border-cyan')}>{on && <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={motionTokens.button}><Check size={16} strokeWidth={3} aria-hidden /></motion.span>}</span>
  </button>
)
export const Tabs = <T extends string>({ value, onChange, items, label }: { value: T; onChange(v: T): void; items: [T, string][]; label: string }) => (
  <div role="group" aria-label={label} className="inline-flex max-w-full gap-1 rounded-control border border-subtle bg-side p-1">
    {items.map(([v, l]) => (
      <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={clsx('min-h-9 rounded-md px-3 text-sm font-medium transition duration-button', v === value ? 'bg-cyan-muted bg-nav-active text-cyan shadow-card' : 'text-ink-2 hover:bg-raised hover:text-ink')}>{l}</button>
    ))}
  </div>
)
const tones = { neutral: 'border-line text-ink-2', info: 'border-active bg-cyan-muted text-cyan', good: 'border-success/30 bg-success/10 text-success', watch: 'border-warning/30 bg-warning/10 text-warning', bad: 'border-error/30 bg-error/10 text-error' }
export const Badge = ({ tone = 'neutral', icon, children }: { tone?: keyof typeof tones; icon?: LucideIcon; children: ReactNode }) => <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium', tones[tone])}>{icon && <Icon as={icon} size={16} />}{children}</span>
export const Chip = ({ on, children, onClick }: { on: boolean; children: string; onClick(): void }) => <button type="button" aria-pressed={on} onClick={onClick} className={clsx('min-h-11 rounded-control border px-4 text-sm font-medium transition duration-button active:scale-[.98]', on ? 'border-active bg-cyan-muted text-cyan' : 'border-line bg-surface text-ink-2 hover:border-ink-3 hover:text-ink')}>{children}</button>
