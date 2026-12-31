import clsx from 'clsx'
import { ArrowDown, Copy, Database, History, MessageSquarePlus, RotateCcw, Send, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Answer, Changes, Did } from '../components/ui/Answer'
import { Button, Icon, IconButton, Switch } from '../components/ui/controls'
import { Modal, Skeleton } from '../components/ui/surfaces'
import { coach, ctxLabel, newChat, send, stop } from '../lib/coach'
import { relDay, ymd } from '../lib/dates'
import { useHot } from '../lib/hot'
import { removeWithUndo, setSettings, useLists, useSettings } from '../lib/store'
import { CTX } from '../lib/theme'
import type { Ctx, Message } from '../lib/types'
import { toast } from '../lib/ui'

const PROMPTS = ['Plan the rest of my day around my energy', 'What are the three most important things this week?', 'I feel tired. What can I move or drop?', 'Energy 6, stress 3, I slept 7 hours']
const Text = Answer
const Bubble = ({ m }: { m: Message }) => m.role === 'user'
  ? <div className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-card rounded-br-sm border border-active bg-cyan-muted bg-nav-active px-4 py-2.5 [overflow-wrap:anywhere]">{m.text}</div>
  : (
    <article className="group card max-w-full !rounded-bl-sm px-4 py-3">
      <Text>{m.text}</Text>
      <Changes m={m} />
      <footer className="mt-2 flex items-center gap-2 border-t border-subtle pt-1 text-xs text-ink-2"><Icon as={Database} size={16} /><span className="flex-1">{m.ctx?.length ? `Used: ${ctxLabel(m.ctx)}` : 'Used no personal data'}{m.cut && '. Answer is incomplete.'}</span>
        <IconButton icon={Copy} label="Copy answer" side="top" onClick={() => navigator.clipboard.writeText(m.text).then(() => toast('Answer copied'), () => toast('Copying was blocked', undefined, 'error'))} /></footer>
    </article>
  )
function Chats({ onPick }: { onPick(): void }) {
  const { chats } = useLists(), { chatId, live } = coach.use()
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <Button icon={MessageSquarePlus} disabled={!!live} onClick={() => { newChat(); onPick() }}>New chat</Button>
      {!chats.length && <p className="p-2 text-sm text-ink-2">Your chats appear here.</p>}
      <ul className="overflow-y-auto">{[...chats].sort((a, b) => b.updatedAt - a.updatedAt).map((c) => (
        <li key={c.id} className={clsx('flex items-center rounded-control transition duration-button', c.id === chatId ? 'bg-nav-active' : 'hover:bg-line')}>
          <button type="button" disabled={!!live} aria-current={c.id === chatId || undefined} onClick={() => { coach.set({ chatId: c.id, error: '' }); onPick() }} className="min-h-12 flex-1 rounded-control px-3 py-1.5 text-left disabled:opacity-60"><span className="block truncate text-sm font-medium">{c.title}</span><span className="text-xs text-ink-2">{relDay(ymd(c.updatedAt))}</span></button>
          <IconButton icon={Trash2} label={`Delete chat ${c.title}`} side="top" disabled={!!live} onClick={() => { if (c.id === chatId) newChat(); removeWithUndo('chats', c, 'Chat deleted') }} /></li>
      ))}</ul>
    </div>
  )
}
export function CoachPage() {
  const { chats } = useLists(), { ctx } = useSettings(), { avail, chatId, live, error } = coach.use()
  const chat = chats.find((c) => c.id === chatId), [v, set] = useHot('coachDraft', ''), [sheet, setSheet] = useState<'chats' | 'data' | null>(null)
  const box = useRef<HTMLDivElement>(null), stick = useRef(true), [down, setDown] = useState(false), field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { stick.current = true }, [chatId, chat?.messages.length])
  useEffect(() => { if ((chat || live) && stick.current) box.current?.scrollTo(0, box.current.scrollHeight) }, [chat?.messages.length, live?.text, chatId, error])
  useEffect(() => { const f = field.current; if (f) { f.style.height = 'auto'; f.style.height = Math.min(f.scrollHeight + 2, 160) + 'px' } }, [v])
  const submit = (q = v) => { if (!q.trim() || live || avail !== 'on') return; void send(q.trim()); if (q === v) set('') }
  const toggle = (c: Ctx, on: boolean) => setSettings({ ctx: on ? [...ctx, c] : ctx.filter((x) => x !== c) })
  return (
    <div className="flex h-full">
      <aside aria-label="Chat history" className="hidden w-64 shrink-0 flex-col border-r border-subtle p-3 lg:flex"><Chats onPick={() => {}} /></aside>
      <div className="relative flex flex-1 flex-col">
        <div ref={box} onScroll={(e) => { const b = e.currentTarget, end = b.scrollHeight - b.scrollTop - b.clientHeight < 60; stick.current = end; setDown(!end) }} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div className="mx-auto flex min-h-full max-w-[720px] flex-col gap-4">
            {!chat && !live ? (
              <div className="my-auto py-4">
                <span aria-hidden className="orb mb-4 block h-12 w-12 sm:mb-6 sm:h-16 sm:w-16" />
                <h2 className="text-2xl font-bold sm:text-3xl">What would help today?</h2>
                <p className="mt-2 max-w-[52ch] text-ink-2">The coach plans with your real schedule, tasks and energy. Write what you want, and it fills it in for you. It is not a medical service.</p>
                {avail === 'off' ? <p className="mt-6 rounded-control border border-line bg-surface p-4 text-sm">{error || 'The coach needs a Claude account. Open LifeOS in Claude and allow it to use Claude. Everything else works without it.'}</p>
                  : avail === 'checking' ? <div className="mt-6 grid gap-2 sm:grid-cols-2">{PROMPTS.map((p) => <Skeleton key={p} className="h-16" />)}</div>
                  : <div className="mt-6 grid gap-2 sm:grid-cols-2">{PROMPTS.map((p) => <button key={p} type="button" onClick={() => submit(p)} className="card press min-h-16 px-4 py-3 text-left text-sm font-medium hover:border-active hover:shadow-hover">{p}</button>)}</div>}
              </div>
            ) : (
              <div role="log" aria-label="Conversation" className="mt-auto space-y-4">
                {chat?.messages.map((m, i) => <Bubble key={i} m={m} />)}
                {live && live.chatId === chatId && <>
                  {(live.text || live.did.length > 0) && <article className="card space-y-3 !rounded-bl-sm !border-active px-4 py-3">{live.text && <Text>{live.text}</Text>}{live.did.length > 0 && <Did list={live.did} />}</article>}
                  {(!live.text || live.did.length > 0) && <p role="status" className="flex items-center gap-3 text-sm text-ink-2"><span aria-hidden className="orb h-7 w-7 animate-pulse" />{live.did.length ? 'Working on it' : ctx.length ? `Reading ${ctxLabel(ctx).toLowerCase()}` : 'Thinking'}</p>}</>}
                {error && !live && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control border border-error/30 bg-error/10 px-4 py-2 text-sm"><span className="flex-1">{error}</span>{avail === 'on' && chat?.messages.at(-1)?.role === 'user' && <Button look="ghost" icon={RotateCcw} onClick={() => send('', true)}>Try again</Button>}</div>}
              </div>
            )}
          </div>
        </div>
        {down && chat && <button type="button" aria-label="Jump to latest" onClick={() => box.current?.scrollTo({ top: box.current.scrollHeight })} className="glass absolute bottom-36 left-1/2 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full"><Icon as={ArrowDown} /></button>}
        <div className="shrink-0 px-4 pb-3 sm:px-6 sm:pb-5">
          <form className="glass mx-auto max-w-[720px] rounded-panel p-2 transition duration-button focus-within:border-active" onSubmit={(e) => { e.preventDefault(); submit() }}>
            <textarea ref={field} rows={1} aria-label="Message to the coach" placeholder="Write to your coach" value={v} disabled={avail !== 'on'} onChange={(e) => set(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); submit() } }}
              className="block w-full resize-none bg-transparent px-3 py-2 text-base placeholder:text-ink-2 focus-visible:outline-none disabled:opacity-60" />
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setSheet('data')} className="flex min-h-11 flex-1 items-center gap-2 rounded-control px-3 text-left text-sm text-ink-2 transition duration-button hover:bg-line/40 hover:text-ink"><Icon as={Database} size={16} /><span className="truncate">{ctx.length ? `Reads: ${ctxLabel(ctx)}` : 'Reads no personal data'}</span></button>
              <span className="lg:hidden"><IconButton icon={History} label="Chat history" side="top" onClick={() => setSheet('chats')} /></span>
              {live ? <Button icon={Square} onClick={stop}>Stop</Button> : <Button look="primary" type="submit" icon={Send} disabled={!v.trim() || avail !== 'on'}>Send</Button>}
            </div>
          </form>
        </div>
      </div>
      {sheet === 'chats' && <Modal title="Chat history" onClose={() => setSheet(null)}><Chats onPick={() => setSheet(null)} /></Modal>}
      {sheet === 'data' && <Modal title="What the coach reads" onClose={() => setSheet(null)}><p className="mb-2 text-sm text-ink-2">Only these parts go to Claude with your next message, together with the chat itself.</p>{(Object.keys(CTX) as Ctx[]).map((c) => <Switch key={c} label={CTX[c].label} hint={CTX[c].hint} on={ctx.includes(c)} onChange={(on) => toggle(c, on)} />)}</Modal>}
    </div>
  )
}
