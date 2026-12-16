import type { ComponentProps } from 'react'
import { Box, Typography, styled } from '@mui/material'
import type { TypographyProps } from '@mui/material'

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

type DotColor = 'inherit' | 'primary' | 'secondary' | 'grey'

const Dot = styled(Box, {
  shouldForwardProp: prop => prop !== 'dotColor'
})<{ dotColor?: DotColor }>(({ theme, dotColor }) => ({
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

type BoxLikeProps = ComponentProps<typeof Box>

export function Timeline({ children, sx, ...props }: BoxLikeProps) {
  return (
    <Root {...props} sx={sx}>
      {children}
    </Root>
  )
}

export function TimelineItem({ children, sx, ...props }: BoxLikeProps) {
  return (
    <Item {...props} sx={sx}>
      {children}
    </Item>
  )
}

export function TimelineSeparator({ children, sx, ...props }: BoxLikeProps) {
  return (
    <Separator {...props} sx={sx}>
      {children}
    </Separator>
  )
}

export function TimelineConnector({ sx, ...props }: BoxLikeProps) {
  return <Connector {...props} sx={sx} />
}

export function TimelineDot({
  children,
  color,
  sx,
  ...props
}: BoxLikeProps & { color?: DotColor }) {
  return (
    <Dot dotColor={color} {...props} sx={sx}>
      {children}
    </Dot>
  )
}

export function TimelineContent({ children, sx, ...props }: TypographyProps) {
  return (
    <Content {...props} sx={sx}>
      {children}
    </Content>
  )
}

export function TimelineOppositeContent({
  children,
  sx,
  ...props
}: TypographyProps) {
  return (
    <OppositeContent {...props} sx={sx}>
      {children}
    </OppositeContent>
  )
}

export default Timeline
