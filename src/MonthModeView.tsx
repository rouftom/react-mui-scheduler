import { useEffect, useRef, useState } from 'react'
import type { DragEvent, MouseEvent } from 'react'
import {
  Box,
  Paper,
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  TableContainer,
  tableCellClasses
} from '@mui/material'
import { format, isSameMonth } from 'date-fns'
import EventItem from './EventItem'
import { useTheme, styled, alpha } from '@mui/material/styles'
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded'
import { useTranslator } from '../locales/i18n'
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

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    borderTop: `1px ${theme.palette.divider} solid !important`,
    borderBottom: `1px ${theme.palette.divider} solid !important`,
    borderLeft: `1px ${theme.palette.divider} solid !important`,
    ['&:nth-of-type(1)']: {
      borderLeft: `0px !important`
    }
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 12,
    height: 96,
    minWidth: 64,
    cursor: 'pointer',
    verticalAlign: "top",
    borderLeft: `1px ${theme.palette.divider} solid`,
    ['&:nth-of-type(7n+1)']: {
      borderLeft: 0
    },
    ['&:nth-of-type(even)']: {
      //backgroundColor: theme.palette.action.hover
    },
  },
  [`&.${tableCellClasses.body}:hover`]: {
    //backgroundColor: "#eee"
  }
}))

const StyledTableRow = styled(TableRow)(() => ({
  ['&:last-child td, &:last-child th']: {
    border: 0
  }
}))

interface MonthModeViewProps {
  columns?: SchedulerColumn[]
  rows?: SchedulerRow[]
  date?: string
  options?: SchedulerOptions
  PaperProps?: Record<string, unknown>
  onDateChange?: (daysInMonth: number, date: Date) => void
  onTaskClick?: SchedulerTaskClick
  onCellClick?: SchedulerCellClick
  locale?: string
  legacyStyle?: boolean
  searchResult?: SchedulerSearchResult | string | null
  onEventsChange?: SchedulerEventsChange
}

interface MonthTransfert {
  item: SchedulerEvent
  rowIndex: SchedulerRow['id']
}

interface MonthTransfertTarget {
  elementId: SchedulerRow['id']
  rowIndex: SchedulerRow['id']
}

interface MonthState {
  rows?: SchedulerRow[]
  itemTransfert?: MonthTransfert | null
  transfertTarget?: MonthTransfertTarget | null
}

function MonthModeView ({
  rows,
  options,
  columns,
  PaperProps,
  legacyStyle,
  searchResult,
  onTaskClick,
  onCellClick,
  onEventsChange
}: MonthModeViewProps) {
  const theme = useTheme()

  const t = useTranslator()

  const [state, setState] = useState<MonthState>({})

  const tableContainerRef = useRef<HTMLDivElement>(null)

  const today = new Date()

  const currentDaySx = {
    width: 24,
    height: 22,
    margin: 'auto',
    display: 'block',
    paddingTop: '2px',
    borderRadius: '50%',
    //padding: '1px 7px',
    //width: 'fit-content'
  }

  const onCellDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
  }

  const onCellDragStart = (
    _e: DragEvent<HTMLElement>,
    item: SchedulerEvent,
    rowIndex: SchedulerRow['id']
  ) => {
    setState({
      ...state,
      itemTransfert: { item, rowIndex }
    })
  }

  const onCellDragEnter = (
    e: DragEvent<HTMLElement>,
    elementId: SchedulerRow['id'],
    rowIndex: SchedulerRow['id']
  ) => {
    e.preventDefault()
    setState({
      ...state,
      transfertTarget: { elementId, rowIndex }
    })
  }

  const onCellDragEnd = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    const transfert = state.itemTransfert
    const transfertTarget = state.transfertTarget
    if (!transfert || !transfertTarget) return
    const rowsCopy = Array.from(rows ?? [])
    const rowInd = rowsCopy.findIndex(
      d => d.id === transfertTarget.rowIndex
    )

    if (rowInd !== -1) {
      const dayInd = rowsCopy[rowInd]?.days?.findIndex(
        d => d.id === transfertTarget.elementId
      )
      if (dayInd !== undefined && dayInd !== -1) {
        const day = rowsCopy[rowInd]?.days?.[dayInd]
        const splittedDate =
          typeof transfert.item.date === 'string'
            ? transfert.item.date.split('-')
            : undefined
        if (!transfert.item.day && splittedDate?.[2]) {
          // Get day of the date (DD)
          transfert.item.day = parseInt(splittedDate[2])
        }
        if (day && transfert.item.day !== day.day) {
          const itemCheck = day.data.findIndex(
            item =>
              item.day === transfert.item.day &&
              item.label === transfert.item.label
          )
          if (itemCheck === -1) {
            const prevDayEvents = rowsCopy[transfert.rowIndex as number].days?.find(
              d => d.day === transfert.item.day
            )
            const itemIndexToRemove = prevDayEvents?.data?.findIndex(
              i => i.id === transfert.item.id
            )
            if (itemIndexToRemove === undefined || itemIndexToRemove === -1) {
              return
            }
            prevDayEvents?.data?.splice(itemIndexToRemove, 1)
            transfert.item.day = day.day
            transfert.item.date = format(day.date, 'yyyy-MM-dd')
            day.data.push(transfert.item)
            setState({
              ...state,
              rows: rowsCopy,
              itemTransfert: null,
              transfertTarget: null
            })
            onEventsChange?.(transfert.item)
          }
        }
      }
    }
  }

  const handleCellClick = (
    event: MouseEvent<HTMLTableCellElement>,
    row: SchedulerRow,
    day: SchedulerDay
  ) => {
    event.preventDefault()
    event.stopPropagation()
    // Une cellule reste cliquable quand elle contient des événements : c'est
    // le clic sur l'événement lui-même qui remonte à `onTaskClick` et coupe
    // la propagation, pas la présence d'événements dans la cellule.
    onCellClick?.(event, row, day)
  }
  
  /**
   * @name renderTask
   * @description
   * @param tasks
   * @param rowId
   * @return {unknown[] | undefined}
   */
  const renderTask = (
    tasks: SchedulerEvent[] = [],
    rowId: SchedulerRow['id']
  ) => {
    return tasks?.map(task => {
      const condition =
        !searchResult ||
        (typeof searchResult === 'object' &&
          (task?.groupLabel === searchResult?.groupLabel ||
            task?.user === searchResult?.user))

      return (
        condition &&
        <EventItem
          isMonthMode
          event={task}
          rowId={rowId}
          elevation={0}
          boxSx={{ px: 0.5 }}
          key={`item-d-${task?.id}-${rowId}`}
          onClick={event => {
            // Le clic sur la tâche ne doit pas déclencher `onCellClick` via la
            // cellule parente, y compris au double clic.
            event.stopPropagation()

            if (event.detail === 1) {
              handleTaskClick(event, task)
            }
          }}
          onDragStart={e => onCellDragStart(e, task, rowId)}
          sx={{
            py: 0,
            m: '4px',
            left: 0,
            zIndex: 100,
            color: "#fff",
            resize: 'both',
            overflow: 'auto',
            position: 'absolute',
            display: 'inline-flex',
            width: "calc(100% - 8px)",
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

  /**
   * Largeur des événements étirés sur plusieurs colonnes.
   *
   * Un événement peut être redimensionné à la souris et couvrir jusqu'à sept
   * jours. On mesure la distance parcourue depuis le bord de la cellule, on la
   * convertit en nombre de colonnes, puis on écrit une largeur en pourcentage
   * (`calc(n * 100% - 8px)`). La largeur suit donc la cellule quand un panneau
   * se replie, au lieu de rester figée en pixels.
   */
  useEffect(() => {
    const container = tableContainerRef.current
    const resizableItems = container?.getElementsByClassName('resizable-item')

    if (!resizableItems || resizableItems.length === 0) return

    if (!window.ResizeObserver) {
      console.warn('ResizeObserver is not supported by this browser.')
      return
    }

    const applySpan = (item: Element) => {
      const htmlItem = item as HTMLElement
      const cell = htmlItem.closest('.MuiTableCell-root')
      if (!cell) return

      const cellRect = cell.getBoundingClientRect()
      if (cellRect.width <= 0) return

      const itemRect = htmlItem.getBoundingClientRect()
      const span = Math.min(
        7,
        Math.max(1, Math.round((itemRect.right - cellRect.left) / cellRect.width))
      )

      htmlItem.style.width = `calc(${span} * 100% - 8px)`
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        applySpan(entry.target)
      }
    })

    for (const item of resizableItems) {
      resizeObserver.observe(item)
      const cell = item.closest('.MuiTableCell-root')
      if (cell) resizeObserver.observe(cell)
    }

    return () => resizeObserver.disconnect()
  }, [rows])

  return (
    <TableContainer
      component={Paper}
      ref={tableContainerRef}
      sx={{ boxShadow: 'none', ...PaperProps }}
    >
      <Table
        size="small"
        aria-label={t('tableLabel')}
        stickyHeader
        sx={{
          width: '100%',
          minWidth: options?.minWidth || 650,
          // Sept colonnes de largeur identique, quelle que soit la place.
          tableLayout: 'fixed'
        }}
      >
        {legacyStyle &&
        <TableHead sx={{ height: 24 }}>
          <StyledTableRow>
            {columns?.map((column, index) => (
                <StyledTableCell 
                  align="center" 
                  key={column?.headerName+ '-' +index}
                >
                  {column?.headerName}
                </StyledTableCell>
              ))}
          </StyledTableRow>
        </TableHead>}
        <TableBody>
          {rows?.map((row, index) => (
              <StyledTableRow
                key={`row-${row.id}-${index}`}
                sx={{ 
                  '&:last-child th': { 
                    border: 0,
                    borderLeft: `1px ${theme.palette.divider} solid`,
                    '&:firs-child': { borderLeft: 0 }
                  }
                }}
              >
                {row?.days?.map((day, indexD) => {
                  const currentDay = (
                    day.day === today.getUTCDate() && isSameMonth(day.date, today)
                  )

                  return (
                    <StyledTableCell
                      scope="row"
                      align="center"
                      component="th"
                      key={`day-${day.id}`}
                      onDragEnd={onCellDragEnd}
                      onDragOver={onCellDragOver}
                      sx={{ px: 0.5, position: 'relative' }}
                      onDragEnter={e => onCellDragEnter(e, day.id, row.id)}
                      onClick={(event) => handleCellClick(event, row, day)}
                    >
                      <Box sx={{ height: '100%', overflowY: 'visible' }}>
                        {!legacyStyle &&
                        index === 0 && columns?.[indexD]?.headerName?.toUpperCase()}
                        <Typography
                          variant="body2"
                          sx={{
                            ...currentDaySx,
                            background: currentDay
                              ? alpha(theme.palette.primary.main, 1)
                              : undefined,
                            color: currentDay ? '#fff' : undefined
                          }}
                        >
                          {day.day}
                        </Typography>

                        {(day?.data?.length > 0 && renderTask(day?.data, row.id))}

                        {legacyStyle && day?.data?.length === 0 &&
                        <EventNoteRoundedIcon
                          fontSize="small"
                          htmlColor={theme.palette.divider}
                        />}
                      </Box>
                    </StyledTableCell>
                  )
                })}
              </StyledTableRow>
            ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}


export default MonthModeView
