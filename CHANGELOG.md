

## 3.7.0

### Minor Changes

- 939c180: Les vues semaine et jour étirent chaque événement sur sa durée réelle : un
  rendez-vous de 04:00 à 06:00 occupe quatre lignes de 30 minutes au lieu d'une.
  Les événements qui se chevauchent partagent la colonne côte à côte, une fin
  antérieure au début se termine le lendemain, et le glisser-déposer conserve la
  durée.

## 3.6.1

### Patch Changes

- 96b3d39: `options.modes` respecte maintenant l'ordre demandé dans le sélecteur, au lieu
  de revenir à l'ordre historique. La vue par défaut reste la première de la
  liste.

## 3.6.0

### Minor Changes

- 0063c66: Nouveaux props de navigation : `defaultDate` choisit la date affichée au
  premier rendu, `onModeChange(mode, previousMode)` et
  `onDateChange(date, previousDate)` préviennent l'appelant quand l'utilisateur
  change de vue ou de date, et `options.modes` restreint le sélecteur aux vues
  demandées (`defaultMode` exclu retombe sur la première autorisée).
  
  Le clic sur une cellule du mois déclenche maintenant `onCellClick` même quand
  la cellule contient des événements, le clic sur l'événement restant réservé à
  `onTaskClick`. Les libellés japonais, allemands et arabes sont corrigés : les
  jours de la semaine ne sont plus des traductions automatiques (`3月`, `Diens`,
  `تزوج`). Les libellés de navigation `previous` et `next` sont ajoutés aux neuf
  dictionnaires et les flèches de la toolbar deviennent accessibles.

## 3.5.0

### Minor Changes

- 4da9664: Locale `pt` (portugais du Brésil) embarquée : `pt` et `pt-BR` sont acceptés, y
  compris pour le calendrier `date-fns`. Les traductions coréenne et chinoise
  sont corrigées : les libellés de jours issus d'un traducteur automatique
  (« 앉았다 », « 해 », « 三月 », « 海 ») sont remplacés par les vrais noms des
  jours. Les locales régionales comme `zh-CN` trouvent désormais leur `date-fns`
  au lieu de retomber sur l'anglais.

## 3.4.0

### Minor Changes

- e8905fd: Signale le jour courant et l'heure courante dans les vues semaine et jour : la
  date du jour est mise en avant dans l'en-tête et une ligne rouge avec une
  pastille marque l'instant présent dans sa colonne, rafraîchie toutes les 30
  secondes. Le repère suit `startHour`/`endHour` et disparaît quand aujourd'hui
  n'est pas affiché.

## 3.3.0

### Minor Changes

- 4fc0dae: Ajoute l'option menu de la barre d'outils (export CSV, export PDF et
  impression), les aides `eventsToCsv`, `eventsToPdf`, `downloadEventsCsv` et
  `downloadEventsPdf`, ainsi que les libellés `options`, `exportCsv` et
  `exportPdf` dans les huit dictionnaires. Le paquet passe entièrement en
  TypeScript : sources `.ts`/`.tsx`, déclarations générées par `tsdown` et
  suppression de la dépendance `prop-types`.

## 3.2.0

### Minor Changes

- 9c3a782: Traduit les libellés encore fixés dans les vues et la barre d'outils : nom
  accessible des tableaux, résumé d'une ligne de chronologie, actions du menu
  (lire, actualiser, exporter, imprimer) et fermeture. Les clés correspondantes
  existent dans les huit dictionnaires. Les intervalles horaires utilisent un
  trait d'union simple au lieu d'un tiret cadratin.

## 3.1.0

### Minor Changes

- 9c638ea: Affiche les participants d'un événement (`event.attendees`) en `AvatarGroup`
  dans la carte et les vues, avec pastilles d'initiales quand il n'y a pas de
  photo. En vue mois, le clic sur une tâche remonte enfin `onTaskClick` : il
  était commenté, seules les vues semaine et jour répondaient.
- 43b6472: Ajoute `EventEditorDialog` : formulaire contrôlé avec validation (titre, date
  réelle, fin postérieure au début), date et heure pour **chaque** borne (une
  tâche peut finir le lendemain), parsing des heures `09:00` / `9:00 pm` /
  `09:00 AM`, `Date` acceptée en entrée et slots `header` / `fields` / `footer`.
  `onSubmit` remonte `date`, `endDate`, `startHour`, `endHour` et les `Date`
  parsées. Les helpers `toDateInput`, `parseHourInput`, `formatHourInput` et
  `parseDateTimeInput` sont exportés.
  
  Remplace le `ToggleButtonGroup` Mois/Semaine/Jour/Chronologie par un `Select`
  non natif avec icône et texte, et ajoute les libellés du dialogue aux 8 locales.
  
  La vue mois affiche une tâche sur chaque jour couvert par `date` → `endDate`.
- Première version publiée sur MUI v9 et React 19 (jusqu'ici 3.0.0 n'était pas
  publiée, npm restant à 2.0.4) : `Hidden` remplacé par `sx display`, `Grid`
  `size`, `DateCalendar`/`AdapterDateFns` via `@mui/x-date-pickers` (plus de
  `@mui/lab`), `MenuListProps` → `slotProps.list`, timeline maison, i18n interne
  aux 8 locales (plus d'i18next ni de `localStorage`), `defaultProps` remplacés
  par la destructuration, build tsdown (ESM + CJS + types) et types publics
  manuels.

### Patch Changes

- 696455c: Recalcule la grille de la vue courante quand les événements changent : un
  événement créé, édité (nouvelle date de fin) ou supprimé apparaît ou disparaît
  sans attendre un changement de vue ou de date.
- 992b2f6: Corrige le débordement horizontal de la vue mois après le repli d'un panneau :
  la largeur d'un événement étiré sur plusieurs colonnes est exprimée en
  pourcentage de la cellule (bornée à sept colonnes) et recalculée quand la
  cellule change de taille, au lieu de rester un `width` en pixels calculé pour
  la largeur précédente.
# Change Log
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/)
and this project adheres to [Semantic Versioning](http://semver.org/).


## [2.0.4] - 2022-05-10

### Added


### Changed


### Fixed

- Fix current day display in month mode view

## [2.0.1] - 2022-05-03

### Added


### Changed


### Fixed

- Fix #5, Fix current day display in month view mode

## [2.0.1] - 2022-05-03

### Added


### Changed


### Fixed

- Fix week date change bug in toolbar


## [2.0.0] - 2022-05-01

### Added

- Add Internationalization. Languages availables are `ar`, `de`, `en`, `es`, `fr`, `ja`, `ko`, `zh`

- Resolves #2

### Changed

- Add new display style

### Fixed



## [1.2.6] - 2022-04-26

### Added

### Changed

- 📢 Update denpencies versions.

### Fixed

- Fix #3 Correct rendering of months that start on a Sunday and update of dependencies


## [1.2.0] - 2021-10-02

### Added

- 🥳 Day and Timeline mode switch view.

### Changed

- 📢 Update alert notification behavior.

### Fixed

- Drag and drop capability is now stable.


## [1.1.0] - 2021-09-29

### Added

### Changed

- Change date selector margin styles.

- Update date selector styles in toolbar

### Fixed

- Hide features not ready and fix readme.md typo.


## [1.0.0] - 2021-09-29

### Added

### Changed

- Fix readme.md and package.json typo.
- Update package name.

### Deprecated

### Removed

### Fixed

### Security
