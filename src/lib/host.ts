/** The optional services a claude.ai page can use. In a plain browser every call resolves to null. */
export interface Snap { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
interface DocRef { set(v: object): Promise<void>; delete(): Promise<void>; onSnapshot(ok: (s: Snap) => void, bad?: (e: unknown) => void): () => void }
interface CollRef { onSnapshot(ok: (s: { docs: Snap[]; metadata?: { fromCache?: boolean } }) => void, bad?: (e: unknown) => void): () => void }
export interface Db { doc(p: string): DocRef; collection(p: string): CollRef }
export interface User { id(): Promise<string | null>; me(): Promise<{ name?: string } | null> }
export interface Turn { role: 'user' | 'assistant'; content: string }
export interface Tool { name: string; description: string; inputSchema: object; execute(i: Record<string, unknown>): unknown }
export interface Sample {
  (input: string | Turn[], o?: { onText?(u: { text: string }): void; signal?: AbortSignal; cache?: boolean; tools?: Tool[] }): Promise<{ text: string; truncated: boolean }>
  limits(): Promise<{ tools?: { maxCount: number } }>
}
export interface Downloads { save(f: { filename: string; data: string }): Promise<unknown> }
interface Claude { use(n: string): Promise<unknown>; hot?: { data?: Record<string, unknown>; snapshot(f: () => unknown): void; ready?(f: (d: Record<string, unknown>) => void): void } }
declare global { interface Window { claude?: Claude } }

export const use = async <T,>(name: string): Promise<T | null> => {
  try { return ((await window.claude?.use(name)) as T) ?? null } catch { return null }
}
