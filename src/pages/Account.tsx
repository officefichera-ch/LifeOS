import { Eye, EyeOff, MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, Field, Icon, IconButton, Input } from '../components/ui/controls'
import { cloud } from '../lib/account'

type Mode = 'in' | 'new' | 'forgot' | 'reset' | 'sent' | 'sentReset'
const MIN = 10
/** Sign in, register, and reset a password. Passwords stay in this component and are never stored by LifeOS. */
export function AccountPage({ recovery, onDone }: { recovery: boolean; onDone(): void }) {
  const [mode, setMode] = useState<Mode>(recovery ? 'reset' : 'in'), [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [ok, setOk] = useState(false)
  const [err, setErr] = useState<{ email?: string; pw?: string; ok?: string; all?: string }>({}), [busy, setBusy] = useState(false)
  const to = (m: Mode) => { setMode(m); setErr({}); setPw('') }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const bad = {
      email: mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'Enter your full email address.' : undefined,
      pw: mode === 'in' && !pw ? 'Enter your password.' : (mode === 'new' || mode === 'reset') && pw.length < MIN ? `Use at least ${MIN} characters. Four random words work well.` : undefined,
      ok: mode === 'new' && !ok ? 'Please agree before you create an account.' : undefined,
    }
    setErr(bad); if (bad.email || bad.pw || bad.ok) return
    setBusy(true)
    try {
      const { auth } = await cloud(), m = email.trim()
      if (mode === 'in') await auth.signIn(m, pw)
      if (mode === 'new' && !(await auth.register(name.trim(), m, pw))) to('sent')
      if (mode === 'forgot') { await auth.forgot(m); to('sentReset') }
      if (mode === 'reset') { await auth.setPassword(pw); onDone() }
    } catch (x) { setErr({ all: (x as Error).message }) }
    setBusy(false)
  }
  const title = { in: 'Sign in to LifeOS', new: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password', sent: 'Check your email', sentReset: 'Check your email' }[mode]
  const link = 'min-h-11 text-sm font-medium text-cyan hover:text-cyan-hover'
  return (
    <main className="h-full overflow-y-auto"><div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-10"><div className="card p-6 sm:p-8">
      <span aria-hidden className="orb mb-5 block h-12 w-12" />
      <h1 className="text-2xl font-bold">{title}</h1>
      {mode === 'sent' || mode === 'sentReset' ? <div className="mt-4 space-y-4"><p className="flex gap-3 text-ink-2"><Icon as={MailCheck} size={24} className="text-success" />{mode === 'sent' ? `If ${email.trim()} is new here, we sent a link to it. Open it to finish your account.` : `If ${email.trim()} has an account, we sent a link to it. It opens a page for your new password.`}</p><Button className="w-full" onClick={() => to('in')}>Back to sign in</Button></div> : (
        <form noValidate onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'new' && <Field label="Name (optional)">{(id) => <Input id={id} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>}
          {mode !== 'reset' && <Field label="Email" error={err.email}>{(id, d) => <Input id={id} aria-describedby={d} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>}
          {mode !== 'forgot' && <Field label={mode === 'reset' ? 'New password' : 'Password'} error={err.pw} hint={mode === 'in' ? undefined : `At least ${MIN} characters`}>{(id, d) => <div className="flex gap-1"><Input id={id} aria-describedby={d} type={show ? 'text' : 'password'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} /><IconButton icon={show ? EyeOff : Eye} label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} /></div>}</Field>}
          {mode === 'new' && <div><label className="flex gap-3 text-sm text-ink-2"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--cyan))]" />LifeOS may store the data I enter, including health details if I add them. I can delete everything at any time.</label>{err.ok && <p role="alert" className="mt-1 text-xs text-error">{err.ok}</p>}</div>}
          {err.all && <p role="alert" className="text-sm text-error">{err.all}</p>}
          <Button type="submit" look="primary" loading={busy} className="w-full">{{ in: 'Sign in', new: 'Create account', forgot: 'Send link', reset: 'Save password', sent: '', sentReset: '' }[mode]}</Button>
          {mode === 'in' && <div className="flex justify-between"><button type="button" className={link} onClick={() => to('new')}>Create account</button><button type="button" className={link} onClick={() => to('forgot')}>Forgot password?</button></div>}
          {(mode === 'new' || mode === 'forgot') && <button type="button" className={link} onClick={() => to('in')}>I already have an account</button>}
        </form>
      )}
    </div></div></main>
  )
}
