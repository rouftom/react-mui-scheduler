import { useMemo } from 'react'
import { startOfDay } from 'date-fns'

import { eventBounds, eventDayPart } from './eventDate'
import type {
  SchedulerColumn,
  SchedulerEvent,
  SchedulerRow
} from './types'

/** Durée d'une ligne de la grille, en minutes. */
export const SLOT_MINUTES = 30

/** Hauteur d'une ligne, en pixels. Les vues horaires s'y conforment. */
export const SLOT_HEIGHT = 28

/** Espace vertical entre deux événements empilés. */
const GAP = 2

export interface EventBox {
  /** Décalage depuis le haut de la ligne de départ, en pixels. */
  top: number
  height: number
  /** Position horizontale quand plusieurs événements se chevauchent. */
  left: string
  width: string
}

interface EventSpan {
  event: SchedulerEvent
  start: number
  end: number
  lane?: number
}

const minutesOfDay = (date: Date): number =>
  date.getHours() * 60 + date.getMinutes()

/**
 * Boîtes des événements d'une journée, exprimées dans la grille horaire.
 *
 * Chaque événement est ancré sur la ligne qui contient son départ. Sa hauteur
 * couvre sa durée réelle, et les événements qui se chevauchent sont répartis
 * en colonnes pour rester lisibles. Un événement de 04:00 à 06:00 occupe donc
 * quatre lignes de 30 minutes, comme dans un agenda classique.
 */
export function layoutDayEvents(
  events: SchedulerEvent[],
  day: Date
): Map<SchedulerEvent, EventBox> {
  const midnight = startOfDay(day)
  const spans: EventSpan[] = []

  for (const event of events) {
    const part = eventDayPart(event, day)
    const bounds = eventBounds(event)
    if (!part || !bounds) continue

    let start = part.continuation ? 0 : minutesOfDay(part.start)
    const endsToday =
      startOfDay(bounds.end).getTime() === midnight.getTime()
    let end = endsToday ? minutesOfDay(bounds.end) : 24 * 60

    // Départ et fin sur la même minute, ou fin à minuit pile : la boîte reste
    // visible au lieu de disparaître.
    if (end <= start) end = Math.min(24 * 60, start + 1)
    start = Math.min(start, 24 * 60 - 1)

    spans.push({ event, start, end })
  }

  spans.sort((a, b) => a.start - b.start || b.end - a.end)

  const boxes = new Map<SchedulerEvent, EventBox>()
  let cluster: EventSpan[] = []
  let clusterEnd = -1

  const flush = () => {
    if (cluster.length === 0) return

    // Répartition gloutonne : chaque événement rejoint la première colonne
    // dont le dernier événement est terminé.
    const laneEnds: number[] = []
    for (const span of cluster) {
      let lane = laneEnds.findIndex(value => value <= span.start)
      if (lane === -1) {
        lane = laneEnds.length
        laneEnds.push(span.end)
      } else {
        laneEnds[lane] = span.end
      }
      span.lane = lane
    }

    const laneCount = Math.max(1, laneEnds.length)

    for (const span of cluster) {
      const lane = span.lane ?? 0
      const top = ((span.start % SLOT_MINUTES) / SLOT_MINUTES) * SLOT_HEIGHT
      const height = Math.max(
        12,
        ((span.end - span.start) / SLOT_MINUTES) * SLOT_HEIGHT - GAP
      )

      boxes.set(span.event, {
        top,
        height,
        left: `calc(${(lane / laneCount) * 100}% + 1px)`,
        width: `calc(${100 / laneCount}% - 2px)`
      })
    }

    cluster = []
    clusterEnd = -1
  }

  for (const span of spans) {
    if (cluster.length > 0 && span.start >= clusterEnd) flush()

    cluster.push(span)
    clusterEnd = Math.max(clusterEnd, span.end)
  }
  flush()

  return boxes
}

/**
 * Boîtes calculées pour chaque colonne affichée.
 *
 * Une colonne rassemble les événements de toutes ses lignes : un événement
 * long n'apparaît que sur sa ligne de départ, mais sa durée doit être connue
 * pour le dimensionner.
 */
export function useDayLayouts(
  rows: SchedulerRow[] | undefined,
  columns: SchedulerColumn[] | undefined
): Map<number, Map<SchedulerEvent, EventBox>> {
  return useMemo(() => {
    const layouts = new Map<number, Map<SchedulerEvent, EventBox>>()
    const count = columns?.length ?? 0

    for (let dayIndex = 0; dayIndex < count; dayIndex++) {
      const firstRow = rows?.find(row => row.days?.[dayIndex]?.date)
      const date = firstRow?.days?.[dayIndex]?.date
      if (!date) continue

      const events = (rows ?? []).flatMap(
        row => row.days?.[dayIndex]?.data ?? []
      )

      layouts.set(dayIndex, layoutDayEvents(events, date))
    }

    return layouts
  }, [rows, columns])
}
