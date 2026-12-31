import { useSyncExternalStore } from 'react'

export function createStore<T extends object>(initial: T) {
  let state = initial
  const subs = new Set<() => void>()
  const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
  return {
    get: () => state,
    set: (patch: Partial<T>) => { state = { ...state, ...patch }; subs.forEach((f) => f()) },
    use: () => useSyncExternalStore(sub, () => state),
  }
}
