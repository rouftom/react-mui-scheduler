import { add, format, isValid, parse } from 'date-fns'

import type { SchedulerEvent } from './types'

const CSV_COLUMNS = [
  'id',
  'label',
  'date',
  'endDate',
  'startHour',
  'endHour',
  'groupLabel',
  'user',
  'color',
  'attendees'
] as const

function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value)

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * Sérialise les événements en CSV (RFC 4180, CRLF).
 *
 * Les colonnes reprennent les champs publics du scheduler : identifiant,
 * libellé, dates, heures, groupe, personne, couleur et participants.
 */
export function eventsToCsv(events: readonly SchedulerEvent[]): string {
  const rows = [
    CSV_COLUMNS,
    ...events.map(event => [
      event.id,
      event.label,
      event.date ?? '',
      event.endDate ?? '',
      event.startHour ?? '',
      event.endHour ?? '',
      event.groupLabel ?? '',
      event.user ?? '',
      event.color ?? '',
      (event.attendees ?? []).map(attendee => attendee.name ?? '').join('; ')
    ])
  ]

  return `${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}\r\n`
}

export interface EventsPdfOptions {
  /** Titre imprimé en tête de chaque page. Défaut : `Events`. */
  title?: string
}

const PDF_PAGE_WIDTH = 595
const PDF_PAGE_HEIGHT = 842
const PDF_MARGIN = 40
const PDF_LINE_HEIGHT = 14
const PDF_HEADER_Y = 800
const PDF_FIRST_LINE_Y = 776
export const PDF_LINES_PER_PAGE = Math.floor(
  (PDF_FIRST_LINE_Y - PDF_MARGIN) / PDF_LINE_HEIGHT
)
const PDF_MAX_CHARS = 95

const WIN_ANSI_EXTRA: Record<string, string> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u2026': '...',
  '\u20ac': '\u0080'
}

/**
 * Ramène le texte aux caractères WinAnsi supportés par Helvetica.
 *
 * Les accents latins passent tels quels ; un caractère hors jeu est
 * décomposé (é → e) quand c'est possible, sinon remplacé par `?`.
 */
function toPdfText(text: string): string {
  let result = ''

  for (const char of text) {
    const mapped = WIN_ANSI_EXTRA[char] ?? char
    const code = mapped.codePointAt(0) ?? 0

    if (code < 32 || code === 127) {
      result += ' '
    } else if (code <= 255) {
      result += mapped
    } else {
      const stripped = mapped
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      const strippedCode = stripped.codePointAt(0) ?? 0

      result +=
        stripped.length === 1 && strippedCode <= 255 && strippedCode >= 32
          ? stripped
          : '?'
    }
  }

  return result
}

function pdfString(text: string): string {
  return toPdfText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapLine(text: string, maxChars = PDF_MAX_CHARS): string[] {
  if (text.length <= maxChars) return [text]

  const lines: string[] = []
  let line = ''

  for (const word of text.split(/\s+/)) {
    if (!line) {
      line = word
    } else if (line.length + 1 + word.length <= maxChars) {
      line += ` ${word}`
    } else {
      lines.push(line)
      line = word
    }
  }

  if (line) lines.push(line)

  return lines
}

function parseDate(value?: string | Date): Date | null {
  if (value instanceof Date) return isValid(value) ? value : null
  if (typeof value !== 'string' || !value) return null

  const parsed = parse(value.slice(0, 10), 'yyyy-MM-dd', new Date())

  return isValid(parsed) ? parsed : null
}

function parseHour(value: string | undefined, day: Date): Date {
  const text = String(value ?? '').trim()
  const match = /^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(text) ??
    /^(\d{1,2}):(\d{2})$/.exec(text)

  if (!match) return day

  let hours = Number(match[1])
  const minutes = Number(match[2])
  const meridiem = match[3]?.toLowerCase()

  if (meridiem === 'p' && hours < 12) hours += 12
  if (meridiem === 'a' && hours === 12) hours = 0
  if (hours > 23 || minutes > 59) return day

  const date = new Date(day)
  date.setHours(hours, minutes, 0, 0)

  return date
}

interface EventLine {
  when: string
  title: string
  details: string[]
}

function eventLine(event: SchedulerEvent): EventLine {
  const startDay =
    parseDate(event.date) ??
    (event.start instanceof Date && isValid(event.start) ? event.start : null)
  const start = startDay
    ? event.start instanceof Date && isValid(event.start)
      ? event.start
      : parseHour(event.startHour, startDay)
    : null

  let end: Date | null = null
  if (start) {
    const sameDay = parseDate(event.endDate) ?? startDay ?? start
    end = event.end instanceof Date && isValid(event.end)
      ? event.end
      : parseHour(event.endHour, sameDay)
    if (end < start) end = add(end, { days: 1 })
  }

  const dateLabel =
    event.date instanceof Date
      ? format(event.date, 'yyyy-MM-dd')
      : (event.date ?? '')
  const when = start
    ? end
      ? `${dateLabel} ${event.startHour ?? ''} - ${event.endHour ?? ''}`.trim()
      : `${dateLabel} ${event.startHour ?? ''}`.trim()
    : dateLabel

  const details: string[] = []
  if (event.groupLabel) details.push(event.groupLabel)
  if (event.user) details.push(event.user)
  if (event.attendees?.length) {
    details.push(
      event.attendees
        .map(attendee => attendee.name ?? '')
        .filter(Boolean)
        .join(', ')
    )
  }
  if (event.description) details.push(event.description)

  return { when, title: event.label, details }
}

function buildPdfPages(
  events: readonly SchedulerEvent[],
  options: EventsPdfOptions
): string[][] {
  const title = toPdfText(options.title ?? 'Events')
  const body: string[] = []

  if (events.length === 0) {
    body.push('No events')
  } else {
    for (const event of events) {
      const line = eventLine(event)
      body.push(...wrapLine(`${line.when}  ${line.title}`))
      if (line.details.length > 0) {
        body.push(...wrapLine(`    ${line.details.join(' | ')}`))
      }
      body.push('')
    }
    if (body[body.length - 1] === '') body.pop()
  }

  const pages: string[][] = []

  for (let index = 0; index < body.length; index += PDF_LINES_PER_PAGE) {
    pages.push(body.slice(index, index + PDF_LINES_PER_PAGE))
  }

  if (pages.length === 0) pages.push([])

  return pages.map(lines => [title, ...lines])
}

/**
 * Construit un PDF A4 minimal (Helvetica, texte seul) des événements.
 *
 * Aucune dépendance externe : le document est écrit octet par octet, avec
 * pagination et table de références croisées valide.
 */
export function eventsToPdf(
  events: readonly SchedulerEvent[],
  options: EventsPdfOptions = {}
): Uint8Array {
  const pages = buildPdfPages(events, options)
  const pageIds = pages.map((_, index) => 5 + index * 2)

  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  ]

  pages.forEach((lines, index) => {
    const contentId = 4 + index * 2
    const commands: string[] = [
      `BT /F1 14 Tf ${PDF_MARGIN} ${PDF_HEADER_Y} Td (${pdfString(lines[0])}) Tj ET`
    ]
    let y = PDF_FIRST_LINE_Y

    for (const line of lines.slice(1)) {
      if (line) {
        commands.push(
          `BT /F1 10 Tf ${PDF_MARGIN} ${y} Td (${pdfString(line)}) Tj ET`
        )
      }
      y -= PDF_LINE_HEIGHT
    }

    const stream = `${commands.join('\n')}\n`

    objects.push(
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_WIDTH} ${PDF_PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`
    )
  })

  let pdf = `%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n`
  const offsets: number[] = []

  objects.forEach((object, index) => {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })

  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  const bytes = new Uint8Array(pdf.length)
  for (let index = 0; index < pdf.length; index++) {
    bytes[index] = pdf.charCodeAt(index) & 0xff
  }

  return bytes
}

function triggerDownload(blob: Blob, filename: string): boolean {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)

  return true
}

/** Télécharge les événements en CSV dans le navigateur. */
export function downloadEventsCsv(
  events: readonly SchedulerEvent[],
  filename = 'events.csv'
): boolean {
  return triggerDownload(
    new Blob([eventsToCsv(events)], { type: 'text/csv;charset=utf-8' }),
    filename
  )
}

/** Télécharge les événements en PDF dans le navigateur. */
export function downloadEventsPdf(
  events: readonly SchedulerEvent[],
  options: EventsPdfOptions = {},
  filename = 'events.pdf'
): boolean {
  const bytes = eventsToPdf(events, options)
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer

  return triggerDownload(
    new Blob([buffer], { type: 'application/pdf' }),
    filename
  )
}
