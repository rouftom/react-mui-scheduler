import { createContext } from "react"
import { enUS } from "date-fns/locale"

/**
 * Locale date-fns courante. La valeur par défaut évite un crash si un composant
 * est monté hors du Scheduler (tests, storybook).
 */
const DateFnsLocaleContext = createContext(enUS)

export default DateFnsLocaleContext
