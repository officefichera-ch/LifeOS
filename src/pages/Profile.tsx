import type { ReactNode } from 'react'
import { MapPin, Pencil } from 'lucide-react'
import { useName } from '../components/shell/Shell'
import { Avatar, PhotoButtons } from '../components/ui/Avatar'
import { Badge, Button, Icon } from '../components/ui/controls'
import { Card, Stat } from '../components/ui/surfaces'
import { fmt, WEEKDAYS } from '../lib/dates'
import { emptyProfile, hasHours, NEEDS, STATUS } from '../lib/needs'
import { age } from '../lib/person'
import { useLists, useSettings } from '../lib/store'
import { go, ui } from '../lib/ui'

type Row = [label: string, value: ReactNode]
const Rows = ({ list, none }: { list: Row[]; none: string }) => {
  const l = list.filter(([, v]) => v)
  return l.length ? <dl className="space-y-3">{l.map(([k, v]) => <div key={k}><dt className="text-sm text-ink-2">{k}</dt><dd className="whitespace-pre-line [overflow-wrap:anywhere]">{v}</dd></div>)}</dl> : <p className="text-sm text-ink-2">{none}</p>
}
const Edit = ({ what, to }: { what: string; to: () => void }) => <Button look="ghost" icon={Pencil} aria-label={`Edit ${what}`} onClick={to}>Edit</Button>
const Tags = ({ list }: { list: string[] }) => (list.length ? <span className="mt-1 flex flex-wrap gap-2">{list.map((x) => <Badge key={x} tone="info">{x}</Badge>)}</span> : null)

/** Everything LifeOS knows about the person, in one place. Only they can see it. */
export function ProfilePage() {
  const d = useLists(), s = useSettings(), name = useName(), who = s.person ?? {}, p = s.profile ?? emptyProfile, w = p.work
  const full = [name, who.last].filter(Boolean).join(' '), step = (n: number) => () => ui.set({ setup: n }), personal = () => go('preferences')
  const days = WEEKDAYS.filter(([n]) => w.days.includes(n)).map(([, l]) => l).join(', ')
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <section className="card flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:gap-6 sm:p-6 sm:text-left">
        <span className="shrink-0 rounded-full bg-accent p-[3px]"><Avatar name={name} className="h-28 w-28 border-4 border-surface text-3xl" /></span>
        <div className="flex-1">
          <h2 className="text-2xl font-bold [overflow-wrap:anywhere]">{full || 'Your name'}</h2>
          {who.city && <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-2"><Icon as={MapPin} size={16} />{who.city}</p>}
          {who.about && <p className="mt-2 max-w-[60ch] whitespace-pre-line [overflow-wrap:anywhere]">{who.about}</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start"><PhotoButtons /><Button icon={Pencil} onClick={personal}>Edit personal information</Button></div>
        </div>
      </section>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Check-ins" value={String(d.checks.length)} /><Stat label="Tasks done" value={String(d.tasks.filter((x) => x.done).length)} /><Stat label="Goals reached" value={String(d.goals.filter((g) => g.current >= g.target).length)} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Personal information" action={<Edit what="personal information" to={personal} />}><Rows none="Nothing entered yet." list={[['Name', full], ['Birthday', who.born && `${fmt(who.born, { day: 'numeric', month: 'long', year: 'numeric' })} (${age(who.born)} years)`], ['Where you live', who.city], ['Email', who.email], ['Phone', who.phone]]} /></Card>
        <Card title="Work or school" action={<Edit what="work" to={step(3)} />}><Rows none="Nothing entered yet." list={w.status ? [['Situation', STATUS[w.status]], [w.status === 'school' ? 'School' : 'Company', w.place], [w.status === 'school' ? 'Subject' : 'Role', w.role], ['Workload', hasHours(p) && `${w.load} %`], ['Working hours', hasHours(p) && `${days}\n${w.start} to ${w.end}`], ['What matters to you', w.notes]] : []} /></Card>
        <Card title="Health" action={<Edit what="health" to={step(1)} />}><Rows none="Nothing entered yet." list={[['Diagnoses', p.diagnoses.length > 0 && <Tags list={p.diagnoses} />], ['How it affects your day', p.health]]} /></Card>
        <Card title="What you need" action={<Edit what="needs" to={step(2)} />}><Rows none="Nothing entered yet." list={[['LifeOS pays attention to', p.needs.length > 0 && <Tags list={p.needs.map((n) => NEEDS[n].label)} />], ['What helps', p.helps], ['What is hard', p.hard], ['When it gets too much', p.plan], ['Person to contact', p.contact]]} /></Card>
      </div>
      <p className="text-sm text-ink-2">Only you can see this page.</p>
    </div>
  )
}
