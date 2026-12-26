# Screenshots (English UI)

Generated with `python tools/run.py` from `tools/harness.html` (real card code, mocked Home Assistant).
The **editor-\*.png** files are a simplified rendering of the Home Assistant form (`ha-form`), not the real editor. For marketing and the final manual, replace them with real screenshots from your own Home Assistant where possible.

Use: **R** = README, **M** = manual / documentation website, **F** = Facebook / marketing.

| File | Shows | Use |
|---|---|---|
| `marketing-facebook.png` | Hero: card with all elements plus alarm card (1200×630) | F, R |
| `marketing-facebook-2.png` | Alarms, Now Playing, header icons (1200×630) | F |
| `marketing-facebook-3.png` | Light bar in the color of the light (1200×630) | F |
| `card-hero-dark.png` / `card-hero-light.png` | Full card, dark and light theme | R, M, F |
| `card-light-off.png` | Same room with light off, player idle, nothing open | M |
| `card-light-bar.png` | Bar fills with brightness, color follows the light (20 / 50 / 100 %) | R, M, F |
| `card-responsive.png` | Same card at three widths: fixed spacing, more icons per row when wider | M |
| `card-header-icons.png` | Icons in row 1, aligned left / center / right | M |
| `card-now-playing.png` | Now Playing row (row 1, paused, app only e.g. Netflix) | R, M, F |
| `card-alarms.png` | Alarm as text with icon and as large icon | R, M |
| `card-alarm-modes.png` | All alarm display modes: icon, large icon, whole card, card + icon, card + text, text + icon | M |
| `card-display-styles.png` | Icon only, icon + text, text only, text / icon + text without background | M |
| `card-text-plain.png` | Text without background directly on the card | M |
| `card-text-modes.png` | What the text shows: counts (2/3 on, 2 on, 1 off), entity name, other entity, manual | M |
| `card-visibility-active.png` | "Only show when active": window icon appears only when one is open | M |
| `dialog-power.png` | Tap on the On/Off text: what is on and off | M |
| `dialog-confirm.png` | Confirmation before switching with the On/Off button | M |
| `dialog-openings.png` | Windows and doors list, open first | M |
| `dialog-locks.png` | Locks with lock/unlock buttons | M |
| `dialog-switches.png` | Switches you can toggle | M |
| `dialog-covers.png` | Shutters with up / stop / down | M |
| `dialog-batteries.png` | Batteries sorted by level, unavailable first | M |
| `dialog-offline.png` | Offline devices with "last seen" | M |
| `editor-general.png` | General: area, name, icon, alignment, dialog timeout, click actions | R, M |
| `editor-element.png` | One element: visibility, actions, appearance | M |
| `editor-entities.png` | Entity selection: Automatic (include / exclude) and Manual | M |
| `editor-buttons.png` | Custom buttons (up to 5) | M |
| `editor-alarms.png` | Alarm with trigger, attribute and text | M |
| `editor-order.png` | Order and rows (drag or arrows, row 1 to 8) | M |
| `editor-design.png` | Appearance: column width, spacing, radius, opacity | M |

## 0.9.0 additions

| File | Shows | Use |
|---|---|---|
| `dialog-light-group.png` | All lights and individual toggles / brightness sliders | R, M, F |
| `dialog-sensor-group.png` | Temperature readings behind the averaged chip | R, M |
| `dialog-slide-confirm.png` | Drag the grip to confirm | R, M, F |
| `dialog-pin-confirm.png` | Numeric keypad and PIN dots | R, M, F |
| `card-hold-confirm.png` | Live ring captured while the mouse is held | R, M, F |
| `card-name-width.png` | Full-name-first automatic mode above fixed width | R, M |
| `editor-confirmation.png` | Conditional hold duration in the mock editor | M |
| `marketing-facebook-4.png`–`marketing-facebook-7.png` | Responsive, dialogs, languages and alarms (1200×630) | F |
| `marketing-facebook-8.png` | Lights as a group (1200×630) | F |
| `marketing-facebook-9.png` | Safe switching: slide, PIN, hold (1200×630) | F |

Regenerate with `python tools/run.py && python tools/marketing.py`; the latter also creates four localized lock-dialog screenshots. All fixtures use fictional entities, and the editor is a mock of Home Assistant.

## 1.0.0

- `dialog-vacuum.png`, `editor-vacuum.png`: vacuum controls and setup.
- `dialog-submenu.png`, `card-submenus.png`, `editor-submenus.png`: live submenus and editor.
- `marketing-facebook-10.png`, `marketing-facebook-11.png`: new feature images.
