import type { ComponentType, MouseEvent, ReactNode } from 'react'
import type { PaperProps } from '@mui/material'

/**
 * Événement affiché par le scheduler.
 *
 * L'API v2 ne portait qu'un `date` (yyyy-MM-dd) et deux libellés d'heure
 * (`startHour` / `endHour`). Elle est conservée telle quelle ; le passage à un
 * modèle `start`/`end` réels (`Date` ou ISO) est prévu dans la gamme Tailwind.
 */
export interface SchedulerEvent {
  id: string | number
  label: string
  /** Date au format `yyyy-MM-dd`. */
  date: string
  /** Heure de début au format `hh:mm a` (ex. `04:00 AM`). */
  startHour?: string
  /** Heure de fin au format `hh:mm a` (ex. `05:00 AM`). */
  endHour?: string
  groupLabel?: string
  user?: string
  /** Couleur de fond de l'événement (CSS). */
  color?: string
  icon?: ReactNode
  [key: string]: unknown
}

export type SchedulerMode = 'month' | 'week' | 'day' | 'timeline'

export interface SchedulerOptions {
  defaultMode?: SchedulerMode
  /** `mon` (défaut) ou `sun`. */
  startWeekOn?: 'mon' | 'sun'
  transitionMode?: 'slide' | 'fade' | 'zoom'
  minWidth?: number | string
  maxWidth?: number | string
  minHeight?: number | string
  maxHeight?: number | string
  height?: number | string
}

export interface SchedulerAlertProps {
  open?: boolean
  message?: string
  severity?: 'success' | 'info' | 'warning' | 'error'
  showActionButton?: boolean
  showNotification?: boolean
  delay?: number
}

export interface SchedulerToolbarProps {
  showSearchBar?: boolean
  showSwitchModeButtons?: boolean
  showDatePicker?: boolean
  showOptions?: boolean
}

export interface SchedulerMessages {
  day?: string
  week?: string
  month?: string
  timeline?: string
  mon?: string
  tue?: string
  wed?: string
  thu?: string
  fri?: string
  sat?: string
  sun?: string
  search?: string
  [key: string]: string | undefined
}

export interface SchedulerProps {
  events?: SchedulerEvent[]
  /** Code de langue embarqué : `ar`, `de`, `en`, `es`, `fr`, `ja`, `ko`, `zh`. */
  locale?: string
  /** Surcharge des libellés de l'interface. */
  messages?: SchedulerMessages
  options?: SchedulerOptions
  alertProps?: SchedulerAlertProps
  /** @deprecated Utiliser `sx` sur le conteneur. */
  PaperProps?: PaperProps['sx']
  toolbarProps?: SchedulerToolbarProps
  /** `true` pour le rendu historique (en-tête de tableau, icônes). */
  legacyStyle?: boolean
  preventDefaultOnSearch?: boolean
  onCellClick?: (event: MouseEvent, row: unknown, day: unknown) => void
  onTaskClick?: (event: MouseEvent, task: SchedulerEvent) => void
  onEventsChange?: (event: SchedulerEvent) => void
  onSearchResult?: (result: unknown) => void
  onAlertCloseButtonClicked?: (event: MouseEvent) => void
}

declare const Scheduler: ComponentType<SchedulerProps>

export default Scheduler
