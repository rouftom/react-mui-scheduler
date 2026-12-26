<p style="text-align: center;"><a href="" target="_blank"><img alt="" style="text-align: center;" src="https://user-images.githubusercontent.com/12144793/166131609-62c6fa1d-c8fc-4147-8adc-78260836b94b.gif"></a></p>

<!-- ![month-mode-preview.png](https://user-images.githubusercontent.com/12144793/166131609-62c6fa1d-c8fc-4147-8adc-78260836b94b.gif "Month mode preview") -->

<h1 style="text-align: center;">📅 React Material Scheduler</h1>
<p style="text-align: center;">developed with <a target="_blank" href="https://mui.com">@mui v9</a> </p>

<p style="text-align: center;">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue.svg">
  <img alt="GitHub release (latest by date)" src="https://img.shields.io/github/v/release/rouftom/react-mui-scheduler">
  <img alt="GitHub code size in bytes" src="https://img.shields.io/github/languages/code-size/rouftom/react-mui-scheduler">
  <img alt="Snyk Vulnerabilities for GitHub Repo" src="https://img.shields.io/snyk/vulnerabilities/github/rouftom/react-mui-scheduler">
</p>

---

React mui scheduler is a React component based on @mui v9 (React 18/19) that allows you to manage data in a calendar.
<p><a href="https://rouftom.github.io/react-mui-scheduler-demo/" target="_blank">Demo here</a></p>

## 🚀 Installation

```nodejs
  npm install react-mui-scheduler
```

## 💻 Usage

```javascript
import React, { useState } from 'react'
import ReactDOM from 'react-dom'
import Scheduler from 'react-mui-scheduler'

function Wrapper() {
  const [state] = useState({
    options: {
      transitionMode: 'zoom', // or fade
      startWeekOn: 'mon', // or sun
      defaultMode: 'month', // or week | day | timeline
      minWidth: 540,
      maxWidth: 540,
      minHeight: 540,
      maxHeight: 540
    },
    alertProps: {
      open: true,
      color: 'info', // info | success | warning | error
      severity: 'info', // info | success | warning | error
      message: "🚀 Let's start with awesome react-mui-scheduler 🔥 🔥 🔥",
      showActionButton: true,
      showNotification: true,
      delay: 1500
    },
    toolbarProps: {
      showSearchBar: true,
      showSwitchModeButtons: true,
      showDatePicker: true,
      showOptions: true
    }
  })

  const events = [
    {
      id: 'event-1',
      label: 'Medical consultation',
      groupLabel: 'Dr Shaun Murphy',
      user: 'Dr Shaun Murphy',
      color: '#f28f6a',
      startHour: '04:00 AM',
      endHour: '05:00 AM',
      date: '2022-05-05',
      createdAt: new Date(),
      createdBy: 'Kristina Mayer'
    },
    {
      id: 'event-2',
      label: 'Medical consultation',
      groupLabel: 'Dr Claire Brown',
      user: 'Dr Claire Brown',
      color: '#099ce5',
      startHour: '09:00 AM',
      endHour: '10:00 AM',
      date: '2022-05-09',
      createdAt: new Date(),
      createdBy: 'Kristina Mayer'
    },
    {
      id: 'event-3',
      label: 'Medical consultation',
      groupLabel: 'Dr Menlendez Hary',
      user: 'Dr Menlendez Hary',
      color: '#263686',
      startHour: '13 PM',
      endHour: '14 PM',
      date: '2022-05-10',
      createdAt: new Date(),
      createdBy: 'Kristina Mayer'
    },
    {
      id: 'event-4',
      label: 'Consultation prénatale',
      groupLabel: 'Dr Shaun Murphy',
      user: 'Dr Shaun Murphy',
      color: '#f28f6a',
      startHour: '08:00 AM',
      endHour: '09:00 AM',
      date: '2022-05-11',
      createdAt: new Date(),
      createdBy: 'Kristina Mayer'
    }
  ]

  const handleCellClick = (event, row, day) => {
    // Do something...
  }

  const handleEventClick = (event, item) => {
    // Do something...
  }

  const handleEventsChange = item => {
    // Do something...
  }

  const handleAlertCloseButtonClicked = item => {
    // Do something...
  }

  return (
    <Scheduler
      locale="en"
      events={events}
      legacyStyle={false}
      options={state?.options}
      alertProps={state?.alertProps}
      toolbarProps={state?.toolbarProps}
      onEventsChange={handleEventsChange}
      onCellClick={handleCellClick}
      onTaskClick={handleEventClick}
      onAlertCloseButtonClicked={handleAlertCloseButtonClicked}
    />
  )
}

ReactDOM.render(<Wrapper />, document.querySelector('#yourComponentRootId'))
```

## Data structure

| Name       | Type     | Required | Details                                                      |
| ---------- | -------- | -------- | ------------------------------------------------------------ |
| id         | `string` | `true`   | unique id for every event                                    |
| label      | `string` | `true`   |                                                              |
| color      | `string` | `true`   | If not set, the primary color of the theme will be applied   |
| groupLabel | `string` | `true`   |                                                              |
| startHour  | `string` | `true`   | Hour string format with `HH:mm aaa`                          |
| endHour    | `string` | `true`   | Hour string format with `HH:mm aaa`                          |
| date       | `string` | `true`   | Date string, must be formatted with `yyyy-MM-dd` date format |

For more details about date formats, see [date-fns docs](https://date-fns.org/v2.24.0/docs/)

## Event duration

The week and day views anchor an event on the half-hour row that contains its
`startHour` and stretch the box over its real duration. A `04:00 AM` to
`06:00 AM` event therefore covers four rows instead of one.

- Overlapping events share the column width side by side.
- An event whose `endHour` is earlier than its `startHour` ends on the next day.
- `endDate` (`yyyy-MM-dd`) continues the event on every day it spans, with a
  `↳` prefix on the following days.
- Dragging an event keeps its duration and moves the end with the start.

## Props

| Name                      | Type    | Default | Description                                                      | Values                                         |
| ------------------------- | ------- | ------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| locale                    | string  | `en`    | This prop is used to set the locale of the scheduler             | `ar`, `de`, `en`, `es`, `fr`, `ja`, `ko`, `pt`, `zh` |
| messages                  | object  |         | Label overrides merged over the dictionary of `locale`           | any key of the locale files                    |
| events                    | object  |         | This prop sets event data                                        |                                                |
| defaultDate               | Date \| string | today | Date shown on the first render, as a `Date` or `yyyy-MM-dd` | any valid date |
| legacyStyle               | boolean | `false` | This prop allows to use the old display style                    | `false`, `true`                                |
| options                   | object  |         | This prop is used to set scheduler properties                    |                                                |
| alertProps                | object  |         | This prop is used to set scheduler properties                    |                                                |
| toolbarProps              | object  |         | This prop is used to set toolbar properties                      |                                                |
| onEventsChange            | event   |         | This event is fired when the event change occurs                 |                                                |
| onCellClick               | event   |         | This event is fired when a cell is clicked, even when it contains events |                                        |
| onTaskClick               | event   |         | This event is fired when a task is clicked                       |                                                |
| onModeChange              | event   |         | Fired when the user switches view, with `(mode, previousMode)`   |                                                |
| onDateChange              | event   |         | Fired when the user changes the date, with `(date, previousDate)` |                                               |
| onAlertCloseButtonClicked | event   |         | This event is fired when the close button of the alert component |                                                |

Labels are in English by default. Override any of them without retranslating
the rest:

```jsx
<Scheduler
  locale="en"
  messages={{ createEvent: 'New meeting', timeline: 'Roadmap' }}
/>
```

## Options

| Name           | Type   | Default | Description                                                                                 | Values                             |
| -------------- | ------ | ------- | ------------------------------------------------------------------------------------------- | ---------------------------------- |
| transitionMode | string | `zoom`  | This option is used to define the type of scheduler transition                              | `zoom`, `fade`, `slide`            |
| startWeekOn    | string | `mon`   | This option is used to set the start of the calendar week to Monday or Sunday               | `mon`, `sun`                       |
| defaultMode    | string | `week`  | This option allows you to define the type of view to display                                | `month`, `week`, `day`, `timeline` |
| modes          | array  | all     | Views offered in the selector, in that order; an excluded `defaultMode` falls back to the first entry | `['month', 'week', 'day', 'timeline']` |
| minWidth       | number | `540`   | Minimum width before the view scrolls horizontally; the view then fills the available width | `number`                           |
| maxWidth       | number | `540`   | This option allows you to define the maximum width of the container                         | `number`                           |
| minHeight      | number | `540`   | This option allows you to define the minimum height of the container                        | `number`                           |
| maxHeight      | number | `540`   | This option allows you to define the maximum height of the container                        | `number`                           |

The month, week and day views stretch to the width of their container
(`width: 100%`); the month view keeps seven equal columns. A `minWidth` below
the container width therefore only triggers a horizontal scroll on narrow
screens.

## alertProps

| Name             | Type    | Default                                                    | Description                                                                     | Values                                |
| ---------------- | ------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------- |
| open             | boolean | `true`                                                     | This option opens the notification Alert component                              | `true`, `false`                       |
| color            | string  | `info`                                                     | Alert notification color                                                        | `info`, `success`, `warning`, `error` |
| severity         | string  | `info`                                                     | Alert notification severity                                                     | `info`, `success`, `warning`, `error` |
| message          | string  | `🚀 Let's start with awesome react-mui-scheduler 🔥 🔥 🔥` | Alert notification message to display                                           | `string`                              |
| showActionButton | boolean | `true`                                                     | This option displays or not the action button on the Alert                      | `boolean`                             |
| showNotification | boolean | `true`                                                     | This option allows to display or not a notification when data change            | `boolean`                             |
| delay            | number  | `1500`                                                     | This option allows you to define the display delay in milliseconds of the Alert | `number`                              |

## toolbarProps

| Name                  | Type    | Default | Description                                                 | Values          |
| --------------------- | ------- | ------- | ----------------------------------------------------------- | --------------- |
| showSearchBar         | boolean | `true`  | Show or hide the search bar                                 | `true`, `false` |
| showSwitchModeButtons | boolean | `true`  | Show or hide the view mode switcher (icon + label `Select`) | `true`, `false` |
| showDatePicker        | boolean | `true`  | Show or hide the date picker buttons                        | `true`, `false` |
| showOptions           | boolean | `true`  | Show or hide the options menu (export CSV/PDF, print)        | `true`, `false` |

## Options menu and export

When `toolbarProps.showOptions` is not `false`, the toolbar renders an options
menu with **Export CSV**, **Export PDF** and **Print**. Exports happen in the
browser with no extra dependency:

```ts
import {
  eventsToCsv,
  eventsToPdf,
  downloadEventsCsv,
  downloadEventsPdf
} from 'react-mui-scheduler'

const csv = eventsToCsv(events) // RFC 4180, CRLF line endings
const pdf = eventsToPdf(events, { title: 'Agenda' }) // Uint8Array (A4, Helvetica)
downloadEventsCsv(events, 'agenda.csv')
downloadEventsPdf(events, { title: 'Agenda' }, 'agenda.pdf')
```

The PDF writer paginates long lists and approximates characters outside the
WinAnsi set (Latin accents are preserved). Labels of the menu follow the
scheduler locale (`options`, `exportCsv`, `exportPdf`, `print`) and can be
overridden through `messages`.

TypeScript declarations are bundled with the package (`dist/index.d.ts` and
`dist/index.d.cts`): `SchedulerProps`, `SchedulerEvent`, `EventEditorDialogProps`
and the export helpers are exported with their types.

## Event editor dialog

`Scheduler` never mounts the form itself: `EventEditorDialog` is exported so the
application decides when to open it and what to do with the result.

```jsx
import Scheduler, { EventEditorDialog } from 'react-mui-scheduler'

const [editor, setEditor] = useState(null)

<EventEditorDialog
  open={Boolean(editor)}
  event={editor?.task ?? null}
  defaultDate={editor?.defaultDate}
  locale="fr"
  onClose={() => setEditor(null)}
  onSubmit={draft => {
    // draft.date / draft.endDate (yyyy-MM-dd),
    // draft.startHour / draft.endHour (hh:mm AM/PM),
    // plus parsed draft.start / draft.end as Date
  }}
  onDelete={event => remove(event.id)}
/>
```

- each bound carries its own date and time (`type="date"` + `type="time"`), so
  an event can start one evening and end the next morning; the dialog is
  `fullWidth` and follows `maxWidth`;
- validation: non-empty label, real calendar date (`2026-02-31` is rejected),
  end strictly after start - messages come from the 9 bundled locales;
- hours accept `09:00`, `9:00 pm`, `09:00 AM` and `Date`; `onSubmit` returns the
  library display format (`hh:mm AM/PM`) and the parsed `Date`s;
- `slots.header`, `slots.fields` and `slots.footer` replace parts of the dialog
  with the full context (`fields`, `errors`, `setField`, `submit`, `cancel`,
  `t`, `event`);
- helpers are exported: `toDateInput`, `parseHourInput`, `formatHourInput`,
  `parseDateTimeInput`.

Date-based events are accepted too: a `Date` in `event.date` (month view) is
normalised for the input, so the same event can move between views.

Multi-day events carry `date` (first day) and `endDate` (last day): the month
grid shows the event on every day it covers, and the dialog pre-fills both
bounds from `event.start` / `event.end` when they are `Date`s.

## Methods

| Method                                                    | Params                                       | Type  | Description                                                          |
| --------------------------------------------------------- | -------------------------------------------- | ----- | -------------------------------------------------------------------- |
| `handleCellClick(event: Event, row: object, day: object)` | `event: Event`, `row: object`, `day: object` | Event | Triggered when you click on a cell                                   |
| `handleEventClick(event: Event, item: object)`            | `event: Event`, `item: object`               | Event | Triggered when you click on an event                                 |
| `handleEventsChange(item: object)`                        | `item: object`                               | Event | Triggers when a data update occurs                                   |
| `handleAlertCloseButtonClicked(item: object)`             | `item: object`                               | Event | Triggers when clicking on the close button of the notification alert |

## 😁 Authors

- Muller Roufaou ([rouftom](http://github.com/rouftom))

## 🤔 FAQ

- **Where can I find more documentation?**

  This library is a marriage of [@mui](http://mui.com/getting-started/usage/) and a React setup created with [React](https://fr.reactjs.org/). Either one would be a great place to start!

## 🙇‍♂️ Extra

    Do you like this library ? Buy me a coffee or support me with a star on Github

<a href="https://www.buymeacoffee.com/Lnp9rkM" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 40px !important;width: 180px !important;" ></a>


## 🔥 Some features to add in next releases

- ✅ Week, day and timeline mode switch view

- ✅ Option menu

- ✅ Export events as PDF and CSV

- ✅ Internationalization

- ✅ Typescript support

- ✅ Display style customization

## License

MIT (c) rouftom
