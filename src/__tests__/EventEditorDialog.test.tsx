import { afterEach, describe, expect, test } from 'bun:test'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTheme, ThemeProvider } from '@mui/material/styles'

import EventEditorDialog, {
  formatHourInput,
  parseDateTimeInput,
  parseHourInput,
  toDateInput
} from '../EventEditorDialog'
import type {
  EventEditorDialogProps,
  EventEditorDraft
} from '../types'

afterEach(cleanup)

const theme = createTheme()

const renderDialog = (props: Partial<EventEditorDialogProps> = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <EventEditorDialog
        open
        locale="en"
        onSubmit={() => {}}
        onClose={() => {}}
        {...props}
      />
    </ThemeProvider>
  )

describe('EventEditorDialog - helpers', () => {
  test('toDateInput accepte une Date et une chaîne', () => {
    expect(toDateInput(new Date(2026, 11, 16))).toBe('2026-12-16')
    expect(toDateInput('2026-12-16T09:00:00')).toBe('2026-12-16')
    expect(toDateInput(undefined, new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  test('parseHourInput normalise les formats saisis', () => {
    expect(parseHourInput('4:00 AM')).toBe('04:00')
    expect(parseHourInput('5:30 pm')).toBe('17:30')
    expect(parseHourInput('09:15')).toBe('09:15')
    expect(parseHourInput('')).toBe('09:00')
  })

  test('formatHourInput repasse au format d’affichage de la lib', () => {
    expect(formatHourInput('09:05')).toBe('09:05 AM')
    expect(formatHourInput('17:30')).toBe('05:30 PM')
    expect(formatHourInput('00:00')).toBe('12:00 AM')
  })

  test('parseDateTimeInput refuse un débordement de calendrier', () => {
    expect(parseDateTimeInput('2026-02-31', '09:00')).toBeNull()
    expect(parseDateTimeInput('2026-12-16', '25:00')).toBeNull()

    const parsed = parseDateTimeInput('2026-12-16', '09:05')

    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getHours()).toBe(9)
  })
})

describe('EventEditorDialog - formulaire', () => {
  test('refuse un titre vide', () => {
    renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert').textContent).toBe('A title is required.')
  })

  test('préremplit les dates et heures de la lib', () => {
    renderDialog({
      event: {
        id: 1,
        label: 'Consultation',
        date: '2026-12-01',
        startHour: '04:00 AM',
        endHour: '05:00 AM'
      }
    })

    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe(
      'Consultation'
    )
    expect(
      (screen.getAllByLabelText('Date')[0] as HTMLInputElement).value
    ).toBe('2026-12-01')
    expect(
      (screen.getAllByLabelText('Date')[1] as HTMLInputElement).value
    ).toBe('2026-12-01')
    expect(
      (screen.getAllByLabelText('Time')[0] as HTMLInputElement).value
    ).toBe('04:00')
    expect(
      (screen.getAllByLabelText('Time')[1] as HTMLInputElement).value
    ).toBe('05:00')
  })

  test('remonte le brouillon validé au format de la lib', () => {
    const drafts: EventEditorDraft[] = []

    renderDialog({ onSubmit: draft => drafts.push(draft) })

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: '  Consultation  ' }
    })
    fireEvent.change(screen.getAllByLabelText('Date')[0], {
      target: { value: '2026-12-16' }
    })
    fireEvent.change(screen.getAllByLabelText('Date')[1], {
      target: { value: '2026-12-16' }
    })
    fireEvent.change(screen.getAllByLabelText('Time')[0], {
      target: { value: '09:05' }
    })
    fireEvent.change(screen.getAllByLabelText('Time')[1], {
      target: { value: '10:30' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(drafts).toHaveLength(1)
    expect(drafts[0].label).toBe('Consultation')
    expect(drafts[0].date).toBe('2026-12-16')
    expect(drafts[0].endDate).toBe('2026-12-16')
    expect(drafts[0].startHour).toBe('09:05 AM')
    expect(drafts[0].endHour).toBe('10:30 AM')
    expect(drafts[0].start.getHours()).toBe(9)
  })

  test('accepte une tâche qui finit le lendemain', () => {
    const drafts: EventEditorDraft[] = []

    renderDialog({ onSubmit: draft => drafts.push(draft) })

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Garde de nuit' }
    })
    fireEvent.change(screen.getAllByLabelText('Date')[0], {
      target: { value: '2026-12-16' }
    })
    fireEvent.change(screen.getAllByLabelText('Time')[0], {
      target: { value: '22:00' }
    })
    fireEvent.change(screen.getAllByLabelText('Date')[1], {
      target: { value: '2026-12-17' }
    })
    fireEvent.change(screen.getAllByLabelText('Time')[1], {
      target: { value: '02:00' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(drafts).toHaveLength(1)
    expect(drafts[0].end.getTime()).toBeGreaterThan(drafts[0].start.getTime())
    expect(drafts[0].endDate).toBe('2026-12-17')
    expect(drafts[0].end.getDate()).toBe(17)
  })

  test('refuse une fin antérieure au début', () => {
    const drafts: EventEditorDraft[] = []

    renderDialog({ onSubmit: draft => drafts.push(draft) })

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Consultation' }
    })
    fireEvent.change(screen.getAllByLabelText('Time')[1], {
      target: { value: '08:00' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(drafts).toHaveLength(0)
    expect(screen.getByRole('alert').textContent).toBe(
      'The end must be after the start.'
    )
  })
})
