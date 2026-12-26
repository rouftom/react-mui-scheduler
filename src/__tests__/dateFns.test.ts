import { describe, expect, test } from 'bun:test'

import { getDateFnsLocale } from '../../locales/dateFns'

describe('locales date-fns', () => {
  test('résout une langue de base', () => {
    expect(getDateFnsLocale('fr').code).toBe('fr')
    expect(getDateFnsLocale('pt').code).toBe('pt-BR')
  })

  test('résout une locale régionale par sa langue de base', () => {
    // Avant la normalisation, `pt-BR` et `zh-CN` retombaient sur l'anglais.
    expect(getDateFnsLocale('pt-BR').code).toBe('pt-BR')
    expect(getDateFnsLocale('zh-CN').code).toBe('zh-CN')
    expect(getDateFnsLocale('FR_ca').code).toBe('fr')
  })

  test('retombe sur l’anglais australien', () => {
    expect(getDateFnsLocale('xx').code).toBe('en-AU')
    expect(getDateFnsLocale().code).toBe('en-AU')
    expect(getDateFnsLocale('en-GB').code).toBe('en-AU')
  })
})
