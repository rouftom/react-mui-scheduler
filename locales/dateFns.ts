import type { Locale } from 'date-fns'
import { ar, de, enAU, es, fr, ja, ko, ptBR, ru, zhCN } from 'date-fns/locale'

/**
 * Correspondance entre les locales du scheduler et celles de date-fns.
 *
 * Les clés sont des langues de base : `pt-BR` et `zh_CN` sont ramenés à `pt`
 * et `zh`, comme le fait `getMessages`. L'anglais australien reste le repli
 * historique du composant.
 */
const dateFnsLocales: Record<string, Locale> = {
  ar,
  de,
  en: enAU,
  es,
  fr,
  ja,
  ko,
  pt: ptBR,
  ru,
  zh: zhCN
}

/**
 * Locale date-fns d'une locale du scheduler.
 * @param {string} [locale] code de langue, éventuellement régional
 * @returns {Locale}
 */
export function getDateFnsLocale(locale?: string): Locale {
  const language = String(locale || 'en')
    .toLowerCase()
    .split(/[-_]/)[0]

  return dateFnsLocales[language] || enAU
}
