import { MotionConfig } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import './styles/hover.css'
import './styles/dock-header.css'
import { Modals } from './components/forms'
import { Shell } from './components/shell/Shell'
import { Skeleton } from './components/ui/surfaces'
import { Button } from './components/ui/controls'
import { account, cloud, HAS_ACCOUNTS } from './lib/account'
import { startLinks } from './lib/links'
import { AccountPage } from './pages/Account'
import { Skills } from './pages/Skills'
import { Setup } from './pages/Setup'
import { startCoach } from './lib/coach'
import { loadHot, readHot } from './lib/hot'
import { resumeTimer } from './lib/timer'
import { startStore, store } from './lib/store'
import { ui, type Page } from './lib/ui'
import { Analytics, Calendar, Energy, Goals, Preferences, Tasks, Today } from './pages'
import { CoachPage } from './pages/Coach'
import { ProfilePage } from './pages/Profile'

const PAGE: Record<Page, () => JSX.Element> = { today: Today, calendar: Calendar, tasks: Tasks, energy: Energy, skills: Skills, goals: Goals, analytics: Analytics, coach: CoachPage, profile: ProfilePage, preferences: Preferences }
const Loading = () => <div role="status" aria-label="Loading your data" className="grid gap-4 md:grid-cols-2"><Skeleton className="h-80 md:col-span-2" /><Skeleton className="h-56" /><Skeleton className="h-56" /></div>
let started = false
/** Opens the data once, for the person who is signed in. */
const openStore = (u: { id: string; name: string }) => { if (started) return; started = true; void cloud().then((c) => startStore({ db: c.cloudDb, user: { id: async () => u.id, me: async () => ({ name: u.name }) } })) }
function Main() {
  const { page, setup } = ui.use(), { sync, settings } = store.use(), P = PAGE[page]
  if (sync === 'blocked') return <div className="grid h-full place-content-center justify-items-center gap-4 p-6 text-center"><p>Your data could not be loaded. Nothing is lost.</p><Button onClick={() => location.reload()}>Try again</Button></div>
  if (sync !== 'loading' && (setup !== null || !settings.profile?.done)) return <Setup first={!settings.profile?.done} />
  return <><Shell>{sync === 'loading' ? <Loading /> : <P />}</Shell><Modals /></>
}
function App() {
  const { user, recovery } = account.use(), still = store.use().settings.profile?.needs.includes('motion')
  return <MotionConfig reducedMotion={still ? 'always' : 'user'}>{!HAS_ACCOUNTS ? <Main /> : user === undefined ? <Loading /> : !user || recovery ? <AccountPage key={String(recovery)} recovery={recovery} onDone={() => { account.set({ recovery: false }); if (user) openStore(user) }} /> : <Main />}</MotionConfig>
}
function start(data?: Record<string, unknown>) {
  loadHot(data); resumeTimer()
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
  if (HAS_ACCOUNTS) void cloud().then((c) => c.auth.watch((user, recovery) => {
    // Another person, or nobody, is signed in now: start clean so no data stays in memory.
    if (started && user?.id !== account.get().user?.id) return location.reload()
    account.set({ user, recovery }); if (user && !recovery) openStore(user)
  }))
  else void startStore()
  void startCoach(); void startLinks()
}
const hot = window.claude?.hot
hot?.snapshot(readHot)
if (hot?.ready) hot.ready(start); else start(hot?.data)
