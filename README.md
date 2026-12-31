<p align="center">
  <img src="docs/screenshots/link-preview.png" alt="RoomPilot – the room card for Home Assistant" width="720">
</p>

<p align="center">
  <img src="docs/roompilot-logo.svg" alt="RoomPilot logo" width="112" height="112">
</p>

<h1 align="center">RoomPilot</h1>
<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=albummi&amp;repository=roompilot-card&amp;category=plugin"><img src="https://my.home-assistant.io/badges/hacs_repository.svg" alt="Open RoomPilot in HACS"></a>
</p>

<p align="center"><b>The room card for Home Assistant.</b><br>A light bar in the color of your light, plus everything that matters in a room, in one card and fully configurable in the visual editor.</p>

<p align="center">
  <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Default-blue.svg" alt="HACS Default"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <a href="https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4"><img src="https://img.shields.io/badge/Donate-PayPal-00457C.svg?logo=paypal" alt="Donate with PayPal"></a>
</p>

<p align="center">
  <a href="https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4"><b>❤️ Support RoomPilot with a donation</b></a> &nbsp;·&nbsp;
  <a href="#configuration-reference"><b>📖 Configuration reference</b></a>
  &nbsp;·&nbsp;
  <a href="https://albummi.github.io/roompilot-card/"><b>🌐 Manual website</b></a>
</p>

---

## What is RoomPilot?

RoomPilot replaces a pile of tile cards or a hand-written button-card template with **one room card**. The card background fills like a progress bar with the brightness of the room light, in the color of the light. On top of it you get temperature, humidity, CO2, windows and doors, locks, switches, shutters, batteries, offline devices, a media player with a *Now playing* line, people, an On/Off button, your own buttons and alarms.

Everything is set up in the **visual editor**, no YAML needed. The card detects the entities of an **area** automatically, and you can include or exclude single entities.

![RoomPilot dark theme](docs/screenshots/card-hero-dark.png)

## What’s new in 1.0.1

This release includes the previously developed 0.9.0 and 1.0.0 features. See the [complete release notes](docs/releases/v1.0.1.md).

- **Expandable HA entity groups:** group rows retain their native controls; expand the chevron to control individual members, including nested groups. Collapsed by default; configure each element under Appearance → Show groups expanded. [Examples and limitations](docs/manual.md#expandable-entity-groups).

- Compact content-width chips are packed directly next to one another using the configured gap; no empty fixed-grid slots. Header alignment and explicit spans are preserved. Automatic display source dropdowns refresh when the entity registry becomes available.

- **Flexible numerical display:** Average or an individual source for temperature, humidity, CO₂, lights, covers, batteries and vacuums; average arbitrary compatible numeric entities in custom buttons. Sensor and light defaults retain averaging. Other groups keep the existing summary unless Average is selected. [Details and YAML](docs/manual.md#average-numeric-groups).

- **Element-local submenu editor:** open the relevant element and expand Submenus between Actions and Appearance; no separate top-level panel. Existing submenu YAML is unchanged.
- **Independent light sliders:** Light → Appearance: brightness (on by default), color, saturation and color temperature (off by default). Each can be enabled separately; unsupported controls remain hidden. [Settings and YAML](docs/manual.md#light-color-controls).

| Light dialog | Element editor |
|---|---|
| ![Color controls](docs/screenshots/dialog-light-colors.png) | ![Element-local submenu and color setting](docs/screenshots/editor-light-colors.png) |


- Faster steady-state updates: entity-to-element dependency tracking, layout recalculation only when required, and persistent submenu DOM nodes.
- Optional **Low Performance Mode** under Appearance. Disables decorative transitions, marquee, pulsing and menu animation; alarm visibility, live values and all control/confirmation functions stay intact.

```yaml
type: custom:roompilot-card
area: living
low_performance_mode: true
```

![Low performance mode editor](docs/screenshots/editor-low-performance.png)

[Complete low performance documentation](docs/manual.md#low-performance-mode) · [Performance chapter](docs/manual.md#performance) · [Full benchmark report](docs/performance-1.0.1.md).

### Runtime performance (measured)

Same-runner Chromium benchmark; 20 cards and 2,000 filler entities for state updates, six cards with 6× CPU slowdown for browser task and submenu tests.

| Metric | 1.0.0 | 1.0.1 Standard | 1.0.1 Low |
|---|---:|---:|---:|
| Light update (µs/card/update) | 72.94 | 9.73 | 11.03 |
| Layout-changing update (µs/card/update) | 162.18 | 81.00 | 80.07 |
| Total browser task time (ms) | 889 | 660 | 585 |
| Style recalculations (count) | 99 | 87 | 30 |
| Live submenu updates P95, 320px (ms) | 12.9 | 3.8 | 3.1 |

Standard reduces light-update processing by 86.7%; Low Performance Mode reduces total browser task time by another 11.4% vs. Standard. These are synthetic measurements against the 1.0.0 development baseline, not real NSPanel hardware results. See the [complete methodology and all measured values](docs/manual.md#performance).

## Facebook / release artwork

[German and English campaign texts and eight illustrated 4:5 feature images per language (1440 × 1800)](docs/marketing/README.md). Drafts for the 1.0.1 release; screenshots from the test harness and measured synthetic performance data.

## What’s new in 1.0.0

- **Robot vacuums:** automatic or manual selection, state, battery and fan speed; tap for individual start, pause, stop, dock, locate and supported fan controls.
- **Live submenus:** up to five shortcuts per element, custom button or alarm. A separate arrow expands an inline responsive menu with live values, active-state highlighting and Home Assistant actions; normal tapping is unchanged.

| Vacuum control | Live submenu | Submenu arrows |
|---|---|---|
| ![Vacuum](docs/screenshots/dialog-vacuum.png) | ![Live submenu](docs/screenshots/dialog-submenu.png) | ![Arrows](docs/screenshots/card-submenus.png) |

**[Open the complete manual website](https://albummi.github.io/roompilot-card/)** — responsive navigation, mobile menu and YAML examples for every function. The website follows the main branch; use the manual for your installed version.

### Included from 0.9.0

- **Light groups:** control all lights together or dim individual lights in the built-in overview; the bar reflects the average brightness and color of the lights that are on.
- **Sensor averages:** select multiple temperature, humidity or CO₂ sensors and tap the chip for their individual readings.
- **On/Off confirmation:** choose a dialog, slide, numeric PIN or hold with a progress ring to prevent accidental taps.
- **Room name:** choose full-name-first automatic sizing or fixed columns. Custom button actions now resolve their own entity.

| Light group | Sensor readings | Name width |
|---|---|---|
| ![Light group](docs/screenshots/dialog-light-group.png) | ![Sensor readings](docs/screenshots/dialog-sensor-group.png) | ![Automatic and fixed name width](docs/screenshots/card-name-width.png) |

| Slide to confirm | PIN keypad | Hold to confirm |
|---|---|---|
| ![Slide](docs/screenshots/dialog-slide-confirm.png) | ![PIN](docs/screenshots/dialog-pin-confirm.png) | ![Hold](docs/screenshots/card-hold-confirm.png) |

## What's new in 1.1.0 (development preview)

The published release remains 1.0.1 until the new version is approved. The [development PR](https://github.com/albummi/roompilot-card/pull/9) introduces:

- Six surface styles (Default, Frosted Glass, Shadow, Gradient, Accent, Accent Shadow) and five optional themes, configured centrally for the card and all buttons.
- RoomPilot dialogs and inline submenus inherit the global Card surface style and theme by default; disable via **Appearance → Apply design to dialogs** (`dialog_inherit_design: false`). Native Home Assistant and Browser Mod dialogs are unaffected. Low Performance Mode removes blur and reduces decorative shadows.
- Live, non-interactive card and dialog design preview, grouped element settings, conditional style controls and unified or separate spacing.
- Running alarm border with adjustable color, width, lap duration, segment length and glow; static fallback in Low Performance Mode and reduced-motion mode.
- Targeted rendering and editor optimizations, preserving all controls and existing YAML. No device-specific performance claim.

| Surface styles | Live design preview | Running alarm border |
|---|---|---|
| ![Styles](docs/screenshots/feature-surface-glass.png) | ![Preview](docs/screenshots/editor-preview.png) | ![Alarm border](docs/screenshots/feature-running-alarm-border.png) |

See the [surface styles](docs/manual.md#surface-styles-development), [live preview](docs/manual.md#live-design-preview) and [running border](docs/manual.md#running-alarm-border) documentation.

## Highlights

| | |
|---|---|
| 💡 **Light bar** | Fills with the mean brightness and color of the lights that are on (RGB, HS or color temperature); supports a group or one light. |
| 🌡️ **Sensors** | Temperature, humidity (also from `climate` entities) and CO2 with optional multiple-sensor averages and built-in CO2 warning colors. |
| 🪟 **Windows, doors, locks** | One summary icon each. Tap it for a list with the open ones first. Locks can be locked and unlocked right there. |
| 🔌 **Switches and shutters** | Summary icon plus a dialog with switches and up/stop/down buttons. |
| 🔋 **Batteries and offline devices** | Only shown when a battery is low (default 10 %) or a device is offline. |
| 🚨 **Alarms** | Up to 5, with triggers *lower than / higher than / not between / true / false*, any attribute and display as icon, large icon, whole card, text or a combination. |
| 🎵 **Now playing** | An own row *Now playing: App - Artist - Title* with a marquee, also when Apple TV only reports the app (e.g. Netflix). |
| ⏻ **On/Off button** | Switches several entities at once; confirmation can be none, dialog, slide, PIN or hold. Tapping its text shows what is on and off. |
| 🧩 **5 custom buttons** | Any icon, optional entity and any action (e.g. start the vacuum). |
| 🧱 **Responsive grid** | Fixed icon size and spacing. Wider card means more icons per row, narrow and tall means more rows. |
| 🧭 **Order and rows** | Drag and drop the order and choose the row of each icon. Row 1 can hold icons too, aligned left, center or right. |
| 🌍 **4 languages** | English, German, Spanish and Italian. One language file each, taken from your Home Assistant language. |

## Screenshots

### The card

| Light on | Light off | Light theme |
|---|---|---|
| ![Dark theme](docs/screenshots/card-hero-dark.png) | ![Light off](docs/screenshots/card-light-off.png) | ![Light theme](docs/screenshots/card-hero-light.png) |

### The light bar

The card background fills with the average brightness of the lights that are on, tinted with their average color. A single light's state determines the bar; the configurable light dialog is available for individual lights too.

![Light bar at 20, 50 and 100 percent](docs/screenshots/card-light-bar.png)

### Responsive layout and row 1

The same card at three widths: icon size and spacing stay fixed, a wider card shows more icons per row. Icons you move to row 1 sit between the name and the On/Off button. By default the name takes the space it needs first; icons that do not fit move to the next row.

| Responsive | Icons in row 1 (left, center, right) |
|---|---|
| ![Responsive](docs/screenshots/card-responsive.png) | ![Row 1](docs/screenshots/card-header-icons.png) |

### Display, text and visibility

| Display styles | What the text shows | Only show when active |
|---|---|---|
| ![Display styles](docs/screenshots/card-display-styles.png) | ![Text modes](docs/screenshots/card-text-modes.png) | ![Visibility](docs/screenshots/card-visibility-active.png) |

### Alarms and now playing

| Alarm display modes | Now playing |
|---|---|
| ![Alarm modes](docs/screenshots/card-alarm-modes.png) | ![Now playing](docs/screenshots/card-now-playing.png) |

### Dialogs

Tap a summary icon to see the details. Everything switchable can be switched right there.

| Windows / doors | Locks | Switches | Shutters |
|---|---|---|---|
| ![](docs/screenshots/dialog-openings.png) | ![](docs/screenshots/dialog-locks.png) | ![](docs/screenshots/dialog-switches.png) | ![](docs/screenshots/dialog-covers.png) |

| Batteries | Offline devices | On/Off list | Confirmation |
|---|---|---|---|
| ![](docs/screenshots/dialog-batteries.png) | ![](docs/screenshots/dialog-offline.png) | ![](docs/screenshots/dialog-power.png) | ![](docs/screenshots/dialog-confirm.png) |

### The visual editor

| General | One element | Entity selection |
|---|---|---|
| ![](docs/screenshots/editor-general.png) | ![](docs/screenshots/editor-element.png) | ![](docs/screenshots/editor-entities.png) |

| Custom buttons | Alarms | Order and rows | Appearance |
|---|---|---|---|
| ![](docs/screenshots/editor-buttons.png) | ![](docs/screenshots/editor-alarms.png) | ![](docs/screenshots/editor-order.png) | ![](docs/screenshots/editor-design.png) |

> The card images show the real card code in a test environment with mocked entities. The editor images are a simplified rendering made with the test harness in `tools/` (structure and labels are real, the look of Home Assistant is only imitated).

## Installation

### HACS (recommended)

RoomPilot is officially included in the [HACS default repository list](https://github.com/hacs/default/pull/17560). No custom repository is required.

[![Open RoomPilot in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=albummi&repository=roompilot-card&category=plugin)

1. Open HACS in Home Assistant and search for **RoomPilot**, or use the button above.
2. Open RoomPilot and select **Download**. Choose the latest stable release and confirm.
3. Refresh your browser or reload the Home Assistant companion app.
4. Edit a dashboard, add a card, select **RoomPilot**, and choose an area.

### HACS (add custom repository manually)

If RoomPilot is not yet visible in your HACS catalog, you can add it manually as a fallback:

1. Open HACS and select **⋮ → Custom repositories**.
2. Enter `https://github.com/albummi/roompilot-card` as the repository URL.
3. Select **Dashboard** (called *Lovelace* in older versions of HACS) as the category and click **Add**.
4. Search for **RoomPilot**, open it, and select **Download**.
5. Refresh your browser or reload the companion app and add RoomPilot to your dashboard.

If RoomPilot is already installed through HACS, do not install it a second time; continue updating your existing installation through HACS.

### Manual installation (without HACS)

1. Download `roompilot-card.js` from the [latest release](https://github.com/albummi/roompilot-card/releases/latest) and copy it to `config/www/`.
2. **Settings → Dashboards → ⋮ → Resources → Add**: URL `/local/roompilot-card.js`, type **JavaScript module**.
3. Hard refresh the browser.

> Coming from the earlier *room-strip-card*? The old type `custom:room-strip-card` keeps working, but remove the old resource and use `roompilot-card.js`.

## Quick start

Add a card, choose **RoomPilot**, pick an **area**. That is all. Or in YAML:

```yaml
type: custom:roompilot-card
area: living_room
```

A fuller example:

```yaml
type: custom:roompilot-card
area: living_room
name: Living room
header_align: right
power_confirm_mode: hold
power_confirm_seconds: 3
media_nowplaying: true
openings_exclude:
  - binary_sensor.garage_door
layout_rows:
  temp: 1
  humidity: 1
buttons:
  - icon: mdi:robot-vacuum
    entity: vacuum.roborock
    tap_action:
      action: perform-action
      perform_action: vacuum.start
      target:
        entity_id: vacuum.roborock
alarms:
  - entity: sensor.humidity_bathroom
    trigger: below
    value: 50
    show: card_text_icon
    icon: mdi:water-alert
    text: "Alarm, humidity is currently {sensor.humidity_bathroom}, limit is {limit}%"
```

## How it works

* **Row 1** always starts with the room icon and the name and ends with the On/Off button. Icons you move to row 1 sit in between (alignment: left, center, right).
* **Everything else** starts at row 2, one after the other, in the order you set in *Order and rows*. Each icon can get a fixed row.
* **Entity selection** per element group: **Automatic** (entities of the area, plus *include*, minus *exclude*) or **Manual** (only the entities you pick).
* **Visibility** per element: always, only when active (e.g. windows: only if one is open), or hidden.
* **Display** per element: icon, icon and text, text, icon and text without background, text without background.
* **Actions** per element: tap, double tap and hold with `more-info`, `navigate`, `toggle`, `perform-action`, `url` or `fire-dom-event` (for browser_mod popups).

Every option is listed in the [configuration reference](#configuration-reference); all screenshots are explained in [`docs/screenshots/README.md`](docs/screenshots/README.md).

## Complete illustrated manual

[Development manual (1.1.0)](docs/manual.md) · [Online documentation](https://albummi.github.io/roompilot-card/) · [Published releases](https://github.com/albummi/roompilot-card/releases). Every feature has a page with YAML, focused card screenshots and, where applicable, an interaction or editor screenshot. Key pages: [automatic grouping and averages](https://albummi.github.io/roompilot-card/#auto-grouping-and-averages), [display a value and open a different entity](https://albummi.github.io/roompilot-card/#display-value-open-other-entity), [power confirmations](https://albummi.github.io/roompilot-card/#onoff-button), [vacuum](https://albummi.github.io/roompilot-card/#robot-vacuums), [submenus](https://albummi.github.io/roompilot-card/#submenus), [field index](https://albummi.github.io/roompilot-card/#configuration-field-index).

## Configuration reference

All options can be set in the visual editor. In YAML, element options use the pattern `<element>_<option>`. Elements: `power`, `light`, `temp`, `humidity`, `co2`, `openings` (windows/doors), `locks`, `switches`, `covers`, `batteries`, `offline`, `vacuum`, `media`, `presence`.

### General

| Option | Default | Description |
|---|---|---|
| `area` | - | Area used for the name, the icon and automatic detection of entities. |
| `name`, `name_hide` | area name | Display name, or hide it. |
| `name_width` | `auto` | `auto` prioritizes the full name and moves overflowing row-1 icons; `fixed` reserves a fixed width. |
| `name_span` | 3 | Name width in columns, only in `fixed` mode. Existing `name_span` without `name_width` is treated as `fixed`. |
| `icon`, `icon_hide` | area icon | Room icon, or hide it. |
| `header_align` | `right` | Alignment of the icons in row 1: `left`, `center`, `right`. |
| `dialog_timeout` | 0 | Close dialogs automatically after this many seconds (0 = never). |
| `dialog_inherit_design` | `true` | Apply global card surface style/theme to RoomPilot dialogs and inline submenus; `false` restores the previous appearance. [Documentation](docs/manual.md#dialog-design). |
| `bar_tap_action`, `bar_double_tap_action`, `bar_hold_action` | Configurable light dialog | What a click on the card does. |
| `icon_tap_action`, `icon_double_tap_action`, `icon_hold_action` | Configurable light dialog | What a click on the room icon does. |

### Per element

| Option | Default | Description |
|---|---|---|
| `<element>_source` | `auto` | `auto` = entities of the area, `manual` = only the entities you pick. |
| `<element>_include` | - | Automatic mode: additional entities. |
| `<element>_exclude` | - | Automatic mode: entities of the area that are not used. |
| `<element>_entities` / `<element>_entity` | - | Manual mode: lists for `power`, `light`, `temp`, `humidity`, `co2`, `openings`, `locks`, `switches`, `covers`, `batteries`, `offline`, `vacuum`, `presence`; one entity for `media`. Legacy singular light/sensor keys are still read. |
| `<element>_visibility` | `always` (`active` for `batteries`, `offline`) | `always`, `active` (only when something is open, on, low, offline ...) or `hidden`. |
| `<element>_display` | `icon` (`icon_text` for light, temperature, humidity, CO2, windows, locks, people) | `icon`, `icon_text`, `text`, `text_plain` (text without background), `icon_text_plain` (icon and text without background). |
| `<element>_text_mode` | `value` | `value`, `title` (entity name), `entity` (state of `<element>_text_entity`), `manual` (`<element>_text`), `count_of` (2/3 on), `count_on` (2 on), `count_off` (1 off). |
| `<element>_span` | 1 (2 with text) | Width in columns. |
| `<element>_sort` | by state | Dialog sorting for `openings`, `locks`, `switches`, `covers`: `manual`, `alpha`, `state`, `recent`. |
| `<element>_tap_action`, `_double_tap_action`, `_hold_action` | `more-info` (summary icons open their dialog) | Any Home Assistant action: `more-info`, `navigate`, `toggle`, `perform-action`, `url`, `fire-dom-event`, `none`. |
| `power_confirm_mode` | `none` | `none`, `dialog`, `slide`, `code` or `hold`. Confirmation is for the round On/Off button, not its text. |
| `power_confirm_code` | - | Numeric PIN as a string, only in `code` mode. Plain text in the configuration; not a security feature. An absent/invalid PIN falls back to `dialog`. |
| `power_confirm_seconds` | 3 | Hold time in seconds (1–30), only in `hold` mode. |
| `power_confirm` | legacy | `true` is interpreted as `dialog` unless a new mode is explicitly set. |
| `batteries_limit` | 10 | Battery level (%) below which the battery icon appears. |
| `media_nowplaying`, `media_nowplaying_label` | false, "Now playing" | Show the extra row *Now playing: App - Artist - Title*. |

### Light groups and sensor averages

Automatic lighting uses an area light-group entity if one exists, otherwise the individual area lights; Include adds and Exclude removes candidates. Manual selection accepts `light_entities`. The chip is on if any selected light is on, and can display counts. Tap a group to control all lights or individual lamps; dimming sends a `light.turn_on` call with `brightness_pct` on release. Tap a lamp name for its native more-info (including color). Double tap toggles the entire group. Single lights also open the configurable RoomPilot dialog. Native more-info is available by tapping the lamp name or assigning a custom action. Legacy `light_color_control: true` remains compatible. An automatically configured On/Off button uses all selected lights.

Temperature, humidity and CO₂ accept `temp_entities`, `humidity_entities`, `co2_entities`. Automatic mode uses the first suitable area sensor (or climate fallback) plus Include, minus Exclude. Only valid numeric readings with compatible units contribute to the mean; tapping multiple selected sensors opens a list with their values. Climate readings use `current_temperature` and `current_humidity`.

```yaml
type: custom:roompilot-card
area: living_room
name_width: auto
light_entities:
  - light.ceiling
  - light.reading
  - light.accent
temp_entities:
  - sensor.room_temperature
  - sensor.desk_temperature
power_confirm_mode: slide
```

### Robot vacuums

Use `vacuum_entities` to select one or several vacuums manually, or automatic area detection with Include and Exclude. The summary prioritizes error, cleaning, returning, paused, docked, idle. Active-only shows cleaning, returning and error. The text modes include battery and fan speed as well as state, name, manual text and counts. Tap opens individual controls, limited to supported features where the integration reports them.

### Submenus

Configure Submenus directly inside each built-in element, between Actions and Appearance, or inside custom buttons/alarms. Header submenus are in General, Now Playing under Media, shared alarm text under Alarms. YAML uses `<element>_submenu` or `buttons[i].submenu` / `alarms[i].submenu`. Up to five entries: `icon`, `label`, `entity`, `active_state`, `color`, `action`. A separate arrow expands a non-modal menu directly beneath the element row; the card grows and the remaining rows move down. The menu aligns toward its owner on wide cards and uses the available width on narrow cards. Entries show live entity values; optional exact state matching controls highlighting. It closes on action, outside tap, Escape or configured dialog timeout. No nested menus; the original tap action and built-in group dialogs remain unchanged.

```yaml
type: custom:roompilot-card
area: living_room
vacuum_entities:
  - vacuum.roborock
vacuum_text_mode: battery
vacuum_submenu:
  - label: Strong
    icon: mdi:robot-vacuum
    action:
      action: perform-action
      perform_action: vacuum.set_fan_speed
      target:
        entity_id: vacuum.roborock
      data:
        fan_speed: Strong
humidity_submenu:
  - label: Desk
    entity: sensor.humidity_desk
    action:
      action: more-info
```

See the [full manual](docs/manual.md) for individual examples of all supported elements, display modes, gestures, alarm types, confirmations and layout options.

### Custom buttons (`buttons`, up to 5)

`icon`, `entity` (optional, sets the state), `color` (when active), `visibility`, `display`, `text_mode`, `text_entity`, `text`, `span`, `tap_action`, `double_tap_action`, `hold_action`. Default tap opens more-info of the button entity, and entity-based custom actions use that same entity. Elements with a double-tap action wait 250 ms before executing a single tap.

### Alarms (`alarms`, up to 5)

| Option | Description |
|---|---|
| `entity`, `attribute` | The entity and optionally one of its attributes (for example `temperature`, `volume_level` in %). |
| `trigger` | `below`, `above` (with `value`), `outside` (with `from` and `to`), `true`, `false`. |
| `show` | `icon`, `icon_big`, `card`, `card_icon`, `card_text`, `card_text_icon`, `text`, `text_icon`. |
| `effect` | `pulse`, `static`, or `frame` (1.1.0 development). |
| `frame_width`, `frame_duration`, `frame_length`, `frame_glow` | Optional running-border width (1–10 px), lap duration (0.5–20 s), segment length (5–90%), and glow. Defaults 3, 3, 22, false. |
| `icon`, `color` | Alarm icon and color (default red). |
| `text` | Alarm text with placeholders `{value}`, `{limit}`, `{name}`, `{sensor.xyz}` (state) and `{sensor.xyz\|attribute}`. |
| `tap_action`, `double_tap_action`, `hold_action` | Actions of the alarm icon. |

### Order and rows

| Option | Description |
|---|---|
| `layout_order` | List of element ids in the order they are placed (set by drag and drop in the editor). Ids: `nowplaying`, `light`, `temp`, `humidity`, `co2`, `openings`, `locks`, `switches`, `covers`, `batteries`, `offline`, `vacuum`, `media`, `presence`, `btn1` to `btn5`, `alarm1` to `alarm5`. |
| `layout_rows` | Map of element id to row, for example `{temp: 1, nowplaying: 2}`. Row 1 sits between the name and the On/Off button, other rows start at 2. Not listed = automatic. |

### Appearance

| Option | Default | Description |
|---|---|---|
| `column_width` | 44 | Fixed column width in px. The number of columns follows the card width (0 = share the width). |
| `gap`, `gap_x`, `gap_y` | 6 | Spacing between icons in px. |
| `padding` | 10 | Inner padding in px (at least 4). |
| `radius` | theme | Corner radius in px. |
| `bar_opacity` | 0.35 | Opacity of the light bar. |
| `row_height`, `icon_size`, `name_size` | 32, 22, 15 | Sizes in px; explicit heights are preserved. |
| `columns` | 0 | Maximum number of columns (0 = as many as fit). |
| `grid_align` | `start` | `start`, `center`, `end` (with fixed column width). |
| `accent_fallback` | `255,183,77` | Bar color when the light has no color information (R,G,B). |

Surface options (1.1.0 development): `card_design_*` and `button_design_*` only. Suffixes: `style`, `theme`, `opacity`, `blur`, `shadow`, `accent`, `border`, `start`, `end`, `angle`. Default styling stays unchanged. Obsolete individual surface overrides from earlier development builds are ignored; element display modes, state colors and alarm colors remain configurable. `gap_mode` is editor-only; YAML uses `gap`, `gap_x`, `gap_y`.

### Popups with browser_mod

Light and sensor groups, windows/doors, locks, switches, shutters, batteries, offline devices and the On/Off list open a built-in dialog. To use your own popup card instead, give the element a `tap_action` of type `perform-action` with `browser_mod.popup`, or `fire-dom-event`:

```yaml
openings_tap_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.popup
    data:
      title: Windows
      content:
        type: entities
        entities:
          - binary_sensor.window_living_room
```

## Languages

The card, the editor and all dialogs use the language of your Home Assistant. Language files live in [`translations/`](translations): `en.json`, `de.json`, `es.json`, `it.json`. A native speaker can improve a file with a simple pull request. See [translations/README.md](translations/README.md). New languages are welcome: copy `en.json`, translate the values, and open a pull request.

## Upgrading from 0.8.0, 0.9.0 or 1.0.0

Update in HACS after the release is available, hard-refresh the browser (Ctrl+Shift+R), and clear the frontend cache in the companion app if necessary. Legacy `light_entity`, `temp_entity`, `humidity_entity`, and `co2_entity` remain supported and migrate to plural lists in the editor. Existing `name_span` alone is treated as fixed width; `power_confirm: true` remains a dialog. The old card type remains supported.

## Compatibility and status

* Works as a card in any dashboard view (masonry and sections). It needs a current Home Assistant; the editor uses the standard form components (expandable sections, action, color and attribute selectors).
* RoomPilot is checked by an automated test suite in a mocked Home Assistant (`python tools/test.py`). Real Home Assistant, HACS installation on a real instance and the Sonoff NSPanel Pro (Gen 2) have not been verified for the 1.1.0 development build. Editor screenshots are simulated; Spanish and Italian translations have not been reviewed by native speakers. Optional direct color controls are capability-dependent; native more-info remains available by tapping the lamp name; the PIN only prevents accidental taps. Please report anything that behaves differently on your system, ideally with your card YAML and the browser console output.
* Performance: the card only recalculates when one of its own entities changes, so it stays light on wall panels. Details in [`AGENTS.md`](AGENTS.md).

## Internal testing before merging

Open the pull request’s source branch and download the root `roompilot-card.js` (Raw/Download raw file), or use the Validate workflow artifact `roompilot-test-<commit SHA>` (extract the ZIP). Each commit must contain the rebuilt standalone JS; CI checks it against the source before uploading. The artifact is from the exact PR head, not a synthetic merge. Replace the existing file in Home Assistant and hard-refresh its frontend; no extra files or resources are needed. Do not approve or release until the required checks and real-device testing pass.

## Development

* Source: [organized fragments in `src/`](src/README.md), built in manifest order. `python tools/build.py` embeds all languages in one `roompilot-card.js`.
* Test harness, screenshots and benchmark: [`tools/`](tools/README.md).
* Architecture and decisions for contributors and AI agents: [`AGENTS.md`](AGENTS.md). A mini card is planned; its separate specification is not yet available.

## Support

RoomPilot is free and developed in spare time. If it makes your dashboard better, a small donation is very welcome:

<p align="center"><a href="https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4"><img src="https://img.shields.io/badge/Donate%20with-PayPal-00457C?style=for-the-badge&logo=paypal" alt="Donate with PayPal"></a></p>

Bugs and ideas: please open an [issue](https://github.com/albummi/roompilot-card/issues).

## Credits


[![Total Downloads](https://img.shields.io/github/downloads/albummi/roompilot-card/total?label=Total%20Downloads&color=blue)](https://github.com/albummi/roompilot-card/releases)
[![Latest Downloads](https://img.shields.io/github/downloads/albummi/roompilot-card/latest/total?label=Latest%20Downloads&color=green)](https://github.com/albummi/roompilot-card/releases/latest)

RoomPilot is an independent implementation, inspired by [navroom-card](https://github.com/smarthomebutbetter/navroom-card) (smarthomebutbetter), [status-card](https://github.com/xBourner/status-card) (xBourner) and [button-card](https://github.com/custom-cards/button-card) (RomRider). Icons in the test harness: Material Design Icons (Pictogrammers, Apache-2.0).

## License

[MIT](LICENSE)

