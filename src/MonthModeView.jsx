import React, {useState, useContext, useRef, useEffect, useCallback} from 'react'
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
  tableCellClasses,
} from "@mui/material"
import { format } from 'date-fns'
import PropTypes from 'prop-types'
import { isSameMonth } from 'date-fns'
import EventItem from "./EventItem.jsx"
import { useTranslation } from "react-i18next"
import { useTheme, styled, alpha } from '@mui/material/styles'
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded'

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
    width: 64,
    minWidth: 64,
    maxWidth: 64,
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

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  ['&:last-child td, &:last-child th']: {
    border: 0
  }
}))

function MonthModeView (props) {
  const {
    rows,
    locale,
    options, 
    columns,
    PaperProps,
    legacyStyle,
    searchResult, 
    onTaskClick, 
    onCellClick, 
    onEventsChange
  } = props

  const theme = useTheme()

  const { t } = useTranslation(['common'])

  const [state, setState] = useState({})

  const tableContainerRef = useRef()

  const today = new Date()

  let currentDaySx = {
    width: 24,
    height: 22,
    margin: 'auto',
    display: 'block',
    paddingTop: '2px',
    borderRadius: '50%',
    //padding: '1px 7px',
    //width: 'fit-content'
  }

  const onCellDragOver = (e) => {
    e.preventDefault()
  }

  const onCellDragStart = (e, item, rowIndex) => {
    setState({
      ...state,
      itemTransfert: { item, rowIndex }
    })
  }

  const onCellDragEnter = (e, elementId, rowIndex) => {
    e.preventDefault()
    setState({
      ...state,
      transfertTarget: { elementId, rowIndex }
    })
  }

  const onCellDragEnd = (e) => {
    e.preventDefault()
    if (!state.itemTransfert && !state.transfertTarget) return
    let transfert = state.itemTransfert
    let transfertTarget = state.transfertTarget
    let rowsCopy = Array.from(rows)
    let rowInd = rowsCopy.findIndex(d => d.id === transfertTarget.rowIndex)
    
    if (rowInd !== -1) {
      let dayInd = rowsCopy[rowInd]
        ?.days
        ?.findIndex(d => d.id === transfertTarget.elementId)
      if (dayInd !== -1) {
        let day = rowsCopy[rowInd]?.days[dayInd]
        let splittedDate = transfert?.item?.date?.split('-')
        if (!transfert?.item?.day) {
          // Get day of the date (DD)
          transfert.item.day = parseInt(splittedDate[2])
        }
        if (transfert.item.day !== day?.day) {
          let itemCheck = day.data.findIndex(item => (
            item.day === transfert.item.day && item.label === transfert.item.label
          ))
          if (itemCheck === -1) {
            let prevDayEvents = rowsCopy[transfert.rowIndex]
              .days
              .find(d => d.day === transfert.item.day)
            let itemIndexToRemove = prevDayEvents
              ?.data
              ?.findIndex(i => i.id === transfert.item.id)
            if (itemIndexToRemove === undefined || itemIndexToRemove === -1) {
              return
            }
            prevDayEvents?.data?.splice(itemIndexToRemove, 1)
            transfert.item.day = day?.day
            transfert.item.date = format(day?.date, 'yyyy-MM-dd')
            day.data.push(transfert.item)
            setState({
              ...state,
              rows: rowsCopy,
              itemTransfert: null,
              transfertTarget: null
            })
            onEventsChange && onEventsChange(transfert.item)
          }
        }
      }
    }
  }

  const handleCellClick = (event, row, day) => {
    event.preventDefault()
    event.stopPropagation()
    if (day?.data?.length === 0 && onCellClick) {
      onCellClick(event, row, day)
    }
  }
  
  /**
   * @name renderTask
   * @description
   * @param tasks
   * @param rowId
   * @return {unknown[] | undefined}
   */
  const renderTask = (tasks = [], rowId) => {
    return tasks?.map((task, index) => {
      let condition = (
        searchResult ?
          (
            task?.groupLabel === searchResult?.groupLabel
            || task?.user === searchResult?.user
          ) : !searchResult
      )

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
            //console.log(event)

            switch (event.detail) {
              case 1: {
                //handleTaskClick(event, task)
                break
              }
              default: {
                break
              }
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
  const handleTaskClick = (event, task) => {
    event.preventDefault()
    event.stopPropagation()
    onTaskClick && onTaskClick(event, task)
  }

  useEffect(() => {
    const resizableItems =
      tableContainerRef
        ?.current
        ?.getElementsByClassName('resizable-item')

    if (!state.handlerRegistrated && resizableItems.length !== 0) {
      if(window.ResizeObserver) {

        setTimeout(() => {

          const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {

              if(entry.contentBoxSize) {
                // The standard makes contentBoxSize an array...
                if (entry.contentBoxSize[0]) {

                  const parent = entry.target.closest('.MuiTableCell-root')

                  const parentBoundingRect = parent.getBoundingClientRect()
                  const entryBoundingRect = entry.target.getBoundingClientRect()

                  const parentOffsetWidth = parentBoundingRect.height - 8
                  const entryOffsetWidth = (
                    entryBoundingRect.width
                    + (entryBoundingRect.x - parentBoundingRect.x)
                    - 8
                  )

                  const parentOffsetHeight = parentBoundingRect.height - 8
                  const entryOffsetHeight = (
                    entryBoundingRect.height
                    + (entryBoundingRect.y - parentBoundingRect.y)
                    - 8
                  )

                  const dividedWidth = Math.floor(entryOffsetWidth/parentOffsetWidth)
                  const dividedHeight = Math.floor(entryOffsetHeight/parentOffsetHeight)

                  const width = ((parentBoundingRect.width * (dividedWidth + 1)) - 8) + 'px'
                  const height = ((parentBoundingRect.height * (dividedHeight + 1)) - parentBoundingRect.y) + 'px'

                  if (dividedWidth > 0) { // && entry.target.style.width !== entryBoundingRect.width + 'px'
                    entry.target.style.width = width
                  }

                  console.log(dividedHeight, (parentBoundingRect.height * (dividedHeight+1))+'px', entry.target.style.height, height)
                  if (dividedHeight > 0 && (parentBoundingRect.height * (dividedHeight+1))+'px' > height) {
                    entry.target.style.height = height

                    setTimeout(() => {
                      //console.log('observing again!')
                      //resizeObserver.observe(entry.target)
                    }, 500)
                  }

                } else {

                  // ...but old versions of Firefox treat it as a single item
                  console.log('contentBoxSize')
                  console.log(entry.contentBoxSize)

                }

              } else {

                console.log('contentRect')
                console.log(entry.contentRect)

              }

            }
          })

          for (let item of resizableItems) {
            resizeObserver.observe(item)

            function hndRsz (event) {
              const parent = event.target.closest('.MuiTableCell-root')

              const parentBoundingRect = parent.getBoundingClientRect()
              const entryBoundingRect = event.target.getBoundingClientRect()

              const parentOffsetWidth = parentBoundingRect.height - 8
              const entryOffsetWidth = (
                entryBoundingRect.width
                + (entryBoundingRect.x - parentBoundingRect.x)
                - 8
              )

              const parentOffsetHeight = parentBoundingRect.height - 8
              const entryOffsetHeight = (
                entryBoundingRect.height
                + (entryBoundingRect.y - parentBoundingRect.y)
                - 8
              )

              const dividedWidth = Math.floor(entryOffsetWidth/parentOffsetWidth)
              const dividedHeight = Math.floor(entryOffsetHeight/parentOffsetHeight)

              const width = ((parentBoundingRect.width * (dividedWidth + 1)) - 8) + 'px'
              const height = ((parentBoundingRect.height * (dividedHeight + 1)) - 8) + 'px'

              if (dividedWidth > 0 && (parentBoundingRect.width * (dividedWidth+1))+'px' > width) {
                //event.target.style.width = width
              }

              if (dividedHeight > 0 && (parentBoundingRect.height * (dividedHeight+1))+'px' > height) {
                //event.target.style.height = height
              }
            }

            //item.addEventListener('click', hndRsz, false)
          }
        }, 0)

      } else {
        console.log('Resize observer not supported!');
      }

      setState({ ...state, handlerRegistrated: true })
    }
  }, [
    tableContainerRef.current,
    state.handlerRegistrated,
    tableContainerRef
      ?.current
      ?.getElementsByClassName('resizable-item')
  ])
  
  return (
    <TableContainer
      component={Paper}
      ref={tableContainerRef}
      sx={{ boxShadow: 'none', ...PaperProps }}
    >
      <Table
        size="small"
        aria-label="simple table"
        stickyHeader sx={{ minWidth: options?.minWidth || 650 }}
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
                        index === 0 && columns[indexD]?.headerName?.toUpperCase()}
                        <Typography
                          variant="body2"
                          sx={{
                            ...currentDaySx,
                            background: (
                              currentDay &&
                              alpha(theme.palette.primary.main, 1)
                            ),
                            color: (currentDay && '#fff')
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

MonthModeView.propTypes = {
  columns: PropTypes.array,
  rows: PropTypes.array,
  date: PropTypes.string,
  options: PropTypes.object,
  PaperProps: PropTypes.object,
  onDateChange: PropTypes.func,
  onTaskClick: PropTypes.func,
  onCellClick: PropTypes.func,
  locale: PropTypes.string,
  legacyStyle: PropTypes.bool,
  searchResult: PropTypes.object,
  onEventsChange: PropTypes.func
}

MonthModeView.defaultProps = {
  columns: [],
  rows: [],
  PaperProps: {},
}

export default MonthModeView