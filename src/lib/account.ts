import { createStore } from './createStore'
/** Set only in builds that have their own accounts. Inside Claude, the Claude account is the login. */
export const HAS_ACCOUNTS = !!import.meta.env.VITE_SUPABASE_URL
export const account = createStore({ user: undefined as undefined | null | { id: string; email: string; name: string }, recovery: false })
export const cloud = () => (import.meta.env.VITE_SUPABASE_URL ? import('./cloud') : Promise.reject(new Error('This version has no accounts.')))
