import { createClient } from '@supabase/supabase-js'
import type { Db, Snap } from './host'

/* Accounts and storage for the web version. Passwords go straight to Supabase Auth, which stores only a hash. */
const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, { auth: { flowType: 'pkce' } })
const home = () => location.origin + location.pathname
const say = (e: { code?: string; status?: number; message: string }) => {
  switch (e.code) {
    case 'invalid_credentials': return 'Email or password is not correct.'
    case 'email_not_confirmed': return 'Please open the confirmation email first.'
    case 'weak_password': return 'This password is too easy to guess. Use a longer one.'
    case 'same_password': return 'Choose a password that is different from the old one.'
    case 'over_email_send_rate_limit': case 'over_request_rate_limit': return 'Too many attempts. Wait a few minutes and try again.'
    case 'email_address_invalid': return 'This email address does not work.'
    default: return e.status ? 'That did not work. Try again in a moment.' : 'No connection. Check your internet and try again.'
  }
}
const must = async (p: PromiseLike<{ error: { code?: string; status?: number; message: string } | null }>) => { const { error } = await p; if (error) throw new Error(say(error)) }

export const auth = {
  watch: (f: (u: { id: string; email: string; name: string } | null, recovery: boolean) => void) => {
    let recovery = false
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') recovery = true; if (ev === 'USER_UPDATED') recovery = false; f(s ? { id: s.user.id, email: s.user.email ?? '', name: String(s.user.user_metadata.name ?? '') } : null, recovery) })
  },
  /** True when a session starts at once, false when the person must confirm their email first. */
  register: async (name: string, email: string, password: string) => {
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: home() } })
    if (error) throw new Error(say(error))
    return !!data.session
  },
  signIn: (email: string, password: string) => must(sb.auth.signInWithPassword({ email, password })),
  forgot: (email: string) => must(sb.auth.resetPasswordForEmail(email, { redirectTo: home() })),
  setPassword: (password: string) => must(sb.auth.updateUser({ password })),
  signOut: () => must(sb.auth.signOut({ scope: 'local' })),
  deleteAccount: async () => { const { error } = await sb.rpc('lifeos_delete_account'); if (error) throw new Error('The account could not be deleted. Try again.'); await sb.auth.signOut({ scope: 'local' }) },
}

const parts = (p: string): [string, string] => { const s = p.split('/').slice(3); return s[0] === 'settings' ? ['settings', 'settings'] : [s[1], s[2]] }
const table = () => sb.from('lifeos_records')
const snap = (id: string, data?: Record<string, unknown>): Snap => ({ id, exists: !!data, data: () => data, metadata: { fromCache: false } })
/** Runs now and again whenever the person returns to the tab, so two devices stay in step. */
const live = (run: () => Promise<void>, bad?: (e: unknown) => void) => {
  const go = () => { if (document.visibilityState === 'visible') run().catch((e) => bad?.(e)) }
  go(); document.addEventListener('visibilitychange', go)
  return () => document.removeEventListener('visibilitychange', go)
}
export const cloudDb: Db = {
  doc: (p) => {
    const [coll, id] = parts(p)
    return {
      set: async (data) => { const { error } = await table().upsert({ coll, id, data, updated_at: new Date().toISOString() }); if (error) throw error },
      delete: async () => { const { error } = await table().delete().eq('coll', coll).eq('id', id); if (error) throw error },
      onSnapshot: (ok, bad) => live(async () => { const { data, error } = await table().select('data').eq('coll', coll).eq('id', id).maybeSingle(); if (error) throw error; ok(snap(id, data?.data)) }, bad),
    }
  },
  collection: (p) => {
    const [coll] = parts(p)
    return { onSnapshot: (ok, bad) => live(async () => {
      const docs: Snap[] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await table().select('id,data').eq('coll', coll).order('id').range(from, from + 999)
        if (error) throw error
        data.forEach((r) => docs.push(snap(r.id, r.data)))
        if (data.length < 1000) break
      }
      ok({ docs, metadata: { fromCache: false } })
    }, bad) }
  },
}
