import type { MouseEvent, ReactNode } from 'react'

export interface EventAttendee {
  name?: string
  /** Photo (URL). Sans photo, les initiales et `color` prennent le relais. */
  avatar?: string
  color?: string
}

/**
 * Événement affiché par le scheduler.
 *
 * `date` est au format `yyyy-MM-dd` (éventuellement `Date` normalisée par le
 * dialogue), `endDate` porte la fin des tâches multi-jours ; `start`/`end` en
 * `Date` gagnent sur les libellés d'heure. Les heures sont au format
 * `hh:mm AM/PM` (`04:00 AM`).
 */
export interface SchedulerEvent {
  id: string | number
  label: string
  date?: string | Date
  endDate?: string | Date
  startHour?: string
  endHour?: string
  start?: Date
  end?: Date
  groupLabel?: string
  description?: string
  user?: string
  color?: string
  icon?: ReactNode
  attendees?: EventAttendee[]
  continuation?: boolean
  /** Index interne pendant un glisser-déposer. */
  itemIndex?: number
  /** Jour interne du mois pendant un glisser-déposer. */
  day?: number | string
  [key: string]: unknown
}

export type SchedulerMode = 'month' | 'week' | 'day' | 'timeline'

export interface SchedulerOptions {
  defaultMode?: SchedulerMode
  /**
   * Vues proposées dans le sélecteur, dans cet ordre. Absent : les quatre.
   * `defaultMode` doit appartenir à cette liste, sinon la première vue gagne.
   */
  modes?: SchedulerMode[]
  /** `mon` (défaut) ou `sun`. */
  startWeekOn?: 'mon' | 'sun' | string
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

export interface SchedulerColumn {
  id?: string
  flex?: number
  sortable?: boolean
  editable?: boolean
  align?: string
  headerName?: string
  headerAlign?: string
  field?: string
  headerClassName?: string
  date?: Date
  weekDay?: string
  day?: string | number
  month?: string
}

export interface SchedulerDay {
  id: string
  day?: number | string
  date: Date
  data: SchedulerEvent[]
}

export interface SchedulerRow {
  id: string | number
  label?: string
  days?: SchedulerDay[]
  data?: SchedulerEvent[]
}

export interface SchedulerSearchResult {
  id?: string | number
  label?: string
  date?: string | Date
  startHour?: string
  endHour?: string
  groupLabel?: string
  user?: string
  color?: string
}

export interface SchedulerCellClick {
  (event: MouseEvent, row: unknown, day: unknown): void
}

export interface SchedulerTaskClick {
  (event: MouseEvent, task: SchedulerEvent): void
}

export interface SchedulerEventsChange {
  (event: SchedulerEvent): void
}

export interface SchedulerModeChange {
  (mode: SchedulerMode, previousMode: SchedulerMode): void
}

export interface SchedulerDateChange {
  (date: Date, previousDate: Date): void
}

export interface SchedulerProps {
  events?: SchedulerEvent[]
  /** Code de langue embarqué : `ar`, `de`, `en`, `es`, `fr`, `ja`, `ko`, `pt`, `zh`. */
  locale?: string
  /** Surcharge des libellés de l'interface. */
  messages?: SchedulerMessages
  options?: SchedulerOptions
  AlertProps?: SchedulerAlertProps
  /** @deprecated Utiliser `sx` sur le conteneur. */
  PaperProps?: Record<string, unknown>
  toolbarProps?: SchedulerToolbarProps
  /** Date affichée au premier rendu. Absent : aujourd'hui. */
  defaultDate?: Date | string
  /** `true` pour le rendu historique (en-tête de tableau, icônes). */
  legacyStyle?: boolean
  preventDefaultOnSearch?: boolean
  onCellClick?: SchedulerCellClick
  onTaskClick?: SchedulerTaskClick
  onEventsChange?: SchedulerEventsChange
  /** Changement de vue par l'utilisateur, avec la vue précédente. */
  onModeChange?: SchedulerModeChange
  /** Changement de date ou de mois, avec la date précédente. */
  onDateChange?: SchedulerDateChange
  onSearchResult?: (
    result: SchedulerSearchResult | string | null | undefined
  ) => void
  onAlertCloseButtonClicked?: (event: MouseEvent) => void
}

/** Champs bruts du dialogue d'événement. */
export interface EventEditorFields {
  label: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  groupLabel: string
  description: string
}

export interface EventEditorErrors {
  label?: string
  startDate?: string
  endDate?: string
}

/** Brouillon validé remonté par `onSubmit`. */
export interface EventEditorDraft {
  label: string
  /** `yyyy-MM-dd`. */
  date: string
  /** `yyyy-MM-dd`. */
  endDate: string
  /** `hh:mm AM/PM`, format d'affichage de la lib. */
  startHour: string
  endHour: string
  groupLabel: string
  description: string
  start: Date
  end: Date
}

export interface EventEditorContext {
  fields: EventEditorFields
  errors: EventEditorErrors
  setField: <K extends keyof EventEditorFields>(
    field: K,
    value: EventEditorFields[K]
  ) => void
  submit: () => void
  cancel: () => void
  t: (key: string, values?: Record<string, string | number>) => string
  event: SchedulerEvent | null
}

export interface EventEditorSlots {
  header?: (context: EventEditorContext) => ReactNode
  /** Remplace tous les champs du formulaire. */
  fields?: (context: EventEditorContext) => ReactNode
  footer?: (context: EventEditorContext) => ReactNode
}

export interface EventEditorDialogProps {
  open: boolean
  event?: SchedulerEvent | null
  /** Date proposée à la création. */
  defaultDate?: Date | string
  locale?: string
  onSubmit: (draft: EventEditorDraft) => void
  onClose?: () => void
  onDelete?: (event: SchedulerEvent | null) => void
  title?: string
  submitLabel?: string
  cancelLabel?: string
  deleteLabel?: string
  slots?: EventEditorSlots
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
}
