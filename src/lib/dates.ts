export const ymd = (d: Date | number = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d) }
export const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`
export const fmt = (s: string | number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', o).format(typeof s === 'string' ? parse(s) : s)
export const short = (s: string) => fmt(s, { day: 'numeric', month: 'short' })
export const monday = (s: string) => addDays(s, -((parse(s).getDay() + 6) % 7))
export const relDay = (s: string) => {
  const n = Math.round((parse(s).getTime() - parse(ymd()).getTime()) / 864e5)
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 && n < 7 ? fmt(s, { weekday: 'long' }) : short(s)
}
export const WEEKDAYS: [number, string][] = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']]
export const hours = (n: number) => `${Math.round(n * 10) / 10} h`
