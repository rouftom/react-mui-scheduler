import { useState } from 'react'
import type { DragEvent, MouseEvent } from 'react'
import { useTheme, styled } from '@mui/material/styles'
import {
  Box,
  Paper,
  Table,
  Tooltip,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  TableContainer,
  tableCellClasses
} from '@mui/material'
import {
  add,
  format,
  parse,
  differenceInMinutes,
  differenceInCalendarDays,
  isSameDay
} from 'date-fns'
import EventItem from './EventItem'
import NowIndicator from './NowIndicator'
import { SLOT_HEIGHT, useDayLayouts } from './eventLayout'
import type { EventBox } from './eventLayout'
import { useNow } from './useNow'
import { useTranslator } from '../locales/i18n'
import {
  formatHourInput,
  nowSlotOffset,
  parseDateTimeInput,
  parseHourInput,
  shiftDateInput,
  toDateInput
} from './hours'
import type {
  SchedulerCellClick,
  SchedulerColumn,
  SchedulerDay,
  SchedulerEvent,
  SchedulerEventsChange,
  SchedulerOptions,
  SchedulerRow,
  SchedulerSearchResult,
  SchedulerTaskClick
} from './types'

const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    paddingLeft: 4,
    paddingRight: 4,
    borderTop: `1px solid #ccc !important`,
    borderBottom: `1px solid #ccc !important`,
    borderLeft: `1px solid #ccc !important`,
    ['&:nth-of-type(1)']: {
      borderLeft: `0px !important`
    }
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 12,
    height: SLOT_HEIGHT,
    width: 128,
    maxWidth: 128,
    cursor: 'pointer',
    borderLeft: `1px solid #ccc`,
    ['&:nth-of-type(1)']: { borderLeft: 0 }
  },
  [`&.${tableCellClasses.body}:hover`]: {
    backgroundColor: "#eee"
  }
}))

const StyledTableRow = styled(TableRow)(() => ({
  ['&:last-child td, &:last-child th']: {
    border: 0
  }
}))

const StyledTableContainer = styled(TableContainer)(() => ({
  ['&::-webkit-scrollbar']: {
    width: 7,
    height: 6
  },
  ['&::-webkit-scrollbar-track']: {
    WebkitBoxShadow: "inset 0 0 6px rgb(125, 161, 196, 0.5)"
  },
  ['&::-webkit-scrollbar-thumb']: {
    WebkitBorderRadius: 4,
    borderRadius: 4,
    background: "rgba(0, 172, 193, .5)",
    WebkitBoxShadow: "inset 0 0 6px rgba(25, 118, 210, .5)"
  },
  ['&::-webkit-scrollbar-thumb:window-inactive']: {
    background: "rgba(125, 161, 196, 0.5)"
  }
})) as typeof TableContainer

interface DayModeViewProps {
  events?: SchedulerEvent[]
  columns?: SchedulerColumn[]
  rows?: SchedulerRow[]
  date?: string
  options?: SchedulerOptions
  PaperProps?: Record<string, unknown>
  searchResult?: SchedulerSearchResult | string | null
  locale?: string
  onDateChange?: (daysInMonth: number, date: Date) => void
  onTaskClick?: SchedulerTaskClick
  onCellClick?: SchedulerCellClick
  onEventsChange?: SchedulerEventsChange
}

interface DayTransfert {
  item: SchedulerEvent & { itemIndex?: number }
  rowLabel?: string | number
  rowIndex: number
  dayIndex: number
}

interface DayTransfertTarget {
  rowLabel?: string | number
  rowIndex: number
  dayIndex: number
}

interface DayState {
  columns?: SchedulerColumn[]
  rows?: SchedulerRow[]
  itemTransfert?: DayTransfert | null
  transfertTarget?: DayTransfertTarget | null
}

function DayModeView ({
  options,
  columns,
  rows,
  PaperProps = {},
  searchResult,
  onTaskClick,
  onCellClick,
  onEventsChange
}: DayModeViewProps) {
  const theme = useTheme()
  const t = useTranslator()
  const now = useNow()
  const layouts = useDayLayouts(rows, columns)
  const [state, setState] = useState<DayState>({ columns, rows })

  // Jour courant : pastille dans l'en-tête, ligne rouge à l'heure courante.
  const isCurrentDay = (date?: Date) =>
    date instanceof Date && isSameDay(date, now)
  
  /**
   * @name onCellDragOver
   * @param e
   * @return void
   */
  const onCellDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
  }
  
  /**
   * @name onCellDragStart
   * @description
   * @param e
   * @param item
   * @param rowLabel
   * @param rowIndex
   * @param dayIndex
   * @return void
   */
  const onCellDragStart = (
    _e: DragEvent<HTMLElement>,
    item: SchedulerEvent & { itemIndex?: number },
    rowLabel: string | number | undefined,
    rowIndex: number,
    dayIndex: number
  ) => {
    setState({
      ...state,
      itemTransfert: { item, rowLabel, rowIndex, dayIndex }
    })
  }
  
  /**
   * @name onCellDragEnter
   * @description
   * @param e
   * @param rowLabel
   * @param rowIndex
   * @param dayIndex
   * @return void
   */
  const onCellDragEnter = (
    e: DragEvent<HTMLElement>,
    rowLabel: string | number | undefined,
    rowIndex: number,
    dayIndex: number
  ) => {
    e.preventDefault()
    setState({ ...state, transfertTarget: { rowLabel, rowIndex, dayIndex } })
  }
  
  /**
   * @name onCellDragEnd
   * @description
   * @param e
   * @return void
   */
  const onCellDragEnd = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    const transfert = state.itemTransfert
    const transfertTarget = state.transfertTarget
    if (!transfert || !transfertTarget) {
      return
    }
    const rowsData = Array.from(rows ?? [])
    const day: SchedulerDay | undefined =
      rowsData[transfertTarget.rowIndex]?.days?.[transfertTarget.dayIndex]

    if (day) {
      const foundEventIndex = day.data.findIndex(
        item =>
          item.id === transfert.item.id &&
          item.startHour === transfert.item.startHour &&
          item.endHour === transfert.item.endHour
      )
      // Task already exists in the data array of the chosen cell
      if (foundEventIndex !== -1) {
        return
      }

      // Event cell item to transfert
      const prevEventCell =
        rowsData[transfert.rowIndex]?.days?.[transfert.dayIndex]
      // Libellé de la ligne d'arrivée (`12:00 AM`, `01:00 PM`, etc.)
      const label = transfertTarget.rowLabel
      const dayKey = format(day.date, 'yyyy-MM-dd')
      const dropDate = parseDateTimeInput(
        dayKey,
        parseHourInput(label == null ? undefined : String(label))
      )
      const eventStart = parseDateTimeInput(
        dayKey,
        parseHourInput(transfert.item.startHour)
      )
      const eventEnd = parseDateTimeInput(
        dayKey,
        parseHourInput(transfert.item.endHour)
      )
      // Durée conservée : la tâche glissée garde sa longueur d'origine.
      const minutesDiff =
        dropDate && eventStart && eventEnd
          ? differenceInMinutes(eventEnd, eventStart)
          : 60
      // Une fin annoncée avant le début se termine le lendemain.
      const duration = Number.isFinite(minutesDiff)
        ? minutesDiff < 0
          ? minutesDiff + 24 * 60
          : minutesDiff
        : 60
      if (!dropDate) return
      const newEndHour = add(dropDate, { minutes: duration })

      // Tâche multi-jours : la fin se décale des mêmes jours que le début,
      // sinon la tâche se replierait sur son nouveau jour de départ.
      const startKey = toDateInput(transfert.item.date)
      const dayDelta = differenceInCalendarDays(
        day.date,
        parse(startKey, 'yyyy-MM-dd', new Date())
      )
      if (dayDelta && typeof transfert.item.endDate === 'string') {
        transfert.item.endDate = shiftDateInput(
          transfert.item.endDate,
          dayDelta
        )
      }

      if (transfert.item.itemIndex !== undefined) {
        prevEventCell?.data?.splice(transfert.item.itemIndex, 1)
      }
      transfert.item.startHour = label == null ? undefined : String(label)
      transfert.item.endHour = formatHourInput(newEndHour)
      transfert.item.date = format(day.date, 'yyyy-MM-dd')
      day.data.push(transfert.item)
      setState({ ...state, rows: rowsData })
      onEventsChange?.(transfert.item)
    }
  }
  
  /**
   * @name handleCellClick
   * @description
   * @param event
   * @param row
   * @param day
   * @return void
   */
  const handleCellClick = (
    event: MouseEvent<HTMLTableCellElement>,
    row: unknown,
    day?: unknown
  ) => {
    event.preventDefault()
    event.stopPropagation()
    //setState({...state, activeItem: day})
    onCellClick?.(event, row, day)
  }
  
  /**
   * @name renderTask
   * @description
   * @param tasks
   * @param rowLabel
   * @param rowIndex
   * @param dayIndex
   * @return {unknown[] | undefined}
   */
  const renderTask = (
    tasks: SchedulerEvent[] | undefined,
    rowLabel: string | number | undefined,
    rowIndex: number,
    dayIndex: number,
    layout?: Map<SchedulerEvent, EventBox>
  ) => {
    return tasks?.map((task, itemIndex) => {
      const box = layout?.get(task)
      const condition =
        !searchResult ||
        (typeof searchResult === 'object' &&
          (task?.groupLabel === searchResult?.groupLabel ||
            task?.user === searchResult?.user))
      return (
        condition &&
        <EventItem
          draggable={!task?.continuation}
          event={task}
          elevation={0}
          boxSx={{px: 0.3}}
          onClick={e => handleTaskClick(e, task)}
          key={`item_id-${itemIndex}_r-${rowIndex}_d-${dayIndex}`}
          onDragStart={e => onCellDragStart(
            e, {...task, itemIndex}, rowLabel, rowIndex, dayIndex
          )}
          sx={{
            // Boîte ancrée sur la ligne de départ et étirée sur la durée.
            position: box ? 'absolute' : 'relative',
            top: box?.top ?? 0,
            left: box?.left ?? 0,
            width: box?.width ?? '100%',
            height: box?.height,
            zIndex: box ? 2 : undefined,
            overflow: 'hidden',
            boxSizing: 'border-box',
            py: 0, mb: 0, color: "#fff",
            backgroundColor: task?.color || theme.palette.primary.light
          }}
        />
      )
    })
  }
  
  /**
   * @name handleTaskClick
   * @description
   * @param event
   * @param task
   * @return void
   */
  const handleTaskClick = (
    event: MouseEvent<HTMLElement>,
    task: SchedulerEvent
  ) => {
    event.preventDefault()
    event.stopPropagation()
    onTaskClick?.(event, task)
  }
  
  return (
    <StyledTableContainer
      component={Paper}
      sx={{
        maxHeight: options?.maxHeight || 540,
        ...PaperProps
      }}
    >
      <Table
        size="small"
        aria-label={t('tableLabel')}
        stickyHeader
        sx={{ width: '100%', minWidth: options?.minWidth || 540 }}
      >
        <TableHead sx={{height: 24}}>
          <StyledTableRow>
            <StyledTableCell align="left" />
            {
              columns?.map((column, index) => (
                <StyledTableCell
                  align="center" colSpan={2}
                  key={`weekday-${column?.day}-${index}`}
                >
                  {column?.weekDay}{' '}
                  <Box
                    component="span"
                    data-current-day={
                      isCurrentDay(column?.date) ? '' : undefined
                    }
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 20,
                      px: 0.75,
                      borderRadius: 999,
                      fontVariantNumeric: 'tabular-nums',
                      ...(isCurrentDay(column?.date) && {
                        bgcolor: 'primary.main',
                        color: 'primary.contrastText',
                        fontWeight: 600
                      })
                    }}
                  >
                    {column?.month}/{column?.day}
                  </Box>
                </StyledTableCell>
              ))
            }
          </StyledTableRow>
        </TableHead>
        <TableBody>
          {
            rows?.map((row, rowIndex) => {
              const lineTasks =
                row.days?.reduce(
                  (prev, curr) => prev + (curr?.data?.length ?? 0),
                  0
                ) ?? 0
              return (
                <StyledTableRow
                  key={`timeline-${rowIndex}`}
                  sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                >
                  <Tooltip
                    placement="right"
                    title={t(
                      lineTasks > 1 ? 'lineSummaryMany' : 'lineSummaryOne',
                      {count: lineTasks}
                    )}
                  >
                    <StyledTableCell
                      scope="row"
                      align="center"
                      component="th"
                      sx={{ px: 1 }}
                      onClick={event => handleCellClick(event, row)}
                    >
                      <Typography variant="body2">{row?.label}</Typography>
                      {row?.data && row.data.length > 0
                        ? renderTask(row.data, row.id, rowIndex, 0)
                        : null}
                    </StyledTableCell>
                  </Tooltip>
                  {row?.days?.map((day, dayIndex) => {
                    const offset = isCurrentDay(day?.date)
                      ? nowSlotOffset(now, row?.label)
                      : null

                    return (
                      <StyledTableCell
                        key={day?.id}
                        scope="row"
                        align="center"
                        component="th"
                        colSpan={2}
                        sx={{ px: .3, py: 0, position: 'relative' }}
                        onDragEnd={onCellDragEnd}
                        onDragOver={onCellDragOver}
                        onDragEnter={e => onCellDragEnter(e, row?.label, rowIndex, dayIndex)}
                        onClick={(event) => handleCellClick(
                          event, {rowIndex, ...row}, {dayIndex, ...day}
                        )}
                      >
                        {day && day.data.length > 0
                          ? renderTask(
                              day.data,
                              row?.label,
                              rowIndex,
                              dayIndex,
                              layouts.get(dayIndex)
                            )
                          : null}
                        {offset !== null ? (
                          <NowIndicator offset={offset} />
                        ) : null}
                      </StyledTableCell>
                    )
                  })}
                </StyledTableRow>
              )
            })
          }
        </TableBody>
      </Table>
    </StyledTableContainer>
  )
}

export default DayModeView