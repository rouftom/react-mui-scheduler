import { add, format, isValid, parse } from 'date-fns'

const pad = (value: number): string => String(value).padStart(2, '0')

/**
 * `yyyy-MM-dd` en heure locale, à partir d'une `Date` ou d'une chaîne.
 *
 * Les événements de la lib vivent parfois en `Date`, parfois en `yyyy-MM-dd` :
 * le champ `<input type="date">` n'accepte que la seconde forme.
 */
export function toDateInput(
  value?: Date | string | null,
  fallback: Date = new Date()
): string {
  if (value instanceof Date && isValid(value))
    return format(value, 'yyyy-MM-dd')

  if (typeof value === 'string' && value) {
    const direct = parse(value.slice(0, 10), 'yyyy-MM-dd', new Date())

    if (isValid(direct)) return format(direct, 'yyyy-MM-dd')
  }

  return format(fallback, 'yyyy-MM-dd')
}

/**
 * Normalise une heure d'événement en `HH:mm` pour `<input type="time">`.
 *
 * Accepte `09:00`, `9:00`, `09:00 AM`, `9:00 pm` et une `Date`.
 */
export function parseHourInput(
  value?: string | Date | null,
  fallback = '09:00'
): string {
  if (value instanceof Date && isValid(value)) return format(value, 'HH:mm')

  const text = String(value ?? '').trim()
  const meridiem = /^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(text)
  const plain = /^(\d{1,2})(?::(\d{2}))?$/.exec(text)

  let hours
  let minutes

  if (meridiem) {
    hours = Number(meridiem[1])
    minutes = Number(meridiem[2])

    if (meridiem[3].toLowerCase() === 'p' && hours < 12) hours += 12
    if (meridiem[3].toLowerCase() === 'a' && hours === 12) hours = 0
  } else if (plain) {
    hours = Number(plain[1])
    minutes = Number(plain[2] ?? 0)
  } else {
    return fallback
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return fallback

  return `${pad(hours)}:${pad(minutes)}`
}

/** `HH:mm` vers `hh:mm AM/PM`, le format d'affichage de la lib. */
export function formatHourInput(value?: string | Date | null): string {
  const [hoursText, minutesText] = parseHourInput(value).split(':')
  const hours = Number(hoursText)

  return `${pad(hours % 12 || 12)}:${minutesText} ${hours < 12 ? 'AM' : 'PM'}`
}

/** Combine `yyyy-MM-dd` et `HH:mm` en `Date` locale, sans débordement. */
export function parseDateTimeInput(
  dateValue: string,
  timeValue: string
): Date | null {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue)
  const time = /^(\d{2}):(\d{2})$/.exec(timeValue || '00:00')

  if (!date || !time) return null

  const year = Number(date[1])
  const month = Number(date[2])
  const day = Number(date[3])
  const hours = Number(time[1])
  const minutes = Number(time[2])
  const parsed = new Date(year, month - 1, day, hours, minutes)
  const overflow =
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day ||
    parsed.getHours() !== hours ||
    parsed.getMinutes() !== minutes

  return overflow ? null : parsed
}

/** Décale une date `yyyy-MM-dd` de `days` jours, sans changer l'heure. */
export function shiftDateInput(value: string, days: number): string {
  const parsed = parseDateTimeInput(value, '00:00')

  if (!parsed || !days) return value

  return format(add(parsed, { days }), 'yyyy-MM-dd')
}

/** Minutes écoulées depuis minuit, secondes comprises (0 - 1440). */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60
}

/**
 * Position (0 - 1) de l'instant courant dans une ligne horaire.
 *
 * `rowLabel` est l'heure de début de la ligne (`12:00 AM`, `09:30 AM`) et
 * `slotMinutes` sa durée. Renvoie `null` quand l'instant courant tombe hors de
 * la ligne : la ligne rouge ne se dessine que dans la bande qui le contient.
 */
export function nowSlotOffset(
  now: Date,
  rowLabel?: string | number | null,
  slotMinutes = 30
): number | null {
  if (rowLabel == null || rowLabel === '') return null

  const label = String(rowLabel)

  // Les libellés internes sont produits par `formatHourInput` ; toute autre
  // forme est ignorée plutôt que ramenée à l'heure de repli de
  // `parseHourInput`, qui placerait la ligne au mauvais endroit.
  if (!/^\d{1,2}:\d{2}\s*([ap]\.?m\.?)?$/i.test(label.trim())) return null

  const [hours, minutes] = parseHourInput(label).split(':').map(Number)
  const start = hours * 60 + minutes
  const current = minutesOfDay(now)

  if (current < start || current >= start + slotMinutes) return null

  return (current - start) / slotMinutes
}
