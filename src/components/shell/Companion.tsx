import clsx from 'clsx'
import { motion } from 'framer-motion'
import { Send, Square, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { coach, newChat, send, stop } from '../../lib/coach'
import { companion, IDEAS, welcome } from '../../lib/companion'
import { useHot } from '../../lib/hot'
import { store, useLists } from '../../lib/store'
import { motionTokens } from '../../lib/theme'
import { go, ui } from '../../lib/ui'
import { Answer, Changes, Did } from '../ui/Answer'
import { Button, IconButton, Textarea } from '../ui/controls'

/** The coach on every page: ask it something, or tell it what to fill in. */
export function Companion() {
  const { panel, asked } = companion.use(), { page, modal } = ui.use(), { chats } = useLists(), { avail, live, chatId, error } = coach.use(), { settings, sync } = store.use()
  const [v, set] = useHot('companion', ''), box = useRef<HTMLDivElement>(null), orb = useRef<HTMLButtonElement>(null), field = useRef<HTMLTextAreaElement>(null)
  const chat = chats.find((c) => c.id === chatId), said = asked && chat ? chat.messages.filter((m) => m.at >= asked) : []
  useEffect(() => {
    if (!panel) return
    if (matchMedia('(pointer:fine)').matches) field.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { companion.set({ panel: false }); orb.current?.focus() } }
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [panel])
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [live?.text, live?.did.length, said.length, error, panel])
  useEffect(() => { const f = field.current; if (f) { f.style.height = 'auto'; f.style.height = Math.min(f.scrollHeight + 2, 120) + 'px' } }, [v, panel])
  if (sync === 'loading' || page === 'coach' || modal || settings.companion === false) return null
  const ask = () => { const q = v.trim(); if (!q || live || avail !== 'on') return; if (!asked) { newChat(); companion.set({ asked: Date.now() - 5 }) } void send(q); set('') }
  const show = () => { if (!settings.welcomed) welcome(); companion.set({ panel: true }) }
  const talking = said.length > 0 || (!!live && !!asked)
  return (
    <>
      {!panel && !settings.welcomed && <div className="glass dock-lift fixed bottom-[calc(136px+env(safe-area-inset-bottom))] right-4 z-30 w-[min(300px,calc(100vw-32px))] rounded-card !bg-raised p-4 md:bottom-24 md:right-6">
        <p className="text-sm">I am your coach. Ask me something, or write what I should fill in for you.</p><div className="mt-3 flex gap-2"><Button look="primary" onClick={show}>Write to me</Button><Button look="ghost" onClick={welcome}>Not now</Button></div></div>}
      <button ref={orb} type="button" aria-label="Ask the coach" aria-expanded={panel} onClick={show} className={clsx('press dock-lift fixed bottom-[calc(72px+env(safe-area-inset-bottom))] right-4 z-30 grid h-14 w-14 place-items-center rounded-full md:bottom-6 md:right-6', panel && 'invisible')}><span aria-hidden className="orb h-12 w-12" /></button>
      {panel && <motion.section role="dialog" aria-label="Coach" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={motionTokens.card} className="glass dock-lift fixed inset-x-2 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 flex max-h-[72%] flex-col rounded-panel !bg-raised md:inset-x-auto md:bottom-6 md:right-6 md:w-[390px]">
        <header className="flex items-center gap-3 py-2 pl-4 pr-2"><span aria-hidden className={clsx('orb h-8 w-8', live && 'animate-pulse')} /><h2 className="flex-1 text-lg font-semibold">What can I do for you?</h2><IconButton icon={X} label="Close" onClick={() => { companion.set({ panel: false }); orb.current?.focus() }} /></header>
        <div ref={box} role="log" aria-label="Conversation" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-3">
          {avail === 'off' ? <p className="text-sm text-ink-2">{error || 'The coach works when LifeOS is open in Claude and you allow it.'}</p>
            : !talking && <><p className="text-sm text-ink-2">Ask me anything, or write what I should fill in. I do it for you.</p>
              <div className="flex flex-wrap gap-2">{IDEAS[page].map((q) => <button key={q} type="button" onClick={() => { set(q); field.current?.focus() }} className="press min-h-11 rounded-control border border-line bg-side px-3 py-1.5 text-left text-sm hover:border-active hover:bg-raised">{q.trim()}{/: $/.test(q) && ' …'}</button>)}</div></>}
          {said.map((m) => m.role === 'user' ? <p key={m.at} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-card rounded-br-sm bg-cyan-muted px-3 py-2 text-sm [overflow-wrap:anywhere]">{m.text}</p> : <div key={m.at}><Answer>{m.text}</Answer><Changes m={m} /></div>)}
          {live && !!asked && <div className="space-y-2">{live.text && <Answer>{live.text}</Answer>}{live.did.length > 0 && <Did list={live.did} />}<p role="status" className={clsx('text-sm text-ink-2', live.text && !live.did.length && 'sr-only')}>{live.did.length ? 'I am working on it…' : 'I am thinking…'}</p></div>}
          {error && !live && talking && avail === 'on' && <p role="alert" className="text-sm text-error">{error}</p>}
          {talking && !live && <div className="flex flex-wrap gap-2"><Button look="ghost" onClick={() => { newChat(); companion.set({ asked: 0 }) }}>New topic</Button><Button look="ghost" onClick={() => { companion.set({ panel: false }); go('coach') }}>Open the full chat</Button></div>}
        </div>
        <form className="flex items-end gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask() }}>
          <Textarea ref={field} rows={1} aria-label="Ask the coach" placeholder="Ask, or tell me what to fill in" disabled={avail !== 'on'} value={v} onChange={(e) => set(e.target.value)} className="!min-h-11 resize-none"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); ask() } }} />
          {live ? <IconButton icon={Square} label="Stop" side="top" onClick={stop} className="shrink-0 border border-line" /> : <IconButton type="submit" icon={Send} label="Send" side="top" disabled={!v.trim() || avail !== 'on'} className="shrink-0 border border-line" />}
        </form>
      </motion.section>}
    </>
  )
}
