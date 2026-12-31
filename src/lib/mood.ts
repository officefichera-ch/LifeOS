import type { Check } from './types'
export const MOODS = ['Very low', 'Low', 'Okay', 'Good', 'Great']
export const ACTIVITIES = ['Work', 'Study', 'Exercise', 'Walk', 'Friends', 'Family', 'Household', 'Hobby', 'Rest', 'Screen time']
export const moodAndDid = (c: Check) => [c.mood && MOODS[c.mood - 1], c.did?.join(', ')].filter(Boolean) as string[]
