import { describe, expect, test } from 'bun:test'

import {
  createTranslator,
  getMessages,
  supportedLocales
} from '../../locales/i18n'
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

  test('le portugais est exposé sous pt et couvre pt-BR', () => {
    expect(supportedLocales).toContain('pt')
    expect(getMessages('pt-BR')).toEqual(getMessages('pt'))
    expect(getMessages('pt-BR').month).toBe('Mês')
    expect(getMessages('pt-BR').timeline).toBe('Cronologia')
  })

  test('les libellés coréens ne sont plus des traductions automatiques', () => {
    // Régression de la PR #25 : « 앉았다 » (s'asseoir) pour samedi, « 해 »
    // (soleil) pour dimanche, « 낮 » (journée) pour le libellé jour.
    expect(getMessages('ko')).toMatchObject({
      day: '일',
      tue: '화',
      sat: '토',
      sun: '일'
    })
  })

  test('les libellés chinois sont corrigés et en écriture simplifiée', () => {
    // Régression de la PR #22 : « 三月 » (mars) pour mardi, « 海 » (mer) pour
    // mercredi, « 游戏 » (jeu) pour jeudi, « 年表 » pour la timeline.
    expect(getMessages('zh')).toMatchObject({
      day: '日',
      timeline: '时间轴',
      tue: '星期二',
      wed: '星期三',
      thu: '星期四',
      sun: '星期日'
    })
  })

  test('chaque locale nomme les sept jours et aucun libellé n’est vide', () => {
    const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

    for (const locale of supportedLocales) {
      const messages = getMessages(locale)
      const labels = weekdays.map((key) => messages[key])

      expect({ locale, labels }).toEqual({ locale, labels: [...new Set(labels)] })
      expect(
        labels.every((label) => typeof label === 'string' && label.trim() !== '')
      ).toBe(true)
      expect(
        Object.entries(messages)
          .filter(([, value]) => value.trim() === '')
          .map(([key]) => key)
      ).toEqual([])
    }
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
