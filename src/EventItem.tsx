import type { DragEventHandler, MouseEventHandler } from 'react'
import type { SxProps, Theme } from '@mui/material'
import { Avatar, AvatarGroup, Box, Paper, Tooltip, Typography } from '@mui/material'

import type { EventAttendee, SchedulerEvent } from './types'

const AVATAR_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#ea580c',
  '#0891b2',
  '#16a34a'
]

const initials = (name?: string): string =>
  String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => Array.from(word)[0])
    .join('')
    .toUpperCase()

const colorFor = (attendee: EventAttendee, index: number): string =>
  attendee?.color || AVATAR_COLORS[index % AVATAR_COLORS.length]

interface EventItemProps {
  event: SchedulerEvent
  rowId?: string | number
  sx?: SxProps<Theme>
  boxSx?: SxProps<Theme>
  elevation?: number
  isMonthMode?: boolean
  draggable?: boolean
  onClick?: MouseEventHandler<HTMLElement>
  onDragStart?: DragEventHandler<HTMLElement>
}

function EventItem({
  event,
  rowId,
  sx,
  boxSx,
  elevation,
  draggable = true,
  onClick,
  onDragStart
}: EventItemProps) {
  const attendees: EventAttendee[] = Array.isArray(event?.attendees)
    ? event.attendees
    : []

  return (
    <Paper
      sx={sx}
      draggable={draggable}
      onClick={onClick}
      onDragStart={onDragStart}
      elevation={elevation || 0}
      className="resizable-item"
      key={`item-d-${event?.id}-${rowId}`}
    >
      <Box sx={{display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0, ...boxSx}}>
        {/*isMonthMode &&
        <Typography variant="caption" sx={{fontSize: 8}}>
          {event?.startHour} - {event?.endHour}
        </Typography>*/}
        <Typography variant="body2" sx={{fontSize: 11, minWidth: 0, flex: 1}} noWrap>
          {/* Jour de continuation : la tâche a commencé avant cette date. */}
          {event?.continuation ? `↳ ${event?.label}` : event?.label}
        </Typography>
        {attendees.length > 0 && (
          <AvatarGroup
            max={2}
            sx={{
              flexShrink: 0,
              '& .MuiAvatar-root': {
                width: 16,
                height: 16,
                fontSize: 8,
                borderColor: 'transparent'
              }
            }}
          >
            {attendees.map((attendee, index) => (
              <Tooltip key={`${attendee?.name}-${index}`} title={attendee?.name || ''}>
                <Avatar
                  alt={attendee?.name || ''}
                  src={attendee?.avatar}
                  sx={{bgcolor: colorFor(attendee, index)}}
                >
                  {initials(attendee?.name)}
                </Avatar>
              </Tooltip>
            ))}
          </AvatarGroup>
        )}
      </Box>
    </Paper>
  )
}


export default EventItem
