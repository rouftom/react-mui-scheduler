import React from 'react'
import PropTypes from 'prop-types'
import { Box, Typography, styled } from '@mui/material'

/**
 * Timeline minimaliste, remplaçant `@mui/lab` (encore en beta en v9).
 * Même sémantique que les composants du lab : Timeline > TimelineItem >
 * TimelineOppositeContent | TimelineSeparator > TimelineConnector,
 * TimelineDot, TimelineConnector | TimelineContent.
 */

const Root = styled(Box)(() => ({
  display: 'flex',
  flexDirection: 'column',
  padding: 0,
  margin: 0
}))

const Item = styled(Box)(() => ({
  display: 'flex',
  alignItems: 'stretch',
  minHeight: 48
}))

const Separator = styled(Box)(() => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  flexShrink: 0
}))

const Connector = styled(Box)(({ theme }) => ({
  width: 2,
  flexGrow: 1,
  backgroundColor: theme.palette.grey[400]
}))

const Dot = styled(Box, {
  shouldForwardProp: prop => prop !== 'dotColor'
})(({ theme, dotColor }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  margin: theme.spacing(0.5, 0),
  padding: theme.spacing(0.75),
  borderRadius: '50%',
  color: theme.palette.getContrastText(theme.palette.grey[200]),
  backgroundColor:
    dotColor === 'secondary'
      ? theme.palette.secondary.main
      : dotColor === 'primary'
        ? theme.palette.primary.main
        : theme.palette.grey[200],
  '& > svg': {
    fontSize: 18
  }
}))

const Content = styled(Typography)(({ theme }) => ({
  flex: 1,
  padding: theme.spacing(1.5, 2)
}))

const OppositeContent = styled(Typography)(({ theme }) => ({
  flex: 1,
  padding: theme.spacing(1.5, 2),
  margin: 'auto 0'
}))

export function Timeline({ children, sx, ...props }) {
  return (
    <Root {...props} sx={sx}>
      {children}
    </Root>
  )
}

export function TimelineItem({ children, sx, ...props }) {
  return (
    <Item {...props} sx={sx}>
      {children}
    </Item>
  )
}

export function TimelineSeparator({ children, sx, ...props }) {
  return (
    <Separator {...props} sx={sx}>
      {children}
    </Separator>
  )
}

export function TimelineConnector({ sx, ...props }) {
  return <Connector {...props} sx={sx} />
}

export function TimelineDot({ children, color, sx, ...props }) {
  return (
    <Dot dotColor={color} {...props} sx={sx}>
      {children}
    </Dot>
  )
}

export function TimelineContent({ children, sx, ...props }) {
  return (
    <Content component="div" {...props} sx={sx}>
      {children}
    </Content>
  )
}

export function TimelineOppositeContent({ children, sx, ...props }) {
  return (
    <OppositeContent component="div" {...props} sx={sx}>
      {children}
    </OppositeContent>
  )
}

const contentPropType = PropTypes.oneOfType([
  PropTypes.node,
  PropTypes.arrayOf(PropTypes.node)
])

Timeline.propTypes = { children: contentPropType, sx: PropTypes.object }
TimelineItem.propTypes = { children: contentPropType, sx: PropTypes.object }
TimelineSeparator.propTypes = {
  children: contentPropType,
  sx: PropTypes.object
}
TimelineConnector.propTypes = { sx: PropTypes.object }
TimelineDot.propTypes = {
  children: contentPropType,
  color: PropTypes.oneOf(['inherit', 'primary', 'secondary', 'grey']),
  sx: PropTypes.object
}
TimelineContent.propTypes = { children: contentPropType, sx: PropTypes.object }
TimelineOppositeContent.propTypes = {
  children: contentPropType,
  sx: PropTypes.object
}

export default Timeline
