import { useReducedMotion } from 'framer-motion'
import { useSettings } from './store'
/** True when the device or the person's profile asks for no movement. */
export const useStill = () => { const device = useReducedMotion(), own = useSettings().profile?.needs.includes('motion'); return !!(device || own) }
