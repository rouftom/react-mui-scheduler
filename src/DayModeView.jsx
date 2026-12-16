import React, {useContext, useState} from 'react'
import PropTypes from 'prop-types'
import { styled } from '@mui/material/styles'
import { useTheme } from '@mui/material/styles'
import {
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
} from "@mui/material"
import {
  add,
  format,
  parse,
  differenceInMinutes,
  differenceInCalendarDays
} from 'date-fns'
import EventItem from "./EventItem.jsx"
import DateFnsLocaleContext from "../locales/dateFnsContext"
import { useTranslator } from "../locales/i18n.js"
import {
  formatHourInput, parseDateTimeInput, parseHourInput, shiftDateInput, toDateInput
} from './hours.js'

const StyledTableCell = styled(TableCell)(({ theme }) => ({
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
    height: 16,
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

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  ['&:last-child td, &:last-child th']: {
    border: 0
  }
}))

const StyledTableContainer = styled(TableContainer)(({ theme }) => ({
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
}))

function DayModeView (props) {
  const {
    options,
    columns,
    rows,
    PaperProps = {},
    searchResult,
    onTaskClick,
    onCellClick,
    onEventsChange
  } = props
  const theme = useTheme()
  const t = useTranslator()
  const [state, setState] = useState({columns, rows})
  
  /**
   * @name onCellDragOver
   * @param e
   * @return void
   */
  const onCellDragOver = (e) => {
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
  const onCellDragStart = (e, item, rowLabel, rowIndex, dayIndex) => {
    setState({
      ...state,
      itemTransfert: {item, rowLabel, rowIndex, dayIndex}}
    )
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
  const onCellDragEnter = (e, rowLabel, rowIndex, dayIndex) => {
    e.preventDefault()
    setState({...state, transfertTarget: {rowLabel, rowIndex, dayIndex}})
  }
  
  /**
   * @name onCellDragEnd
   * @description
   * @param e
   * @return void
   */
  const onCellDragEnd = (e) => {
    e.preventDefault()
    if (!state.itemTransfert || !state.transfertTarget) {
      return
    }
    let transfert = state.itemTransfert
    let transfertTarget = state.transfertTarget
    let rowsData = Array.from(rows)
    let day = rowsData[transfertTarget.rowIndex]?.days[transfertTarget.dayIndex]
    
    if (day) {
      let foundEventIndex = day.data.findIndex(e =>
        e.id === transfert.item.id &&
        e.startHour === transfert.item.startHour &&
        e.endHour === transfert.item.endHour
      )
      // Task already exists in the data array of the chosen cell
      if (foundEventIndex !== -1) {
        return
      }

      // Event cell item to transfert
      let prevEventCell = rowsData[transfert.rowIndex].days[transfert.dayIndex]
      // Libellé de la ligne d'arrivée (`12:00 AM`, `01:00 PM`, etc.)
      let label = transfertTarget.rowLabel
      const dayKey = format(day.date, 'yyyy-MM-dd')
      const dropDate = parseDateTimeInput(dayKey, parseHourInput(label))
      const eventStart = parseDateTimeInput(dayKey, parseHourInput(transfert.item.startHour))
      const eventEnd = parseDateTimeInput(dayKey, parseHourInput(transfert.item.endHour))
      // Durée conservée : la tâche glissée garde sa longueur d'origine.
      const minutesDiff = differenceInMinutes(eventEnd, eventStart)
      // Une fin annoncée avant le début se termine le lendemain.
      const duration = (
        Number.isFinite(minutesDiff)
          ? (minutesDiff < 0 ? minutesDiff + 24 * 60 : minutesDiff)
          : 60
      )
      const newEndHour = add(dropDate, {minutes: duration})

      // Tâche multi-jours : la fin se décale des mêmes jours que le début,
      // sinon la tâche se replierait sur son nouveau jour de départ.
      const startKey = toDateInput(transfert.item.date)
      const dayDelta = differenceInCalendarDays(
        day.date,
        parse(startKey, 'yyyy-MM-dd', new Date())
      )
      if (dayDelta && transfert.item.endDate) {
        transfert.item.endDate = shiftDateInput(transfert.item.endDate, dayDelta)
      }

      prevEventCell?.data?.splice(transfert?.item?.itemIndex, 1)
      transfert.item.startHour = label
      transfert.item.endHour = formatHourInput(newEndHour)
      transfert.item.date = format(day.date, 'yyyy-MM-dd')
      day.data.push(transfert.item)
      setState({...state, rows: rowsData})
      onEventsChange && onEventsChange(transfert.item)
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
  const handleCellClick = (event, row, day) => {
    event.preventDefault()
    event.stopPropagation()
    //setState({...state, activeItem: day})
    onCellClick && onCellClick(event, row, day)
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
  const renderTask = (tasks, rowLabel, rowIndex, dayIndex) => {
    return tasks?.map((task, itemIndex) => {
      let condition =  (
        searchResult ?
        (
          task?.groupLabel === searchResult?.groupLabel ||
          task?.user === searchResult?.user
        ) : !searchResult
      )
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
            py: 0, mb: .5, color: "#fff",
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
  const handleTaskClick = (event, task) => {
    event.preventDefault()
    event.stopPropagation()
    onTaskClick && onTaskClick(event, task)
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
        sx={{ width: '100%', minWidth: options.minWidth || 540 }}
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
                  {column?.weekDay} {column?.month}/{column?.day}
                </StyledTableCell>
              ))
            }
          </StyledTableRow>
        </TableHead>
        <TableBody>
          {
            rows?.map((row, rowIndex) => {
              let lineTasks = row.days?.reduce((prev, curr) => prev + curr?.data?.length, 0)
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
                      scope="row" align="center"
                      component="th" sx={{px: 1}}
                      onClick={(event) => handleCellClick(event, row)}
                    >
                      <Typography variant="body2">{row?.label}</Typography>
                      {row?.data?.length > 0 && renderTask(row?.data, row.id)}
                    </StyledTableCell>
                  </Tooltip>
                  {row?.days?.map((day, dayIndex) => {
                    return (
                      <StyledTableCell
                        key={day?.id}
                        scope="row"
                        align="center"
                        component="th"
                        colSpan={2}
                        sx={{ px: .3, py: .5 }}
                        onDragEnd={onCellDragEnd}
                        onDragOver={onCellDragOver}
                        onDragEnter={e => onCellDragEnter(e, row?.label, rowIndex, dayIndex)}
                        onClick={(event) => handleCellClick(
                          event, {rowIndex, ...row}, {dayIndex, ...day}
                        )}
                      >
                        {day?.data?.length > 0 && renderTask(day?.data, row?.label, rowIndex, dayIndex)}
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

DayModeView.propTypes = {
  events: PropTypes.array,
  columns: PropTypes.array,
  rows: PropTypes.array,
  date: PropTypes.string,
  options: PropTypes.object,
  PaperProps: PropTypes.object,
  searchResult: PropTypes.object,
  onDateChange: PropTypes.func.isRequired,
  onTaskClick: PropTypes.func.isRequired,
  onCellClick: PropTypes.func.isRequired,
  onEventsChange: PropTypes.func.isRequired
}

export default DayModeView