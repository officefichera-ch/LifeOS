import clsx from 'clsx'
import { Camera, Trash2, UserRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { isPhoto, smallPhoto } from '../../lib/person'
import { setSettings, useSettings } from '../../lib/store'
import { toast } from '../../lib/ui'
import { Button, Icon } from './controls'

/** The person's picture, or the first letter of the name. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const { photo } = useSettings()
  return isPhoto(photo) ? <img src={photo} alt="" className={clsx('shrink-0 rounded-full object-cover', className)} />
    : <span aria-hidden className={clsx('grid shrink-0 place-items-center rounded-full bg-violet bg-accent font-bold text-bg', className)}>{name ? name[0].toUpperCase() : <Icon as={UserRound} />}</span>
}
export function PhotoButtons() {
  const { photo } = useSettings(), file = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const pick = async (f?: File) => {
    if (!f) return
    setBusy(true); setErr('')
    try { const old = photo; setSettings({ photo: await smallPhoto(f) }); toast('Picture saved', () => setSettings({ photo: old })) } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  return (
    <div>
      <input ref={file} type="file" accept="image/*" hidden aria-label="Choose a picture" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      <div className="flex flex-wrap gap-2"><Button icon={Camera} loading={busy} onClick={() => file.current?.click()}>{photo ? 'Change picture' : 'Add picture'}</Button>{photo && <Button look="ghost" icon={Trash2} onClick={() => { const old = photo; setSettings({ photo: undefined }); toast('Picture removed', () => setSettings({ photo: old })) }}>Remove</Button>}</div>
      {err && <p role="alert" className="mt-2 text-sm text-error">{err}</p>}
    </div>
  )
}
