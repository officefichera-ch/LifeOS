import { parse, ymd } from './dates'
import type { Person } from './types'

/** The personal information a person can enter. All of it is optional. */
export const PERSON: { key: keyof Person; label: string; type?: string; auto?: string; ph?: string; max: number }[] = [
  { key: 'last', label: 'Last name', auto: 'family-name', max: 80 },
  { key: 'born', label: 'Birthday', type: 'date', auto: 'bday', max: 10 },
  { key: 'city', label: 'Where you live', auto: 'address-level2', max: 120 },
  { key: 'email', label: 'Email', type: 'email', auto: 'email', max: 200 },
  { key: 'phone', label: 'Phone', type: 'tel', auto: 'tel', max: 40 },
]
export const age = (born: string) => { const b = parse(born), n = new Date(); return n.getFullYear() - b.getFullYear() - (ymd(n).slice(5) < born.slice(5) ? 1 : 0) }

const SIDE = 320
/** Cuts the picture to a small square, about 20 KB, so it can live with the other private data. */
export async function smallPhoto(file: File): Promise<string> {
  const bad = new Error('This picture cannot be opened. Try a JPG or PNG.')
  if (!file.type.startsWith('image/')) throw bad
  const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(bad); r.readAsDataURL(file) })
  const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(bad); i.src = url })
  const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), c = document.createElement('canvas'), x = c.getContext('2d')
  if (!s || !x) throw bad
  c.width = c.height = SIDE
  x.fillStyle = '#182438'; x.fillRect(0, 0, SIDE, SIDE)
  // Faces are usually a little above the middle of a tall picture.
  x.drawImage(img, (w - s) / 2, (h - s) * 0.35, s, s, 0, 0, SIDE, SIDE)
  return c.toDataURL('image/jpeg', 0.84)
}
export const isPhoto = (v?: string): v is string => !!v && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v)
