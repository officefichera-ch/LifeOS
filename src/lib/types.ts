export type Kind = 'work' | 'personal' | 'health' | 'learning'
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly'
/** `demo` marks example records: they live in memory only and are never saved. */
interface Base { id: string; demo?: boolean }
export interface Task extends Base { title: string; notes?: string; due?: string; priority: 'low' | 'normal' | 'high'; area?: 'work' | 'private'; done: boolean; doneAt?: number; createdAt: number }
export interface Event extends Base { title: string; date: string; start: string; end: string; kind: Kind; repeat: Repeat; important?: boolean; place?: string
  /** Set on events read from Google Calendar: link, and flags LifeOS events do not need. */
  ext?: string; series?: boolean; free?: boolean; allDay?: boolean; until?: string }
export interface Check extends Base { at: number; energy: number; stress: number; sleep?: number; note?: string; mood?: number; did?: string[] }
export interface Goal extends Base { title: string; unit: string; target: number; current: number; step: number; deadline?: string; createdAt: number }
export interface Message { role: 'user' | 'assistant'; text: string; at: number; ctx?: Ctx[]; actions?: string[]; cut?: boolean
  /** The person took the actions of this answer back. */ undone?: boolean }
export interface Chat extends Base { title: string; updatedAt: number; messages: Message[] }
export type Ctx = 'schedule' | 'tasks' | 'energy' | 'goals' | 'notes' | 'work' | 'health'
export type Need = 'calm' | 'breaks' | 'prepare' | 'step' | 'plain' | 'motion'
export type Topic = 'autism' | 'adhd' | 'depression' | 'anxiety' | 'bipolar' | 'ptsd' | 'bpd' | 'pd' | 'bullying' | 'ocd' | 'dyslexia' | 'migraine' | 'pain' | 'fatigue' | 'other'
export interface Attack { id: string; date: string; hours: number; trigger: string; med: boolean }
export interface SkillData { saved: string[]; tries: { id: string; at: number; help: 0 | 1 | 2 }[]; plans: { id: string; when: string; then: string }[]; energy: { id: string; name: string; pts: number; day?: string }[]; limit: number; card: string
  worries?: { id: string; text: string }[]; ladder?: { id: string; text: string; fear: number; done?: boolean }[]; signs?: { up: string; down: string; act: string }; attacks?: Attack[]
  flex?: { frame: string; options: string[] }; log?: { id: string; date: string; what: string; seen: string }[] }
export interface Profile {
  done: boolean; diagnoses: string[]; health: string; needs: Need[]; helps: string; hard: string; plan: string; contact: string
  work: { status: '' | 'job' | 'apprentice' | 'school' | 'searching' | 'leave' | 'none'; place: string; role: string; load: number; days: number[]; start: string; end: string; notes: string }
}
export type WidgetId = 'energy' | 'schedule' | 'upcoming' | 'tasks' | 'insights' | 'goals' | 'weekly' | 'mail' | 'skills'
export interface WidgetPref { id: WidgetId; on: boolean; wide: boolean }
/** Personal information, all optional. Never sent to the coach. */
export interface Person { last?: string; born?: string; city?: string; email?: string; phone?: string; about?: string }
export interface Settings {
  person?: Person; /** Small square picture as a data URL. */ photo?: string
  name?: string; widgets: WidgetPref[]; panel: boolean; sidebar: boolean; ctx: Ctx[]
  examples: boolean; dismissed: string[]; insight?: { text: string; at: number }; look: 'midnight' | 'contrast'
  /** True once the person chose the contrast themselves. */
  lookSet?: boolean
  /** The first greeting was answered. */ welcomed?: boolean; /** Coach button on every page; on unless false. */ companion?: boolean
  profile?: Profile; skills?: SkillData; connect: { calendar: boolean; mail: boolean }
}
export interface Lists { tasks: Task[]; events: Event[]; checks: Check[]; goals: Goal[]; chats: Chat[] }
export type Coll = keyof Lists
