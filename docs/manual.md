# RoomPilot manual — 1.0.0

RoomPilot is a room card for Home Assistant. One card shows the light of a room as a colored bar and gathers everything else about the room in one place: temperature, humidity, CO2, open windows and doors, locks, switches, shutters, low batteries, offline devices, what is playing, who is there, alarms and your own buttons. Everything is set up in the visual editor, no YAML needed.

![RoomPilot card](screenshots/card-hero-dark.png)

## Installation

### With HACS (recommended)

1. In Home Assistant open **HACS**, then the menu (three dots) and **Custom repositories**.
2. Add `https://github.com/albummi/roompilot-card` with the category **Dashboard** (called *Lovelace* in older versions).
3. Search for **RoomPilot**, install it and reload the browser (Ctrl+Shift+R) or restart the companion app.

### Manually

1. Download `roompilot-card.js` from the [latest release](https://github.com/albummi/roompilot-card/releases/latest) and copy it to `config/www/`.
2. Open **Settings, Dashboards, three dots, Resources** and add `/local/roompilot-card.js` as a **JavaScript module**.
3. Reload the browser.

### Update and old name

Update through HACS, or replace the file and hard-refresh the browser (Ctrl+Shift+R). If necessary, clear the frontend cache in the companion app. Legacy singular light/sensor entity keys remain valid; the editor migrates them to plural entity lists. `name_span` without `name_width` means fixed width; `power_confirm: true` means dialog confirmation. Dashboards that still use the old type `custom:room-strip-card` keep working; new cards use `custom:roompilot-card`.

## Quick start

1. Edit a dashboard, **Add card**, search for **RoomPilot**.
2. Pick the **Area** under *General*. The card now detects the light, sensors, windows, locks and more of that area by itself.
3. Open the sections of the editor to adjust what you want. Defaults are already filled in; only changes are saved.

Minimal YAML:

```yaml
type: custom:roompilot-card
area: living_room
```

![The editor, General section](screenshots/editor-general.png)

## How the card is laid out

### Row 1 and the other rows

Row 1 is fixed: **room icon and name on the left, the On/Off button on the right**. Everything else starts in row 2 and follows the order you set in **Order and rows**. In that section you can drag elements (or use the arrows) and give each one a row: *Auto* means one after the other, *Row 1* moves it into the first row, *Row 2 to 8* pins it to that row.

![Order and rows](screenshots/editor-order.png)

Icons in row 1 sit between the name and the On/Off button. Their alignment (**left, center, right**) is set under *General*. Under *General → Name width*, `auto` (default) measures the full name first and moves icons that do not fit into the flow from row 2. A name longer than the entire available width may still be truncated. `fixed` reserves `name_span` columns (default 3), keeping row-1 icon positions independent of the name length. The width field appears only in fixed mode.

![Automatic name width (top) versus fixed width (bottom)](screenshots/card-name-width.png)

![Icons in row 1](screenshots/card-header-icons.png)

### Fixed spacing, more icons when wider

Icons have a fixed size (*column width*, default 44 px) and a fixed spacing. The number of columns follows the width of the card: a wide card shows more icons per row, a narrow tall card wraps them into more rows. Rows without anything in them disappear.

![Responsive layout](screenshots/card-responsive.png)

## The light bar

The card background fills from left to right with the mean brightness of the lights that are on, tinted with their mean color (RGB, HS or color temperature). Brightness uses the on lights that report a brightness value; if none report one, the bar is 100%. With every light off the bar is empty. Opacity and the fallback color are in *Appearance*.

![Light bar](screenshots/card-light-bar.png)

A tap on the card runs the *Click on the card* action (default: group overview for multiple lights, native more-info for one light). A tap on the room icon runs *Click on the room icon* with the same default.

## Elements

| Element | What it shows | Tap opens |
|---|---|---|
| Light | Group brightness or "Off", optional counts | Group overview or single-light more-info; double tap toggles the group |
| Temperature, humidity | Mean of valid selected sensor or `climate` readings | Sensor list, or more-info for one sensor (for `climate` the thermostat) |
| CO2 | Mean of valid readings; turns amber from 1000 ppm and red from 1500 ppm | Sensor list or more-info |
| Windows / doors | One icon: number of open ones | List dialog |
| Locks | One icon: all locked, all unlocked or some | List dialog with lock and unlock buttons |
| Switches | One icon: how many are on | List dialog with switches |
| Shutters | One icon: all closed or at least one open | List dialog with up, stop, down |
| Batteries | Appears when a battery is below the limit or unavailable | List sorted by level |
| Offline devices | Appears when a device of the area is offline | List sorted by last seen |
| Vacuum | Summary state, optional battery/fan/count | Individual vacuum controls |
| Media player | Playing, paused or idle | more-info |
| Now playing | An extra row with app, artist and title | more-info |
| People | Number of people or presence sensors that are active | more-info |
| On/Off button | Switches the lights or switches you choose | Switches; text opens a list |
| Custom buttons | Up to 5 buttons with your icon and action | Your action |
| Alarms | Up to 5 alarms, see below | more-info or your action |

### Light groups

Under *Light → Entity selection*, select Automatic or Manual. Automatic prefers an existing light-group entity in the area; otherwise all area lights form the group. Include adds additional lights, Exclude removes selected candidates. Manual uses the `light_entities` list. When the group contains multiple lights, tapping the chip, light bar or room icon opens the overview. **All lights** is at the top, with a toggle and brightness slider if any lamp is dimmable. Below it, each lamp has a toggle and, when supported, its own brightness slider. Tap a lamp name to open native more-info for color and other controls. Brightness changes are applied on release, not continuously while dragging. Double tap on the light chip turns all off if any are on; otherwise all turn on.

![Light group overview](screenshots/dialog-light-group.png)

The light chip can show the counts `count_of`, `count_on`, `count_off`. A single selected light, including a native light group entity, opens its native more-info as before. RoomPilot cannot create a native Home Assistant group helper itself.

### Sensor averages

Select several sensors with `temp_entities`, `humidity_entities` or `co2_entities`, or use Automatic with Include. The first suitable area sensor is the automatic base (a climate reading is a fallback for temperature/humidity); Exclude removes candidates. The displayed value is the mean of valid numeric readings in compatible units. Unknown and unavailable readings do not contribute; temperature values from climate entities use the current-temperature attribute, and humidity uses current humidity. Tapping the chip for several sensors opens a list; tapping a row opens native more-info. A single sensor continues to open more-info directly.

![Individual sensor readings](screenshots/dialog-sensor-group.png)

```yaml
light_entities:
  - light.ceiling
  - light.reading
temp_entities:
  - sensor.room_temperature
  - sensor.desk_temperature
```

### Robot vacuums

Open **Vacuum** in the editor. Automatic detection selects area vacuums, with Include and Exclude. Manual accepts multiple `vacuum_entities`. A single summary shows error first, then cleaning, returning, paused, docked or idle. Only-when-active means cleaning, returning or error. Choose state, battery, fan speed, title, counts or manual text. Battery/fan information depends on the integration.

Tap for each vacuum's Start, Pause, Stop, Dock, Locate and fan speed controls, if supported. Tap its name for native more-info. Configure custom tap/double-tap/hold actions as usual.

![Vacuum controls](screenshots/dialog-vacuum.png)

![Vacuum editor](screenshots/editor-vacuum.png)

### Submenus

Configure built-in elements in **Submenus** (one subsection per element). Custom buttons and alarms each have a separate submenu panel. Add up to five entries; each accepts icon, label, entity, exact active state, active color and action. The entity's formatted live state/value appears when available. With no action an entity opens more-info; with neither, the entry does nothing. Without exact state matching, ordinary active states are used. Unknown/unavailable never highlight.

The arrow opens the popup, while the parent retains its normal action, including group dialogs. The popup appears next to the element on wide screens and centered on narrow screens. It closes on outside tap, action, Escape or dialog timeout. It has no separate layout slot and no nested submenus.

![Submenu arrows](screenshots/card-submenus.png)

![Live submenu values](screenshots/dialog-submenu.png)

![Submenu editor](screenshots/editor-submenus.png)

### Media player and Now playing

The media player icon shows playing (blue), paused or idle. Switch on *Also show a Now playing row* to get an extra row *Now playing: App - Artist - Title*. A long text scrolls. If the player only reports the app (for example Apple TV with Netflix), the row shows *Now playing: Netflix*. When paused the icon changes to pause and the text starts with *Paused*. When nothing plays the row disappears and the icons move up. The row can be moved in *Order and rows*, for example into row 1.

![Now playing](screenshots/card-now-playing.png)

### On/Off button

The round button switches all chosen entities together (default: all selected area lights): if any is on it switches all off, otherwise all on. A tap on the **text** next to the button (for example "2/3 on") opens a list that shows what is on and off; each entry can be switched there. Confirmation applies to the round button, not the text or the individual list entries.

| `power_confirm_mode` | Behavior |
|---|---|
| `none` (default) | Switch immediately. |
| `dialog` | Ask with Cancel and Confirm. |
| `slide` | Drag the circular grip across at least 90% of the track. Release early to cancel. |
| `code` | Numeric keypad; dots show the PIN length. A correct PIN confirms automatically; a wrong one clears the input and shows an error. Keyboard digits, Backspace and Escape also work. |
| `hold` | Hold the round button until the progress ring fills; release early to cancel. |

`power_confirm_code` is a numeric PIN stored as a string (for example `"0123"`) in the configuration. An absent or invalid code falls back to a dialog. It prevents accidental taps only; it is **not a security feature**. `power_confirm_seconds` sets the hold duration (1–30 seconds, default 3). The editor shows only the fields applicable to the selected mode. Hold mode uses the power button’s configured tap action at completion rather than ordinary tap/double/hold gestures. Legacy `power_confirm: true` remains a dialog.

| Slide | PIN | Hold |
|---|---|---|
| ![](screenshots/dialog-slide-confirm.png) | ![](screenshots/dialog-pin-confirm.png) | ![](screenshots/card-hold-confirm.png) |

![Confirmation settings](screenshots/editor-confirmation.png)

![On/Off list and confirmation](screenshots/dialog-power.png)
![Confirmation](screenshots/dialog-confirm.png)

### Custom buttons

Add up to 5 buttons in the section **Custom buttons**. Each one has an icon, an optional entity (its state sets the color and the text) and any action. Default tap opens the button’s entity; tap, double tap and hold use that entity for more-info and toggle. If no entity and no action are set, the button does nothing.

```yaml
buttons:
  - icon: mdi:robot-vacuum
    entity: vacuum.roborock
    tap_action:
      action: perform-action
      perform_action: vacuum.start
      target:
        entity_id: vacuum.roborock
```

![Custom buttons in the editor](screenshots/editor-buttons.png)

## Choosing the entities

Every element group has an **Entity selection**:

* **Automatic** uses the entities of the area. Two extra fields appear: **Include** (entities that are added) and **Exclude** (entities of the area that are not used).
* **Manual** uses only the entities you pick. The include and exclude fields are hidden.

Light, temperature, humidity and CO₂ support multiple entities in Manual mode. For lights, Automatic prefers a native group or uses all area lamps; for sensors it picks the first suitable area sensor plus Include. Media player still selects one entity, with Include preferred. Configurations with selected entities but no mode are treated as manual. The legacy singular keys `light_entity`, `temp_entity`, `humidity_entity`, `co2_entity` are converted to plural lists when the editor saves.

![Entity selection](screenshots/editor-entities.png)

```yaml
openings_exclude:
  - binary_sensor.window_street     # in the area, but not shown
openings_include:
  - binary_sensor.garage_door       # not in the area, but shown
```

## Display, text and visibility

### Display

Each element can show: **icon only**, **icon and text**, **text only**, **text only without background** or **icon and text without background**. Without background the text sits directly on the card, like the room name.

![Display styles](screenshots/card-display-styles.png)

### What the text shows

*Value or state*, *entity name*, *state of another entity*, *manual text*, and for groups also counts: **active of total** (2/3 on), **active** (2 on) and **inactive** (1 off). The wording (on, off, open, closed ...) comes from the language of Home Assistant.

![Text modes](screenshots/card-text-modes.png)

### Visibility

For each element you choose **Always show**, **Only show when active** or **Hide**. "Active" means for example: a window is open, a lock is unlocked, a switch is on, a battery is low, a device is offline, someone is present. Batteries and offline devices are "only when active" by default.

![Only show when active](screenshots/card-visibility-active.png)

## Alarms

Add up to 5 alarms in the section **Alarms**. An alarm watches an entity (or one attribute of it, for example `temperature` or `volume_level`) and triggers when the value is

* **lower than** a limit,
* **higher than** a limit,
* **not between** two values,
* **true** (on, true, open ...) or
* **false** (off, false, closed ...).

When it triggers, you choose how it shows:

| Display | Effect |
|---|---|
| Icon in the grid | An icon appears |
| Large icon | The icon is larger than the others |
| Whole card | The card background lights up in the alarm color |
| Whole card and icon | Both |
| Whole card and text | The card lights up and a text row appears |
| Whole card, text and icon | Text row with icon, and the card lights up |
| Text only, text and icon | Only the text row (with icon) |

The effect is **pulsing** or **steady**. The color is yours (default red).

![Alarm display modes](screenshots/card-alarm-modes.png)

The alarm text can contain placeholders: `{value}` (current value), `{limit}` (the limit), `{name}` (entity name), `{sensor.xyz}` (state of any entity) and `{sensor.xyz|attribute}`.

```yaml
alarms:
  - entity: sensor.bathroom_humidity
    trigger: below
    value: 50
    show: card_text_icon
    icon: mdi:water-alert
    text: "Alarm, humidity is currently {value}, limit is {limit}%"
```

![Alarm in the editor](screenshots/editor-alarms.png)

## Dialogs

A tap on a summary icon opens a dialog with the details. Entries that can be switched can be switched right there.

| Windows and doors | Locks | Switches | Shutters |
|---|---|---|---|
| ![](screenshots/dialog-openings.png) | ![](screenshots/dialog-locks.png) | ![](screenshots/dialog-switches.png) | ![](screenshots/dialog-covers.png) |

| Batteries | Offline devices |
|---|---|
| ![](screenshots/dialog-batteries.png) | ![](screenshots/dialog-offline.png) |

* The sorting is *manual*, *alphabetical*, *by state* or *recently used* (not for batteries and offline devices, which have a fixed order).
* **Close dialogs automatically after (seconds)** under *General* closes every dialog after that time without use (0 = never).
* Batteries: the limit is a setting (default 10 %). Unavailable batteries are marked and listed first.
* Offline devices: a device of the area counts as offline when all its entities are unavailable. "Last seen" is the time of the last state change.

## Actions and popups

Almost every element has **tap**, **double tap** and **hold** actions. Defaults: tap opens more-info (summary icons and groups open their dialog), the light group toggles on double tap. Any element with a double-tap action waits 250 ms before the single-tap action is executed. Disable double tap with `none` to avoid that wait. You can choose any Home Assistant action: `more-info`, `navigate`, `toggle`, `perform-action`, `url`, `fire-dom-event` or `none`.

To open your own popup card with **browser_mod** instead of the built-in dialog, use `perform-action` with `browser_mod.popup` or `fire-dom-event`:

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

## Appearance

![Appearance in the editor](screenshots/editor-design.png)

| Option | Default | Meaning |
|---|---|---|
| `column_width` | 44 | Width of an icon cell in px; the number of columns follows the card width (0 = share the width) |
| `gap`, `gap_x`, `gap_y` | 6 | Spacing between icons |
| `padding` | 10 | Inner spacing (at least 4) |
| `radius` | theme | Corner radius |
| `bar_opacity` | 0.35 | Opacity of the light bar |
| `row_height`, `icon_size`, `name_size` | 40, 22, 15 | Sizes in px |
| `columns` | 0 | Maximum number of columns (0 = as many as fit) |
| `grid_align` | start | Alignment with fixed column width |
| `accent_fallback` | 255,183,77 | Bar color for lights without color information |

![Light and dark theme](screenshots/card-hero-light.png)

## Languages

The editor, the dialogs and the texts of the card follow the language of Home Assistant: **English, German, Spanish and Italian**. Every language is one file in `translations/` with the same keys. To correct or add a language, edit or copy `translations/en.json`, run `python tools/build.py` and open a pull request.

## Examples

**Living room with now playing, vacuum button and values in row 1**

```yaml
type: custom:roompilot-card
area: living_room
media_nowplaying: true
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
```

**Bathroom with a humidity alarm on the whole card**

```yaml
type: custom:roompilot-card
area: bathroom
alarms:
  - entity: sensor.bathroom_humidity
    trigger: above
    value: 70
    show: card_text_icon
    text: "Humidity {value}, please ventilate"
```

**Wall panel, compact, dialogs close by themselves**

```yaml
type: custom:roompilot-card
area: hallway
column_width: 40
gap: 4
padding: 6
dialog_timeout: 20
```


## Function-by-function YAML cookbook

Every block is a complete card configuration. Replace the example area and entity IDs with your own. The visual editor is the recommended alternative. Options can be combined in one card; do not repeat the `type` or `area` keys. Screenshots use fictional entities in the test harness.

### Room name and icon

Automatic name width prioritizes the room name. Fixed width uses `name_span`. Hide name or icon individually with `name_hide` or `icon_hide`.

```yaml
type: custom:roompilot-card
area: living_room
name: Living room
icon: mdi:sofa
name_width: auto
# name_width: fixed
# name_span: 3
name_hide: false
icon_hide: false
```

### Light group and light bar

Manual list; average brightness and color of on lights. Tap for individual dimming; double tap toggles the group. One light opens native more-info.

```yaml
type: custom:roompilot-card
area: living_room
light_entities:
  - light.ceiling
  - light.reading
  - light.accent
light_display: icon_text
light_text_mode: count_of
bar_opacity: 0.35
```

### Automatic entity selection

Auto uses area candidates with Include and Exclude. Manual selection is shown in other examples. Media uses a single entity; temperature/humidity use a preferred area sensor plus Include.

```yaml
type: custom:roompilot-card
area: living_room
light_source: auto
light_include:
  - light.desk
light_exclude:
  - light.decorative
openings_source: auto
openings_exclude:
  - binary_sensor.garage_door
```

### Temperature

Multiple valid readings are averaged; tap to see each. A climate entity contributes its current-temperature attribute.

```yaml
type: custom:roompilot-card
area: living_room
temp_entities:
  - sensor.room_temperature
  - climate.heating
temp_display: icon_text
```

### Humidity

Multiple valid humidity readings are averaged; climate current_humidity is also supported.

```yaml
type: custom:roompilot-card
area: living_room
humidity_entities:
  - sensor.desk_humidity
  - sensor.sofa_humidity
humidity_display: icon_text
```

### CO₂

Averages selected valid readings; built-in warning colors at 1000 and 1500 ppm.

```yaml
type: custom:roompilot-card
area: living_room
co2_entities:
  - sensor.co2_desk
  - sensor.co2_sofa
co2_display: icon_text
```

### Windows and doors

Shows open count; tap for list. Active-only hides when all are closed.

```yaml
type: custom:roompilot-card
area: living_room
openings_entities:
  - binary_sensor.window_living
  - binary_sensor.terrace_door
openings_visibility: active
openings_text_mode: count_of
openings_sort: state
```

### Locks

Tap lists locks and allows locking/unlocking.

```yaml
type: custom:roompilot-card
area: living_room
locks_entities:
  - lock.front_door
locks_display: icon_text
locks_sort: state
```

### Switches

Tap for individual toggle controls.

```yaml
type: custom:roompilot-card
area: living_room
switches_entities:
  - switch.tv_socket
  - switch.fan
switches_display: icon_text
switches_text_mode: count_of
switches_sort: manual
```

### Covers and shutters

Tap for open, stop and close; current position is shown when supplied.

```yaml
type: custom:roompilot-card
area: living_room
covers_entities:
  - cover.living_room
  - cover.terrace
covers_sort: alpha
```

### Low batteries

Shows batteries strictly below the threshold and unavailable batteries. Tap lists their readings.

```yaml
type: custom:roompilot-card
area: living_room
batteries_entities:
  - sensor.window_battery
  - sensor.remote_battery
batteries_limit: 20
batteries_visibility: active
```

### Offline devices

Automatic groups area devices whose entities are unavailable. Manual uses the chosen entity list; unknown is not the same as unavailable here.

```yaml
type: custom:roompilot-card
area: living_room
offline_source: manual
offline_entities:
  - sensor.motion
  - switch.socket
offline_visibility: active
```

### Presence

Counts active presence sensors and people at home.

```yaml
type: custom:roompilot-card
area: living_room
presence_entities:
  - binary_sensor.room_presence
  - person.alex
presence_display: icon_text
presence_text_mode: count_of
```

### Media player

Single media entity; shows its state. Tap for native controls.

```yaml
type: custom:roompilot-card
area: living_room
media_entity: media_player.apple_tv
media_display: icon_text
media_visibility: always
```

### Now Playing

Optional scrolling row with app, artist and title; hidden when nothing is playing.

```yaml
type: custom:roompilot-card
area: living_room
media_entity: media_player.apple_tv
media_nowplaying: true
media_nowplaying_label: Now playing
layout_rows:
  nowplaying: 2
```

### Vacuum summary and controls

Automatic by default; manual list can include several vacuums. Battery or fan text modes are optional, not mandatory. Default tap opens controls.

```yaml
type: custom:roompilot-card
area: living_room
vacuum_entities:
  - vacuum.roborock
  - vacuum.upstairs
vacuum_display: icon_text
vacuum_text_mode: battery
vacuum_visibility: always
# vacuum_text_mode: fan
# vacuum_visibility: active
```

### Vacuum direct action

Override the default tap with a native service call. Double tap and hold remain configurable.

```yaml
type: custom:roompilot-card
area: living_room
vacuum_tap_action:
  action: perform-action
  perform_action: vacuum.start
  target:
    entity_id: vacuum.roborock
vacuum_hold_action:
  action: perform-action
  perform_action: vacuum.return_to_base
  target:
    entity_id: vacuum.roborock
```

### On/Off group

The round button switches all chosen entities; text opens the individual list.

```yaml
type: custom:roompilot-card
area: living_room
power_entities:
  - light.ceiling
  - switch.tv_socket
power_display: icon_text
power_text_mode: count_of
power_confirm_mode: none
```

### Power confirmation — dialog

Standard confirmation dialog; legacy power_confirm: true is equivalent.

```yaml
type: custom:roompilot-card
area: living_room
power_entities:
  - light.ceiling
power_confirm_mode: dialog
```

### Power confirmation — slide

Drag the grip to confirm.

```yaml
type: custom:roompilot-card
area: living_room
power_entities:
  - light.ceiling
power_confirm_mode: slide
```

### Power confirmation — code

Numeric PIN stored in plain text, not authentication. Quote leading zeroes.

```yaml
type: custom:roompilot-card
area: living_room
power_entities:
  - light.ceiling
power_confirm_mode: code
power_confirm_code: '0123'
```

### Power confirmation — hold

Hold the button until the progress ring fills; release early cancels.

```yaml
type: custom:roompilot-card
area: living_room
power_entities:
  - light.ceiling
power_confirm_mode: hold
power_confirm_seconds: 3
```

### Custom buttons

Up to five. Entity drives display and default more-info. Any configured HA action may override tap, double tap or hold.

```yaml
type: custom:roompilot-card
area: living_room
buttons:
  - icon: mdi:lightbulb
    entity: light.desk
    display: icon_text
    tap_action:
      action: toggle
    hold_action:
      action: more-info
  - icon: mdi:movie
    tap_action:
      action: perform-action
      perform_action: scene.turn_on
      target:
        entity_id: scene.movie
```

### Submenu with live sensor readings

Up to five entries per element; optional entity displays its state or value. Normal tap is unchanged.

```yaml
type: custom:roompilot-card
area: living_room
humidity_submenu:
  - icon: mdi:water-percent
    label: Desk
    entity: sensor.desk_humidity
  - icon: mdi:water-percent
    label: Sofa
    entity: sensor.sofa_humidity
    action:
      action: more-info
```

### Submenu with scenes and active state

Exact matching highlights the entry; otherwise standard active states are used. Entries close the menu after actions.

```yaml
type: custom:roompilot-card
area: living_room
light_submenu:
  - label: Movie
    icon: mdi:movie
    entity: input_select.room_scene
    active_state: Movie
    color: blue
    action:
      action: perform-action
      perform_action: scene.turn_on
      target:
        entity_id: scene.movie
  - label: Desk light
    entity: light.desk
    active_state: 'on'
    action:
      action: toggle
```

### Custom button submenu and climate presets

Place submenu inside the button object. Same syntax applies inside each alarm.

```yaml
type: custom:roompilot-card
area: living_room
buttons:
  - icon: mdi:thermostat
    entity: climate.heating
    submenu:
      - label: Boost
        action:
          action: perform-action
          perform_action: climate.set_preset_mode
          target:
            entity_id: climate.heating
          data:
            preset_mode: boost
```

### Alarm below threshold

Triggers below a value; other triggers are above, outside, true and false. Up to five alarms.

```yaml
type: custom:roompilot-card
area: living_room
alarms:
  - entity: sensor.humidity
    trigger: below
    value: 35
    show: icon
    icon: mdi:water-alert
    color: red
    effect: pulse
```

### Alarm above threshold and text

Use placeholders for live values, name, limit and other entities. Static or pulsing effects are supported.

```yaml
type: custom:roompilot-card
area: living_room
alarms:
  - entity: sensor.temperature
    trigger: above
    value: 28
    show: card_text_icon
    text: 'Temperature {value}; limit {limit}'
    effect: static
```

### Alarm outside range

Triggers below from or above to; configure both bounds.

```yaml
type: custom:roompilot-card
area: living_room
alarms:
  - entity: sensor.humidity
    trigger: outside
    from: 40
    to: 65
    show: card
```

### Boolean alarms and attributes

True/false use recognized HA states; select an attribute if needed. Other display modes: icon_big, card_icon, card_text, text, text_icon.

```yaml
type: custom:roompilot-card
area: living_room
alarms:
  - entity: binary_sensor.water_leak
    trigger: 'true'
    show: icon_big
  - entity: binary_sensor.system_ready
    trigger: 'false'
    show: text_icon
    text: 'System not ready'
  - entity: climate.heating
    attribute: current_temperature
    trigger: below
    value: 15
    show: card_icon
```

### Display and text modes

Display: icon, icon_text, text, text_plain, icon_text_plain. Text: value, title, entity, manual, count_of/count_on/count_off for groups; battery/fan for vacuum.

```yaml
type: custom:roompilot-card
area: living_room
temp_display: text_plain
humidity_display: icon_text_plain
humidity_text_mode: entity
humidity_text_entity: sensor.desk_humidity
light_display: icon_text
light_text_mode: manual
light_text: Lighting
co2_display: icon
locks_display: text
```

### Visibility and width

Visibility always/active/hidden. `span` sets element columns.

```yaml
type: custom:roompilot-card
area: living_room
light_visibility: always
openings_visibility: active
media_visibility: hidden
temp_span: 2
```

### Order, rows and responsive layout

Use element IDs, btn1–btn5 and alarm1–alarm5. Row 1 is the header; rows 2–8 are optional fixed starting rows.

```yaml
type: custom:roompilot-card
area: living_room
layout_order:
  - temp
  - humidity
  - light
  - vacuum
  - nowplaying
layout_rows:
  temp: 1
  humidity: 1
  nowplaying: 3
header_align: center
column_width: 44
gap: 6
columns: 0
grid_align: start
```

### Appearance and sizing

All dimensions are in pixels except bar_opacity. Theme colors are used where possible.

```yaml
type: custom:roompilot-card
area: living_room
padding: 10
radius: 16
row_height: 40
icon_size: 22
name_size: 15
gap_x: 6
gap_y: 4
bar_opacity: 0.35
accent_fallback: '255,183,77'
```

### Gestures and navigation

Tap, double tap and hold support more-info, toggle, navigate, URL, perform-action, fire-dom-event and none. Explicit none disables double-tap delay.

```yaml
type: custom:roompilot-card
area: living_room
light_tap_action:
  action: more-info
light_double_tap_action:
  action: none
icon_tap_action:
  action: navigate
  navigation_path: /lovelace/living-room
bar_hold_action:
  action: url
  url_path: https://www.home-assistant.io/
```

### Browser Mod popup

Requires Browser Mod installed in HA. Uses a custom event, not the built-in popup.

```yaml
type: custom:roompilot-card
area: living_room
openings_tap_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.popup
    data:
      title: Windows
      content:
        type: entities
        entities:
          - binary_sensor.window_living
```

### Dialog timeout and sorting

0 disables automatic closing; positive seconds close after inactivity. Sort options depend on element; batteries and offline have fixed sorting.

```yaml
type: custom:roompilot-card
area: living_room
dialog_timeout: 20
openings_sort: state
locks_sort: alpha
switches_sort: recent
covers_sort: manual
```

### Languages and migration

English, German, Spanish and Italian are selected automatically from Home Assistant's language; no YAML language setting is required. Legacy singular light/sensor keys, `name_span`, `power_confirm` and `custom:room-strip-card` remain supported. Use the plural keys, `name_width` and `power_confirm_mode` in new configurations.


## Troubleshooting

* **The card is not found.** Check that the resource `/local/roompilot-card.js` is added as *JavaScript module* and reload the browser (Ctrl+Shift+R).
* **An element is missing.** Elements without an entity are hidden, and so are elements set to *Only show when active* while nothing is active. In *Automatic* mode check that the entity belongs to the area (entity or its device) and is not excluded.
* **The icons are too far apart.** Set *column width* (default 44) and *spacing*; with `column_width: 0` the columns share the whole width.
* **A tap on the light feels slow.** Elements with a double-tap action wait 250 ms for a second tap. Set the double tap action to *none* if you do not need it.
* **Something looks wrong.** Open an [issue](https://github.com/albummi/roompilot-card/issues) with the card YAML, your Home Assistant version and the browser console output.

## Compatibility and known limitations

The card is tested in the Chromium mock harness, not in a real Home Assistant installation or on the Sonoff NSPanel Pro (Gen 2). The editor screenshots imitate `ha-form`; the card screenshots are from the built card using fictional entities. HACS validation is automated; actual HACS installation should be checked after release. Spanish and Italian have not been checked by native speakers. Group color selection uses individual lamp more-info. PIN is an accidental-tap guard, not access control.

## Support

RoomPilot is free. If it makes your dashboard better, a small donation is very welcome.

[Donate with PayPal](https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4)

## Credits

Inspired by [navroom-card](https://github.com/smarthomebutbetter/navroom-card) (smarthomebutbetter), [status-card](https://github.com/xBourner/status-card) (xBourner) and [button-card](https://github.com/custom-cards/button-card) (RomRider). MIT license.
