import React, {useContext, useState} from 'react'
import PropTypes from 'prop-types'
import { format, parse } from 'date-fns'
import { useTranslation } from 'react-i18next'
import {styled, useTheme} from '@mui/material/styles'
import { TextField, Autocomplete, Box } from "@mui/material"
import DateFnsLocaleContext from "../locales/dateFnsContext"

const StyledAutoComplete = styled(Autocomplete)(({ theme }) => ({
  color: 'inherit',
  width: '100%',
  display: 'inline-flex',
  margin: theme.spacing(.5, 1.5),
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
  },
}))

function ToolbarSearchbar (props) {
  const { events, onInputChange } = props

  const theme = useTheme()

  const { t } = useTranslation(['common'])
  const dateFnsLocale = useContext(DateFnsLocaleContext)

  const [value, setValue] = useState('')
  const [inputValue, setInputValue] = useState('')

  const handleOnChange = (event, newValue) => {
    setValue(newValue)
    if (onInputChange) onInputChange(newValue)
  }

  return (
    <StyledAutoComplete
      size="small"
      value={value}
      inputValue={inputValue}
      onChange={handleOnChange}
      id="scheduler-autocomplete"
      sx={{ display: 'inline-flex' }}
      groupBy={(option) => option ? option?.groupLabel : null}
      isOptionEqualToValue={(option, value) => (
        typeof value !== 'object' && option.groupLabel === value.groupLabel
      )}
      options={events?.sort((a, b) => -b.groupLabel.localeCompare(a.groupLabel))}
      getOptionLabel={(option) => (
        option ?
          `${option.user || ''} | ${format(
            parse(option?.date, 'yyyy-MM-dd', new Date()),
            'dd-MM-yyyy'
          )} | (${option.startHour || ''} - ${option.endHour || ''})` : ''
      )}
      onInputChange={(event, newInputValue) => {
        setInputValue(newInputValue)
        onInputChange(newInputValue)
      }}
      renderOption={(props, option) => (
        <Box component="li" sx={{ fontSize: 12 }} { ...props }>
          <Box
            component="span"
            sx={{
              width: 16,
              height: 16,
              mr: 1,
              borderRadius: "50%",
              backgroundColor: option?.color || theme.palette.secondary.main
            }}
          />
          {option.user || ''} |&nbsp;
          {format(
            parse(option?.date, 'yyyy-MM-dd', new Date()),
            'dd-MM-yyyy'
          )} |&nbsp;
          ({option?.startHour || ''} - {option?.endHour || ''})
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          size="small"
          { ...params }
          label={t('search')}
          InputProps={{ ...params.InputProps }}
        />
      )}
    />
  )
}

ToolbarSearchbar.propTypes = {
  events: PropTypes.array,
  onInputChange: PropTypes.func,
}

ToolbarSearchbar.defaultProps = {

}

export default ToolbarSearchbar