import { Table2, ChartLine } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { hhmm } from '../../lib/dates'
import { useStill } from '../../lib/still'
import { color } from '../../lib/theme'
import { IconButton } from '../ui/controls'
import { Card } from '../ui/surfaces'

export interface Serie { key: string; name: string; color: string; top?: string; unit?: string }
const tick = { fill: color.ink2, fontSize: 13, fontFamily: 'var(--font-mono)' }
const Swatch = ({ c }: { c: string }) => <svg width="12" height="12" aria-hidden className="shrink-0"><rect y="4.5" width="12" height="3" rx="1.5" fill={c} /></svg>
interface TipRow { dataKey?: string | number; value?: unknown }
const Tip = ({ active, payload, label, series, title }: { active?: boolean; payload?: TipRow[]; label?: string | number; series: Serie[]; title?: (l: string | number) => string }) => {
  const rows = series.flatMap((s) => { const p = payload?.find((x) => x.dataKey === s.key); return p?.value == null ? [] : [{ ...s, value: String(p.value) }] })
  if (!active || !rows.length) return null
  return (
    <div className="glass rounded-control px-3 py-2 text-sm">
      <p className="text-xs text-ink-2">{title ? title(label!) : label}</p>
      {rows.map((r) => <p key={r.key} className="flex items-center gap-2"><Swatch c={r.color} /><span className="font-mono">{r.value}{r.unit}</span><span className="text-ink-2">{r.name}</span></p>)}
    </div>
  )
}
export const Legend = ({ series }: { series: Serie[] }) => <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">{series.map((s) => <span key={s.key} className="flex items-center gap-2"><Swatch c={s.color} />{s.name}</span>)}</div>

type Row = object
/** Card with a chart, a legend for two or more series, and a table of the same numbers. */
export function ChartCard({ title, note, series, data, children, className }: { title: string; note?: string; series: Serie[]; data: Row[]; children: ReactNode; className?: string }) {
  const [table, set] = useState(false)
  return (
    <Card title={title} note={note} className={className} action={<IconButton icon={table ? ChartLine : Table2} label={table ? 'Show chart' : 'Show as table'} active={table} onClick={() => set(!table)} />}>
      {table ? (
        <div className="max-h-64 overflow-auto"><table className="w-full text-left text-sm">
          <thead className="text-ink-2"><tr><th className="py-1 font-medium">Date</th>{series.map((s) => <th key={s.key} className="py-1 text-right font-medium">{s.name}</th>)}</tr></thead>
          <tbody>{data.map((d, i) => { const r = d as Record<string, unknown>; return <tr key={i} className="border-t border-subtle"><td className="py-1.5">{String(r.label)}</td>{series.map((s) => <td key={s.key} className="py-1.5 text-right font-mono">{r[s.key] == null ? '–' : `${r[s.key]}${s.unit ?? ''}`}</td>)}</tr> })}</tbody>
        </table></div>
      ) : <>{series.length > 1 && <Legend series={series} />}<div role="img" aria-label={`Chart: ${title}. Use “Show as table” for the numbers.`} className="h-52">{children}</div></>}
    </Card>
  )
}
const margin = { top: 8, right: 8, bottom: 0, left: -24 }
export const Lines = ({ data, series, max = 10 }: { data: Row[]; series: Serie[]; max?: number }) => { const id = useId().replace(/:/g, ''), still = useStill(); return (
  <ResponsiveContainer><ComposedChart data={data} margin={margin}>
    <defs>{series.map((s) => <linearGradient key={s.key} id={id + s.key} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity=".22" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></linearGradient>)}</defs>
    <CartesianGrid vertical={false} stroke={color.line} strokeDasharray="3 6" />
    <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: color.line }} minTickGap={24} />
    <YAxis domain={[0, max]} ticks={[0, max / 2, max]} tick={tick} tickLine={false} axisLine={false} />
    <Tooltip content={<Tip series={series} />} cursor={{ stroke: color.ink3 }} />
    {series.map((s) => <Area key={s.key} type="monotone" dataKey={s.key} fill={`url(#${id + s.key})`} stroke={s.color} strokeWidth={2} dot={data.length <= 14 ? { r: 3, fill: s.color, strokeWidth: 0 } : false} activeDot={{ r: 5, stroke: color.surface, strokeWidth: 2 }} connectNulls isAnimationActive={!still} animationDuration={700} />)}
  </ComposedChart></ResponsiveContainer>
) }
export const Bars = ({ data, serie, line }: { data: Row[]; serie: Serie; line?: { y: number; label: string } }) => { const id = useId().replace(/:/g, ''), still = useStill(); return (
  <ResponsiveContainer><BarChart data={data} margin={margin} barCategoryGap={2}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={serie.top ?? serie.color} /><stop offset="1" stopColor={serie.color} /></linearGradient></defs>
    <CartesianGrid vertical={false} stroke={color.line} strokeDasharray="3 6" />
    <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: color.line }} {...(data.length <= 7 ? { interval: 0 as const } : { minTickGap: 24 })} />
    <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} interval={0} tickCount={4} />
    <Tooltip content={<Tip series={[serie]} />} cursor={{ fill: color.line, opacity: 0.4 }} />
    {line && <ReferenceLine y={line.y} stroke={color.ink3} strokeDasharray="4 4" label={{ value: line.label, position: 'insideTopRight', fill: color.ink2, fontSize: 13 }} />}
    <Bar dataKey={serie.key} fill={`url(#${id})`} radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={!still} animationDuration={600} />
  </BarChart></ResponsiveContainer>
) }
/** The day curve: today's check-ins over the usual pattern, on a clock axis shared with the schedule strip. */
export const DAY_FROM = 6, DAY_TO = 24
export const DayCurve = ({ data, now }: { data: { h: number; today?: number; usual?: number }[]; now: number }) => {
  const still = useStill(), s: Serie[] = [{ key: 'today', name: 'Today', color: color.cyan }, { key: 'usual', name: 'Usual', color: color.ink2 }]
  return (
    <ResponsiveContainer><ComposedChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
      <defs><linearGradient id="energy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color.cyan} stopOpacity=".4" /><stop offset=".6" stopColor={color.violet} stopOpacity=".14" /><stop offset="1" stopColor={color.violet} stopOpacity="0" /></linearGradient></defs>
      {[5, 10].map((y) => <ReferenceLine key={y} y={y} stroke={color.line} label={{ value: y, position: 'insideTopLeft', fill: color.ink2, fontSize: 13, fontFamily: 'var(--font-mono)' }} />)}
      <XAxis dataKey="h" type="number" domain={[DAY_FROM, DAY_TO]} hide /><YAxis domain={[0, 10]} hide />
      <Tooltip content={<Tip series={s} title={(l) => hhmm(+l * 60)} />} cursor={{ stroke: color.ink3 }} />
      <Line dataKey="usual" type="monotone" stroke={color.ink2} strokeWidth={2} strokeDasharray="3 5" dot={false} connectNulls isAnimationActive={false} />
      <Area dataKey="today" type="monotone" stroke={color.cyan} strokeWidth={2.5} fill="url(#energy)" dot={{ r: 4, fill: color.cyan, fillOpacity: 1, stroke: color.surface, strokeWidth: 2 }} connectNulls isAnimationActive={!still} animationDuration={700} />
      {now >= DAY_FROM && <ReferenceLine x={now} stroke={color.ink} strokeWidth={1} />}
    </ComposedChart></ResponsiveContainer>
  )
}
export const S = {
  energy: { key: 'energy', name: 'Energy', color: color.cyan }, stress: { key: 'stress', name: 'Stress', color: color.violet },
  sleep: { key: 'sleep', name: 'Sleep', color: color.violet, top: color.violetSoft, unit: ' h' }, done: { key: 'done', name: 'Tasks done', color: color.cyan, top: color.cyan }, hours: { key: 'hours', name: 'Scheduled', color: color.violet, top: color.violetSoft, unit: ' h' },
} satisfies Record<string, Serie>
