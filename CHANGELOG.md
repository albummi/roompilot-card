# Changelog

## Unreleased (1.1.0 development)

- Extend global card surfaces and themes to RoomPilot-owned dialogs and inline submenus, with default-on inheritance, opt-out, low-performance fallback and an inert dialog preview.

- Optional FlexButton-inspired surface presets and themes, with global card and button settings.
- Cache editor schema generation and avoid unnecessary runtime allocations and resize scheduling.


## 1.0.1

Includes the 0.9.0 and 1.0.0 development features; see [release notes](docs/releases/v1.0.1.md).

- Expand native entity groups inside dialogs, with separate member controls, nested groups, live visible-member updates and per-element default expansion. Remove the redundant All lights row for a single native light group.

- Independent light slider visibility: brightness on by default; hue, saturation and color temperature off. Preserve legacy combined color config and offer the configurable dialog for a single light.

- Replace the browser color picker with inline rainbow hue and saturation sliders and a warm-to-cool temperature slider; preserve commit-only service calls.

- Reduce default row height from 40 to 32 px while preserving icon/text sizes and configured row heights. Explicitly size icon boxes independently of the row and regression-test the actual glyph size and unchanged text metrics.

- Pack the actual chip widths, eliminating empty fixed-grid space between neighboring buttons while preserving header anchors and submenu rows.

- Fix oversized chips, centered text and excess submenu arrow spacing; keep chip widths stable when opening menus.
- Populate automatic value/status source dropdowns from detected room entities, including late registry loading.

- Add Average and selected source display choices to numerical elements and custom buttons.

- Move submenu setup into the owning element, between Actions and Appearance.

- Targeted steady-state state updates instead of recomputing all card elements.
- Skip ordinary updates for offline device summaries; only availability changes affect the summary.
- Avoid grid recalculation for ordinary numeric changes; coalesce marquee measurements.
- Update open submenu rows in place, preserving focus and input targets.
- Optional `low_performance_mode` (Appearance, default off), disabling decorative animation and marquee while retaining controls, live values and power confirmation.
- Runtime regression coverage and same-runner performance comparison.

## 1.0.0

- Native Vacuum element with automatic/manual selection, status, battery/fan text, active-only visibility and individual supported controls (#5).
- Responsive inline submenus with up to five entries, configurable actions, active state and live entity values (#6). Expand inside the card rather than opening a modal popup.
- Complete YAML cookbook, responsive manual with mobile hamburger navigation, search and copyable examples.
- Four languages, updated regression tests, screenshots and marketing. Real Home Assistant/device tests remain open.

## 0.9.0

### Added
- Light groups: multiple manual selections, automatic area group preference, All lights and individual controls, brightness and color averages, count text and group double tap (#1).
- Multiple temperature, humidity and CO₂ sensors with valid-value averages and an individual readings dialog.
- `power_confirm_mode`: none, dialog, slide, numeric PIN or timed hold with a progress ring; conditional editor fields (#4).

### Fixed
- Custom buttons resolve their own entity for more-info and toggle, including tap, double tap and hold (#2).
- Room name can reserve the space it needs before row-1 icons are fitted (#3).

### Changed
- `name_width` defaults to `auto`; `fixed` keeps icon positions independent of the name.
- Automatic On/Off uses the selected light group. Explicit double-tap `none` removes the 250 ms waiting period.
- Four languages, mock regression tests, manual, screenshot and marketing scenarios updated. GitHub Actions runs the complete test suite.

### Migration
- Legacy `light_entity`, `temp_entity`, `humidity_entity`, `co2_entity` are read and migrated to `*_entities` on editor save.
- `name_span` without `name_width` is fixed. `power_confirm: true` is a dialog unless a new mode is set.
- Real Home Assistant and NSPanel Pro testing remains open; PIN is not authentication.

## 0.8.0
- **Renamed to RoomPilot** (`custom:roompilot-card`). The old type `custom:room-strip-card` keeps working.
- **Languages:** English, German, Spanish and Italian. One JSON file per language in `translations/`, taken from the Home Assistant language. Editor, dialogs and all texts use them.
- **Entity selection per element:** *Automatic* (area, plus include, minus exclude) or *Manual* (only the chosen entities).
- **Row 1:** icons can be placed in row 1 between name and On/Off button, aligned left, center or right. Everything else starts at row 2 by default.
- **Now playing** can be moved in *Order and rows* (for example to row 1). A paused player shows a pause icon and "Paused".
- **Display option** "Icon and text, without background" next to "Text, without background".
- **Alarms:** triggers *lower than*, *higher than*, *not between*, *true*, *false*, any attribute; display as icon, large icon, whole card, text, or combinations; text with placeholders.
- **On/Off button:** tapping the text shows what is on and off, only the button switches (with optional confirmation).
- PayPal donation link in the README and at the bottom of the editor.
- **Performance:** the light bar is drawn with `transform` (no layout per brightness change), cells are layout boundaries, dialogs only rebuild when their content changes and keep their scroll position. Measured in a test environment: about 190 layouts down to 30 while dimming.
- **Card picker:** the card description follows the Home Assistant language.
- `tools/test.py` runs all checks (build, languages, editor labels in four languages, layout, entity selection, alarms, now playing, dialogs, performance guard).

## 0.7.0
- Performance: the card only recalculates when a relevant entity changes, width comes from a ResizeObserver, no forced reflow on updates, shared area index.
- Fallbacks for browsers without `color-mix`.

## 0.6.x
- Zusatz-Buttons and alarms as lists in the editor (up to 5 each), order and rows section, visibility "only when active", Now playing row with marquee, batteries, offline devices, switches, shutters.

## 0.1.0 – 0.5.0
- First versions as *room-strip-card*: light bar, sensors, windows/doors, locks, custom buttons, grid, visual editor.

### 1.1.0 development – review corrections

- Configure surface styles and themes only in global Appearance; remove per-element surface overrides.
- Increase visual separation between glass, shadow, accent and accent shadow; preserve state colors and geometry.
