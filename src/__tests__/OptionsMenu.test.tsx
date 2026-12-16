import { afterEach, describe, expect, test } from 'bun:test'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTheme, ThemeProvider } from '@mui/material/styles'

import Scheduler from '../index'
import type { SchedulerEvent } from '../types'

afterEach(cleanup)

const theme = createTheme()

const events: SchedulerEvent[] = [
  {
    id: 'a',
    label: 'Consultation',
    date: '2026-12-15',
    startHour: '09:00 AM',
    endHour: '10:00 AM'
  }
]

const renderScheduler = (props: Record<string, unknown> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <Scheduler events={events} locale="en" {...props} />
    </ThemeProvider>
  )

describe('menu d options (MUI)', () => {
  test('ouvre le menu et expose les actions d export', async () => {
    renderScheduler()

    const trigger = screen.getByRole('button', { name: 'Options' })
    fireEvent.click(trigger)

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(
      await screen.findByRole('menuitem', { name: 'Export CSV' })
    ).toBeDefined()
    expect(screen.getByRole('menuitem', { name: 'Export PDF' })).toBeDefined()
    expect(screen.getByRole('menuitem', { name: 'Print' })).toBeDefined()
  })

  test('peut être masqué et suit la locale', () => {
    const { unmount } = renderScheduler({
      toolbarProps: { showOptions: false }
    })
    expect(screen.queryByRole('button', { name: 'Options' })).toBeNull()
    unmount()

    renderScheduler({ locale: 'de' })
    expect(screen.getByRole('button', { name: 'Optionen' })).toBeDefined()
  })
})
