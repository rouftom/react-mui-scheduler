import React, { useState, useEffect, useMemo, useReducer } from 'react'
import PropTypes from "prop-types"
import { Paper, Fade, Zoom, Slide, Box } from "@mui/material"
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
import SchedulerToolbar from "./Toolbar.jsx"
import MonthModeView from "./MonthModeView.jsx"
import WeekModeView from "./WeekModeView.jsx"
import DayModeView from "./DayModeView.jsx"
import TimeLineModeView from "./TimeLineModeView.jsx"
import DateFnsLocaleContext from '../locales/dateFnsContext'
import { formatHourInput } from './hours.js'
import { createTranslator, TranslatorContext } from '../locales/i18n.js'
import {ar, de, enAU, es, fr, ja, ko, ru, zhCN} from "date-fns/locale"


/**
 * Bornes réelles d'un événement.
 *
 * Le modèle v2 ne porte qu'une `date` et deux libellés d'heure ; une tâche qui
 * s'étale sur plusieurs jours ajoute `endDate`. Les événements `start`/`end`
 * en `Date` (déjà parsés par l'éditeur) gagnent sur ces champs.
 */
const eventSpan = event => {
  const rawStart = (
    event?.start instanceof Date && !Number.isNaN(event.start.getTime())
      ? event.start
      : typeof event?.date === 'string'
        ? parse(event.date.slice(0, 10), 'yyyy-MM-dd', new Date())
        : null
  )
  if (!rawStart || Number.isNaN(rawStart.getTime())) return null
  const rawEnd = (
    event?.end instanceof Date && !Number.isNaN(event.end.getTime())
      ? event.end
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
const eventHourOn = (value, day) => {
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
const eventBounds = event => {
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
 * `start` est l'heure de départ dans la journée — minuit pour les jours de
 * continuation — et `continuation` distingue ces jours-là, que les vues
 * horaires affichent sans permettre le glisser-déposer.
 */
const eventDayPart = (event, day) => {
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
const eventCoversDay = (event, day) => {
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
function Scheduler(props) {
  const {
    events = [],
    locale = 'en',
    messages,
    options = {},
    PaperProps = {},
    AlertProps = {},
    onCellClick,
    legacyStyle = false,
    onTaskClick,
    toolbarProps = {},
    onSearchResult,
    onEventsChange,
    preventDefaultOnSearch = false,
    onAlertCloseButtonClicked
  } = props
  const today = new Date()

  const t = useMemo(() => createTranslator(locale, messages), [locale, messages])

  const weeks = [
    t('mon'), t('tue'), t('wed'),
    t('thu'), t('fri'), t('sat'),
    t('sun')
  ]

  const [state, setState] = useState({})
  const [searchResult, setSearchResult] = useState()
  const [selectedDay, setSelectedDay] = useState(today)
  const [AlertPropsState, setAlertPropsState] = useState(AlertProps)
  const [mode, setMode] = useState(options?.defaultMode || 'month')
  const [daysInMonth, setDaysInMonth] = useState(getDaysInMonth(today))
  const [startWeekOn, setStartWeekOn] = useState(options?.startWeekOn || 'mon')
  const [selectedDate, setSelectedDate] = useState(format(today, 'MMMM-yyyy'))

  const [weekDays, updateWeekDays]= useReducer((state) => {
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
  const TransitionMode = (
    options?.transitionMode === 'zoom' ? Zoom :
      options?.transitionMode === 'fade' ? Fade : Slide
  )

  let dateFnsLocale = enAU

  if (locale === 'fr') { dateFnsLocale = fr }
  if (locale === 'ko') { dateFnsLocale = ko }
  if (locale === 'de') { dateFnsLocale = de }
  if (locale === 'es') { dateFnsLocale = es }
  if (locale === 'ar') { dateFnsLocale = ar }
  if (locale === 'ja') { dateFnsLocale = ja }
  if (locale === 'ru') { dateFnsLocale = ru }
  if (locale === 'zh') { dateFnsLocale = zhCN }

  /**
   * @name getMonthHeader
   * @description
   * @return {{headerClassName: string, headerAlign: string, headerName: string, field: string, flex: number, editable: boolean, id: string, sortable: boolean, align: string}[]}
   */
  const getMonthHeader = () => {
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
  const getMonthRows = () => {
    let rows = [], daysBefore = []
    let iteration = getWeeksInMonth(selectedDay)
    let startOnSunday = (
      startWeekOn?.toUpperCase() === 'SUN' &&
      t('sun').toUpperCase() === weekDays[0].toUpperCase()
    )
    let monthStartDate = startOfMonth(selectedDay)        // First day of month
    let monthStartDay = getDay(monthStartDate)            // Index of the day in week
    let dateDay = parseInt(format(monthStartDate, 'dd'))  // Month start day
    // Condition check helper
    const checkCondition = (v) => (
      startOnSunday ? v <= monthStartDay : v < monthStartDay
    )
    if (monthStartDay >= 1) {
      // Add days of precedent month
      // If Sunday is the first day of week, apply b <= monthStartDay
      // and days: (monthStartDay-b) + 1
      for (let i = 1; checkCondition(i); i++) {
        let subDate = sub(
          monthStartDate,
          {days: monthStartDay - i + (startOnSunday ? 1 : 0)}
        )
        let day = parseInt(format(subDate, 'dd'))
        let data = events.filter(event => eventCoversDay(event, subDate))
        daysBefore.push({
          id: `day_-${day}`,
          day: day,
          date: subDate,
          data: data
        })
      }
    } else if (!startOnSunday) {
      for (let i = 6; i > 0; i--) {
        let subDate = sub(monthStartDate, {days: i})
        let day = parseInt(format(subDate, 'dd'))
        let data = events.filter(event => eventCoversDay(event, subDate))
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
      let obj = []
      
      for (
        let j = 0;
        // This condition ensure that days will not exceed 31
        // i === 0 ? 7 - daysBefore?.length means that we substract inserted days
        // in the first line to 7
        j < (i === 0 ? 7 - daysBefore.length : 7) && (dateDay <= daysInMonth);
        j++
      ) {
        let date = parse(
          `${dateDay}-${selectedDate}`, 
          'dd-MMMM-yyyy', 
          new Date()
        )
        let data = events.filter(event => eventCoversDay(event, date))
        obj.push({
          id: `day_-${dateDay}`,
          date, 
          data,
          day: dateDay
        })
        dateDay++
      }
      
      if (i === 0 && daysBefore.length > 0) {
        rows[0].days = rows[0].days.concat(obj)
        continue
      }
      if (obj.length > 0) {
        rows.push({id: i, days: obj})
      }
    }
    
    // Check if last row is not fully filled
    let lastRow = rows[iteration - 1]
    let lastRowDaysdiff = 7 - lastRow?.days?.length
    let lastDaysData = []
    
    if (lastRowDaysdiff > 0) {
      let day = lastRow.days[lastRow?.days?.length-1]
      let addDate = day.date
      for (let i = dateDay; i < (dateDay + lastRowDaysdiff); i++) {
        addDate = add(addDate, { days: 1 })
        let d = format(addDate, 'dd')
        // eslint-disable-next-line
        let data = events.filter(event => eventCoversDay(event, addDate))
        lastDaysData.push({ 
          id: `day_-${d}`, 
          date: addDate, 
          day: d, 
          data
        })
      }
      rows[iteration-1].days = rows[iteration-1].days.concat(lastDaysData)
    }
    
    return rows
  }
  
  /**
   * @name getWeekHeader
   * @description
   * @return {{headerClassName: string, headerAlign: string, headerName: string, field: string, flex: number, editable: boolean, id: string, sortable: boolean, align: string}[]}
   */
  const getWeekHeader = () => {
    let data = []
    let weekStart = startOfWeek(
      selectedDay,
      { weekStartsOn: startWeekOn === 'mon' ? 1 : 0 }
      )
    for (let i = 0; i < 7; i++) {
      let date = add(weekStart, {days: i})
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
  
  const getWeekRows = () => {
    // Une ligne par demi-heure, sur les 24 heures.
    const HOURS = 24 * 2
    let data = []
    let dayStartHour = startOfDay(selectedDay)
    
    for (let i = 0; i <= HOURS; i++) {
      let id = `line_${i}`
      let label = formatHourInput(dayStartHour)
      
      //TODO Add everyday event capability
      //if (i === 0) {
        //id = `line_everyday`; label = 'Everyday'
      //}
      //TODO Place the processing bloc here if everyday capability is available
      // ...
      
      if (i > 0) {
        //Start processing bloc
        let obj = { id: id, label: label, days: [] }
        let columns = getWeekHeader()
        // La tâche apparaît dans la ligne de 30 minutes qui contient son
        // départ, et sur chaque jour qu'elle couvre (minuit pour la suite).
        // L'heure de la ligne est la même pour toutes les colonnes : on
        // compare les minutes de la journée, pas des dates.
        const rowStart = dayStartHour.getHours() * 60 + dayStartHour.getMinutes()
        const rowEnd = rowStart + 30
        columns.forEach((column, index) => {
          let data = events.reduce((acc, event) => {
            const part = eventDayPart(event, column?.date)
            if (!part) return acc
            const start =
              part.start.getHours() * 60 + part.start.getMinutes()
            if (start < rowStart || start >= rowEnd) return acc
            acc.push(part.continuation ? { ...event, continuation: true } : event)
            return acc
          }, [])
          obj.days.push({
            id: `column-${index}_m-${column.month}_d-${column.day}_${id}`,
            date: column?.date,
            data: data
          })
        })
        // Label affectation
        data.push(obj) // End processing bloc
        dayStartHour = add(dayStartHour, {minutes: 30})
      }
      //if (i > 0) {
      //  dayStartHour = add(dayStartHour, {minutes: 30})
      //}
    }
    return data
  }
  
  const getDayHeader = () => ([{
    date: selectedDay,
    weekDay: format(selectedDay, 'iii', { locale: dateFnsLocale }),
    day: format(selectedDay, 'dd', { locale: dateFnsLocale }),
    month: format(selectedDay, 'MM', { locale: dateFnsLocale })
  }])
  
  const getDayRows = () => {
    // Une ligne par demi-heure, sur les 24 heures.
    const HOURS = 24 * 2
    let data = []
    let dayStartHour = startOfDay(selectedDay)
    
    for (let i = 0; i <= HOURS; i++) {
      let id = `line_${i}`
      let label = formatHourInput(dayStartHour)
      
      if (i > 0) {
        let obj = { id: id, label: label, days: [] }
        let columns = getDayHeader()
        let column = columns[0]
        // Même règle que la vue semaine, sur une seule colonne.
        const rowStart = dayStartHour.getHours() * 60 + dayStartHour.getMinutes()
        const rowEnd = rowStart + 30
        let matchedEvents = events.reduce((acc, event) => {
          const part = eventDayPart(event, column?.date)
          if (!part) return acc
          const start = part.start.getHours() * 60 + part.start.getMinutes()
          if (start < rowStart || start >= rowEnd) return acc
          acc.push(part.continuation ? { ...event, continuation: true } : event)
          return acc
        }, [])
        obj.days.push({
          id: `column-_m-${column?.month}_d-${column?.day}_${id}`,
          date: column?.date,
          data: matchedEvents
        })
        
        data.push(obj)
        dayStartHour = add(dayStartHour, {minutes: 30})
      }
    }
    return data
  }
  
  const getTimeLineRows = () => (
    //events.filter((event) => {
      //let eventDate = parse(event?.date, 'yyyy-MM-dd', new Date())
      //return isSameDay(selectedDay, eventDate)
    //})
    events
  )
  
  /**
   * @name handleDateChange
   * @description
   * @param day
   * @param date
   * @return void
   */
  const handleDateChange = (day, date) => {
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
  const handleModeChange = (newMode) => {
    setMode(newMode)
  }
  
  /**
   * @name handleSearchResult
   * @description
   * @param item
   * @return void
   */
  const handleSearchResult = (item) => {
    if (!preventDefaultOnSearch) {
      setSearchResult(item)
    }
    onSearchResult?.(item)
  }
  
  const handleEventsChange = async (item) => {
    onEventsChange?.(item)
    let eventIndex = events.findIndex(e => e.id === item?.id)
    if (eventIndex !== -1) {
      let oldObject = Object.assign({}, events[eventIndex])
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
    if (options?.defaultMode && options.defaultMode !== mode) {
      setMode(options.defaultMode)
    }
  }, [options?.defaultMode])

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
            events={events}
            locale={locale}
            switchMode={mode}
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
                rows={state?.rows}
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
                rows={state?.rows}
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
                rows={state?.rows}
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
                rows={state?.rows}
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

Scheduler.propTypes = {
  events: PropTypes.array,
  locale: PropTypes.string,
  messages: PropTypes.object,
  options: PropTypes.object,
  AlertProps: PropTypes.object,
  PaperProps: PropTypes.object,
  toolbarProps: PropTypes.object,
  onEventsChange: PropTypes.func,
  onCellClick: PropTypes.func,
  onTaskClick: PropTypes.func,
  preventDefaultOnSearch: PropTypes.bool,
  onAlertCloseButtonClicked: PropTypes.func,
}

export default Scheduler