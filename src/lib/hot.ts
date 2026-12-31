import { useState } from 'react'
/** Keeps unsent input when the hosted page reloads for a new version. Without a host it is plain state. */
const bag: Record<string, unknown> = {}
export const loadHot = (d?: Record<string, unknown>) => Object.assign(bag, d ?? {})
export const readHot = () => bag
export const dropHot = (k: string) => { delete bag[k] }
export const putHot = (k: string, v: unknown) => { bag[k] = v }
export function useHot<T>(key: string, initial: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => (key in bag ? (bag[key] as T) : initial))
  return [v, (n) => { bag[key] = n; set(n) }]
}
