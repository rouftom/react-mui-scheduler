import { afterEach, describe, expect, mock, test } from 'bun:test'

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within
} from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { addDays, format, startOfWeek } from 'date-fns'

import Scheduler from '../index'
import type { SchedulerEvent, SchedulerProps } from '../types'

afterEach(cleanup)

const theme = createTheme()

const events: SchedulerEvent[] = [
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

const renderScheduler = (props: Partial<SchedulerProps> = {}) =>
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

    if (!select) throw new Error('selecteur de vue introuvable')
    fireEvent.mouseDown(select)

    expect(screen.getByRole('option', { name: 'Semaine' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Jour' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Chronologie' })).toBeDefined()
  })

  test('une locale régionale comme pt-BR trouve son dictionnaire', () => {
    renderScheduler({ locale: 'pt-BR' })

    expect(screen.getByText('Mês')).toBeDefined()

    const select = screen
      .getAllByRole('combobox')
      .find(node => node.getAttribute('aria-haspopup') === 'listbox')

    if (!select) throw new Error('selecteur de vue introuvable')
    fireEvent.mouseDown(select)

    expect(screen.getByRole('option', { name: 'Semana' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Cronologia' })).toBeDefined()
  })

  test('accepte des messages personnalisés', () => {
    renderScheduler({ locale: 'en', messages: { month: 'Période' } })

    expect(screen.getByText('Période')).toBeDefined()
  })

  test('affiche une tâche multi-jours sur chaque jour de la semaine', () => {
    // Le scheduler affiche les semaines à partir du lundi.
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })

    renderScheduler({
      events: [
        {
          ...events[0],
          date: format(weekStart, 'yyyy-MM-dd'),
          endDate: format(addDays(weekStart, 8), 'yyyy-MM-dd'),
          startHour: '08:00 AM',
          endHour: '09:00 AM'
        }
      ],
      options: { defaultMode: 'week' }
    })

    // Les sept colonnes de la semaine sont couvertes, quel que soit le
    // premier jour de semaine configuré.
    expect(screen.getAllByText('Consultation')).toHaveLength(1)
    expect(screen.getAllByText('↳ Consultation')).toHaveLength(6)

    // La grille horaire couvre 24 h, en libellés 12 h.
    expect(screen.getByText('12:00 AM')).toBeDefined()
    expect(screen.getByText('01:00 PM')).toBeDefined()
    expect(screen.getByText('11:30 PM')).toBeDefined()
  })

  test('glisse une tâche multi-jours en gardant sa durée en jours', () => {
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
    const onEventsChange = mock((_event: SchedulerEvent) => {})

    const { container } = renderScheduler({
      events: [
        {
          ...events[0],
          date: format(weekStart, 'yyyy-MM-dd'),
          endDate: format(addDays(weekStart, 2), 'yyyy-MM-dd'),
          startHour: '10:00 AM',
          endHour: '11:00 AM'
        }
      ],
      options: { defaultMode: 'week' },
      onEventsChange
    })

    const chip = screen
      .getByText('Consultation')
      .closest('.resizable-item') as Element
    // Ligne de midi, colonne du mardi : la tâche glisse d'un jour.
    const row = [...container.querySelectorAll('tbody tr')].find(
      tr => tr.children[0]?.textContent === '12:00 PM'
    )
    if (!row) throw new Error('ligne horaire introuvable')
    // Cellule du mardi : la première colonne porte le libellé de l'heure.
    const target = row.children[2] as Element
    const dataTransfer = { setData: () => {}, getData: () => '' }

    fireEvent.dragStart(chip, { dataTransfer })
    fireEvent.dragEnter(target, { dataTransfer })
    fireEvent.dragEnd(target, { dataTransfer })

    expect(onEventsChange).toHaveBeenCalledTimes(1)
    const moved = onEventsChange.mock.calls[0][0]
    expect(moved.date).toBe(format(addDays(weekStart, 1), 'yyyy-MM-dd'))
    expect(moved.endDate).toBe(format(addDays(weekStart, 3), 'yyyy-MM-dd'))
    expect(moved.startHour).toBe('12:00 PM')
  })

  test('place une tâche de l après-midi dans sa ligne horaire', () => {
    renderScheduler({
      events: [
        {
          ...events[0],
          date: format(new Date(), 'yyyy-MM-dd'),
          startHour: '01:00 PM',
          endHour: '02:00 PM'
        }
      ],
      options: { defaultMode: 'week' }
    })

    expect(screen.getAllByText('Consultation')).toHaveLength(1)
  })

  test('affiche la suite d une tâche multi-jours sans glisser-déposer', () => {
    const today = new Date()

    renderScheduler({
      events: [
        {
          ...events[0],
          date: format(addDays(today, -1), 'yyyy-MM-dd'),
          startHour: '10:00 PM',
          endHour: '02:00 AM'
        }
      ],
      options: { defaultMode: 'day' }
    })

    const chips = screen.getAllByText('↳ Consultation')

    expect(chips).toHaveLength(1)
    expect(
      chips[0].closest('.resizable-item')?.getAttribute('draggable')
    ).toBe('false')
  })

  test('étire une tâche sur sa durée réelle en vue semaine', () => {
    renderScheduler({
      events: [
        {
          ...events[0],
          date: format(new Date(), 'yyyy-MM-dd'),
          startHour: '04:00 AM',
          endHour: '06:00 AM'
        }
      ],
      options: { defaultMode: 'week' }
    })

    const chip = screen
      .getByText('Consultation')
      .closest<HTMLElement>('.resizable-item')

    if (!chip) throw new Error('tache introuvable')
    const style = window.getComputedStyle(chip)

    // Quatre lignes de 30 minutes, moins l'espace entre deux tâches.
    expect(style.height).toBe(`${4 * 28 - 2}px`)
    // La boîte démarre sur la ligne de 04:00, sans décalage interne.
    expect(style.top).toBe('0px')
    expect(style.position).toBe('absolute')
  })

  test('étire aussi une tâche en vue jour', () => {
    renderScheduler({
      events: [
        {
          ...events[0],
          date: format(new Date(), 'yyyy-MM-dd'),
          startHour: '03:15 AM',
          endHour: '05:00 AM'
        }
      ],
      options: { defaultMode: 'day' }
    })

    const chip = screen
      .getByText('Consultation')
      .closest<HTMLElement>('.resizable-item')

    if (!chip) throw new Error('tache introuvable')
    const style = window.getComputedStyle(chip)

    // Une heure trois quarts, dont la première ligne commence à mi-hauteur.
    expect(style.height).toBe(`${(105 / 30) * 28 - 2}px`)
    expect(style.top).toBe('14px')
  })

  test('partage la largeur entre deux tâches qui se chevauchent', () => {
    renderScheduler({
      events: [
        {
          ...events[0],
          id: 'a',
          label: 'Chevauchement A',
          date: format(new Date(), 'yyyy-MM-dd'),
          startHour: '02:00 PM',
          endHour: '04:00 PM'
        },
        {
          ...events[0],
          id: 'b',
          label: 'Chevauchement B',
          date: format(new Date(), 'yyyy-MM-dd'),
          startHour: '03:00 PM',
          endHour: '05:00 PM'
        }
      ],
      options: { defaultMode: 'week' }
    })

    const first = screen
      .getByText('Chevauchement A')
      .closest<HTMLElement>('.resizable-item')
    const second = screen
      .getByText('Chevauchement B')
      .closest<HTMLElement>('.resizable-item')

    if (!first || !second) throw new Error('taches introuvables')

    // Chaque tâche occupe une demi-largeur, côte à côte.
    expect(window.getComputedStyle(first).width).toBe('calc(50% - 2px)')
    expect(window.getComputedStyle(second).left).toBe('calc(50% + 1px)')
  })

  test('marque le jour courant et l’heure courante en vue semaine', () => {
    renderScheduler({ options: { defaultMode: 'week' } })

    const today = new Date()
    const badges = [
      ...document.querySelectorAll<HTMLElement>('[data-current-day]')
    ]

    // Une seule colonne porte la pastille, c'est celle d'aujourd'hui.
    expect(badges).toHaveLength(1)
    expect(badges[0].textContent).toBe(format(today, 'MM/dd'))

    const markers = [
      ...document.querySelectorAll<HTMLElement>('[data-now-indicator]')
    ]

    expect(markers).toHaveLength(1)

    // La ligne tombe dans la bande de 30 minutes qui contient l'instant
    // courant, donc entre 0 et 100 % de sa hauteur.
    const top = parseFloat(markers[0].style.top)

    expect(top).toBeGreaterThanOrEqual(0)
    expect(top).toBeLessThan(100)
  })

  test('marque aussi l’heure courante en vue jour', () => {
    renderScheduler({ options: { defaultMode: 'day' } })

    expect(document.querySelectorAll('[data-current-day]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-now-indicator]')).toHaveLength(1)
  })

  test('affiche les événements du mois courant', () => {
    const today = new Date()
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-15`

    renderScheduler({
      events: [{ ...events[0], date }]
    })

    expect(screen.getByText('Consultation')).toBeDefined()
  })

  test('defaultDate choisit le mois affiché au premier rendu', () => {
    renderScheduler({ defaultDate: '2026-03-15' })

    // La toolbar affiche le mois de la date initiale, pas le mois courant.
    expect(screen.getByText('March-2026')).toBeDefined()
  })

  test('onDateChange reçoit la nouvelle date et la précédente', () => {
    const onDateChange = mock((_date: Date, _previous: Date) => {})

    renderScheduler({ defaultDate: '2026-03-15', onDateChange })

    fireEvent.click(screen.getByLabelText('Next'))

    expect(onDateChange).toHaveBeenCalledTimes(1)

    const [date, previous] = onDateChange.mock.calls[0]

    expect(format(date, 'yyyy-MM-dd')).toBe('2026-04-15')
    expect(format(previous, 'yyyy-MM-dd')).toBe('2026-03-15')
    expect(screen.getByText('April-2026')).toBeDefined()
  })

  test('onModeChange reçoit la vue choisie et la précédente', () => {
    const onModeChange = mock(
      (_mode: string, _previousMode: string) => {}
    )

    renderScheduler({ onModeChange })

    const select = screen
      .getAllByRole('combobox')
      .find(node => node.getAttribute('aria-haspopup') === 'listbox')

    if (!select) throw new Error('selecteur de vue introuvable')
    fireEvent.mouseDown(select)
    fireEvent.click(screen.getByRole('option', { name: 'Week' }))

    expect(onModeChange).toHaveBeenCalledTimes(1)
    expect(onModeChange.mock.calls[0]).toEqual(['week', 'month'])
  })

  test('options.modes restreint le sélecteur et la vue initiale', () => {
    renderScheduler({
      options: { modes: ['day', 'week'], defaultMode: 'month' }
    })

    // `month` est exclu : la première vue autorisée prend le relais.
    expect(screen.getAllByText('Day').length).toBeGreaterThan(0)

    const select = screen
      .getAllByRole('combobox')
      .find(node => node.getAttribute('aria-haspopup') === 'listbox')

    if (!select) throw new Error('selecteur de vue introuvable')
    fireEvent.mouseDown(select)

    expect(screen.queryByRole('option', { name: 'Month' })).toBeNull()
    expect(screen.queryByRole('option', { name: 'Timeline' })).toBeNull()
    expect(screen.getByRole('option', { name: 'Week' })).toBeDefined()
  })

  test('se rend sans localStorage, comme côté serveur', () => {
    // Régression de l’issue #17 : le rendu Next.js plantait sur localStorage.
    const stored = globalThis.localStorage

    // @ts-expect-error le navigateur n’a pas de localStorage côté serveur.
    delete globalThis.localStorage

    try {
      expect(() =>
        renderToString(
          <ThemeProvider theme={theme}>
            <Scheduler events={events} defaultDate="2026-03-15" />
          </ThemeProvider>
        )
      ).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        value: stored,
        configurable: true
      })
    }
  })

  test('options.modes fixe aussi l’ordre du sélecteur', () => {
    renderScheduler({ options: { modes: ['timeline', 'month'] } })

    const select = screen
      .getAllByRole('combobox')
      .find(node => node.getAttribute('aria-haspopup') === 'listbox')

    if (!select) throw new Error('selecteur de vue introuvable')
    fireEvent.mouseDown(select)

    const listbox = screen.getByRole('listbox')
    const labels = within(listbox)
      .getAllByRole('option')
      .map(option => option.textContent)

    expect(labels).toEqual(['Timeline', 'Month'])
  })

  test('onCellClick fonctionne sur une cellule qui contient un événement', () => {
    const onCellClick = mock(
      (_event: unknown, _row: unknown, _day: unknown) => {}
    )
    const onTaskClick = mock((_event: unknown, _task: unknown) => {})

    renderScheduler({
      events: [{ ...events[0], date: format(new Date(), 'yyyy-MM-dd') }],
      onCellClick,
      onTaskClick
    })

    const chip = screen
      .getByText('Consultation')
      .closest('.resizable-item') as HTMLElement
    const cell = chip.closest('th') as HTMLElement

    // Le clic sur la tâche ne déclenche que `onTaskClick`. `detail: 1` imite
    // un vrai clic simple (jsdom laisse `detail` à 0 par défaut).
    fireEvent.click(chip, { detail: 1 })
    expect(onTaskClick).toHaveBeenCalledTimes(1)
    expect(onCellClick).not.toHaveBeenCalled()

    // La cellule reste cliquable malgré la présence de l'événement (#20, #21).
    fireEvent.click(cell)
    expect(onCellClick).toHaveBeenCalledTimes(1)
  })
})
