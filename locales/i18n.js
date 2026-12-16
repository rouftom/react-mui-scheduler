import { createContext, useContext } from 'react'

import ar from './ar/common.json'
import de from './de/common.json'
import en from './en/common.json'
import es from './es/common.json'
import fr from './fr/common.json'
import ja from './ja/common.json'
import ko from './ko/common.json'
import zh from './zh/common.json'

/**
 * Dictionnaires embarqués. Ajouter une langue = un fichier JSON + une entrée ici.
 * Aucune dépendance à i18next : pas de singleton, pas de localStorage au render,
 * et les messages sont surchargeables par l'appelant.
 */
const dictionaries = { ar, de, en, es, fr, ja, ko, zh }

export const supportedLocales = Object.keys(dictionaries)

const normalize = locale =>
  String(locale || 'en')
    .toLowerCase()
    .split(/[-_]/)[0]

/**
 * Messages d'une locale, avec repli sur l'anglais.
 * @param {string} [locale]
 * @returns {Record<string, string>}
 */
export function getMessages(locale) {
  return dictionaries[normalize(locale)] || dictionaries.en
}

const INTERPOLATION = /\{(\w+)\}/g

/**
 * Crée la fonction de traduction utilisée par le scheduler.
 *
 * Ordre de résolution : surcharges de l'appelant, dictionnaire de la locale,
 * anglais, clé brute. Les jetons `{count}` ou `{limit}` sont remplacés.
 * @param {string} [locale]
 * @param {Record<string, string>} [overrides] messages fournis par l'appelant
 * @returns {(key: string, values?: Record<string, string | number>) => string}
 */
export function createTranslator(locale, overrides) {
  const messages = { ...getMessages(locale), ...(overrides || {}) }

  return function t(key, values) {
    const template = messages[key] ?? dictionaries.en[key] ?? key

    if (!values) return template

    return template.replace(INTERPOLATION, (match, name) =>
      name in values ? String(values[name]) : match
    )
  }
}

export const TranslatorContext = createContext(createTranslator('en'))

/**
 * @returns {(key: string) => string}
 */
export function useTranslator() {
  return useContext(TranslatorContext)
}
