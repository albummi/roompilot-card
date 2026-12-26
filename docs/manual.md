# RoomPilot manual — 1.0.0 (development)

RoomPilot is a room card for Home Assistant. Each function has its own chapter with a description, complete YAML example and screenshots. Use the menu or search to jump directly to a feature. The visual editor is an alternative to YAML; choose the corresponding element panel. Screenshots are from the actual card running with fictional Home Assistant entities in the browser test harness. Editor screenshots reproduce Home Assistant form controls approximately; they are not live Home Assistant captures.

![RoomPilot overview](screenshots/card-hero-dark.png)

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

## Elements

Choose a feature from the menu. Every element has a dedicated explanation, complete card YAML and screenshot. 

### Room name and icon {#room-name-and-icon}

Set a custom name and MDI icon, or use the selected area's name and icon. The name and icon can be hidden independently. Tap the icon to open the light details by default; override the icon action to navigate to a room dashboard.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
name: "Living room"
icon: "mdi:sofa"
name_hide: false
icon_hide: false
icon_tap_action:
  action: "navigate"
  navigation_path: "/lovelace/living-room"
name_width: "auto"
```

![Room name and icon: actual card in test environment](screenshots/feature-room-name-and-icon.png)

![Room name and icon: editor general.png](screenshots/editor-general.png)

![Room name and icon: card name width.png](screenshots/card-name-width.png)


### Light {#light}

Select one or several lights. A native group is preferred in automatic discovery; otherwise area lights are grouped. The bar averages brightness and color of on lights. Tap opens the group controls if more than one light is selected; double tap toggles the group.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_source: "manual"
light_display: "icon_text"
light_entities:
  - "light.living_room"
```

![Light: actual card in test environment](screenshots/feature-light.png)

![Light: card light bar.png](screenshots/card-light-bar.png)

![Light: dialog light group.png](screenshots/dialog-light-group.png)

**Manual light group**

```yaml
type: "custom:roompilot-card"
area: "living"
light_entities:
  - "light.ceiling"
  - "light.reading"
light_display: "icon_text"
light_text_mode: "count_of"
```


### Temperature {#temperature}

Shows the mean of valid selected temperature readings; unavailable or invalid values are excluded. Climate current_temperature is supported. Tap opens a list when multiple sources are selected, or native more-info for a single source.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_source: "manual"
temp_display: "icon_text"
temp_entities:
  - "sensor.temp"
```

![Temperature: actual card in test environment](screenshots/feature-temperature.png)

![Temperature: dialog sensor group.png](screenshots/dialog-sensor-group.png)

**Use a thermostat instead**

```yaml
type: "custom:roompilot-card"
area: "living"
temp_source: "manual"
temp_display: "icon_text"
temp_entities:
  - "climate.heating"
```


**Average a sensor and thermostat**

```yaml
type: "custom:roompilot-card"
area: "living"
temp_entities:
  - "sensor.temp"
  - "climate.heating"
temp_display: "icon_text"
```


### Humidity {#humidity}

Shows the mean of valid relative humidity readings. Climate current_humidity is supported. Tap opens a list when multiple sources are selected.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_source: "manual"
humidity_display: "icon_text"
humidity_entities:
  - "sensor.hum"
```

![Humidity: actual card in test environment](screenshots/feature-humidity.png)

![Humidity: dialog sensor group.png](screenshots/dialog-sensor-group.png)

**Use a climate entity**

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_source: "manual"
humidity_display: "icon_text"
humidity_entities:
  - "climate.heating"
```


**Average a sensor and thermostat**

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_entities:
  - "sensor.hum"
  - "climate.heating"
humidity_display: "icon_text"
```


### CO₂ {#co2}

Shows the mean of valid CO₂ readings. Amber from 1000 ppm, red from 1500 ppm. Tap opens a list when multiple sources are selected.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
co2_source: "manual"
co2_display: "icon_text"
co2_entities:
  - "sensor.co2"
```

![CO₂: actual card in test environment](screenshots/feature-co2.png)

![CO₂: dialog sensor group.png](screenshots/dialog-sensor-group.png)

**Average multiple CO₂ sensors**

```yaml
type: "custom:roompilot-card"
area: "living"
co2_entities:
  - "sensor.co2_desk"
  - "sensor.co2_sofa"
co2_display: "icon_text"
```


### Windows and doors {#windows-and-doors}

Combines binary sensors with door, window, opening or garage-door device classes into one indicator. Shows the open count; tap opens the details list, open entries first by default. Active visibility hides the element when all are closed.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
openings_source: "manual"
openings_entities:
  - "binary_sensor.window_terrace"
  - "binary_sensor.window_street"
  - "binary_sensor.door_terrace"
openings_display: "icon_text"
openings_text_mode: "count_of"
openings_visibility: "active"
openings_sort: "state"
```

![Windows and doors: actual card in test environment](screenshots/feature-windows-and-doors.png)

![Windows and doors: dialog openings.png](screenshots/dialog-openings.png)


### Locks {#locks}

Summarizes locked, unlocked and mixed states. The list dialog allows individual lock and unlock commands. Active-only visibility shows unlocked locks. State sorting prioritizes active entries.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
locks_source: "manual"
locks_entities:
  - "lock.front_door"
  - "lock.side_door"
locks_display: "icon_text"
locks_text_mode: "count_of"
locks_sort: "state"
```

![Locks: actual card in test environment](screenshots/feature-locks.png)

![Locks: dialog locks.png](screenshots/dialog-locks.png)


### Switches {#switches}

Shows how many switches are on. Tap opens the built-in list with individual controls. Use the count modes or choose icon-only display. Recent sorting is available.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
switches_source: "manual"
switches_entities:
  - "switch.tv_socket"
  - "switch.floor_lamp"
  - "switch.router"
switches_display: "icon_text"
switches_text_mode: "count_of"
switches_sort: "recent"
```

![Switches: actual card in test environment](screenshots/feature-switches.png)

![Switches: dialog switches.png](screenshots/dialog-switches.png)


### Covers and shutters {#covers-and-shutters}

Summarizes open and closed covers. Tap opens individual open, stop and close buttons; position is shown if the integration provides it. Select active visibility to show open covers only.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
covers_source: "manual"
covers_entities:
  - "cover.blind_left"
  - "cover.blind_right"
covers_display: "icon_text"
covers_text_mode: "count_of"
covers_sort: "alpha"
```

![Covers and shutters: actual card in test environment](screenshots/feature-covers-and-shutters.png)

![Covers and shutters: dialog covers.png](screenshots/dialog-covers.png)


### Low batteries {#low-batteries}

Monitors percentage sensors and binary low-battery sensors. Percentage readings strictly below the threshold, unavailable or unknown readings, and active binary low-battery sensors count as warnings. Default threshold is 10%; active-only visibility is the default. The dialog sorts unavailable first, then ascending battery level.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
batteries_source: "manual"
batteries_entities:
  - "sensor.batt_remote"
  - "sensor.batt_thermostat"
  - "sensor.batt_door"
batteries_limit: 20
batteries_display: "icon_text"
batteries_text_mode: "count_on"
batteries_visibility: "active"
```

![Low batteries: actual card in test environment](screenshots/feature-low-batteries.png)

![Low batteries: dialog batteries.png](screenshots/dialog-batteries.png)


### Offline devices {#offline-devices}

Automatic mode counts area devices whose known entities are all unavailable. Manual mode counts selected unavailable entities individually; unknown is not the same as unavailable. The dialog shows the last state-change time, not a network heartbeat. It is hidden when no issue is found by default.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
offline_source: "manual"
offline_entities:
  - "sensor.hall_temp"
  - "sensor.hall_batt"
offline_display: "icon_text"
offline_text_mode: "count_on"
offline_visibility: "active"
```

![Offline devices: actual card in test environment](screenshots/feature-offline-devices.png)

![Offline devices: dialog offline.png](screenshots/dialog-offline.png)


### Presence and people {#presence}

Counts selected presence/occupancy sensors in state on and people or trackers in state home. Automatic selection discovers area presence sensors; add people explicitly via Include or manual selection. The count is a count of active entities, not a deduplicated person count.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
presence_source: "manual"
presence_entities:
  - "binary_sensor.presence"
  - "person.anna"
presence_display: "icon_text"
presence_text_mode: "count_of"
```

![Presence and people: actual card in test environment](screenshots/feature-presence.png)




### Robot vacuums {#robot-vacuums}

New in 1.0.0. One summary for one or more vacuums, showing error, cleaning, returning, paused, docked or idle states. Tap opens individual controls, including start, pause, stop, return, locate and fan speed when supported. Active visibility includes cleaning, returning and error. The optional battery/fan text requires corresponding attributes.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_source: "manual"
vacuum_entities:
  - "vacuum.roborock"
vacuum_display: "icon_text"
vacuum_text_mode: "battery"
vacuum_visibility: "always"
```

![Robot vacuums: actual card in test environment](screenshots/feature-robot-vacuums.png)

![Robot vacuums: dialog vacuum.png](screenshots/dialog-vacuum.png)

![Robot vacuums: editor vacuum.png](screenshots/editor-vacuum.png)

**Direct action instead of opening controls**

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_entities:
  - "vacuum.roborock"
vacuum_tap_action:
  action: "perform-action"
  perform_action: "vacuum.start"
  target:
    entity_id: "vacuum.roborock"
vacuum_hold_action:
  action: "perform-action"
  perform_action: "vacuum.return_to_base"
  target:
    entity_id: "vacuum.roborock"
```


### Media player {#media-player}

Shows a selected media player's playing, paused or idle state. Playing uses the information color; tap opens the native player controls. Manual selection is a single media_player entity.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
media_source: "manual"
media_entity: "media_player.apple_tv"
media_display: "icon_text"
media_visibility: "always"
```

![Media player: actual card in test environment](screenshots/feature-media-player.png)




### Now playing {#now-playing}

Enable the optional scrolling row with app, artist and title. Paused playback uses the paused label; app-only metadata is also supported. When nothing plays the row disappears. Position it using layout_rows and customize its normal label.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
media_source: "manual"
media_entity: "media_player.apple_tv"
media_nowplaying: true
media_nowplaying_label: "Now playing"
layout_rows:
  nowplaying: 2
```

![Now playing: actual card in test environment](screenshots/feature-now-playing.png)

![Now playing: card now playing.png](screenshots/card-now-playing.png)


### On/Off button {#onoff-button}

The round button turns all chosen entities off if any is on, otherwise all on. The default group is the area's light. Tap the text next to the button to inspect and individually switch the entities without triggering the group command. Confirmation can protect the round button from accidental taps.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_source: "manual"
power_entities:
  - "light.living_room"
  - "switch.tv_socket"
  - "switch.router"
power_display: "icon_text"
power_text_mode: "count_of"
```

![On/Off button: actual card in test environment](screenshots/feature-onoff-button.png)

![On/Off button: dialog power.png](screenshots/dialog-power.png)


### Power confirmation — dialog {#power-confirmation-dialog}

A confirmation question appears before switching the group. The adjacent status text still opens the individual list. Legacy power_confirm: true remains supported.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_entities:
  - "light.living_room"
power_confirm_mode: "dialog"
```

![Power confirmation — dialog: actual card in test environment](screenshots/feature-power-confirmation-dialog.png)

![Power confirmation — dialog: dialog confirm.png](screenshots/dialog-confirm.png)


### Power confirmation — slide {#power-confirmation-slide}

New in 0.9.0. Drag the slider almost all the way across to confirm the group operation. Releasing early cancels.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_entities:
  - "light.living_room"
power_confirm_mode: "slide"
```

![Power confirmation — slide: actual card in test environment](screenshots/feature-power-confirmation-slide.png)

![Power confirmation — slide: dialog slide confirm.png](screenshots/dialog-slide-confirm.png)


### Power confirmation — PIN {#power-confirmation-code}

New in 0.9.0. Enter a numeric code to confirm the group operation. A wrong code does not execute the command. Quote leading zeros. The code is stored in the card config and is not authentication or access control.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_entities:
  - "light.living_room"
power_confirm_mode: "code"
power_confirm_code: "0123"
```

![Power confirmation — PIN: actual card in test environment](screenshots/feature-power-confirmation-code.png)

![Power confirmation — PIN: dialog pin confirm.png](screenshots/dialog-pin-confirm.png)


### Power confirmation — hold {#power-confirmation-hold}

New in 0.9.0. Press the round button until the progress ring fills; release early to cancel. Choose 1–30 seconds.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_entities:
  - "light.living_room"
power_confirm_mode: "hold"
power_confirm_seconds: 3
```

![Power confirmation — hold: actual card in test environment](screenshots/feature-power-confirmation-hold.png)

![Power confirmation — hold: card hold confirm.png](screenshots/card-hold-confirm.png)


### Custom buttons {#custom-buttons}

Add up to five buttons with your own icon, optional entity, color, visibility, display mode and action. The linked entity supplies the state and active color. Tap, double tap and hold can each run different actions. An action-only button works without an entity.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
buttons:
  - icon: "mdi:robot-vacuum"
    entity: "vacuum.roborock"
    display: "icon_text"
    tap_action:
      action: "perform-action"
      perform_action: "vacuum.start"
      target:
        entity_id: "vacuum.roborock"
```

![Custom buttons: actual card in test environment](screenshots/feature-custom-buttons.png)

![Custom buttons: editor buttons.png](screenshots/editor-buttons.png)


### Submenus {#submenus}

New in 1.0.0. Add up to five entries to an element; the separate arrow opens the menu while the normal tap remains unchanged. Entries show optional live entity values and active color; active_state matches an exact entity state. No nested menus. For custom buttons and alarms place submenu inside the item object.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_submenu:
  - label: "Humidity"
    icon: "mdi:water-percent"
    entity: "sensor.hum"
    action:
      action: "more-info"
  - label: "Temperature"
    icon: "mdi:thermometer"
    entity: "sensor.temp"
    action:
      action: "more-info"
```

![Submenus: actual card in test environment](screenshots/feature-submenus.png)

![Submenus: card submenus.png](screenshots/card-submenus.png)

![Submenus: dialog submenu.png](screenshots/dialog-submenu.png)

![Submenus: editor submenus.png](screenshots/editor-submenus.png)

**Custom button with submenu**

```yaml
type: "custom:roompilot-card"
area: "living"
buttons:
  - icon: "mdi:thermostat"
    entity: "climate.heating"
    submenu:
      - label: "Boost"
        action:
          action: "perform-action"
          perform_action: "climate.set_preset_mode"
          target:
            entity_id: "climate.heating"
          data:
            preset_mode: "boost"
```

## How the card is laid out

Configure element order, header alignment and responsive sizing.

### Order, rows and header alignment {#row-1-and-the-other-rows}

The first row contains the room icon, name and power button; other elements normally start in row 2. Drag or use arrows in Order and rows. layout_order uses internal IDs including temp, humidity, co2, openings, btn1–btn5 and alarm1–alarm5. layout_rows places elements in rows 1–8, subject to available space. Header alignment controls left/center/right.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
layout_order:
  - "temp"
  - "humidity"
  - "co2"
  - "light"
  - "openings"
layout_rows:
  temp: 1
  humidity: 1
  co2: 2
header_align: "right"
name_span: 3
name_width: "fixed"
```

![Order, rows and header alignment: editor order.png](screenshots/editor-order.png)

![Order, rows and header alignment: card header icons.png](screenshots/card-header-icons.png)


### Responsive layout {#fixed-spacing-more-icons-when-wider}

Fixed column width and gaps keep icon spacing consistent. A wider card fits more icons; narrower cards wrap to further rows. Empty rows disappear. columns is the maximum; 0 means automatic. column_width: 0 uses the older equal-width layout.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
column_width: 44
gap: 6
columns: 0
grid_align: "start"
```

![Responsive layout: card responsive.png](screenshots/card-responsive.png)

## The light bar

### Brightness and color {#light-bar-configuration}

The background fills left to right with brightness and uses RGB, HS or color temperature, otherwise the configured fallback color. Light off leaves the bar empty. Adjust bar_opacity or accent_fallback. The card background and room icon can have separate actions.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
bar_opacity: 0.35
accent_fallback: "255,183,77"
bar_tap_action:
  action: "more-info"
light_entities:
  - "light.living_room"
```

![The light bar: card light bar.png](screenshots/card-light-bar.png)

![The light bar: card light off.png](screenshots/card-light-off.png)

## Choosing the entities

### Automatic and manual entity selection {#automatic-entity-selection}

Every supported entity group offers automatic area discovery with optional Include and Exclude, or manual selection. Include may add entities outside the area. Exclude removes candidates. Existing configurations with explicit entity IDs and no source are interpreted as manual. Hidden and diagnostic entities are generally skipped except relevant battery/offline diagnostics.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
openings_source: "auto"
openings_include:
  - "binary_sensor.door_terrace"
openings_exclude:
  - "binary_sensor.window_street"
temp_source: "manual"
temp_entities:
  - "sensor.temp"
```

![Automatic and manual entity selection: editor entities.png](screenshots/editor-entities.png)

## Display, text and visibility

These options apply to each supported element.

### Display modes {#display}

Five modes: icon, icon_text, text, text_plain and icon_text_plain. Plain modes omit the chip background. These apply to supported elements and custom buttons.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_display: "text_plain"
humidity_display: "icon_text_plain"
co2_display: "icon"
locks_display: "text"
light_display: "icon_text"
```

![Display modes: card display styles.png](screenshots/card-display-styles.png)

![Display modes: card text plain.png](screenshots/card-text-plain.png)


### Text modes {#what-the-text-shows}

Choose value, title (entity name), entity (another entity's state), manual (your own text), or count_of, count_on and count_off for supported groups. The text modes for counts use translated state words. Text entity and custom text apply only with their corresponding mode.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_display: "icon_text"
temp_text_mode: "entity"
temp_text_entity: "sensor.outside"
humidity_display: "icon_text"
humidity_text_mode: "manual"
humidity_text: "Humidity"
switches_display: "icon_text"
switches_text_mode: "count_of"
```

![Text modes: card text modes.png](screenshots/card-text-modes.png)


### Visibility and element width {#visibility}

Visibility is always, active or hidden where offered by the editor. Active means open, on, unlocked, present, low battery or offline as appropriate. Temperature and humidity normally use always or hidden. An element without a matching entity may still be hidden. Set span to reserve columns.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
openings_visibility: "active"
media_visibility: "hidden"
temp_span: 2
humidity_visibility: "always"
```

![Visibility and element width: card visibility active.png](screenshots/card-visibility-active.png)

## Alarms

Create up to five conditional warnings; choose thresholds, text, colors, effects and display mode.

### Alarm below threshold {#alarm-below-threshold}

Up to five alarms. Triggers strictly below a numeric limit; for example humidity below 50%. Choose icon, large icon, card color, text or combined display; pulse or static effect.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "sensor.hum"
    trigger: "below"
    value: 50
    show: "card_text_icon"
    icon: "mdi:water-alert"
    effect: "static"
    text: "Humidity {value}, limit {limit}%"
```

![Alarm below threshold: actual card in test environment](screenshots/feature-alarm-below-threshold.png)

![Alarm below threshold: card alarms.png](screenshots/card-alarms.png)

![Alarm below threshold: editor alarms.png](screenshots/editor-alarms.png)


### Alarm above threshold {#alarm-above-threshold}

Triggers strictly above a numerical limit. This example uses CO₂, with an explicit limit of 800 ppm to show the warning using the demo data. Adapt thresholds for your use.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "sensor.co2"
    trigger: "above"
    value: 800
    show: "card_icon"
    effect: "static"
    icon: "mdi:molecule-co2"
```

![Alarm above threshold: actual card in test environment](screenshots/feature-alarm-above-threshold.png)

![Alarm above threshold: card alarm modes.png](screenshots/card-alarm-modes.png)


### Alarm outside range {#alarm-outside-range}

Triggers below from or above to; the boundary values themselves do not trigger. Set both limits.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "sensor.hum"
    trigger: "outside"
    from: 50
    to: 65
    show: "icon_big"
    effect: "static"
    icon: "mdi:water-alert"
```

![Alarm outside range: actual card in test environment](screenshots/feature-alarm-outside-range.png)

![Alarm outside range: card alarm modes.png](screenshots/card-alarm-modes.png)


### Boolean alarms and attributes {#boolean-alarms-and-attributes}

Use quoted 'true' or 'false' for supported state strings such as on/off, open/closed and locked/unlocked. Unknown is not treated as false. Watch an attribute instead of the state by selecting attribute. Alarm messages support {value}, {limit}, {name}, {sensor.xyz}, and {sensor.xyz|attribute}.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "binary_sensor.window_terrace"
    trigger: "true"
    show: "icon"
    effect: "static"
    icon: "mdi:window-open-variant"
  - entity: "climate.heating"
    attribute: "current_temperature"
    trigger: "below"
    value: 22
    show: "text_icon"
    text: "Heating: {value}"
    effect: "static"
```

![Boolean alarms and attributes: editor alarms.png](screenshots/editor-alarms.png)


### Alarm display and effects {#alarm-display-modes}

Display modes: icon, icon_big, card, card_icon, card_text, card_text_icon, text and text_icon. Pulse is the default; static is steady. Choose a color. If several alarms request a card background or text row, the first matching alarm of each kind wins.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "sensor.hum"
    trigger: "below"
    value: 50
    show: "card_text_icon"
    color: "red"
    effect: "static"
    text: "Humidity {value}"
```

![Alarm display and effects: card alarm modes.png](screenshots/card-alarm-modes.png)

## Dialogs

Built-in detail lists and controls.

### Dialog timeout and sorting {#dialog-timeout-and-sorting}

Built-in lists let you inspect devices and operate supported controls. dialog_timeout closes after inactivity; 0 disables automatic closing. Sorting modes are manual, alpha, state and recent for windows, locks, switches and covers. Batteries and offline lists have fixed sorting.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
dialog_timeout: 20
openings_sort: "state"
locks_sort: "alpha"
switches_sort: "recent"
covers_sort: "manual"
```

![Dialog timeout and sorting: dialog openings.png](screenshots/dialog-openings.png)

![Dialog timeout and sorting: dialog switches.png](screenshots/dialog-switches.png)

## Actions and popups

Customize tap, double tap and hold.

### Gestures and navigation {#gestures-and-navigation}

Tap, double tap and hold can use more-info, toggle, navigate, perform-action, url, fire-dom-event or none. Default light double tap toggles; default summary tap opens its dialog. Use the bar and icon prefixes for the card background and room icon.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_tap_action:
  action: "more-info"
light_double_tap_action:
  action: "none"
icon_tap_action:
  action: "navigate"
  navigation_path: "/lovelace/living-room"
bar_hold_action:
  action: "url"
  url_path: "https://www.home-assistant.io/"
```

![Gestures and navigation: editor element.png](screenshots/editor-element.png)

![Gestures and navigation: editor general.png](screenshots/editor-general.png)


### Browser Mod popup {#browser-mod-popup}

Requires Browser Mod installed in Home Assistant. Replace the default summary tap action with a Browser Mod fire-dom-event to show a custom card. This is an integration example, not a built-in RoomPilot dialog.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
openings_tap_action:
  action: "fire-dom-event"
  browser_mod:
    service: "browser_mod.popup"
    data:
      title: "Windows"
      content:
        type: "entities"
        entities:
          - "binary_sensor.window_terrace"
```

![Browser Mod popup: editor element.png](screenshots/editor-element.png)

## Appearance

Adjust styling and dimensions.

### Appearance and sizing {#appearance-and-sizing}

Set cell width, maximum columns, row height, icon and name size, padding, corner radius, gaps, grid alignment, light-bar opacity and fallback color. Pixel sizes are numerical; bar opacity ranges from 0 to 1. The Home Assistant theme supplies default colors and corner radius.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
column_width: 44
columns: 0
padding: 10
radius: 16
row_height: 40
icon_size: 22
name_size: 15
gap_x: 6
gap_y: 4
grid_align: "start"
bar_opacity: 0.35
accent_fallback: "255,183,77"
```

![Appearance and sizing: editor design.png](screenshots/editor-design.png)

![Appearance and sizing: card hero light.png](screenshots/card-hero-light.png)

## Languages

Language selection and migration.

### Languages and migration {#languages-and-migration}

RoomPilot follows Home Assistant's language: English, German, Spanish and Italian, with English fallback. No language YAML option is needed. The legacy type custom:room-strip-card continues to work; use custom:roompilot-card for new cards.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
```

![Languages and migration: dialog locks en.png](screenshots/dialog-locks-en.png)

![Languages and migration: dialog locks de.png](screenshots/dialog-locks-de.png)

![Languages and migration: dialog locks es.png](screenshots/dialog-locks-es.png)

![Languages and migration: dialog locks it.png](screenshots/dialog-locks-it.png)

## Examples

Combine these settings in a single card. Replace entity IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
media_nowplaying: true
layout_rows:
  temp: 1
  humidity: 1
openings_visibility: "active"
batteries_limit: 20
```

![Combined room card](screenshots/card-hero-dark.png)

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

