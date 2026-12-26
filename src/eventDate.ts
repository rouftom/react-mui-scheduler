import { add, parse, startOfDay } from 'date-fns'

import type { SchedulerEvent } from './types'

/**
 * Bornes réelles d'un événement.
 *
 * Une tâche porte une `date` et deux libellés d'heure ; une tâche qui s'étale
 * sur plusieurs jours ajoute `endDate`. Les événements `start`/`end` en `Date`
 * (déjà parsés par l'éditeur) gagnent sur ces champs.
 */
export const eventSpan = (
  event: SchedulerEvent | null | undefined
): { start: Date; end: Date } | null => {
  const rawStart = (
    event?.start instanceof Date && !Number.isNaN(event.start.getTime())
      ? event.start
      : event?.date instanceof Date && !Number.isNaN(event.date.getTime())
        ? event.date
        : typeof event?.date === 'string'
          ? parse(event.date.slice(0, 10), 'yyyy-MM-dd', new Date())
          : null
  )
  if (!rawStart || Number.isNaN(rawStart.getTime())) return null
  const rawEnd = (
    event?.end instanceof Date && !Number.isNaN(event.end.getTime())
      ? event.end
      : event?.endDate instanceof Date &&
          !Number.isNaN(event.endDate.getTime())
        ? event.endDate
        : typeof event?.endDate === 'string'
          ? parse(event.endDate.slice(0, 10), 'yyyy-MM-dd', new Date())
          : rawStart
  )
  const end = (
    rawEnd && !Number.isNaN(rawEnd.getTime()) && rawEnd >= rawStart
      ? rawEnd
      : rawStart
  )
  return { start: rawStart, end }
}

/**
 * Heure `hh:mm AM/PM` (ou `HH:mm`) posée sur le jour donné.
 *
 * Renvoie `null` quand la valeur est absente ou hors bornes : l'événement reste
 * alors placé à minuit, comme avant.
 */
export const eventHourOn = (value: unknown, day: Date): Date | null => {
  if (typeof value !== 'string') return null

  const match = value.match(/(\d{1,2}):(\d{2})\s*([AP]M)?/i)
  if (!match) return null

  let hours = Number(match[1])
  const minutes = Number(match[2])
  const meridiem = match[3] ? match[3].toUpperCase() : null

  if (meridiem === 'PM' && hours < 12) hours += 12
  if (meridiem === 'AM' && hours === 12) hours = 0
  if (hours > 23 || minutes > 59) return null

  const date = new Date(day)
  date.setHours(hours, minutes, 0, 0)
  return date
}

/**
 * Bornes datées d'un événement, heures comprises.
 *
 * La tâche qui annonce une fin avant son début sans date de fin explicite
 * (22:00 → 02:00) se termine le lendemain.
 */
export const eventBounds = (
  event: SchedulerEvent
): { start: Date; end: Date } | null => {
  const span = eventSpan(event)
  if (!span) return null

  const start = eventHourOn(event?.startHour, span.start) || span.start
  let end = eventHourOn(event?.endHour, span.end) || span.end

  if (end < start) {
    end = (
      startOfDay(span.end).getTime() === startOfDay(span.start).getTime()
        ? add(end, { days: 1 })
        : start
    )
  }

  return { start, end }
}

/**
 * Portion d'un événement qui tombe sur un jour donné.
 *
 * `start` est l'heure de départ dans la journée - minuit pour les jours de
 * continuation - et `continuation` distingue ces jours-là, que les vues
 * horaires affichent sans permettre le glisser-déposer.
 */
export const eventDayPart = (
  event: SchedulerEvent,
  day: Date
): { start: Date; continuation: boolean } | null => {
  const bounds = eventBounds(event)
  if (!bounds) return null

  const target = startOfDay(day)
  if (startOfDay(bounds.start) > target || target > startOfDay(bounds.end)) {
    return null
  }

  const startsToday = startOfDay(bounds.start).getTime() === target.getTime()
  return {
    start: startsToday ? bounds.start : target,
    continuation: !startsToday
  }
}

/** Vrai quand l'événement couvre la journée, début et fin compris. */
export const eventCoversDay = (
  event: SchedulerEvent,
  day: Date
): boolean => {
  const span = eventSpan(event)
  if (!span) return false
  const target = startOfDay(day)
  return startOfDay(span.start) <= target && target <= startOfDay(span.end)
}
