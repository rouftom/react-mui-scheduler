import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { format, parse } from 'date-fns'
import { styled, useTheme } from '@mui/material/styles'
import { TextField, Autocomplete, Box } from '@mui/material'
import { useTranslator } from '../locales/i18n'
import type { SchedulerEvent } from './types'

const StyledAutoComplete = styled(Autocomplete)(({ theme }) => ({
  color: 'inherit',
  width: '100%',
  display: 'inline-flex',
  margin: theme.spacing(0.5, 1.5),
  transition: theme.transitions.create('width'),
  [theme.breakpoints.up('sm')]: {
    width: '100%'
  },
  [theme.breakpoints.up('md')]: {
    //width: '27ch'
    width: '100%'
  },
  [theme.breakpoints.up('lg')]: {
    //width: '27ch'
    width: '100%'
  }
})) as typeof Autocomplete

interface ToolbarSearchbarProps {
  events?: SchedulerEvent[]
  onInputChange?: (value: SchedulerEvent | string | null | undefined) => void
}

function ToolbarSearchbar({ events, onInputChange }: ToolbarSearchbarProps) {

  const theme = useTheme()

  const t = useTranslator()

  const [value, setValue] = useState<SchedulerEvent | null>(null)
  const [inputValue, setInputValue] = useState('')

  const dateKey = (value?: string | Date): string =>
    value instanceof Date ? format(value, 'yyyy-MM-dd') : (value ?? '')

  const handleOnChange = (
    _event: SyntheticEvent,
    newValue: SchedulerEvent | null
  ) => {
    setValue(newValue)
    onInputChange?.(newValue)
  }

  return (
    <StyledAutoComplete
      size="small"
      value={value}
      inputValue={inputValue}
      onChange={handleOnChange}
      id="scheduler-autocomplete"
      sx={{ display: 'inline-flex' }}
      groupBy={option => option?.groupLabel ?? ''}
      isOptionEqualToValue={(option, value) =>
        option.groupLabel === value?.groupLabel
      }
      options={[...(events ?? [])].sort((a, b) =>
        -(b.groupLabel ?? '').localeCompare(a.groupLabel ?? '')
      )}
      getOptionLabel={option =>
        option
          ? `${option.user || ''} | ${format(
              parse(dateKey(option.date), 'yyyy-MM-dd', new Date()),
              'dd-MM-yyyy'
            )} | (${option.startHour || ''} - ${option.endHour || ''})`
          : ''
      }
      onInputChange={(_event, newInputValue) => {
        setInputValue(newInputValue)
        onInputChange?.(newInputValue)
      }}
      renderOption={(props, option) => (
        <Box component="li" sx={{ fontSize: 12 }} {...props}>
          <Box
            component="span"
            sx={{
              width: 16,
              height: 16,
              mr: 1,
              borderRadius: '50%',
              backgroundColor: option?.color || theme.palette.secondary.main
            }}
          />
          {option.user || ''} |&nbsp;
          {format(
            parse(dateKey(option.date), 'yyyy-MM-dd', new Date()),
            'dd-MM-yyyy'
          )}{' '}
          |&nbsp; ({option?.startHour || ''} - {option?.endHour || ''})
        </Box>
      )}
      renderInput={params => (
        <TextField {...params} size="small" label={t('search')} />
      )}
    />
  )
}


export default ToolbarSearchbar
