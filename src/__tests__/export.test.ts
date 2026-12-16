import { describe, expect, test } from 'bun:test'

import { eventsToCsv, eventsToPdf, PDF_LINES_PER_PAGE } from '../export'
import type { SchedulerEvent } from '../types'

const events: SchedulerEvent[] = [
  {
    id: 'a',
    label: 'Consultation, "suivi"',
    date: '2026-12-15',
    startHour: '09:00 AM',
    endHour: '10:30 AM',
    groupLabel: 'Dr Murphy',
    user: 'Dr Murphy',
    attendees: [{ name: 'Shaun' }, { name: 'Aïssa' }],
    description: 'Bilan annuel'
  },
  {
    id: 2,
    label: 'Congé',
    date: '2026-12-16',
    groupLabel: 'Équipe'
  }
]

describe('export CSV', () => {
  test('écrit l en-tête et une ligne par événement, avec guillemets échappés', () => {
    const csv = eventsToCsv(events)
    const lines = csv.split('\r\n')

    expect(lines[0]).toBe(
      'id,label,date,endDate,startHour,endHour,groupLabel,user,color,attendees'
    )
    expect(lines[1]).toContain('a,"Consultation, ""suivi""",')
    expect(lines[1]).toContain(',09:00 AM,10:30 AM,Dr Murphy,Dr Murphy,,Shaun; Aïssa')
    expect(lines[2]).toContain('2,Congé,2026-12-16,')
    expect(csv.endsWith('\r\n')).toBe(true)
  })
})

describe('export PDF', () => {
  test('produit un PDF valide avec le titre et les événements', () => {
    const bytes = eventsToPdf(events, { title: 'Agenda' })
    const text = new TextDecoder('latin1').decode(bytes)

    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('/Type /Catalog')
    expect(text).toContain('(Agenda) Tj')
    expect(text).toContain('2026-12-15 09:00 AM - 10:30 AM')
    expect(text).toContain('Consultation, "suivi"')
    expect(text).toContain('Aïssa')
    expect(text).toContain('Bilan annuel')
    expect(text).toContain('%%EOF')
    expect(text).toContain('startxref')
  })

  test('pagine les longues listes', () => {
    const many: SchedulerEvent[] = Array.from(
      { length: PDF_LINES_PER_PAGE + 10 },
      (_, index) => ({
        ...events[0],
        id: `event-${index}`,
        label: `Événement ${index}`,
        description: undefined
      })
    )
    const text = new TextDecoder('latin1').decode(eventsToPdf(many))

    expect(text).toMatch(/\/Count [2-9]/)
    expect(text).toContain('Événement 0')
    expect(text).toContain(`Événement ${many.length - 1}`)
  })

  test('gère une liste vide', () => {
    const text = new TextDecoder('latin1').decode(eventsToPdf([]))

    expect(text).toContain('(No events) Tj')
  })
})
