import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Bell, CalendarDays, ChartNoAxesCombined, CloudOff, Info, LayoutDashboard, Lightbulb, ListTodo, LogOut, MessageSquareText, PanelLeftClose, PanelLeftOpen, Plus, Settings2, Target, TriangleAlert, UserRound, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { daySummary, notices } from '../../lib/derive'
import { fmt } from '../../lib/dates'
import { retrySaves, setExamples, setSettings, store, useLists, useSettings } from '../../lib/store'
import { color, motionTokens } from '../../lib/theme'
import { account, cloud } from '../../lib/account'
import { dropToast, go, open, toast, ui, type Page } from '../../lib/ui'
import { Avatar } from '../ui/Avatar'
import { Button, Icon, IconButton, Tooltip } from '../ui/controls'
import { companion } from '../../lib/companion'
import { Companion } from './Companion'
import { DockIcon, type DockName } from './DockIcon'
import { TimerBar } from '../ui/TimerBar'
import { Popover } from '../ui/surfaces'

export const NAV: Record<Page, { label: string; icon: LucideIcon }> = {
  today: { label: 'Today', icon: LayoutDashboard }, calendar: { label: 'Calendar', icon: CalendarDays }, tasks: { label: 'Tasks', icon: ListTodo },
  energy: { label: 'Energy', icon: Activity }, skills: { label: 'Skills', icon: Lightbulb }, goals: { label: 'Goals', icon: Target }, analytics: { label: 'Analytics', icon: ChartNoAxesCombined },
  coach: { label: 'Coach', icon: MessageSquareText }, profile: { label: 'My profile', icon: UserRound }, preferences: { label: 'Settings', icon: Settings2 },
}
const Logo = () => (
  <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden>
    <defs><linearGradient id="logo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color.cyan} /><stop offset="1" stopColor={color.violet} /></linearGradient></defs>
    <circle cx="16" cy="16" r="13" fill="none" className="stroke-line" strokeWidth="3.5" />
    <path d="M16 3a13 13 0 1 1-11.3 6.5" fill="none" stroke="url(#logo)" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="16" cy="16" r="4" className="fill-ink" />
  </svg>
)
/** Slides from item to item, so the eye follows the change of page. */
const Marker = ({ id, className }: { id: string; className: string }) => <motion.span layoutId={id} aria-hidden transition={motionTokens.card} className={clsx('pointer-events-none absolute rounded-full bg-cyan shadow-glow', className)} />
const NavItem = ({ page, active, wide }: { page: Page; active: boolean; wide: boolean }) => {
  const b = (
    <button type="button" aria-label={NAV[page].label} aria-current={active ? 'page' : undefined} onClick={() => go(page)}
      className={clsx('press relative flex h-11 items-center gap-3 rounded-control text-sm font-medium', wide ? 'w-full px-4' : 'w-11 justify-center', active ? 'bg-nav-active text-cyan' : 'text-ink-2 hover:bg-line hover:text-ink')}>
      {active && <Marker id="side" className="inset-y-2.5 left-0 w-1" />}
      <Icon as={NAV[page].icon} />{wide && NAV[page].label}
    </button>
  )
  return wide ? b : <Tooltip text={NAV[page].label} side="right">{b}</Tooltip>
}
function Sidebar({ page }: { page: Page }) {
  const big = useMedia('(min-width:1024px)'), pref = useSettings().sidebar
  const wide = big && pref
  return (
    <nav aria-label="Main" className={clsx('hidden shrink-0 flex-col gap-1 border-r border-line bg-side/70 p-3 pt-[max(16px,env(safe-area-inset-top))] md:flex', wide ? 'w-60' : 'w-[69px]')}>
      <div className={clsx('mb-6 flex items-center gap-3', wide ? 'px-2' : 'justify-center')}><Logo />{wide && <span className="display text-xl font-bold">LifeOS</span>}</div>
      {usePages().filter((p) => p !== 'preferences').map((p) => <NavItem key={p} page={p} active={p === page} wide={wide} />)}
      <span className="flex-1" />
      <NavItem page="preferences" active={page === 'preferences'} wide={wide} />
      {big && <IconButton icon={wide ? PanelLeftClose : PanelLeftOpen} label={wide ? 'Collapse sidebar' : 'Expand sidebar'} side="right" onClick={() => setSettings({ sidebar: !pref })} />}
    </nav>
  )
}
function BottomNav({ page }: { page: Page }) {
  const [more, setMore] = useState(false), box = useRef<HTMLElement>(null), rest = usePages().filter((p) => !['today', 'calendar', 'tasks', 'coach'].includes(p))
  useEffect(() => {
    if (!more) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setMore(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMore(false); box.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus() } }
    addEventListener('pointerdown', out); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', esc) }
  }, [more])
  const item = (key: DockName, label: string, on: boolean, f: () => void, extra?: object) => (
    <button key={key} type="button" {...extra} aria-current={on ? 'page' : undefined} onClick={f} className="dock-item">
      <span className="dock-well">{on && <motion.span layoutId="bottom" aria-hidden transition={{ type: 'spring', stiffness: 420, damping: 36 }} className="dock-pill" />}<DockIcon name={key} /></span>
      <span>{label}</span>
    </button>
  )
  return (
    <nav ref={box} aria-label="Main" className="dock relative z-[35] flex shrink-0 md:hidden">
      {(['today', 'calendar', 'tasks', 'coach'] as const).map((p) => item(p, NAV[p].label, p === page, () => go(p)))}
      {item('more', 'More', rest.includes(page), () => setMore(!more), { 'aria-haspopup': 'dialog', 'aria-expanded': more })}
      <AnimatePresence>{more && (
        <motion.div key="more-menu" role="dialog" aria-label="More" initial={{ opacity: 0, y: 32, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }} transition={motionTokens.card} style={{ transformOrigin: 'bottom right' }} className="glass absolute bottom-full right-2 mb-2 w-52 rounded-card p-2">
          {rest.map((p, i) => <motion.button key={p} type="button" aria-current={p === page ? 'page' : undefined} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...motionTokens.card, delay: 0.04 + i * 0.035 }} onClick={() => { setMore(false); go(p) }} className={clsx('flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm font-medium', p === page ? 'bg-nav-active text-cyan' : 'text-ink hover:bg-line/40')}><Icon as={NAV[p].icon} />{NAV[p].label}</motion.button>)}
        </motion.div>
      )}</AnimatePresence>
    </nav>
  )
}
/** Skills appear in the navigation once a condition is in the profile. */
const usePages = () => (Object.keys(NAV) as Page[]).filter((p): boolean => p !== 'profile')
export function useMedia(q: string) {
  const [on, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return on
}
export const useName = () => { const s = store.use(); return (s.settings.name ?? s.hostName).trim() }

function Bells() {
  const lists = useLists(), { dismissed, profile } = useSettings(), { now } = ui.use()
  const list = notices(lists, now, profile?.needs).filter((n) => !dismissed.includes(n.id))
  const drop = (ids: string[]) => setSettings({ dismissed: [...dismissed, ...ids].slice(-60) })
  return (
    <Popover label="Notifications" className="w-[min(340px,calc(100vw-32px))] max-sm:-right-12"
      trigger={(p) => <IconButton icon={Bell} className="hdr-act" label={list.length ? `Notifications, ${list.length} new` : 'Notifications'} {...p}>{list.length > 0 && <span aria-hidden className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-bg bg-cyan" />}</IconButton>}>
      {(close) => <>
        <div className="flex min-h-9 items-center px-2"><p className="flex-1 font-semibold">Notifications</p>{list.length > 1 && <button type="button" className="rounded-md px-2 py-1 text-sm text-cyan hover:text-cyan-hover" onClick={() => drop(list.map((n) => n.id))}>Dismiss all</button>}</div>
        {!list.length && <p className="px-2 pb-3 pt-1 text-sm text-ink-2">Nothing needs your attention.</p>}
        {list.map((n) => (
          <div key={n.id} className="flex items-start gap-1 rounded-control hover:bg-line/40">
            <button type="button" onClick={() => { close(); go(n.page) }} className="flex flex-1 gap-3 rounded-control p-2 text-left"><Icon as={n.tone === 'watch' ? TriangleAlert : Info} className={clsx('mt-0.5', n.tone === 'watch' ? 'text-warning' : 'text-cyan')} /><span><span className="block text-sm font-medium">{n.title}</span><span className="block text-xs text-ink-2">{n.body}</span></span></button>
            <IconButton icon={X} label={`Dismiss ${n.title}`} side="top" onClick={() => drop([n.id])} />
          </div>
        ))}
      </>}
    </Popover>
  )
}
function Profile() {
  const { user } = account.use()
  const name = useName(), { sync, failed, settings } = store.use()
  const row = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm hover:bg-line/40'
  return (
    <Popover label="Profile" className="w-64" trigger={(p) => <button type="button" aria-label="Profile menu" {...p} className="hdr-avatar relative grid h-11 w-11 place-items-center"><Avatar name={name} className="h-9 w-9 text-sm transition duration-button hover:brightness-110" /></button>}>
      {(close) => <>
        <div className="flex items-center gap-3 px-3 py-2"><Avatar name={name} className="h-11 w-11" /><div className="flex-1"><p className="font-semibold [overflow-wrap:anywhere]">{[name, settings.person?.last].filter(Boolean).join(' ') || 'Your LifeOS'}</p><p className="text-xs text-ink-2">{user ? user.email : failed ? 'Some changes are not saved yet' : sync === 'cloud' ? 'Saved to your private space' : 'Saved in this browser only'}</p></div></div>
        <button type="button" className={row} onClick={() => { close(); go('profile') }}><Icon as={UserRound} size={16} />My profile</button>
        <button type="button" className={row} onClick={() => { close(); go('preferences') }}><Icon as={Settings2} size={16} />Settings</button>
        <button type="button" className={row} onClick={() => { close(); go('today'); open({ t: 'widgets' }) }}><Icon as={LayoutDashboard} size={16} />Customize dashboard</button>
        {user && <button type="button" className={row} onClick={() => cloud().then((c) => c.auth.signOut()).then(() => location.reload(), (e) => toast((e as Error).message, undefined, 'error'))}><Icon as={LogOut} size={16} />Sign out</button>}
        {settings.examples && <button type="button" className={row} onClick={() => { close(); setExamples(false) }}><Icon as={X} size={16} />Clear example data</button>}
      </>}
    </Popover>
  )
}
export function Header() {
  const { page, now } = ui.use(), name = useName(), h = new Date(now).getHours(), sum = daySummary(useLists(), now)
  const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <header className="hdr relative z-20 flex shrink-0 items-center gap-1 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 sm:pt-[max(20px,env(safe-area-inset-top))]">
      <span className="hdr-aura" aria-hidden />
      <div className="flex-1"><h1 key={page} className="hdr-title text-xl font-bold sm:text-3xl">{page === 'today' ? <>{greet}{name && ', '}{name && <span className="hdr-name">{name}</span>}</> : NAV[page].label}</h1>{page === 'today' && <p className="hdr-date text-sm text-ink-2"><span className="hdr-day">{fmt(now, { weekday: 'long' })}</span>, {fmt(now, { day: 'numeric', month: 'long' })}<span className="hidden sm:inline"><span className="hdr-sep" aria-hidden />{sum}</span></p>}</div>
      <Popover label="Add" className="w-52" trigger={(p) => <IconButton icon={Plus} label="Add" className="hdr-act" {...p} />}>
        {(close) => ([['check', 'Check-in', Activity], ['task', 'Task', ListTodo], ['event', 'Event', CalendarDays], ['goal', 'Goal', Target]] as const).map(([t, l, i]) => <button key={t} type="button" className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm hover:bg-line/40" onClick={() => { close(); open({ t }) }}><Icon as={i} size={16} />{l}</button>)}
      </Popover>
      <Bells /><Profile />
    </header>
  )
}
function Banner() {
  const { failed, sync, settings } = store.use()
  if (failed) return <div role="alert" className="flex flex-wrap items-center gap-x-3 border-b border-error/30 bg-error/10 px-4 py-1 text-sm sm:px-6"><Icon as={CloudOff} size={16} className="text-error" /><span className="flex-1">Some changes are not saved yet. Keep this page open.</span><Button look="ghost" onClick={retrySaves}>Try again</Button></div>
  if (settings.examples && sync !== 'loading') return <div className="flex shrink-0 items-center gap-3 border-y border-subtle bg-violet-muted/50 px-4 text-sm text-ink-2 sm:px-6"><span className="flex-1 py-2">Example data. What you add yourself is saved{sync === 'local' ? ' in this browser' : ''}.</span><button type="button" onClick={() => setExamples(false)} className="min-h-11 shrink-0 font-medium text-cyan hover:text-cyan-hover">Clear examples</button></div>
  return null
}
function Toasts() {
  const { panel } = companion.use(), { page, toasts } = ui.use()
  return (
  <div role="status" className={clsx('dock-lift pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4', panel ? 'top-20' : page === 'coach' ? 'bottom-[calc(184px+env(safe-area-inset-bottom))] md:bottom-36' : 'bottom-[calc(72px+env(safe-area-inset-bottom))] md:bottom-6')}>
    <AnimatePresence>{toasts.map((t) => (
      <motion.div key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={motionTokens.button} className={clsx('glass pointer-events-auto flex min-h-11 items-center gap-3 rounded-control px-4 text-sm', t.tone === 'error' && 'border-error/40')}>
        {t.text}{t.undo && <button type="button" className="min-h-11 font-semibold text-cyan hover:text-cyan-hover" onClick={() => { t.undo!(); dropToast(t.id) }}>Undo</button>}
      </motion.div>
    ))}</AnimatePresence>
  </div>
  )
}
export function Shell({ children }: { children: ReactNode }) {
  const { page } = ui.use(), { look, profile } = useSettings(), main = useRef<HTMLElement>(null)
  const still = !!profile?.needs.includes('motion')
  useEffect(() => { document.documentElement.dataset.look = look; document.documentElement.dataset.still = String(still) }, [look, still])
  useEffect(() => { main.current?.scrollTo(0, 0) }, [page])
  const fill = page === 'coach'
  return (
    <div className="flex h-full pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <Sidebar page={page} />
      <div className="flex flex-1 flex-col">
        <Header /><Banner /><TimerBar />
        <main ref={main} className={clsx('relative min-h-0 flex-1', fill ? 'overflow-hidden' : 'overflow-y-auto')}>
          <motion.div key={page} initial={{ y: 10 }} animate={{ y: 0 }} transition={motionTokens.page} className={fill ? 'h-full' : 'mx-auto max-w-[1440px] p-4 pb-24 sm:px-6'}>{children}</motion.div>
        </main>
        <BottomNav page={page} />
      </div>
      <Toasts /><Companion />
    </div>
  )
}
