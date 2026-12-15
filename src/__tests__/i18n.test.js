import { describe, expect, test } from 'bun:test'

import {
  createTranslator,
  getMessages,
  supportedLocales
} from '../../locales/i18n.js'
import en from '../../locales/en/common.json'

describe('dictionnaires embarqués', () => {
  test('chaque locale expose les mêmes clés que l’anglais', () => {
    const reference = Object.keys(en).sort()

    for (const locale of supportedLocales) {
      expect({ locale, keys: Object.keys(getMessages(locale)).sort() }).toEqual(
        {
          locale,
          keys: reference
        }
      )
    }
  })

  test('les locales régionales retombent sur la langue de base', () => {
    expect(getMessages('fr-CA')).toEqual(getMessages('fr'))
    expect(getMessages('zh_Hans')).toEqual(getMessages('zh'))
  })

  test('une locale inconnue retombe sur l’anglais', () => {
    expect(getMessages('xx')).toEqual(en)
  })
})

describe('createTranslator', () => {
  test('traduit une clé connue', () => {
    expect(createTranslator('fr')('month')).toBe('Mois')
  })

  test('retombe sur l’anglais puis sur la clé', () => {
    const t = createTranslator('fr')

    expect(t('clé-absente')).toBe('clé-absente')
  })

  test('les messages fournis par l’appelant gagnent', () => {
    const t = createTranslator('fr', { month: 'Période' })

    expect(t('month')).toBe('Période')
    expect(t('week')).toBe('Semaine')
  })
})
