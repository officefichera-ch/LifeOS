import { createStore } from './createStore'
import { setSettings } from './store'
import type { Page } from './ui'

/** The small coach window. `asked` is when the talk in it began; 0 means it is empty. */
export const companion = createStore({ panel: false, asked: 0 })
export const welcome = () => setSettings({ welcomed: true })

/** Things a person can write on each page. A tap puts the text into the field, ready to change. */
export const IDEAS: Record<Page, string[]> = {
  today: ['Energy 6, stress 3, I slept 7 hours', 'What should I do first today?', 'Add a task for tomorrow: '],
  calendar: ['Add an appointment tomorrow at 14:00: ', 'When do I have free time this week?'],
  tasks: ['Add a task for today: ', 'Move everything from today to tomorrow', 'Which task is the most important?'],
  energy: ['Energy 6, stress 3, mood good', 'When do I have the most energy?'],
  skills: ['Which skill fits right now?', 'Add this to what helps me: '],
  goals: ['New goal: read 12 books this year', 'Add 1 to my goal: '],
  analytics: ['What do my entries show?', 'How was my sleep this week?'],
  coach: [],
  profile: ['I live in ', 'My birthday is ', 'Add this to what helps me: '],
  preferences: ['Fill in my work: ', 'Make the app calmer', 'Add this to what helps me: '],
}
/** What the coach needs to know about the app itself. */
export const manual = (page: Page) => `ABOUT LIFEOS
The person is on the page "${page}". Pages: today, calendar, tasks, energy (check-ins), skills, goals, analytics, coach, profile (picture, name, personal information, work, health, needs), preferences (Settings: personal information, connections, what you may read, display, data).
Only the person can do these, in Settings: connect Google Calendar or Gmail, choose what you may read, download or delete all data.
You cannot read the personal information (last name, birthday, address, email, phone), but you can fill it in with fill_profile. Only the person can add a picture, on the profile page.
LifeOS cannot: send notifications or sounds, write to Google Calendar, send mail, or share data. Never invent other functions.`
