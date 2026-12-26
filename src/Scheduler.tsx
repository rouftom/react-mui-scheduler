import { useState, useEffect, useMemo, useReducer } from 'react'
import { Paper, Fade, Zoom, Slide, Box } from '@mui/material'
import {
  format,
  getDaysInMonth,
  getDay,
  sub,
  startOfMonth,
  parse,
  add,
  startOfDay,
  startOfWeek,
  getWeeksInMonth
} from 'date-fns'
import type { Locale } from 'date-fns'
import SchedulerToolbar from './Toolbar'
import MonthModeView from './MonthModeView'
import WeekModeView from './WeekModeView'
import DayModeView from './DayModeView'
import TimeLineModeView from './TimeLineModeView'
import DateFnsLocaleContext from '../locales/dateFnsContext'
import { formatHourInput } from './hours'
import { createTranslator, TranslatorContext } from '../locales/i18n'
import { getDateFnsLocale } from '../locales/dateFns'
import type {
  SchedulerAlertProps,
  SchedulerColumn,
  SchedulerEvent,
  SchedulerMode,
  SchedulerOptions,
  SchedulerProps,
  SchedulerRow,
  SchedulerSearchResult
} from './types'

/** Vues que le sélecteur peut proposer, dans l'ordre historique. */
const ALL_MODES: SchedulerMode[] = ['month', 'week', 'day', 'timeline']

/**
 * Vues autorisées par `options.modes`.
 *
 * Les valeurs inconnues et les doublons sont écartés ; une liste vide ou
 * entièrement invalide retombe sur les quatre vues.
 */
const allowedModesOf = (options?: SchedulerOptions): SchedulerMode[] => {
  const requested = Array.isArray(options?.modes) ? options.modes : ALL_MODES
  const seen = new Set<string>()

  const modes = requested.filter(mode => {
    if (!ALL_MODES.includes(mode) || seen.has(mode)) return false

    seen.add(mode)
    return true
  })

  return modes.length > 0 ? modes : ALL_MODES
}

/** Date initiale : `Date` ou `yyyy-MM-dd`, sinon le repli fourni. */
const initialDate = (value?: Date | string, fallback = new Date()): Date => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value

  if (typeof value === 'string' && value) {
    const parsed = parse(value.slice(0, 10), 'yyyy-MM-dd', new Date())

    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  return fallback
}

/**
 * Bornes réelles d'un événement.
 *
 * Une tâche porte une `date` et deux libellés d'heure ; une tâche qui s'étale
 * sur plusieurs jours ajoute `endDate`. Les événements `start`/`end` en `Date`
 * (déjà parsés par l'éditeur) gagnent sur ces champs.
 */
const eventSpan = (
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
const eventHourOn = (value: unknown, day: Date): Date | null => {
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
const eventBounds = (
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
const eventDayPart = (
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
const eventCoversDay = (event: SchedulerEvent, day: Date): boolean => {
  const span = eventSpan(event)
  if (!span) return false
  const target = startOfDay(day)
  return startOfDay(span.start) <= target && target <= startOfDay(span.end)
}

/**
 * @name Scheduler
 * @description
 * @param props
 * @constructor
 */
function Scheduler({
  events = [],
  locale = 'en',
  messages,
  options = {},
  PaperProps = {},
  AlertProps = {},
  defaultDate,
  onCellClick,
  legacyStyle = false,
  onTaskClick,
  toolbarProps = {},
  onSearchResult,
  onEventsChange,
  onModeChange,
  onDateChange,
  preventDefaultOnSearch = false,
  onAlertCloseButtonClicked
}: SchedulerProps) {
  const today = new Date()
  const initialDay = initialDate(defaultDate, today)
  const allowedModes = allowedModesOf(options)

  const t = useMemo(() => createTranslator(locale, messages), [locale, messages])

  const weeks = [
    t('mon'), t('tue'), t('wed'),
    t('thu'), t('fri'), t('sat'),
    t('sun')
  ]

  const [state, setState] = useState<{
    columns?: SchedulerColumn[]
    rows?: SchedulerRow[] | SchedulerEvent[]
  }>({})
  const [searchResult, setSearchResult] = useState<
    SchedulerSearchResult | string | null | undefined
  >()
  const [selectedDay, setSelectedDay] = useState<Date>(initialDay)
  const [AlertPropsState, setAlertPropsState] =
    useState<SchedulerAlertProps>(AlertProps)
  const [mode, setMode] = useState<string>(
    options?.defaultMode && allowedModes.includes(options.defaultMode)
      ? options.defaultMode
      : allowedModes[0]
  )
  const [daysInMonth, setDaysInMonth] = useState(getDaysInMonth(initialDay))
  const [startWeekOn, setStartWeekOn] = useState<string>(
    options?.startWeekOn || 'mon'
  )
  const [selectedDate, setSelectedDate] = useState<string>(
    format(initialDay, 'MMMM-yyyy')
  )

  const [weekDays, updateWeekDays] = useReducer((_state: string[]) => {
    if (options?.startWeekOn?.toUpperCase() === 'SUN') {
      return [
        t('sun'), t('mon'), t('tue'),
        t('wed'), t('thu'), t('fri'),
        t('sat')
      ]
    }
    return weeks
  }, weeks)

  const isDayMode = mode.toLowerCase() === 'day'
  const isWeekMode = mode.toLowerCase() === 'week'
  const isMonthMode = mode.toLowerCase() === 'month'
  const isTimelineMode = mode.toLowerCase() === 'timeline'
  const TransitionMode: typeof Slide =
    options?.transitionMode === 'zoom'
      ? (Zoom as typeof Slide)
      : options?.transitionMode === 'fade'
        ? (Fade as typeof Slide)
        : Slide

  // Les locales régionales (`pt-BR`, `zh-CN`) trouvent leur date-fns via la
  // langue de base, comme le fait `createTranslator`.
  const dateFnsLocale: Locale = getDateFnsLocale(locale)

  /**
   * @name getMonthHeader
   * @description
   * @return {{headerClassName: string, headerAlign: string, headerName: string, field: string, flex: number, editable: boolean, id: string, sortable: boolean, align: string}[]}
   */
  const getMonthHeader = (): SchedulerColumn[] => {
    //if (startWeekOn?.toUpperCase() === 'SUN') {
      //weekDays[0] = t('sun')
      //weekDays[1] = t('mon')
    //}
    return weekDays.map((day, i) => ({
      id: `row-day-header-${i+1}`,
      flex: 1,
      sortable: false,
      editable: false,
      align: 'center',
      headerName: day,
      headerAlign: 'center',
      field: `rowday${i+1}`,
      headerClassName: 'scheduler-theme--header'
    }))
  }

  /**
   * @name getMonthRows
   * @description
   * @return {[id: string,  day: number, date: date, data: array]}
   */
  const getMonthRows = (): SchedulerRow[] => {
    const rows: SchedulerRow[] = []
    const daysBefore: SchedulerRow['days'] = []
    const iteration = getWeeksInMonth(selectedDay)
    const startOnSunday =
      startWeekOn?.toUpperCase() === 'SUN' &&
      t('sun').toUpperCase() === weekDays[0].toUpperCase()
    const monthStartDate = startOfMonth(selectedDay) // First day of month
    const monthStartDay = getDay(monthStartDate) // Index of the day in week
    let dateDay = parseInt(format(monthStartDate, 'dd')) // Month start day
    // Condition check helper
    const checkCondition = (v: number) =>
      startOnSunday ? v <= monthStartDay : v < monthStartDay
    if (monthStartDay >= 1) {
      // Add days of precedent month
      // If Sunday is the first day of week, apply b <= monthStartDay
      // and days: (monthStartDay-b) + 1
      for (let i = 1; checkCondition(i); i++) {
        const subDate = sub(
          monthStartDate,
          {days: monthStartDay - i + (startOnSunday ? 1 : 0)}
        )
        const day = parseInt(format(subDate, 'dd'))
        const data = events.filter(event => eventCoversDay(event, subDate))
        daysBefore.push({
          id: `day_-${day}`,
          day: day,
          date: subDate,
          data: data
        })
      }
    } else if (!startOnSunday) {
      for (let i = 6; i > 0; i--) {
        const subDate = sub(monthStartDate, {days: i})
        const day = parseInt(format(subDate, 'dd'))
        const data = events.filter(event => eventCoversDay(event, subDate))
        daysBefore.push({
          id: `day_-${day}`,
          day: day,
          date: subDate,
          data: data
        })
      }
    }
  
    if (daysBefore.length > 0) {
      rows.push({ id: 0, days: daysBefore })
    }

    // Add days and events data
    for (let i = 0; i < iteration; i++) {
      const obj: NonNullable<SchedulerRow['days']> = []
      
      for (
        let j = 0;
        // This condition ensure that days will not exceed 31
        // i === 0 ? 7 - daysBefore?.length means that we substract inserted days
        // in the first line to 7
        j < (i === 0 ? 7 - daysBefore.length : 7) && (dateDay <= daysInMonth);
        j++
      ) {
        const date = parse(
          `${dateDay}-${selectedDate}`, 
          'dd-MMMM-yyyy', 
          new Date()
        )
        const data = events.filter(event => eventCoversDay(event, date))
        obj.push({
          id: `day_-${dateDay}`,
          date, 
          data,
          day: dateDay
        })
        dateDay++
      }
      
      if (i === 0 && daysBefore.length > 0) {
        rows[0].days = (rows[0].days ?? []).concat(obj)
        continue
      }
      if (obj.length > 0) {
        rows.push({id: i, days: obj})
      }
    }
    
    // Check if last row is not fully filled
    const lastRow = rows[iteration - 1]
    const lastRowDays = lastRow?.days ?? []
    const lastRowDaysdiff = 7 - lastRowDays.length
    const lastDaysData: NonNullable<SchedulerRow['days']> = []

    if (lastRowDaysdiff > 0 && lastRowDays.length > 0) {
      const day = lastRowDays[lastRowDays.length - 1]
      let addDate = day.date
      for (let i = dateDay; i < dateDay + lastRowDaysdiff; i++) {
        addDate = add(addDate, { days: 1 })
        const d = format(addDate, 'dd')
        const data = events.filter(event => eventCoversDay(event, addDate))
        lastDaysData.push({
          id: `day_-${d}`,
          date: addDate,
          day: d,
          data
        })
      }
      if (lastRow) {
        lastRow.days = lastRowDays.concat(lastDaysData)
      }
    }

    return rows
  }
  
  /**
   * @name getWeekHeader
   * @description
   * @return {{headerClassName: string, headerAlign: string, headerName: string, field: string, flex: number, editable: boolean, id: string, sortable: boolean, align: string}[]}
   */
  const getWeekHeader = (): SchedulerColumn[] => {
    const data: SchedulerColumn[] = []
    const weekStart = startOfWeek(selectedDay, {
      weekStartsOn: startWeekOn === 'mon' ? 1 : 0
    })
    for (let i = 0; i < 7; i++) {
      const date = add(weekStart, { days: i })
      data.push({
        date: date,
        weekDay: format(
          date,
          'iii',
          { locale: dateFnsLocale }
        ),
        day: format(
          date,
          'dd',
          { locale: dateFnsLocale }
        ),
        month: format(
          date,
          'MM',
          { locale: dateFnsLocale }
        ),
      })
    }
    return data
  }
  
  const getWeekRows = (): SchedulerRow[] => {
    // Une ligne par demi-heure, sur les 24 heures.
    const HOURS = 24 * 2
    const data: SchedulerRow[] = []
    let dayStartHour = startOfDay(selectedDay)

    for (let i = 0; i <= HOURS; i++) {
      const id = `line_${i}`
      const label = formatHourInput(dayStartHour)

      //TODO Add everyday event capability
      //if (i === 0) {
        //id = `line_everyday`; label = 'Everyday'
      //}
      //TODO Place the processing bloc here if everyday capability is available
      // ...

      if (i > 0) {
        //Start processing bloc
        const days: NonNullable<SchedulerRow['days']> = []
        const columns = getWeekHeader()
        // La tâche apparaît dans la ligne de 30 minutes qui contient son
        // départ, et sur chaque jour qu'elle couvre (minuit pour la suite).
        // L'heure de la ligne est la même pour toutes les colonnes : on
        // compare les minutes de la journée, pas des dates.
        const rowStart = dayStartHour.getHours() * 60 + dayStartHour.getMinutes()
        const rowEnd = rowStart + 30
        columns.forEach((column, index) => {
          if (!column.date) return
          const columnDate = column.date
          const cellEvents = events.reduce<SchedulerEvent[]>((acc, event) => {
            const part = eventDayPart(event, columnDate)
            if (!part) return acc
            const start = part.start.getHours() * 60 + part.start.getMinutes()
            if (start < rowStart || start >= rowEnd) return acc
            acc.push(
              part.continuation ? { ...event, continuation: true } : event
            )
            return acc
          }, [])
          days.push({
            id: `column-${index}_m-${column.month}_d-${column.day}_${id}`,
            date: columnDate,
            data: cellEvents
          })
        })
        // Label affectation
        data.push({ id, label, days }) // End processing bloc
        dayStartHour = add(dayStartHour, { minutes: 30 })
      }
      //if (i > 0) {
      //  dayStartHour = add(dayStartHour, {minutes: 30})
      //}
    }
    return data
  }
  
  const getDayHeader = (): SchedulerColumn[] => ([{
    date: selectedDay,
    weekDay: format(selectedDay, 'iii', { locale: dateFnsLocale }),
    day: format(selectedDay, 'dd', { locale: dateFnsLocale }),
    month: format(selectedDay, 'MM', { locale: dateFnsLocale })
  }])
  
  const getDayRows = (): SchedulerRow[] => {
    // Une ligne par demi-heure, sur les 24 heures.
    const HOURS = 24 * 2
    const data: SchedulerRow[] = []
    let dayStartHour = startOfDay(selectedDay)

    for (let i = 0; i <= HOURS; i++) {
      const id = `line_${i}`
      const label = formatHourInput(dayStartHour)

      if (i > 0) {
        const column = getDayHeader()[0]
        if (!column.date) continue
        const columnDate = column.date
        // Même règle que la vue semaine, sur une seule colonne.
        const rowStart = dayStartHour.getHours() * 60 + dayStartHour.getMinutes()
        const rowEnd = rowStart + 30
        const matchedEvents = events.reduce<SchedulerEvent[]>((acc, event) => {
          const part = eventDayPart(event, columnDate)
          if (!part) return acc
          const start = part.start.getHours() * 60 + part.start.getMinutes()
          if (start < rowStart || start >= rowEnd) return acc
          acc.push(part.continuation ? { ...event, continuation: true } : event)
          return acc
        }, [])
        data.push({
          id,
          label,
          days: [
            {
              id: `column-_m-${column.month}_d-${column.day}_${id}`,
              date: columnDate,
              data: matchedEvents
            }
          ]
        })
        dayStartHour = add(dayStartHour, { minutes: 30 })
      }
    }
    return data
  }

  const getTimeLineRows = (): SchedulerEvent[] =>
    //events.filter((event) => {
    //let eventDate = parse(event?.date, 'yyyy-MM-dd', new Date())
    //return isSameDay(selectedDay, eventDate)
    //})
    events
  
  /**
   * @name handleDateChange
   * @description
   * @param day
   * @param date
   * @return void
   */
  const handleDateChange = (day: number, date: Date) => {
    // Le premier rendu de la toolbar renvoie la date courante : sans ce test,
    // l'appelant recevrait un changement qui n'en est pas un.
    if (date.getTime() !== selectedDay.getTime()) {
      onDateChange?.(date, selectedDay)
    }

    setDaysInMonth(day)
    setSelectedDay(date)
    setSelectedDate(format(date, 'MMMM-yyyy'))
  }
  
  /**
   * @name handleModeChange
   * @description
   * @param newMode
   * @return void
   */
  const handleModeChange = (newMode: string) => {
    if (newMode === mode) return

    onModeChange?.(newMode as SchedulerMode, mode as SchedulerMode)
    setMode(newMode)
  }
  
  /**
   * @name handleSearchResult
   * @description
   * @param item
   * @return void
   */
  const handleSearchResult = (
    item: SchedulerSearchResult | string | null | undefined
  ) => {
    if (!preventDefaultOnSearch) {
      setSearchResult(item)
    }
    onSearchResult?.(item)
  }
  
  const handleEventsChange = async (item: SchedulerEvent) => {
    onEventsChange?.(item)
    const eventIndex = events.findIndex(e => e.id === item?.id)
    if (eventIndex !== -1) {
      const oldObject = Object.assign({}, events[eventIndex])
      if (AlertPropsState?.showNotification && !AlertPropsState.open) {
        setAlertPropsState({
          ...AlertPropsState,
          open: true,
          message: `
            ${item?.label} successfully moved from ${oldObject?.date}
            ${oldObject?.startHour} to ${item?.date} ${item?.startHour}
          `
        })
        setTimeout(() => {
          setAlertPropsState({ ...AlertPropsState, open: false, message: '' })
        }, AlertPropsState.delay)
      }
    }
  }

  useEffect(() => {
    if (isMonthMode) {
      setState({
        ...state,
        columns: getMonthHeader(),
        rows: getMonthRows()
      })
    }
    if (isWeekMode) {
      setState({
        ...state,
        columns: getWeekHeader(),
        rows: getWeekRows()
      })
    }
    if (isDayMode) {
      setState({
        ...state,
        columns: getDayHeader(),
        rows: getDayRows()
      })
    }
    if (isTimelineMode) {
      setState({
        ...state,
        columns: getDayHeader(),
        rows: getTimeLineRows()
      })
    }
    // eslint-disable-next-line
  }, [
    mode,
    // La grille se recalcule quand les événements changent : création,
    // édition d'une date de fin, suppression.
    events,
    weekDays,
    daysInMonth, 
    selectedDay, 
    selectedDate,
    dateFnsLocale,
    messages,
    startWeekOn
  ])

  useEffect(() => {
    updateWeekDays()
  }, [locale, messages])

  useEffect(() => {
    if (
      options?.defaultMode &&
      options.defaultMode !== mode &&
      allowedModes.includes(options.defaultMode)
    ) {
      setMode(options.defaultMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.defaultMode])

  // `options.modes` peut changer en cours de route : la vue courante doit
  // rester dans la liste, sinon la première vue autorisée prend le relais.
  useEffect(() => {
    if (!allowedModes.includes(mode as SchedulerMode)) {
      setMode(allowedModes[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.modes, mode])

  useEffect(() => {
    if (options?.startWeekOn && options.startWeekOn !== startWeekOn) {
      setStartWeekOn(options.startWeekOn)
    }
    updateWeekDays()
  }, [options?.startWeekOn])

  return (
    <Box>
      <Paper
        elevation={0}
        variant="outlined"
        sx={{ p: 0, ...PaperProps }}
      >
        <TranslatorContext.Provider value={t}>
        <DateFnsLocaleContext.Provider value={dateFnsLocale}>
          <SchedulerToolbar
            today={today}
            date={selectedDay}
            events={events}
            switchMode={mode}
            modes={allowedModes}
            AlertProps={AlertPropsState}
            toolbarProps={toolbarProps}
            onDateChange={handleDateChange}
            onModeChange={handleModeChange}
            onSearchResult={handleSearchResult}
            onAlertCloseButtonClicked={onAlertCloseButtonClicked}
          />

          {isMonthMode &&
          <TransitionMode in>
            <Box sx={{ display: 'grid' }}>
              <MonthModeView
                locale={locale}
                options={options}
                date={selectedDate}
                rows={state?.rows as SchedulerRow[] | undefined}
                PaperProps={PaperProps}
                columns={state?.columns}
                legacyStyle={legacyStyle}
                onTaskClick={onTaskClick}
                onCellClick={onCellClick}
                searchResult={searchResult}
                onDateChange={handleDateChange}
                onEventsChange={handleEventsChange}
              />
            </Box>
          </TransitionMode>}

          {isWeekMode &&
          <TransitionMode in>
            <Box sx={{ display: 'grid' }}>
              <WeekModeView
                locale={locale}
                events={events}
                options={options}
                date={selectedDate}
                rows={state?.rows as SchedulerRow[] | undefined}
                PaperProps={PaperProps}
                columns={state?.columns}
                onTaskClick={onTaskClick}
                onCellClick={onCellClick}
                searchResult={searchResult}
                onDateChange={handleDateChange}
                onEventsChange={handleEventsChange}
              />
            </Box>
          </TransitionMode>}

          {isDayMode &&
          <TransitionMode in>
            <Box sx={{ display: 'grid' }}>
              <DayModeView
                locale={locale}
                events={events}
                options={options}
                date={selectedDate}
                rows={state?.rows as SchedulerRow[] | undefined}
                PaperProps={PaperProps}
                columns={state?.columns}
                onTaskClick={onTaskClick}
                onCellClick={onCellClick}
                searchResult={searchResult}
                onDateChange={handleDateChange}
                onEventsChange={handleEventsChange}
              />
            </Box>
          </TransitionMode>}

          {isTimelineMode &&
          <TransitionMode in>
            <Box sx={{ display: 'grid' }}>
              <TimeLineModeView
                events={events}
                locale={locale}
                options={options}
                date={selectedDate}
                rows={state?.rows as SchedulerEvent[] | undefined}
                PaperProps={PaperProps}
                columns={state?.columns}
                onTaskClick={onTaskClick}
                onCellClick={onCellClick}
                searchResult={searchResult}
                onDateChange={handleDateChange}
                onEventsChange={onEventsChange}
              />
            </Box>
          </TransitionMode>}
        </DateFnsLocaleContext.Provider>
        </TranslatorContext.Provider>
      </Paper>
    </Box>
  )
}


export default Scheduler
