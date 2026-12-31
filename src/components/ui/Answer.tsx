import { CircleCheck, Undo2 } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { canUndo, undo } from '../../lib/coach'
import type { Message } from '../../lib/types'
import { Badge, Button } from './controls'
/** Text written by the coach. Only http links become links. */
export const Answer = ({ children }: { children: string }) => (
  <div className="prose-coach text-base [overflow-wrap:anywhere]"><Markdown remarkPlugins={[remarkGfm]} disallowedElements={['img']} components={{ a: ({ href, children: c }) => (/^https?:\/\//.test(href ?? '') ? <a href={href} target="_blank" rel="noreferrer">{c}</a> : <>{c}</>) }}>{children}</Markdown></div>
)
export const Did = ({ list }: { list: string[] }) => <ul className="flex flex-wrap gap-2">{list.map((a, i) => <li key={i} className="max-w-full [&>*]:!shrink [&>*]:!whitespace-normal [&>*]:[overflow-wrap:anywhere] [&_svg]:shrink-0"><Badge tone="good" icon={CircleCheck}>{a}</Badge></li>)}</ul>
/** What an answer changed in the app, with one button to take all of it back. */
export const Changes = ({ m }: { m: Message }) => !m.actions?.length ? null : (
  <div className="mt-3 space-y-2"><Did list={m.actions} />{m.undone ? <p className="text-xs text-ink-2">You took this back.</p> : canUndo(m.at) && <Button icon={Undo2} onClick={() => undo(m.at)}>Undo</Button>}</div>
)
