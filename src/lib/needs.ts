import type { Need, Profile } from './types'
/** Each need changes something real in the app. */
export const NEEDS: Record<Need, { label: string; does: string }> = {
  calm: { label: 'Less on the screen', does: 'Today shows only energy, schedule and tasks' },
  breaks: { label: 'Enough breaks', does: 'Warns you about more than 2 hours without a break' },
  prepare: { label: 'Prepare for changes', does: 'Tells you the day before when something unusual is planned' },
  step: { label: 'One step at a time', does: 'The coach gives one next step, not a list' },
  plain: { label: 'Clear, literal language', does: 'The coach avoids idioms, irony and vague words' },
  motion: { label: 'No movement', does: 'Turns off all animations' },
}
export const DIAGNOSES = ['Autism', 'ADHD', 'AuDHD', 'Depression', 'Anxiety disorder', 'Bipolar disorder', 'PTSD', 'Trauma', 'Borderline', 'Other personality disorder', 'Bullying', 'OCD', 'Dyslexia', 'Migraine', 'Chronic pain']
export const emptyProfile: Profile = { done: false, diagnoses: [], health: '', needs: [], helps: '', hard: '', plan: '', contact: '', work: { status: '', place: '', role: '', load: 100, days: [1, 2, 3, 4, 5], start: '08:00', end: '17:00', notes: '' } }
export const STATUS = { '': 'Prefer not to say', job: 'Working', apprentice: 'In an apprenticeship', school: 'At school or studying', searching: 'Looking for work', leave: 'On leave', none: 'Not working now' } as const
export const hasHours = (p?: Profile) => !!p && ['job', 'apprentice', 'school'].includes(p.work.status) && p.work.end > p.work.start
export const worksOn = (p: Profile | undefined, weekday: number) => hasHours(p) && p!.work.days.includes(weekday)
