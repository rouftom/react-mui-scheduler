import { useContext } from 'react'
import type { MouseEvent } from 'react'
import { styled } from '@mui/material/styles'
import { Typography } from '@mui/material'
import Timeline, {
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineOppositeContent,
  TimelineDot
} from './Timeline'
import ScheduleIcon from '@mui/icons-material/Schedule'
import { format, parse } from 'date-fns'
import DateFnsLocaleContext from '../locales/dateFnsContext'
import type {
  SchedulerColumn,
  SchedulerOptions,
  SchedulerSearchResult,
  SchedulerEvent
} from './types'

const StyledContainer = styled('div')(() => ({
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

interface TimeLineModeViewProps {
  events?: SchedulerEvent[]
  locale?: string
  options?: SchedulerOptions
  date?: string
  rows?: SchedulerEvent[]
  PaperProps?: Record<string, unknown>
  searchResult?: SchedulerSearchResult | string | null
  onTaskClick?: (event: MouseEvent, task: SchedulerEvent) => void
  onCellClick?: (event: MouseEvent, row: unknown, day?: unknown) => void
  onDateChange?: (day: number, date: Date) => void
  onEventsChange?: (event: SchedulerEvent) => void
  columns?: SchedulerColumn[]
}

function TimeLineModeView ({
  options,
  rows,
  searchResult,
  onTaskClick
}: TimeLineModeViewProps) {
  const dateFnsLocale = useContext(DateFnsLocaleContext)
  
  /**
   * @name handleTaskClick
   * @description
   * @param e
   * @param event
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
  
  let fileredEvents = rows
    ? [...rows].sort((a, b) =>
        -(b?.startHour ?? '').localeCompare(a?.startHour ?? '')
      )
    : undefined
  if (searchResult) {
    fileredEvents = fileredEvents?.filter(
      event =>
        typeof searchResult === 'object' &&
        event?.groupLabel === searchResult?.groupLabel
    )
  }
  
  return (
    <StyledContainer
      sx={{
        overflowY: 'auto',
        height: options?.height || 540,
        maxHeight: options?.maxHeight || 540
      }}
    >
      <Timeline>
        {fileredEvents?.map((task, index) => (
            <TimelineItem
              key={`timeline-${index}`}
              sx={{cursor: 'pointer'}}
              onClick={event => handleTaskClick(event, task)}
            >
              <TimelineOppositeContent
                sx={{ m: 'auto 0' }}
                align="right"
                variant="body2"
                color="text.secondary"
              >
                {task?.date &&
                  format(
                    task.date instanceof Date
                      ? task.date
                      : parse(task.date, 'yyyy-MM-dd', new Date()),
                    'PPP',
                    { locale: dateFnsLocale }
                  )}
                <br />
                <Typography variant="caption">
                  {task?.startHour} - {task?.endHour}
                </Typography>
              </TimelineOppositeContent>
              <TimelineSeparator>
                <TimelineConnector />
                <TimelineDot color="secondary" sx={{backgroundColor: task?.color}}>
                  {task?.icon || <ScheduleIcon />}
                </TimelineDot>
                <TimelineConnector />
              </TimelineSeparator>
              <TimelineContent sx={{ py: '12px', px: 2 }}>
                <Typography variant="body1" component="span">
                  {task?.label}
                </Typography>
                <Typography>{task?.groupLabel}</Typography>
              </TimelineContent>
            </TimelineItem>
        ))}
      </Timeline>
    </StyledContainer>
  )
}


export default TimeLineModeView
