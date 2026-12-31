# RoomPilot manual — 1.1.0 development preview

**Development documentation for RoomPilot 1.1.0. The published stable version is 1.0.1.** Install a published version from [GitHub Releases](https://github.com/albummi/roompilot-card/releases). Older releases may not support all features described here.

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
3. Use Live design preview and Appearance to adjust the card, then Elements to configure individual devices (Room climate and Device monitoring group related elements). Custom buttons, Alarms and Order and rows are separate sections. Defaults are already filled in; only changes are saved.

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

Select one or several lights. A native group is preferred in automatic discovery; otherwise area lights are grouped. The bar averages brightness and color of on lights. Tap opens the configurable light controls for one or more lights; double tap toggles the group. See [automatic grouping](#automatic-light-grouping) and [average brightness and color](#light-average-and-controls). To enable direct color controls, see [optional color controls](#light-color-controls). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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


### Light — optional color and color temperature {#light-color-controls}

Since 1.0.1. Open Light → Dialog controls. Four independent switches control the sliders: Show brightness (default on), Show color (default off), Show saturation (default off), Show color temperature (default off). Each switch works independently for individual lights and groups, in normal and low performance mode. Color-capable lights (hs, xy, rgb, rgbw or rgbww) get the enabled inline rainbow hue or saturation slider, with a local preview and no browser color picker. Choosing a hue from zero saturation sets saturation to 100%; adjust saturation for pastel or white tones. Lights supporting color_temp get a warm-to-cool Kelvin slider within their advertised range. The All lights row sends colors only to available compatible lights; its Kelvin slider is shown only if their ranges overlap. Individual controls remain available for disjoint ranges. Changes use light.turn_on with rgb_color or color_temp_kelvin, without setting brightness, and are sent on commit rather than every input event. Adjusting color may turn on an off light. Unsupported and unavailable lights do not receive color commands. A single light also opens the configurable RoomPilot dialog; tapping the lamp name or assigning a more-info action still opens Home Assistant's native dialog. Legacy light_color_control: true enables all three optional color sliders unless their individual flags override it. Custom tap actions still take precedence. Low Performance Mode does not disable these controls.

**Example YAML**

```yaml
type: custom:roompilot-card
area: living
light_entities:
  - light.living_room
  - light.reading
  - light.accent
  - light.white
light_show_brightness: true
light_show_color: true
light_show_saturation: true
light_show_color_temperature: true
```

![Light dialog with optional color and Kelvin controls](screenshots/dialog-light-colors.png)

![Light editor with Submenus between Actions and Appearance and color toggle](screenshots/editor-light-colors.png)

### Temperature {#temperature}

Shows the mean of valid selected temperature readings; unavailable or invalid values are excluded. Climate current_temperature is supported. Tap opens a list when multiple sources are selected, or native more-info for a single source. See [temperature averaging](#temperature-average), [automatic sensor selection](#automatic-sensor-averaging) and [display a value but open another entity](#display-value-open-other-entity). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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

Shows the mean of valid relative humidity readings. Climate current_humidity is supported. Tap opens a list when multiple sources are selected. See [humidity averaging](#humidity-average) and [separate display and action targets](#independent-value-icon-and-target). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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

Shows the mean of valid CO₂ readings. Amber from 1000 ppm, red from 1500 ppm. Tap opens a list when multiple sources are selected. See [CO₂ averaging](#co2-average). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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

Summarizes locked, unlocked and mixed states. The list dialog allows individual lock and unlock commands. Active-only visibility shows unlocked locks. State sorting prioritizes active entries. A jammed lock uses a red alert icon. Mixed locked/unlocked uses a warning color. See [expandable entity groups](#expandable-entity-groups).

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

Shows how many switches are on. Tap opens the built-in list with individual controls. Use the count modes or choose icon-only display. Recent sorting is available. See [expandable entity groups](#expandable-entity-groups).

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

Summarizes open and closed covers. Tap opens individual open, stop and close buttons; position is shown if the integration provides it. Select active visibility to show open covers only. See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups).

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

Monitors percentage sensors and binary low-battery sensors. Percentage readings strictly below the threshold, unavailable or unknown readings, and active binary low-battery sensors count as warnings. Default threshold is 10%; active-only visibility is the default. The dialog sorts unavailable first, then ascending battery level. See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups).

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

Counts selected presence/occupancy sensors in state on and people or trackers in state home. Automatic selection discovers area presence sensors; add people explicitly via Include or manual selection. The count is a count of active entities, not a deduplicated person count. See [expandable entity groups](#expandable-entity-groups).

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

New in 1.0.0. One summary for one or more vacuums, showing error, cleaning, returning, paused, docked or idle states. Tap opens individual controls, including start, pause, stop, return, locate and fan speed when supported. Active visibility includes cleaning, returning and error. The optional battery/fan text requires corresponding attributes. See [states and counts](#vacuum-state-and-counts), [battery and fan](#vacuum-battery-and-fan-speed) and [direct actions](#vacuum-actions). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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

Shows a selected media player's playing, paused or idle state. Playing uses the information color; tap opens the native player controls. Manual selection is a single media_player entity. Active excludes off, standby, idle, unavailable and unknown. Paused counts as active.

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

Enable the optional scrolling row with app, artist and title. Paused playback uses the paused label; app-only metadata is also supported. When nothing plays the row disappears. Position it using layout_rows and customize its normal label. Metadata can include media_series_title if media_title is absent. The row can still appear in idle if metadata is provided.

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


### Power Button (On/Off) {#onoff-button}

The round button turns all chosen entities off if any is on, otherwise all on. The default group is the area's light. Tap the text next to the button to inspect and individually switch the entities without triggering the group command. Confirmation can protect the round button from accidental taps. See [none](#power-confirmation-none), [dialog](#power-confirmation-dialog), [slide](#power-confirmation-slide), [PIN](#power-confirmation-code), [hold](#power-confirmation-hold).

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


#### Power confirmation — none {#power-confirmation-none}

The round power button runs the default group toggle immediately: if any selected entity is on, all switch off, otherwise all switch on. The status text opens the individual control list instead. None is the default confirmation mode.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
power_entities:
  - "light.living_room"
  - "switch.tv_socket"
power_display: "icon_text"
power_text_mode: "count_of"
power_confirm_mode: "none"
```

![Power confirmation — none: actual card in test environment](screenshots/feature-power-confirmation-none.png)

![Power confirmation — none: dialog power](screenshots/dialog-power.png)


#### Power confirmation — dialog {#power-confirmation-dialog}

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


#### Power confirmation — slide {#power-confirmation-slide}

New in 0.9.0. Drag the slider almost all the way across to confirm the group operation. Releasing early cancels. Applies to both turning off and turning on with the default group action. The slider must reach at least 90% of its travel. Cancel or release early does not switch the group.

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


#### Power confirmation — PIN {#power-confirmation-code}

New in 0.9.0. Enter a numeric code to confirm the group operation. A wrong code does not execute the command. Quote leading zeros. The code is stored in the card config and is not authentication or access control. Applies to both turning on and off with the default group action. The keypad accepts digits and backspace; invalid or missing configuration falls back to the normal dialog.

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


#### Power confirmation — hold {#power-confirmation-hold}

New in 0.9.0. Press the round button until the progress ring fills; release early to cancel. Choose 1–30 seconds. Applies to both turning off and turning on. The circular progress ring fills while held; releasing early or cancelling resets progress. Other ordinary power gestures are not bound in hold mode.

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

Add up to five buttons with your own icon, optional entity, color, visibility, display mode and action. The linked entity supplies the state and active color. Tap, double tap and hold can each run different actions. An action-only button works without an entity. See [custom button configuration](#custom-button-display-and-action) and [custom button submenus](#submenu-custom-button). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups). See [expandable entity groups](#expandable-entity-groups).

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

New in 1.0.0. Add up to five entries to an element; the separate arrow opens the menu while the normal tap remains unchanged. Entries show optional live entity values and active color; active_state matches an exact entity state. No nested menus. For custom buttons and alarms place submenu inside the item object. See [live values](#submenu-live-values), [active colors](#submenu-active-states), [custom buttons](#submenu-custom-button) and [alarm and header submenus](#submenu-alarm-and-header). The arrow expands a responsive menu directly below the owning row inside the card. Other rows move down without being covered; the menu uses the available width on narrow displays and aligns toward its owner on wide displays. Rounded action rows follow the Home Assistant theme. There is no overlay, no modal dialog and no backdrop. Only one submenu per card is open. Tap the arrow again, choose an entry, tap outside, press Escape or use the configured dialog timeout to collapse it. Normal element tap still opens its usual details or configured action. In 1.0.1 each built-in element has its own expandable Submenus section between Actions and Appearance.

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

![Compact closed submenu arrow and left-aligned text](screenshots/card-compact-submenu.png)

![Expanded submenu on a narrow card](screenshots/dialog-submenu.png)

![Expanded submenu on a wide card](screenshots/card-submenu-wide.png)

![Expanded submenu in light theme](screenshots/card-submenu-narrow.png)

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

## Vacuum and submenu controls


### Vacuum state, active visibility and counts {#vacuum-state-and-counts}

Since 1.0.0. Auto detects area vacuum entities with Include/Exclude; Manual accepts a list. A multi-vacuum summary uses the highest-priority state: error, cleaning, returning, paused, docked, idle. Active-only shows cleaning, returning and error. The count modes show active/total, active or inactive. Unavailable vacuums have disabled controls.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_source: "manual"
vacuum_entities:
  - "vacuum.roborock"
  - "vacuum.upstairs"
vacuum_display: "icon_text"
vacuum_text_mode: "count_of"
vacuum_visibility: "active"
```

![Vacuum state, active visibility and counts: actual card in test environment](screenshots/feature-vacuum-state-and-counts.png)

![Vacuum state, active visibility and counts: interaction in test environment](screenshots/feature-vacuum-state-and-counts-interaction.png)




### Vacuum battery and fan speed {#vacuum-battery-and-fan-speed}

Since 1.0.0. Battery text mode lists reported battery_level values separated by slashes, not averaged. Fan shows unique reported fan_speed values; missing data displays a dash. Tap opens individual controls, including a fan dropdown when supported. Widen span for multiple values.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_entities:
  - "vacuum.roborock"
  - "vacuum.upstairs"
vacuum_display: "icon_text"
vacuum_text_mode: "battery"
vacuum_span: 4
```

![Vacuum battery and fan speed: actual card in test environment](screenshots/feature-vacuum-battery-and-fan-speed.png)

![Vacuum battery and fan speed: interaction in test environment](screenshots/feature-vacuum-battery-and-fan-speed-interaction.png)



**Display fan speed**

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_entities:
  - "vacuum.roborock"
  - "vacuum.upstairs"
vacuum_display: "icon_text"
vacuum_text_mode: "fan"
vacuum_span: 4
```


### Vacuum controls and direct commands {#vacuum-actions}

Since 1.0.0. The default popup exposes start, pause, stop, return to base and locate based on supported_features. If features are absent, commands are offered; fan selection also requires fan_speed_list. Tap the vacuum name for native more-info. Override tap to call a service directly; separate double-tap and hold actions are optional. Example: start on tap and return to base on hold. See [expandable entity groups](#expandable-entity-groups).

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
vacuum_entities:
  - "vacuum.roborock"
vacuum_display: "icon_text"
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

![Vacuum controls and direct commands: actual card in test environment](screenshots/feature-vacuum-actions.png)

![Vacuum controls and direct commands: interaction in test environment](screenshots/feature-vacuum-actions-interaction.png)

![Vacuum controls and direct commands: dialog vacuum](screenshots/dialog-vacuum.png)


### Submenus — live readings and separate actions {#submenu-live-values}

Since 1.0.0. In 1.0.1, open the relevant element in the visual editor (for example Light or Humidity), expand Submenus between Actions and Appearance, then choose Add entry. There is no separate top-level Submenus panel. Up to five entries support icon, label, entity, active_state, color and action. The arrow expands an inline menu while normal tap remains unchanged. Linked entity supplies live value and default more-info when no action is configured. Labels fall back to the entity name. An explicit action target can open a different entity. The menu closes after action, outside click, Escape or inactivity timeout. No nested menus. The arrow expands a responsive menu directly below the owning row inside the card. Other rows move down without being covered; the menu uses the available width on narrow displays and aligns toward its owner on wide displays. Rounded action rows follow the Home Assistant theme. There is no overlay, no modal dialog and no backdrop. Only one submenu per card is open. Tap the arrow again, choose an entry, tap outside, press Escape or use the configured dialog timeout to collapse it. Normal element tap still opens its usual details or configured action.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_entities:
  - "sensor.hum"
humidity_display: "icon_text"
humidity_submenu:
  - label: "Desk humidity"
    icon: "mdi:water-percent"
    entity: "sensor.hum"
  - label: "Heating controls"
    icon: "mdi:thermometer"
    entity: "sensor.temp"
    action:
      action: "more-info"
      entity: "climate.heating"
```

![Submenus — live readings and separate actions: actual card in test environment](screenshots/feature-submenu-live-values.png)

![Submenus — live readings and separate actions: interaction in test environment](screenshots/feature-submenu-live-values-interaction.png)

![Submenus — live readings and separate actions: editor submenus](screenshots/editor-submenus.png)


### Submenus — scenes, active states and colors {#submenu-active-states}

Since 1.0.0. active_state matches the exact entity state (case sensitive). Otherwise standard active states such as on, open, playing, cleaning, heat and home are used. Color applies only when active; inactive items are muted. A scene selector can supply the state while an action calls scene.turn_on. An action-only entry works without a linked entity and has no live value.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_entities:
  - "light.living_room"
light_submenu:
  - label: "Movie"
    icon: "mdi:movie"
    entity: "input_select.room_scene"
    active_state: "Movie"
    color: "blue"
    action:
      action: "perform-action"
      perform_action: "scene.turn_on"
      target:
        entity_id: "scene.movie"
  - label: "Desk lamp"
    icon: "mdi:lightbulb"
    entity: "light.desk"
    active_state: "on"
    color: "orange"
    action:
      action: "toggle"
```

![Submenus — scenes, active states and colors: actual card in test environment](screenshots/feature-submenu-active-states.png)

![Submenus — scenes, active states and colors: interaction in test environment](screenshots/feature-submenu-active-states-interaction.png)




### Submenus on custom buttons {#submenu-custom-button}

Since 1.0.0. In a custom button open its own Submenus panel. In YAML put submenu inside that button object. The main button can open climate more-info; its arrow separately opens quick presets, including Boost. Use a preset supported by your climate integration.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
buttons:
  - icon: "mdi:thermostat"
    entity: "climate.heating"
    display: "icon_text"
    tap_action:
      action: "more-info"
    submenu:
      - label: "Boost"
        icon: "mdi:fire"
        action:
          action: "perform-action"
          perform_action: "climate.set_preset_mode"
          target:
            entity_id: "climate.heating"
          data:
            preset_mode: "boost"
```

![Submenus on custom buttons: actual card in test environment](screenshots/feature-submenu-custom-button.png)

![Submenus on custom buttons: interaction in test environment](screenshots/feature-submenu-custom-button-interaction.png)




### Submenus on alarms and header elements {#submenu-alarm-and-header}

Since 1.0.0. Alarm icons can expose shortcuts through a nested submenu list. Built-in icon_submenu, name_submenu, power_submenu, nowplaying_submenu and alarmtext_submenu use the same entry syntax; the relevant element must be visible. Alarm text submenu belongs to the shared text row rather than an individual alarm icon. This example links an active humidity alarm to a ventilation switch and adds a room-icon shortcut. In the editor, room icon and name menus are in General, Now Playing is under Media, and the shared alarm text menu is under Alarms.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "sensor.hum"
    trigger: "below"
    value: 50
    show: "icon"
    effect: "static"
    icon: "mdi:water-alert"
    submenu:
      - label: "Ventilation"
        entity: "switch.floor_lamp"
        action:
          action: "toggle"
icon_submenu:
  - label: "Heating"
    entity: "climate.heating"
```

![Submenus on alarms and header elements: actual card in test environment](screenshots/feature-submenu-alarm-and-header.png)

![Submenus on alarms and header elements: interaction in test environment](screenshots/feature-submenu-alarm-and-header-interaction.png)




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

Buttons use their actual content widths and are packed directly next to each other with exactly gap_x (or gap) spacing. No unused grid cells remain between adjacent ordinary buttons. Wider cards fit more items and narrower cards wrap. Explicit span and fixed name width still use column_width as the reference; columns can cap the body width (0 = automatic). column_width: 0 retains equal-width span sizing. The header keeps the power button right-aligned, and header_align and grid_align retain intentional alignment. Large alarms reserve two rows. Opening a submenu adds a row without widening its owner.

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

Every supported entity group offers automatic area discovery with optional Include and Exclude, or manual selection. Include may add entities outside the area. Exclude removes candidates. Existing configurations with explicit entity IDs and no source are interpreted as manual. Hidden and diagnostic entities are generally skipped except relevant battery/offline diagnostics. See [automatic sensor averaging](#automatic-sensor-averaging) and [automatic light grouping](#automatic-light-grouping).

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

## Auto grouping and averages

Lighting and sensor aggregation differ: lights automatically group all area candidates when no native group exists; sensors start with one area candidate plus Include.

### Automatic light grouping {#automatic-light-grouping}

Since 0.9.0. Light → Entity selection → Automatic uses the native area light group with the most members if one exists, otherwise all individual area lights. Include adds lights, Exclude removes them. No HA helper is created. Do not include a native group and its members together unless you want double counting. The default On/Off group uses the selected lights. Tap opens the configurable RoomPilot light dialog for one or more lights. Tap the lamp name for native more-info. Double tap toggles the group. In the example the desk lamp is excluded. See [expandable entity groups](#expandable-entity-groups).

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_source: "auto"
light_exclude:
  - "light.desk"
light_display: "icon_text"
light_text_mode: "count_of"
```

![Automatic light grouping: actual card in test environment](screenshots/feature-automatic-light-grouping.png)

![Automatic light grouping: interaction in test environment](screenshots/feature-automatic-light-grouping-interaction.png)




### Expandable Home Assistant entity groups {#expandable-entity-groups}

Since 1.0.1. Native Home Assistant groups that expose an entity_id member list remain one entity on the room card and in their dialog. Tap the separate chevron in the dialog row to expand or collapse members, including nested groups; the normal group control still addresses the group itself. Members have their own supported controls: light sliders and toggles, switch toggles, cover/lock actions, vacuum actions and fan speed, or individual sensor/battery/presence readings. The default is collapsed. In each element's Appearance section enable Show groups expanded (<element>_groups_expanded: true); custom buttons and alarms use groups_expanded inside the item. Existing custom actions override the default tap action. This works for automatically detected and manually selected native groups, and manually selected legacy group.* entities. Legacy group.* groups with direct on/off-capable members can be switched as a group; otherwise the row shows the group state and the members have their own domain controls. Media and other unsupported domains retain native more-info via the entity name. Groups without an exposed member list cannot be expanded. Missing/unavailable members are shown without active controls. A single native light group has no redundant All lights row. Member updates do not change card aggregation; expanded state lasts until the dialog closes. Cycles, depth above 16 and more than 500 rendered rows are bounded to prevent runaway rendering. Only visible members are watched while the dialog is open.

**Example YAML**

```yaml
type: custom:roompilot-card
area: living
light_entities:
  - light.room_group
light_groups_expanded: true
light_show_color: true
switches_entities:
  - switch.couch
switches_groups_expanded: true
```

![Expanded native light group with member sliders](screenshots/dialog-expandable-light.png)

![Expanded switch group with separate socket controls](screenshots/dialog-expandable-switch.png)

### Native light group preference {#native-light-group}

Since 0.9.0. If an area contains a native group (a light entity with an entity_id member list), automatic discovery prefers that single group rather than all lamps. The group's own state supplies brightness and color. Include can add another light; Exclude can remove the group to select individual lights instead. A single native group opens the configurable RoomPilot light dialog; the group name opens native more-info. This demo selects light.room_group automatically. To enable direct color controls, see [optional color controls](#light-color-controls). See [expandable entity groups](#expandable-entity-groups).

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_source: "auto"
light_display: "icon_text"
```

![Native light group preference: actual card in test environment](screenshots/feature-native-light-group.png)

![Native light group preference: interaction in test environment](screenshots/feature-native-light-group-interaction.png)




### Light groups — average brightness and color {#light-average-and-controls}

Since 0.9.0. For a manual list, the mean brightness of switched-on lights that report brightness determines the bar; when no on light reports brightness, 100% is used. Off lights do not lower the mean. RGB-equivalent colors of on lights are averaged channel by channel, using fallback color as needed. Example: 60% and 100% on lights give 80%, with an off accent lamp ignored. The group popup offers All lights and individual toggles, dimming sliders for supported lights (service sent on release), and native more-info for individual lamps. Double tap turns all off if any is on, otherwise all on. To enable direct color controls, see [optional color controls](#light-color-controls). See [expandable entity groups](#expandable-entity-groups).

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_source: "manual"
light_entities:
  - "light.living_room"
  - "light.reading"
  - "light.accent"
light_display: "icon_text"
```

![Light groups — average brightness and color: actual card in test environment](screenshots/feature-light-average-and-controls.png)

![Light groups — average brightness and color: interaction in test environment](screenshots/feature-light-average-and-controls-interaction.png)




### Sensor display — average or selected value {#sensor-display-average-or-value}

Temperature, Humidity and CO₂ → Appearance → Text mode: Average (default) or Value / status. The average includes valid selected readings, with compatible units; one sensor gives its own reading. Value / status offers the configured manual sources or all eligible detected room entities (including Include and respecting Exclude) in automatic mode. Choosing a display source does not change automatic grouping or the average. Climate values are current_temperature/current_humidity. The selected CO₂ reading also determines its warning color. Missing or unavailable selections display a dash. The editor refreshes its detected choices when Home Assistant provides the registry; if necessary it requests the display registry. Existing value-mode YAML without a value_entity keeps the historical mean. In the editor, removing a selected source resets it to the first remaining candidate. Tap still opens the full group; custom action targets remain independent.

**Example YAML**

```yaml
type: "custom:roompilot-card"
area: "living"
temp_entities:
  - "sensor.temp"
  - "sensor.outside"
temp_text_mode: "value"
temp_value_entity: "sensor.outside"
```

![Sensor display — average or selected value](screenshots/editor-sensor-value.png)

![Automatic source choices](screenshots/editor-auto-value.png)

![Sensor display — average or selected value](screenshots/card-sensor-value.png)

### Average — lights, covers, batteries, vacuums and buttons {#average-numeric-groups}

Average is also available for Light (brightness of switched-on lights, default unchanged), Covers (current_position), Batteries (numeric percentages only), Robot vacuums (battery_level) and Custom buttons (numeric states of selected average_entities). Off lights do not reduce the light mean; the background bar keeps its own group calculation. Binary sensors, unavailable and non-numeric values are excluded; custom button values must have matching units, with the first valid unit used. No valid reading displays a dash. For covers, batteries and vacuums the previous group summary remains the default; choose Average explicitly. In Value / status choose one configured or automatically detected light, cover, battery or vacuum, or retain Group summary where offered. Binary groups such as doors, locks, switches, presence and offline devices retain their existing states and count modes. A custom button's existing entity remains its state and action target; average_entities only changes its text.

**Example YAML**

```yaml
type: "custom:roompilot-card"
area: "living"
light_entities:
  - "light.living_room"
  - "light.reading"
  - "light.accent"
light_text_mode: "average"
covers_entities:
  - "cover.a"
  - "cover.b"
covers_display: "icon_text"
covers_text_mode: "average"
batteries_entities:
  - "sensor.b1"
  - "sensor.b2"
batteries_visibility: "always"
batteries_display: "icon_text"
batteries_text_mode: "average"
vacuum_text_mode: "average"
vacuum_display: "icon_text"
buttons:
  - icon: "mdi:thermometer"
    display: "icon_text"
    text_mode: "average"
    average_entities:
      - "sensor.temp"
      - "sensor.outside"
```

![Average — lights, covers, batteries, vacuums and buttons](screenshots/editor-average-groups.png)

![Average — lights, covers, batteries, vacuums and buttons](screenshots/card-average-groups.png)

### Temperature — averaging {#temperature-average}

Since 0.9.0. Select several sensors or climate entities manually. Arithmetic mean excludes unknown, unavailable and non-numeric readings. Climate contributes current_temperature, not the setpoint. The first valid unit determines the result; Celsius and Fahrenheit are converted, other incompatible units skipped. Tap opens a list of individual readings; tap a name for native more-info. 21.5°C and 19.5°C give 20.5°C.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_source: "manual"
temp_entities:
  - "sensor.temp"
  - "sensor.second_temp"
  - "sensor.bad_temp"
temp_display: "icon_text"
```

![Temperature — averaging: actual card in test environment](screenshots/feature-temperature-average.png)

![Temperature — averaging: interaction in test environment](screenshots/feature-temperature-average-interaction.png)




### Humidity — averaging {#humidity-average}

Since 0.9.0. Average the valid selected relative humidity readings. Climate contributes current_humidity. Incompatible units and invalid values are skipped. The result is rounded to a whole percent. Tap opens individual readings; tap a name for native more-info. 46% and 54% give 50%.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_source: "manual"
humidity_entities:
  - "sensor.hum"
  - "sensor.second_hum"
humidity_display: "icon_text"
```

![Humidity — averaging: actual card in test environment](screenshots/feature-humidity-average.png)

![Humidity — averaging: interaction in test environment](screenshots/feature-humidity-average-interaction.png)




### CO₂ — averaging {#co2-average}

Since 0.9.0. Multiple valid compatible readings are averaged and rounded to whole ppm. The mean determines the built-in amber color at 1000 ppm and red at 1500 ppm. Tap opens the individual readings. 820 and 1580 ppm give 1200 ppm.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
co2_source: "manual"
co2_entities:
  - "sensor.co2"
  - "sensor.second_co2"
co2_display: "icon_text"
```

![CO₂ — averaging: actual card in test environment](screenshots/feature-co2-average.png)

![CO₂ — averaging: interaction in test environment](screenshots/feature-co2-average-interaction.png)




### Automatic sensor averaging with Include and Exclude {#automatic-sensor-averaging}

Since 0.9.0. Unlike lights, automatic temperature, humidity and CO₂ detection starts with the first suitable area sensor (climate fallback for temperature/humidity), not every area sensor. Exclude is applied before selecting that first candidate. Include adds extra sources, including entities outside the area. The resulting valid readings are averaged. Manual mode accepts an explicit list. This example includes a second temperature sensor outside the area.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_source: "auto"
temp_include:
  - "sensor.second_temp"
temp_exclude:
  - "sensor.outside"
temp_display: "icon_text"
```

![Automatic sensor averaging with Include and Exclude: actual card in test environment](screenshots/feature-automatic-sensor-averaging.png)

![Automatic sensor averaging with Include and Exclude: interaction in test environment](screenshots/feature-automatic-sensor-averaging-interaction.png)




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

Choose value, title (entity name), entity (another entity's state), manual (your own text), or count_of, count_on and count_off for supported groups. The text modes for counts use translated state words. Text entity and custom text apply only with their corresponding mode. See [text from another entity](#text-from-another-entity) and [display one entity, open another](#display-value-open-other-entity). See [average or selected sensor value](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups).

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

Up to five alarms. Triggers strictly below a numeric limit; for example humidity below 50%. Choose icon, large icon, card color, text or combined display; pulse, static or running border effect (1.1.0 development).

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

## Independent display and action targets

The source, displayed text and gesture target can be configured independently.

### Display one value, open a different entity {#display-value-open-other-entity}

The display source and action target are independent. In Temperature → Entity selection select the room sensor. In Actions → Tap action choose More info and set a different target, such as a thermostat. The chip still displays measured temperature, but tapping opens the thermostat's native more-info. The explicit action entity wins over the default (entity_id is accepted as an alias). Each gesture may use a different target. The test screenshot includes the actual emitted event, not a simulated native HA dialog.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_source: "manual"
temp_entities:
  - "sensor.temp"
temp_display: "icon_text"
temp_tap_action:
  action: "more-info"
  entity: "climate.heating"
```

![Display one value, open a different entity: actual card in test environment](screenshots/feature-display-value-open-other-entity.png)

![Display one value, open a different entity: interaction in test environment](screenshots/feature-display-value-open-other-entity-interaction.png)



**Humidity measurement opens a dehumidifier**

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_entities:
  - "sensor.hum"
humidity_display: "icon_text"
humidity_tap_action:
  action: "more-info"
  entity: "switch.floor_lamp"
```


### Display text from another entity {#text-from-another-entity}

Appearance → Display → Icon and text; Text mode → State of another entity; choose Text entity. This overrides only the text, not the original icon state or default action. Here the room temperature element displays outside temperature, while tapping opens the inside temperature sensor. For a fixed label use text_mode: manual and the corresponding text field.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_entities:
  - "sensor.temp"
temp_display: "icon_text"
temp_text_mode: "entity"
temp_text_entity: "sensor.outside"
```

![Display text from another entity: actual card in test environment](screenshots/feature-text-from-another-entity.png)

![Display text from another entity: interaction in test environment](screenshots/feature-text-from-another-entity-interaction.png)




### Separate icon state, displayed text and action target {#independent-value-icon-and-target}

The selected source drives the element icon/status; the text entity supplies displayed text; the action entity determines the more-info target. In this example humidity is the source, outside temperature is the displayed value, and the thermostat is opened by tap. Custom buttons support the same three roles.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
humidity_entities:
  - "sensor.hum"
humidity_display: "icon_text"
humidity_text_mode: "entity"
humidity_text_entity: "sensor.outside"
humidity_tap_action:
  action: "more-info"
  entity: "climate.heating"
```

![Separate icon state, displayed text and action target: actual card in test environment](screenshots/feature-independent-value-icon-and-target.png)

![Separate icon state, displayed text and action target: interaction in test environment](screenshots/feature-independent-value-icon-and-target-interaction.png)




### Custom button — independent display, state, color and action {#custom-button-display-and-action}

Up to five custom buttons. Set icon, optional entity (active color/default target), color, visibility, display, text_mode, text_entity or text, span, and tap/double tap/hold actions. Color applies when the linked entity is active; a button without an entity can still execute an action. Here the button is green when the TV socket is on, displays temperature, opens the thermostat on tap, toggles the socket on double tap, and opens socket details on hold.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
buttons:
  - icon: "mdi:toggle-switch"
    entity: "switch.tv_socket"
    color: "green"
    visibility: "always"
    display: "icon_text"
    text_mode: "entity"
    text_entity: "sensor.temp"
    span: 3
    tap_action:
      action: "more-info"
      entity: "climate.heating"
    double_tap_action:
      action: "toggle"
    hold_action:
      action: "more-info"
      entity: "switch.tv_socket"
```

![Custom button — independent display, state, color and action: actual card in test environment](screenshots/feature-custom-button-display-and-action.png)

![Custom button — independent display, state, color and action: interaction in test environment](screenshots/feature-custom-button-display-and-action-interaction.png)




### All gesture actions and explicit targets {#explicit-action-targets}

Tap, double tap and hold support more-info and toggle with explicit entity or entity_id. Navigate uses navigation_path and optional navigation_replace; URL opens url_path; perform-action uses perform_action, target and data (legacy call-service, service and service_data are also read). Fire-dom-event dispatches ll-custom; none disables that gesture. Standard hold starts at 500 ms, double tap waits 250 ms when configured. Explicit none disables default light double-tap delay. Custom power actions may bypass dialog/slide/PIN group confirmation; hold mode binds only its hold-to-confirm interaction. Confirmation is not authorization.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
temp_entities:
  - "sensor.temp"
temp_tap_action:
  action: "more-info"
  entity: "climate.heating"
temp_double_tap_action:
  action: "navigate"
  navigation_path: "/lovelace/heating"
  navigation_replace: true
temp_hold_action:
  action: "perform-action"
  perform_action: "climate.set_temperature"
  target:
    entity_id: "climate.heating"
  data:
    temperature: 22
icon_tap_action:
  action: "url"
  url_path: "https://www.home-assistant.io/"
bar_hold_action:
  action: "none"
```

![All gesture actions and explicit targets: actual card in test environment](screenshots/feature-explicit-action-targets.png)

![All gesture actions and explicit targets: interaction in test environment](screenshots/feature-explicit-action-targets-interaction.png)

![All gesture actions and explicit targets: editor element](screenshots/editor-element.png)


### Room icon and card background actions {#header-and-card-gestures}

The room icon and card background have independent Tap, Double tap and Hold actions in General. The default tap opens the light's details (or the light group overview). Use `bar_tap_action`, `bar_double_tap_action`, `bar_hold_action`, `icon_tap_action`, `icon_double_tap_action` and `icon_hold_action`. The example navigates to room details when tapping the icon, opens the thermostat on a double tap, toggles the room light on hold, and maps the card background to another set of actions. An explicit `none` suppresses a gesture.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: custom:roompilot-card
area: living
bar_tap_action:
  action: more-info
  entity: light.living_room
bar_double_tap_action:
  action: navigate
  navigation_path: /lovelace/living-room
bar_hold_action:
  action: none
icon_tap_action:
  action: navigate
  navigation_path: /lovelace/living-room
icon_double_tap_action:
  action: more-info
  entity: climate.heating
icon_hold_action:
  action: toggle
  entity: light.living_room
```

![General editor with card gesture settings](screenshots/editor-general.png)

![Room icon in card header](screenshots/card-header-icons.png)

## Appearance

For animation settings on slower devices, see [Low Performance Mode](#low-performance-mode) and [measured performance](#performance).

Adjust styling and dimensions.

### Appearance and sizing {#appearance-and-sizing}

Set cell width, maximum columns, row height, icon and name size, padding, corner radius, gaps, grid alignment, light-bar opacity and fallback color. Pixel sizes are numerical; bar opacity ranges from 0 to 1. The Home Assistant theme supplies default colors and corner radius. Since 1.0.1, the default row height is 32 px instead of 40 px for less vertical padding. Icon and text sizes remain unchanged. Set row_height explicitly in Design to keep a taller row or adjust the height to your preference. Existing explicit row_height values are respected.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
column_width: 44
columns: 0
padding: 10
radius: 16
row_height: 32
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

## Performance

The focus is on responsiveness during everyday use: state updates, dimming, alarms, and opening or updating submenus. Both 1.0.1 modes use the same targeted state-update engine; Low Performance Mode additionally reduces decorative animations. All controls, confirmations and live updates remain available.

Measured on 27 December 2026 in headless Chromium on the same GitHub Actions runner, using the existing mocked Home Assistant harness. `bench.py`: 20 cards, 2,000 filler entities, three repetitions per mode (median). `perf_frames.py`: six cards, 6× CPU slowdown, 30 updates at 100 ms intervals; one run per mode. `perf_submenus.py`: six cards, 6× CPU slowdown, 40 toggles at each width (320/580 px), followed by 30 live updates; one run per mode. P95 is the 95th percentile of the measured sample. Lower values are better. The two-frame timing is not the duration of a completed animation or physical touch-to-photon latency.

| Metric | 1.0.0 baseline | 1.0.1 Standard | 1.0.1 Low Performance |
|---|---:|---:|---:|
| Light update (µs/card/update) | 72.94 | 9.73 | 11.03 |
| Layout-changing update (µs/card/update) | 162.18 | 81.00 | 80.07 |
| Unrelated state update (µs/card/update) | 0.863 | 0.793 | 0.988 |
| Total browser task time (ms) | 889 | 660 | 585 |
| Browser layout time (ms) | 105 | 93 | 90 |
| Browser style calculation time (ms) | 124 | 155 | 98 |
| Style recalculations (count) | 99 | 87 | 30 |
| Submenu toggle synchronous processing P95, 320px (ms) | 6.9 | 5.3 | 6.4 |
| Submenu toggle synchronous processing P95, 580px (ms) | 7.5 | 6.0 | 6.5 |
| Submenu toggle + two animation frames P95, 320px (ms) | 52.1 | 48.1 | 35.5 |
| Submenu toggle + two animation frames P95, 580px (ms) | 48.9 | 49.9 | 35.3 |
| Live submenu updates P95, 320px (ms) | 12.9 | 3.8 | 3.1 |
| Live submenu updates P95, 580px (ms) | 10.7 | 3.2 | 4.1 |
| Frame intervals >33.4ms during submenu live updates (count) | 0 | 0 | 0 |
| Initial setup, secondary metric (ms) | 97.5 | 103.9 | 101.7 |

Compared with the 1.0.0 development baseline, 1.0.1 Standard reduces light-update processing by 86.7%, layout-changing update processing by 50.1%, and total browser task time by 25.8%. Low Performance Mode reduces total browser task time by 11.4% versus Standard (34.2% versus baseline) and style recalculations by 65.5% versus Standard. Low mode is not uniformly faster: synchronous light updates and some submenu timings are slower than Standard; initial setup is slightly slower than the baseline in both modes. These are synthetic browser results, not measured CPU utilization, battery drain or real Home Assistant/NSPanel latency. The comparison is against the 1.0.0 development baseline, not the previously published 0.8.0 release. Actual-device testing remains necessary.

[Raw GitHub Actions logs and downloadable results](https://github.com/albummi/roompilot-card/actions/runs/52117360033) · [Full benchmark report](https://github.com/albummi/roompilot-card/blob/1.0.1/docs/performance-1.0.1.md). Tested 1.0.1 JavaScript blob: `2655ee44f07b1f351edf4a1269a990e6dc289dd3`.

### Low Performance Mode {#low-performance-mode}

Since 1.0.1. In the visual editor open **Appearance → Performance → Low performance mode** (default off). This is a per-card setting for slower wall displays. It disables decorative light-bar transitions, marquee scrolling (long text is truncated with an ellipsis), pulsing alarms (the alarm stays visible with its configured color), submenu opening animation and decorative slide/PIN animation. The hold progress ring, slide gesture, PIN validation, live values, all actions and responsive layouts remain functional. No polling interval or state-update delay is introduced. Selective state updates and incremental submenu rendering are enabled in both modes. Disable the switch to restore normal animation.

**Example YAML**

```yaml
type: custom:roompilot-card
area: living
low_performance_mode: true
```

![Low performance mode in Appearance editor](screenshots/editor-low-performance.png)

![Static alarm and clipped Now playing text in low mode](screenshots/card-low-performance.png)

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

## Advanced settings and compatibility

### Automatic and fixed name width {#room-name-auto-width}

Since 0.9.0. General → Name width → Automatic measures the name and reserves enough columns where space permits; row-1 elements that no longer fit flow to subsequent rows. Fixed uses name_span, default 3. Legacy name_span without name_width implies fixed. The name can be hidden separately from its icon.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
name: "Living room and dining area"
name_width: "auto"
layout_rows:
  temp: 1
  humidity: 1
header_align: "right"
```

![Automatic and fixed name width: card name width](screenshots/card-name-width.png)

![Automatic and fixed name width: editor general](screenshots/editor-general.png)

**Fixed width**

```yaml
type: "custom:roompilot-card"
area: "living"
name: "Living room"
name_width: "fixed"
name_span: 3
layout_rows:
  temp: 1
```


### Alarm — false state, attributes and placeholders {#boolean-false-alarm}

A false trigger recognizes off, false, closed, not_home, locked, clear, idle and inactive (or boolean false). Unknown/unavailable are not automatically false. A true trigger recognizes on, true, open, home, playing, unlocked, detected and active. Numeric comparisons can target an attribute; placeholders can refer to any entity's state or attribute. Example: show a text row for a closed window. Quote the YAML trigger string.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms:
  - entity: "binary_sensor.window_street"
    trigger: "false"
    show: "text_icon"
    effect: "static"
    color: "orange"
    icon: "mdi:window-closed-variant"
    text: "Window: {value}; room {sensor.temp}"
```

![Alarm — false state, attributes and placeholders: actual card in test environment](screenshots/feature-boolean-false-alarm.png)




### Legacy YAML compatibility {#legacy-configuration}

The old type custom:room-strip-card remains registered. Existing single light_entity, temp_entity, humidity_entity and co2_entity keys are still read; use plural lists for new configurations. Old _hide flags work when no _visibility is set. Older explicit lists without _source are manual. power_confirm: true maps to dialog, and name_span alone implies fixed width.

**Example YAML** — replace the example entity and area IDs with your own.

```yaml
type: "custom:roompilot-card"
area: "living"
light_entity: "light.living_room"
temp_entity: "sensor.temp"
humidity_entity: "sensor.hum"
co2_entity: "sensor.co2"
power_confirm: true
name_span: 3
media_hide: true
```

![Legacy YAML compatibility: card hero dark](screenshots/card-hero-dark.png)

![Legacy YAML compatibility: editor general](screenshots/editor-general.png)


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

## Configuration field index

`<element>_groups_expanded` (boolean, default false) controls the initial group expansion in each built-in element's dialog. Custom buttons and alarms use `groups_expanded` within their list item. See [expandable groups](#expandable-entity-groups).

For numeric elements, `<element>_text_mode: average` selects the mean. `temp_value_entity`, `humidity_value_entity`, `co2_value_entity`, `light_value_entity`, `covers_value_entity`, `batteries_value_entity` and `vacuum_value_entity` select one configured reading in value mode. Custom buttons use `average_entities` inside each button. See [sensor display](#sensor-display-average-or-value) and [numeric group averages](#average-numeric-groups).

Every user-facing editor field is indexed below; links lead to pages with YAML and screenshots. Element prefixes: `power`, `light`, `temp`, `humidity`, `co2`, `openings`, `locks`, `switches`, `covers`, `batteries`, `offline`, `vacuum`, `media`, `presence`. Not every option applies to every prefix. Legacy flat `btn1_*` and `alarm1_*` keys are accepted; prefer arrays. `bar` and `icon` support gesture actions. `name`, `nowplaying` and `alarmtext` have submenu options in 1.0.0.

| YAML field(s) | Description and example |
|---|---|
| `light_show_brightness` | Show brightness slider; default true. |
| `light_show_color`, `light_show_saturation`, `light_show_color_temperature` | Independent optional sliders; default false. [Documentation](#light-color-controls) |
| `light_color_control` | Legacy combined setting; still accepted for compatibility. |
| `low_performance_mode` | Optional low-cost rendering, no functional limitations. [Documentation](#low-performance-mode) |
| `area`, `name`, `name_hide`, `icon`, `icon_hide` | Area supplies defaults and discovery; override/hide name or icon. [Documentation](#room-name-and-icon) |
| `name_width`, `name_span` | Automatic or fixed name width. [Documentation](#room-name-auto-width) |
| `header_align`, `layout_order`, `layout_rows` | Header alignment, sequence and row positioning. [Documentation](#row-1-and-the-other-rows) |
| `column_width`, `columns`, `grid_align` | Fixed cells or equal-width legacy grid; max columns and alignment. [Documentation](#fixed-spacing-more-icons-when-wider) |
| `gap`, `gap_x`, `gap_y`, `padding`, `radius`, `row_height`, `icon_size`, `name_size`, `bar_opacity`, `accent_fallback` | Dimensions, background opacity and fallback RGB. [Documentation](#appearance-and-sizing) |
| `<element>_source`, `<element>_include`, `<element>_exclude`, `<element>_entity`, `<element>_entities` | Discovery and manual selection; single media player, plural lists elsewhere. [Documentation](#automatic-entity-selection) |
| `<element>_visibility`, `<element>_hide`, `<element>_span` | Always/active/hidden; legacy hide; column span. [Documentation](#visibility) |
| `<element>_display` | Icon, icon and text, text, and plain modes. [Documentation](#display) |
| `<element>_text_mode`, `<element>_text_entity`, `<element>_text` | Value, title, other entity, manual and supported counts. [Documentation](#what-the-text-shows) |
| `<element>_tap_action`, `<element>_double_tap_action`, `<element>_hold_action` | Gesture actions and explicit targets; bar/icon also supported. [Documentation](#explicit-action-targets) |
| `<element>_sort`, `dialog_timeout` | Sorting and timeout; fixed order for batteries/offline. [Documentation](#dialog-timeout-and-sorting) |
| `power_confirm`, `power_confirm_mode`, `power_confirm_code`, `power_confirm_seconds` | Legacy and five confirmation modes; PIN or hold duration. [Documentation](#onoff-button) |
| `batteries_limit` | Battery threshold (default 10%). [Documentation](#low-batteries) |
| `media_nowplaying`, `media_nowplaying_label` | Extra metadata row and custom label. [Documentation](#now-playing) |
| `vacuum_text_mode` | State, counts, battery, fan and standard text modes. [Documentation](#vacuum-battery-and-fan-speed) |
| `<element>_submenu; submenu.icon`, `label`, `entity`, `active_state`, `color`, `action` | Five entries, live values, exact active state and actions. [Documentation](#submenu-live-values) |
| `buttons; icon`, `entity`, `color`, `visibility`, `display`, `text_mode`, `text_entity`, `text`, `span`, `tap_action`, `double_tap_action`, `hold_action`, `submenu` | Custom button configuration and nested submenu. [Documentation](#custom-button-display-and-action) |
| `alarms; entity`, `attribute`, `trigger`, `value`, `from`, `to`, `show`, `effect`, `icon`, `color`, `text`, `tap_action`, `double_tap_action`, `hold_action`, `submenu` | Conditions, visual warnings, actions, placeholders and submenu. [Documentation](#alarm-display-modes) |
| `card_design_*`, `button_design_*` | Surface presets, themes and parameters. [Documentation](#surface-styles-development) |
| `dialog_inherit_design` | Default `true`; inherit the Card surface style/theme for RoomPilot dialogs and inline submenus. [Documentation](#dialog-design). |
| `frame_width`, `frame_duration`, `frame_length`, `frame_glow` | Running alarm border settings inside alarms. [Documentation](#running-alarm-border) |
| `action.entity`, `action.entity_id`, `action.navigation_path`, `action.navigation_replace`, `action.perform_action`, `action.service`, `action.data`, `action.service_data`, `action.target`, `action.url_path` | More-info, navigation, calls, URLs and target overrides. [Documentation](#explicit-action-targets) |

## Troubleshooting

* **The card is not found.** Check that the resource `/local/roompilot-card.js` is added as *JavaScript module* and reload the browser (Ctrl+Shift+R).
* **An element is missing.** Elements without an entity are hidden, and so are elements set to *Only show when active* while nothing is active. In *Automatic* mode check that the entity belongs to the area (entity or its device) and is not excluded.
* **The icons are too far apart.** Set *column width* (default 44) and *spacing*; with `column_width: 0` the columns share the whole width.
* **A tap on the light feels slow.** Elements with a double-tap action wait 250 ms for a second tap. Set the double tap action to *none* if you do not need it.
* **Something looks wrong.** Open an [issue](https://github.com/albummi/roompilot-card/issues) with the card YAML, your Home Assistant version and the browser console output.

## Compatibility and known limitations

Automated validation uses the Chromium mock harness; the final build has not been independently verified on a real Home Assistant installation or Sonoff NSPanel Pro (Gen 2). The editor screenshots imitate `ha-form`; the card screenshots are from the built card using fictional entities. HACS validation is automated; actual HACS installation should be checked after release. Spanish and Italian have not been checked by native speakers. Supported lights have optional inline color controls; native more-info remains available. PIN is an accidental-tap guard, not access control.

## Support

RoomPilot is free. If it makes your dashboard better, a small donation is very welcome.

[Donate with PayPal](https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4)

## Credits

Inspired by [navroom-card](https://github.com/smarthomebutbetter/navroom-card) (smarthomebutbetter), [status-card](https://github.com/xBourner/status-card) (xBourner) and [button-card](https://github.com/custom-cards/button-card) (RomRider). MIT license.



## Surface styles (development)

Appearance → Card surface and Default button surface offer Default, Frosted glass, Shadow, Gradient, Accent and Accent shadow, with Default, iOS, Minimal, Neon, Dark and Warm themes. Surface styles and themes are global; there are no per-element overrides. Style options affect surfaces only, not dimensions, text, state colors or the light bar. Background-free display modes remain background-free. Low Performance Mode removes blur and decorative shadows while keeping a static outline. CSS color fields accept CSS colors such as `#7851b8`. Available fields are style, theme, blur, shadow, accent, start, end, angle, opacity and border, using `card_design_style`, `button_design_style`, `button_design_style` and corresponding suffixes. Default style and theme leave the original appearance unchanged. Appearance also offers a unified gap or independent horizontal and vertical gaps (gap_mode is editor-only; YAML uses gap, gap_x and gap_y). Switching to uniform removes the axis overrides; switching to separate starts with the existing uniform spacing.

```yaml
type: custom:roompilot-card
area: living
card_design_style: gradient
card_design_start: "#253a56"
card_design_end: "#493557"
button_design_style: glass
button_design_theme: ios
```

![Surface style editor](screenshots/editor-surface-styles.png)

### Surface style — Frosted glass {#surface-glass}

Appearance → Card surface or Default button surface. Surface settings are global: Card surface and Default button surface in Appearance. The original layout and state colors stay unchanged; Low Performance Mode removes costly blur and shadows.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "glass"
button_design_style: "glass"
button_design_theme: "ios"
```

![Surface style — Frosted glass](screenshots/feature-surface-glass.png)

![Surface style editor](screenshots/editor-surface-styles.png)

### Surface style — Shadow {#surface-shadow}

Appearance → Card surface or Default button surface. Surface settings are global: Card surface and Default button surface in Appearance. The original layout and state colors stay unchanged; Low Performance Mode removes costly blur and shadows.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "shadow"
button_design_style: "shadow"
button_design_theme: "ios"
```

![Surface style — Shadow](screenshots/feature-surface-shadow.png)

![Surface style editor](screenshots/editor-surface-styles.png)

### Surface style — Gradient {#surface-gradient}

Appearance → Card surface or Default button surface. Surface settings are global: Card surface and Default button surface in Appearance. The original layout and state colors stay unchanged; Low Performance Mode removes costly blur and shadows.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "gradient"
button_design_style: "gradient"
button_design_theme: "ios"
```

![Surface style — Gradient](screenshots/feature-surface-gradient.png)

![Surface style editor](screenshots/editor-surface-styles.png)

### Surface style — Accent {#surface-accent}

Appearance → Card surface or Default button surface. Surface settings are global: Card surface and Default button surface in Appearance. The original layout and state colors stay unchanged; Low Performance Mode removes costly blur and shadows.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "accent"
button_design_style: "accent"
button_design_theme: "ios"
```

![Surface style — Accent](screenshots/feature-surface-accent.png)

![Surface style editor](screenshots/editor-surface-styles.png)

### Surface style — Accent shadow {#surface-accent-shadow}

Appearance → Card surface or Default button surface. Surface settings are global: Card surface and Default button surface in Appearance. The original layout and state colors stay unchanged; Low Performance Mode removes costly blur and shadows.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "accent_shadow"
button_design_style: "accent_shadow"
button_design_theme: "ios"
```

![Surface style — Accent shadow](screenshots/feature-surface-accent-shadow.png)

![Surface style editor](screenshots/editor-surface-styles.png)

## Running alarm border and editor navigation

The editor groups standard elements under Elements, with Room climate and Device monitoring subgroups. Light slider switches now live under Light → Dialog controls, retaining the existing light_show_* YAML keys. The live design preview uses a non-interactive sample with shared card CSS; no service calls or subscriptions. It previews global and selected sample element surfaces, spacing and light fill, not every possible real entity or action. Alarm → Appearance offers effect: frame, using the existing alarm color and frame_width (1–10 px), frame_duration (0.5–20 seconds), frame_length (5–90 percent), frame_glow (optional). The frame follows the card without changing its layout. The first active frame alarm wins; existing icon/text displays remain independent. Low Performance Mode and reduced motion use a static outline. Existing pulse/static alarms remain unchanged.

```yaml
type: custom:roompilot-card
area: living
alarms:
  - entity: sensor.temp
    trigger: above
    value: 25
    effect: frame
    show: card
    color: '#ff3333'
    frame_width: 3
    frame_duration: 3
    frame_length: 22
    frame_glow: false
```

### Running alarm border {#running-alarm-border}

Alarm Appearance → Running border, with configurable color, width, lap duration, segment length and optional glow. Reduced motion and low performance mode use a static outline. This effect is independent of the selected icon/text display.

```yaml
type: "custom:roompilot-card"
area: "living"
alarms: [{"entity":"sensor.temp","trigger":"above","value":0,"effect":"frame","show":"card","color":"#ff3333","frame_width":4,"frame_duration":2,"frame_length":25,"frame_glow":true}]
```

![Running alarm border](screenshots/feature-running-alarm-border.png)

![Running alarm border](screenshots/editor-frame.png)

### RoomPilot dialog design {#dialog-design}

Appearance → Apply design to dialogs is on by default, including configurations that omit the option. All RoomPilot-owned device, group, confirmation, slide-to-confirm, PIN and inline submenu surfaces use the global **Card surface** style and theme, not the separate button surface settings. Default/iOS/Minimal/Neon/Dark/Warm are supported. Set `dialog_inherit_design: false` to restore the previous dialog appearance; returning to the default removes the key from YAML. The editor preview is inert and never calls services. Native More-info, Browser Mod and other custom cards are not styled. Low Performance Mode removes backdrop blur and reduces decorative shadows; controls retain their existing behavior. Browser support and custom colors affect glass and contrast; verify on the actual device.

```yaml
type: custom:roompilot-card
area: living
card_design_style: glass
card_design_theme: ios
dialog_inherit_design: false
```

### Dialog style — Default {#dialog-surface-default}

Native Home Assistant surface.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "default"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Default](screenshots/feature-dialog-surface-default-interaction.png)

### Dialog style — Frosted glass {#dialog-surface-glass}

Translucent surface with backdrop blur and reflection; reduced blur in Low Performance Mode.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "glass"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Frosted glass](screenshots/feature-dialog-surface-glass-interaction.png)

### Dialog style — Shadow {#dialog-surface-shadow}

A floating surface with a visible outer shadow.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "shadow"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Shadow](screenshots/feature-dialog-surface-shadow-interaction.png)

### Dialog style — Gradient {#dialog-surface-gradient}

The global card gradient extends across the dialog.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "gradient"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Gradient](screenshots/feature-dialog-surface-gradient-interaction.png)

### Dialog style — Accent {#dialog-surface-accent}

The global accent color outlines the dialog.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "accent"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Accent](screenshots/feature-dialog-surface-accent-interaction.png)

### Dialog style — Accent shadow {#dialog-surface-accent-shadow}

An accent outline with a soft external glow.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "accent_shadow"
card_design_theme: "default"
dialog_inherit_design: true
```

![RoomPilot dialog — Accent shadow](screenshots/feature-dialog-surface-accent-shadow-interaction.png)

### Live design preview {#live-design-preview}

An inert sample card demonstrates appearance changes immediately without calling services. Grouped editor navigation: Elements → Room climate or Device monitoring, Light → Dialog controls, Alarms → Appearance.

```yaml
type: "custom:roompilot-card"
area: "living"
card_design_style: "gradient"
button_design_style: "glass"
button_design_theme: "ios"
```

![Live design preview](screenshots/editor-preview.png)
