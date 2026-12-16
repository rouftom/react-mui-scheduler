import { createContext } from 'react'
import { enUS } from 'date-fns/locale'
import type { Locale } from 'date-fns'

/**
 * Locale date-fns courante. La valeur par défaut évite un crash si un composant
 * est monté hors du Scheduler (tests, storybook).
 */
const DateFnsLocaleContext = createContext<Locale>(enUS)

export default DateFnsLocaleContext
