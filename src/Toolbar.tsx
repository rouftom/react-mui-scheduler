import { useState, useEffect, useContext } from 'react'
import type { MouseEvent } from 'react'
import { format, add, sub, getDaysInMonth, parse } from 'date-fns'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'
import type { SelectChangeEvent } from '@mui/material'
import {
  Typography,
  Toolbar,
  IconButton,
  Button,
  Alert,
  Collapse,
  FormControl,
  Select,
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
import MoreVertIcon from '@mui/icons-material/MoreVert'
import TodayIcon from '@mui/icons-material/Today'
import ArchiveIcon from '@mui/icons-material/Archive'
import LocalPrintshopIcon from '@mui/icons-material/LocalPrintshop'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import ViewWeekIcon from '@mui/icons-material/ViewWeek'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import ViewTimelineIcon from '@mui/icons-material/ViewTimeline'
import ToolbarSearchbar from './ToolbarSeachBar'
import DateFnsLocaleContext from '../locales/dateFnsContext'
import { useTranslator } from '../locales/i18n'
import { downloadEventsCsv, downloadEventsPdf } from './export'
import type {
  SchedulerAlertProps,
  SchedulerEvent,
  SchedulerSearchResult,
  SchedulerToolbarProps
} from './types'

interface SchedulerToolbarComponentProps {
  events: SchedulerEvent[]
  today: Date
  /** Date affichée par la toolbar, tenue par le Scheduler. */
  date?: Date
  switchMode?: string
  /** Vues proposées ; absent : les quatre. */
  modes?: string[]
  AlertProps?: SchedulerAlertProps
  toolbarProps?: SchedulerToolbarProps
  onModeChange?: (mode: string) => void
  onDateChange?: (daysInMonth: number, date: Date) => void
  onSearchResult?: (
    result: SchedulerSearchResult | string | null | undefined
  ) => void
  onAlertCloseButtonClicked?: (event: MouseEvent) => void
}

type DateShift = (
  date: Date,
  duration: { months?: number; weeks?: number; days?: number }
) => Date

function SchedulerToolbar({
  events,
  today,
  date,
  switchMode,
  modes,
  AlertProps = {},
  toolbarProps = {},
  onModeChange,
  onDateChange,
  onSearchResult,
  onAlertCloseButtonClicked
}: SchedulerToolbarComponentProps) {
  const theme = useTheme()
  const t = useTranslator()

  const [mode, setMode] = useState<string>(switchMode || 'month')
  const [searchResult, setSearchResult] = useState<
    SchedulerSearchResult | string | null | undefined
  >()
  const [anchorMenuEl, setAnchorMenuEl] = useState<HTMLElement | null>(null)
  const [anchorDateEl, setAnchorDateEl] = useState<HTMLElement | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>(
    date || today || new Date()
  )
  const [daysInMonth, setDaysInMonth] = useState(getDaysInMonth(selectedDate))

  const openMenu = Boolean(anchorMenuEl)
  const openDateSelector = Boolean(anchorDateEl)
  const dateFnsLocale = useContext(DateFnsLocaleContext)
  const normalizedMode = (mode || switchMode || 'month').toLowerCase()

  const allViewOptions = [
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

  // `modes` restreint le sélecteur et fixe son ordre. Les valeurs inconnues
  // sont ignorées ; une liste vide retombe sur les quatre vues.
  const requestedOptions =
    Array.isArray(modes) && modes.length > 0
      ? modes
          .map(value => allViewOptions.find(option => option.value === value))
          .filter((option): option is (typeof allViewOptions)[number] =>
            Boolean(option)
          )
      : []
  const viewOptions =
    requestedOptions.length > 0 ? requestedOptions : allViewOptions

  // Une vue retirée de `modes` ne doit pas rester sélectionnée.
  const activeMode = viewOptions.some(option => option.value === normalizedMode)
    ? normalizedMode
    : viewOptions[0].value
  const isDayMode = activeMode === 'day'
  const isWeekMode = activeMode === 'week'
  const isMonthMode = activeMode === 'month'

  const commonIconButtonProps = {
    size: 'medium',
    edge: 'start',
    color: 'inherit',
    'aria-label': t('menu')
  } as const

  const showDatePicker = toolbarProps.showDatePicker !== false
  const showSearchBar = toolbarProps.showSearchBar !== false
  const showSwitchModeButtons = toolbarProps.showSwitchModeButtons !== false
  const showOptions = toolbarProps.showOptions !== false

  const handleOpenMenu = (event: MouseEvent<HTMLElement>) => {
    setAnchorMenuEl(event.currentTarget)
  }

  const handleCloseMenu = () => {
    setAnchorMenuEl(null)
  }

  const handleOpenDateSelector = (event: MouseEvent<HTMLElement>) => {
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
  const handleChangeDate = (method: DateShift) => {
    if (typeof method !== 'function') {
      return
    }
    let options: { months?: number; weeks?: number; days?: number } = {
      months: 1
    }
    if (isWeekMode) {
      options = { weeks: 1 }
    }
    if (isDayMode) {
      options = { days: 1 }
    }
    const newDate = method(selectedDate, options)
    setDaysInMonth(getDaysInMonth(newDate))
    setSelectedDate(newDate)
  }

  const handleCloseAlert = (e: MouseEvent) => {
    onAlertCloseButtonClicked?.(e)
  }

  useEffect(() => {
    if (mode && onModeChange) {
      onModeChange(mode)
    }
    // eslint-disable-next-line
  }, [mode])

  useEffect(() => {
    onDateChange?.(daysInMonth, selectedDate)
    // eslint-disable-next-line
  }, [daysInMonth, selectedDate])

  useEffect(() => {
    onSearchResult?.(searchResult)
    // eslint-disable-next-line
  }, [searchResult])

  useEffect(() => {
    if (switchMode && switchMode !== mode) {
      setMode(switchMode)
    }
  }, [switchMode])

  // La date peut venir du parent : changement de mois par une vue, ou
  // `defaultDate` au premier rendu.
  useEffect(() => {
    if (date && date.getTime() !== selectedDate.getTime()) {
      setSelectedDate(date)
      setDaysInMonth(getDaysInMonth(date))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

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
                  aria-label={t('previous')}
                  onClick={() => handleChangeDate(sub as DateShift)}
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
                  aria-label={t('next')}
                  onClick={() => handleChangeDate(add as DateShift)}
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

                  if (
                    newValue &&
                    typeof newValue === 'object' &&
                    newValue.date
                  ) {
                    newDate =
                      newValue.date instanceof Date
                        ? newValue.date
                        : parse(newValue.date, 'yyyy-MM-dd', today)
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
                  value={activeMode}
                  onChange={(event: SelectChangeEvent) => setMode(event.target.value)}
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

            {showOptions && (
              <IconButton
                sx={{ ml: 1 }}
                onClick={handleOpenMenu}
                aria-label={t('options')}
                aria-haspopup="menu"
                aria-controls="scheduler-options-menu"
                aria-expanded={openMenu ? 'true' : undefined}
                title={t('options')}
                size="medium"
                edge="start"
                color="inherit"
              >
                <MoreVertIcon />
              </IconButton>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Menu
            id="scheduler-options-menu"
            open={openMenu}
            anchorEl={anchorMenuEl}
            onClose={handleCloseMenu}
            slotProps={{ list: { 'aria-label': t('options') } }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem
              onClick={() => {
                downloadEventsCsv(events)
                handleCloseMenu()
              }}
            >
              <ListItemIcon>
                <ArchiveIcon fontSize="small" />
              </ListItemIcon>
              <Typography variant="body2">{t('exportCsv')}</Typography>
            </MenuItem>
            <MenuItem
              onClick={() => {
                downloadEventsPdf(events)
                handleCloseMenu()
              }}
            >
              <ListItemIcon>
                <ArchiveIcon fontSize="small" />
              </ListItemIcon>
              <Typography variant="body2">{t('exportPdf')}</Typography>
            </MenuItem>
            <MenuItem
              onClick={() => {
                if (typeof window !== 'undefined') window.print()
                handleCloseMenu()
              }}
            >
              <ListItemIcon>
                <LocalPrintshopIcon fontSize="small" />
              </ListItemIcon>
              <Typography variant="body2">{t('print')}</Typography>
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

export default SchedulerToolbar
