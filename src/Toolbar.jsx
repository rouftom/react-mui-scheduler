import React, { useState, useEffect, useContext } from 'react'
import PropTypes from 'prop-types'
import { format, add, sub, getDaysInMonth, parse } from 'date-fns'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import {
  Typography,
  Toolbar,
  IconButton,
  Button,
  Alert,
  Collapse,
  FormControl,
  Select,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Grid,
  Stack,
  Box
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
//import MoreVertIcon from '@mui/icons-material/MoreVert'
import TodayIcon from '@mui/icons-material/Today'
import SettingsIcon from '@mui/icons-material/Settings'
import ArchiveIcon from '@mui/icons-material/Archive'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import LocalPrintshopIcon from '@mui/icons-material/LocalPrintshop'
import PlayCircleOutlinedIcon from '@mui/icons-material/PlayCircleOutlined'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import ViewWeekIcon from '@mui/icons-material/ViewWeek'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import ViewTimelineIcon from '@mui/icons-material/ViewTimeline'
import ToolbarSearchbar from './ToolbarSeachBar.jsx'
import DateFnsLocaleContext from '../locales/dateFnsContext'
import { useTranslator } from '../locales/i18n.js'

function SchedulerToolbar(props) {
  const {
    events,
    today,
    switchMode,
    AlertProps = {},
    toolbarProps = {},
    onModeChange,
    onDateChange,
    onSearchResult,
    onAlertCloseButtonClicked
  } = props

  const theme = useTheme()
  const t = useTranslator()

  const [mode, setMode] = useState(switchMode || 'month')
  const [searchResult, setSearchResult] = useState()
  const [anchorMenuEl, setAnchorMenuEl] = useState(null)
  const [anchorDateEl, setAnchorDateEl] = useState(null)
  const [selectedDate, setSelectedDate] = useState(today || new Date())
  const [daysInMonth, setDaysInMonth] = useState(getDaysInMonth(selectedDate))

  const openMenu = Boolean(anchorMenuEl)
  const openDateSelector = Boolean(anchorDateEl)
  const dateFnsLocale = useContext(DateFnsLocaleContext)
  const normalizedMode = (mode || switchMode || 'month').toLowerCase()
  const isDayMode = normalizedMode === 'day'
  const isWeekMode = normalizedMode === 'week'
  const isMonthMode = normalizedMode === 'month'

  const viewOptions = [
    {
      label: t('month'),
      value: 'month',
      icon: <CalendarMonthIcon fontSize="small" color="action" />
    },
    {
      label: t('week'),
      value: 'week',
      icon: <ViewWeekIcon fontSize="small" color="action" />
    },
    {
      label: t('day'),
      value: 'day',
      icon: <CalendarTodayIcon fontSize="small" color="action" />
    },
    {
      label: t('timeline'),
      value: 'timeline',
      icon: <ViewTimelineIcon fontSize="small" color="action" />
    }
  ]

  const commonIconButtonProps = {
    size: 'medium',
    edge: 'start',
    color: 'inherit',
    'aria-label': t('menu')
  }

  const showDatePicker = toolbarProps.showDatePicker !== false
  const showSearchBar = toolbarProps.showSearchBar !== false
  const showSwitchModeButtons = toolbarProps.showSwitchModeButtons !== false

  const menus = [
    {
      label: t('readEvents'),
      icon: <PlayCircleOutlinedIcon fontSize="small" />
    },
    {
      label: t('refresh'),
      icon: <AutorenewIcon fontSize="small" />
    },
    {
      label: t('export'),
      icon: <ArchiveIcon fontSize="small" />
    },
    {
      label: t('print'),
      icon: <LocalPrintshopIcon fontSize="small" />
    }
  ]

  const handleCloseMenu = () => {
    setAnchorMenuEl(null)
  }

  const handleOpenDateSelector = event => {
    setAnchorDateEl(event.currentTarget)
  }

  const handleCloseDateSelector = () => {
    setAnchorDateEl(null)
  }

  /**
   * @name handleChangeDate
   * @description
   * @param method
   * @return void
   */
  const handleChangeDate = method => {
    if (typeof method !== 'function') {
      return
    }
    let options = { months: 1 }
    if (isWeekMode) {
      options = { weeks: 1 }
    }
    if (isDayMode) {
      options = { days: 1 }
    }
    let newDate = method(selectedDate, options)
    setDaysInMonth(getDaysInMonth(newDate))
    setSelectedDate(newDate)
  }

  const handleCloseAlert = e => {
    onAlertCloseButtonClicked && onAlertCloseButtonClicked(e)
  }

  useEffect(() => {
    if (mode && onModeChange) {
      onModeChange(mode)
    }
    // eslint-disable-next-line
  }, [mode])

  useEffect(() => {
    onDateChange && onDateChange(daysInMonth, selectedDate)
    // eslint-disable-next-line
  }, [daysInMonth, selectedDate])

  useEffect(() => {
    onSearchResult && onSearchResult(searchResult)
    // eslint-disable-next-line
  }, [searchResult])

  useEffect(() => {
    if (switchMode && switchMode !== mode) {
      setMode(switchMode)
    }
  }, [switchMode])

  return (
    <Toolbar
      variant="dense"
      sx={{
        display: 'block',
        px: '0px !important',
        borderBottom: `1px ${theme.palette.divider} solid`
      }}
    >
      <Grid
        container
        spacing={0}
        sx={{ alignItems: 'center', justifyContent: 'flex-end' }}
      >
        <Grid size="auto">
          {showDatePicker && (
            <Box sx={{ display: 'flex' }}>
              <Box
                sx={{
                  display: { xs: 'none', sm: 'flex' },
                  alignItems: 'center'
                }}
              >
                <IconButton
                  sx={{ ml: 0, mr: -0.1 }}
                  {...commonIconButtonProps}
                  onClick={() => handleChangeDate(sub)}
                >
                  <ChevronLeftIcon />
                </IconButton>
                <Button
                  size="small"
                  id="basic-button"
                  aria-haspopup="true"
                  //endIcon={<TodayIcon />}
                  aria-controls="basic-menu"
                  onClick={handleOpenDateSelector}
                  sx={{ color: 'text.primary' }}
                  aria-expanded={openDateSelector ? 'true' : undefined}
                >
                  {format(selectedDate, isMonthMode ? 'MMMM-yyyy' : 'PPP', {
                    locale: dateFnsLocale
                  })}
                </Button>
                <IconButton
                  sx={{ ml: 0.2 }}
                  {...commonIconButtonProps}
                  onClick={() => handleChangeDate(add)}
                >
                  <ChevronRightIcon />
                </IconButton>
              </Box>
              <Box
                sx={{
                  display: { xs: 'flex', sm: 'none' },
                  alignItems: 'center'
                }}
              >
                <IconButton
                  sx={{ ml: 1, mr: -1 }}
                  {...commonIconButtonProps}
                  size="small"
                  onClick={handleOpenDateSelector}
                >
                  <TodayIcon />
                </IconButton>
              </Box>
              <Menu
                id="date-menu"
                anchorEl={anchorDateEl}
                open={openDateSelector}
                onClose={handleCloseDateSelector}
                slotProps={{ list: { 'aria-labelledby': 'basic-button' } }}
              >
                <LocalizationProvider
                  dateAdapter={AdapterDateFns}
                  adapterLocale={dateFnsLocale}
                >
                  <DateCalendar
                    value={selectedDate}
                    onChange={newValue => {
                      if (!newValue) {
                        return
                      }
                      setDaysInMonth(getDaysInMonth(newValue))
                      setSelectedDate(newValue)
                      handleCloseDateSelector()
                    }}
                    sx={{ m: 0 }}
                  />
                </LocalizationProvider>
              </Menu>
            </Box>
          )}
        </Grid>

        <Grid size="grow" sx={{ textAlign: 'right' }}>
          <Stack
            direction="row"
            sx={{
              pr: 0.5,
              alignItems: 'center',
              justifyContent: 'flex-end'
            }}
          >
            {showSearchBar && (
              <ToolbarSearchbar
                events={events}
                onInputChange={newValue => {
                  let newDate = new Date()

                  if (newValue?.date) {
                    newDate = parse(newValue.date, 'yyyy-MM-dd', today)
                  }

                  setDaysInMonth(getDaysInMonth(newDate))
                  setSelectedDate(newDate)
                  setSearchResult(newValue)
                }}
              />
            )}
            {showSwitchModeButtons && (
              <FormControl size="small" sx={{ minWidth: 156, mr: 1.3 }}>
                <Select
                  value={mode}
                  onChange={event => setMode(event.target.value)}
                  aria-label={t('viewSwitcher')}
                  renderValue={value => {
                    const option = viewOptions.find(
                      candidate => candidate.value === value
                    ) ?? viewOptions[0]

                    return (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'center' }}
                      >
                        {option.icon}
                        <Typography variant="body2">{option.label}</Typography>
                      </Stack>
                    )
                  }}
                  sx={{
                    '& .MuiSelect-select': {
                      display: 'flex',
                      alignItems: 'center',
                      py: 0.75
                    }
                  }}
                >
                  {viewOptions.map(option => (
                    <MenuItem key={option.value} value={option.value}>
                      <ListItemIcon sx={{ minWidth: 30 }}>
                        {option.icon}
                      </ListItemIcon>
                      <Typography variant="body2">{option.label}</Typography>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {/*toolbarProps?.showOptions &&
            <IconButton sx={{ ml: 1 }} onClick={handleOpenMenu}{...commonIconButtonProps}>
              <MoreVertIcon />
            </IconButton>*/}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Menu
            id="menu-menu"
            open={openMenu}
            anchorEl={anchorMenuEl}
            onClose={handleCloseMenu}
            onClick={handleCloseMenu}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            {menus.map(menu => (
              <MenuItem key={menu.label}>
                <ListItemIcon>{menu.icon}</ListItemIcon>
                <Typography variant="body2">{menu.label}</Typography>
              </MenuItem>
            ))}
            <Divider />
            <MenuItem>
              <ListItemIcon>
                <SettingsIcon fontSize="small" />
              </ListItemIcon>
              <Typography variant="body2">Settings</Typography>
            </MenuItem>
          </Menu>
          <Collapse in={AlertProps?.open}>
            <Alert
              severity={AlertProps?.severity || 'info'}
              sx={{ borderRadius: 0, mb: 0 }}
              action={
                AlertProps?.showActionButton !== false ? (
                  <IconButton
                    aria-label={t('close')}
                    color="inherit"
                    size="small"
                    onClick={handleCloseAlert}
                  >
                    <CloseIcon fontSize="inherit" />
                  </IconButton>
                ) : null
              }
            >
              {AlertProps?.message}
            </Alert>
          </Collapse>
        </Grid>
      </Grid>
    </Toolbar>
  )
}

SchedulerToolbar.propTypes = {
  today: PropTypes.object.isRequired,
  events: PropTypes.array.isRequired,
  switchMode: PropTypes.string.isRequired,
  AlertProps: PropTypes.object,
  toolbarProps: PropTypes.object,
  onDateChange: PropTypes.func.isRequired,
  onModeChange: PropTypes.func.isRequired,
  onSearchResult: PropTypes.func.isRequired,
  onAlertCloseButtonClicked: PropTypes.func.isRequired
}

export default SchedulerToolbar
