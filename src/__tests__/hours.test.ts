import { describe, expect, test } from 'bun:test'

import { minutesOfDay, nowSlotOffset } from '../hours'

describe('minutesOfDay', () => {
  test('compte les secondes', () => {
    expect(minutesOfDay(new Date(2026, 11, 25, 0, 0, 0))).toBe(0)
    expect(minutesOfDay(new Date(2026, 11, 25, 0, 0, 30))).toBe(0.5)
    expect(minutesOfDay(new Date(2026, 11, 25, 14, 45, 0))).toBe(885)
  })
})

describe('nowSlotOffset', () => {
  const now = new Date(2026, 11, 25, 14, 45, 0)

  test('place l’instant courant dans la ligne de 30 minutes', () => {
    // 14 h 45 tombe à mi-chemin de la ligne 14 h 30.
    expect(nowSlotOffset(now, '02:30 PM')).toBe(0.5)
    expect(nowSlotOffset(now, '14:30')).toBe(0.5)
    expect(nowSlotOffset(now, '02:00 PM')).toBeNull()
  })

  test('accepte la borne de début, pas celle de fin', () => {
    expect(nowSlotOffset(now, '02:45 PM')).toBe(0)
    expect(nowSlotOffset(now, '02:00 PM')).toBeNull()
    expect(nowSlotOffset(now, '03:00 PM')).toBeNull()
  })

  test('suit la durée de la ligne demandée', () => {
    expect(nowSlotOffset(now, '02:00 PM', 60)).toBe(0.75)
  })

  test('ignore un libellé absent ou inattendu', () => {
    expect(nowSlotOffset(now, undefined)).toBeNull()
    expect(nowSlotOffset(now, '')).toBeNull()
    expect(nowSlotOffset(now, 'après-midi')).toBeNull()
  })
})
