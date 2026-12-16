import { afterEach, describe, expect, test } from 'bun:test'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTheme, ThemeProvider } from '@mui/material/styles'

import Scheduler from '../index.js'

afterEach(cleanup)

const theme = createTheme()

const events = [
  {
    id: 'event-1',
    label: 'Consultation',
    groupLabel: 'Dr Shaun Murphy',
    user: 'Dr Shaun Murphy',
    color: '#f28f6a',
    startHour: '04:00 AM',
    endHour: '05:00 AM',
    date: '2026-12-01'
  }
]

const renderScheduler = (props = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <Scheduler events={events} {...props} />
    </ThemeProvider>
  )

describe('Scheduler (MUI v9)', () => {
  test('rend les libellés de la locale demandée', () => {
    renderScheduler({ locale: 'fr' })

    // Le sélecteur de vue n'affiche que la valeur courante ; les autres
    // libellés vivent dans la listbox, montée à l'ouverture.
    expect(screen.getByText('Mois')).toBeDefined()

    const select = screen
      .getAllByRole('combobox')
      .find(node => node.getAttribute('aria-haspopup') === 'listbox')

    fireEvent.mouseDown(select)

    expect(screen.getByRole('option', { name: 'Semaine' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Jour' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Chronologie' })).toBeDefined()
  })

  test('accepte des messages personnalisés', () => {
    renderScheduler({ locale: 'en', messages: { month: 'Période' } })

    expect(screen.getByText('Période')).toBeDefined()
  })

  test('affiche les événements du mois courant', () => {
    const today = new Date()
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-15`

    renderScheduler({
      events: [{ ...events[0], date }]
    })

    expect(screen.getByText('Consultation')).toBeDefined()
  })
})
