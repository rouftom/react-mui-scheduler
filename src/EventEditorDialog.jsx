import React, { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material'
import { format, isValid, parse } from 'date-fns'

import { createTranslator, useTranslator } from '../locales/i18n.js'

const pad = value => String(value).padStart(2, '0')

/**
 * `yyyy-MM-dd` en heure locale, à partir d'une `Date` ou d'une chaîne.
 *
 * Les événements de la lib vivent parfois en `Date`, parfois en `yyyy-MM-dd` :
 * le champ `<input type="date">` n'accepte que la seconde forme.
 */
export function toDateInput(value, fallback = new Date()) {
  if (value instanceof Date && isValid(value))
    return format(value, 'yyyy-MM-dd')

  if (typeof value === 'string' && value) {
    const direct = parse(value.slice(0, 10), 'yyyy-MM-dd', new Date())

    if (isValid(direct)) return format(direct, 'yyyy-MM-dd')
  }

  return format(fallback, 'yyyy-MM-dd')
}

/**
 * Normalise une heure d'événement en `HH:mm` pour `<input type="time">`.
 *
 * Accepte `09:00`, `9:00`, `09:00 AM`, `9:00 pm` et une `Date`.
 */
export function parseHourInput(value, fallback = '09:00') {
  if (value instanceof Date && isValid(value)) return format(value, 'HH:mm')

  const text = String(value ?? '').trim()
  const meridiem = /^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(text)
  const plain = /^(\d{1,2})(?::(\d{2}))?$/.exec(text)

  let hours
  let minutes

  if (meridiem) {
    hours = Number(meridiem[1])
    minutes = Number(meridiem[2])

    if (meridiem[3].toLowerCase() === 'p' && hours < 12) hours += 12
    if (meridiem[3].toLowerCase() === 'a' && hours === 12) hours = 0
  } else if (plain) {
    hours = Number(plain[1])
    minutes = Number(plain[2] ?? 0)
  } else {
    return fallback
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return fallback

  return `${pad(hours)}:${pad(minutes)}`
}

/** `HH:mm` vers `hh:mm AM/PM`, le format d'affichage de la lib. */
export function formatHourInput(value) {
  const [hoursText, minutesText] = parseHourInput(value).split(':')
  const hours = Number(hoursText)

  return `${pad(hours % 12 || 12)}:${minutesText} ${hours < 12 ? 'AM' : 'PM'}`
}

/** Combine `yyyy-MM-dd` et `HH:mm` en `Date` locale, sans débordement. */
export function parseDateTimeInput(dateValue, timeValue) {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue)
  const time = /^(\d{2}):(\d{2})$/.exec(timeValue || '00:00')

  if (!date || !time) return null

  const year = Number(date[1])
  const month = Number(date[2])
  const day = Number(date[3])
  const hours = Number(time[1])
  const minutes = Number(time[2])
  const parsed = new Date(year, month - 1, day, hours, minutes)
  const overflow =
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day ||
    parsed.getHours() !== hours ||
    parsed.getMinutes() !== minutes

  return overflow ? null : parsed
}

const emptyFields = (date = new Date()) => ({
  label: '',
  date: toDateInput(date),
  startTime: '09:00',
  endTime: '10:00',
  groupLabel: '',
  description: ''
})

const fieldsFromEvent = event => {
  if (!event) return emptyFields()

  return {
    label: event.label ?? '',
    date: toDateInput(event.date),
    startTime: parseHourInput(event.startHour, '09:00'),
    endTime: parseHourInput(event.endHour, '10:00'),
    groupLabel: event.groupLabel ?? '',
    description: event.description ?? ''
  }
}

/**
 * Dialogue de création/édition d'un événement MUI.
 *
 * Les champs restent contrôlés et validés localement : libellé requis, date
 * lisible, fin strictement postérieure au début. Les heures saisies
 * (`09:00`, `9:00 pm`, `09:00 AM`…) sont parsées puis remontées au format
 * d'affichage de la lib (`hh:mm AM/PM`).
 *
 * Chaque partie du dialogue est remplaçable via `slots` :
 *
 * ```jsx
 * <EventEditorDialog
 *   open={open}
 *   event={event}
 *   onSubmit={save}
 *   onClose={close}
 *   slots={{
 *     header: ({ t }) => <DialogTitle>{t('editEvent')}</DialogTitle>,
 *     fields: ({ fields, errors, setField }) => <MyFields … />,
 *     footer: ({ submit, cancel }) => <MyActions … />
 *   }}
 * />
 * ```
 */
export default function EventEditorDialog({
  open,
  event = null,
  defaultDate,
  locale,
  onSubmit,
  onClose,
  onDelete,
  title,
  submitLabel,
  cancelLabel,
  deleteLabel,
  slots = {},
  maxWidth = 'sm'
}) {
  const provided = useTranslator()
  // Hors du provider du Scheduler (dialogue monté par l'application), la locale
  // explicite pilote les libellés ; dans l'arbre, les surcharges gagnent.
  const fallback = useMemo(() => createTranslator(locale), [locale])
  const t = locale ? fallback : provided
  const [fields, setFields] = useState(() => emptyFields())
  const [errors, setErrors] = useState({})

  // À chaque ouverture (ou changement d'événement), repartir des valeurs
  // courantes. `locale` force aussi le recalcul du traducteur du parent.
  useEffect(() => {
    if (!open) return

    setFields(event ? fieldsFromEvent(event) : emptyFields(defaultDate))
    setErrors({})
  }, [open, event, defaultDate, locale])

  const setField = (field, value) => {
    setFields(current => ({ ...current, [field]: value }))
    setErrors({})
  }

  const submit = () => {
    const next = {}
    const start = parseDateTimeInput(fields.date, fields.startTime)
    const end = parseDateTimeInput(fields.date, fields.endTime)

    if (!fields.label.trim()) next.label = t('titleRequired')
    if (!start) next.date = t('invalidDate')
    if (!end) next.endTime = t('invalidDate')

    if (!next.date && !next.endTime && start && end) {
      if (end.getTime() <= start.getTime()) next.endTime = t('endBeforeStart')
    }

    setErrors(next)

    if (Object.keys(next).length > 0 || !start || !end) return

    onSubmit({
      label: fields.label.trim(),
      date: fields.date,
      startHour: formatHourInput(fields.startTime),
      endHour: formatHourInput(fields.endTime),
      groupLabel: fields.groupLabel.trim(),
      description: fields.description.trim(),
      start,
      end
    })
  }

  const cancel = () => {
    setErrors({})
    onClose?.()
  }

  const context = {
    fields,
    errors,
    setField,
    submit,
    cancel,
    t,
    event
  }

  return (
    <Dialog
      open={open}
      onClose={cancel}
      fullWidth
      maxWidth={maxWidth}
      aria-labelledby={slots.header ? undefined : 'event-editor-title'}
    >
      {slots.header ? (
        slots.header(context)
      ) : (
        <DialogTitle id="event-editor-title">
          {title ?? (event ? t('editEvent') : t('createEvent'))}
        </DialogTitle>
      )}

      <DialogContent dividers>
        {slots.fields ? (
          <>
            {slots.fields(context)}
            {errors.label || errors.date || errors.endTime ? (
              <Typography
                role="alert"
                variant="caption"
                color="error"
                sx={{ display: 'block', mt: 1 }}
              >
                {errors.label ?? errors.date ?? errors.endTime}
              </Typography>
            ) : null}
          </>
        ) : (
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <TextField
              autoFocus
              size="small"
              label={t('eventTitle')}
              value={fields.label}
              error={Boolean(errors.label)}
              helperText={errors.label}
              slotProps={{ formHelperText: { role: 'alert' } }}
              onChange={changeEvent =>
                setField('label', changeEvent.target.value)
              }
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                size="small"
                type="date"
                fullWidth
                label={t('date')}
                value={fields.date}
                error={Boolean(errors.date)}
                helperText={errors.date}
                slotProps={{
                  inputLabel: { shrink: true },
                  formHelperText: { role: 'alert' }
                }}
                onChange={changeEvent =>
                  setField('date', changeEvent.target.value)
                }
              />
              <TextField
                size="small"
                type="time"
                fullWidth
                label={t('start')}
                value={fields.startTime}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={changeEvent =>
                  setField('startTime', changeEvent.target.value)
                }
              />
              <TextField
                size="small"
                type="time"
                fullWidth
                label={t('end')}
                value={fields.endTime}
                error={Boolean(errors.endTime)}
                helperText={errors.endTime}
                slotProps={{
                  inputLabel: { shrink: true },
                  formHelperText: { role: 'alert' }
                }}
                onChange={changeEvent =>
                  setField('endTime', changeEvent.target.value)
                }
              />
            </Stack>

            <TextField
              size="small"
              label={t('group')}
              value={fields.groupLabel}
              onChange={changeEvent =>
                setField('groupLabel', changeEvent.target.value)
              }
            />

            <TextField
              size="small"
              label={t('description')}
              value={fields.description}
              multiline
              minRows={3}
              onChange={changeEvent =>
                setField('description', changeEvent.target.value)
              }
            />

            {fields.date && fields.startTime && fields.endTime ? (
              <Typography variant="caption" color="text.secondary">
                {parse(
                  fields.date,
                  'yyyy-MM-dd',
                  new Date()
                ).toLocaleDateString(locale || undefined, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}{' '}
                · {formatHourInput(fields.startTime)} –{' '}
                {formatHourInput(fields.endTime)}
              </Typography>
            ) : null}
          </Stack>
        )}
      </DialogContent>

      {slots.footer ? (
        slots.footer(context)
      ) : (
        <DialogActions sx={{ px: 2, py: 1.5 }}>
          {onDelete ? (
            <Button color="error" size="small" onClick={() => onDelete(event)}>
              {deleteLabel ?? t('delete')}
            </Button>
          ) : null}
          <Box sx={{ flexGrow: 1 }} />
          <Button size="small" onClick={cancel}>
            {cancelLabel ?? t('cancel')}
          </Button>
          <Button size="small" variant="contained" onClick={submit}>
            {submitLabel ?? t('save')}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  )
}

EventEditorDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  event: PropTypes.object,
  defaultDate: PropTypes.oneOfType([
    PropTypes.instanceOf(Date),
    PropTypes.string
  ]),
  locale: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onClose: PropTypes.func,
  onDelete: PropTypes.func,
  title: PropTypes.string,
  submitLabel: PropTypes.string,
  cancelLabel: PropTypes.string,
  deleteLabel: PropTypes.string,
  slots: PropTypes.shape({
    header: PropTypes.func,
    fields: PropTypes.func,
    footer: PropTypes.func
  }),
  maxWidth: PropTypes.oneOf(['xs', 'sm', 'md', 'lg', 'xl'])
}
