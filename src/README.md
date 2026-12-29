# RoomPilot source layout

The files in this directory are ordered JavaScript **source fragments**, not independently loaded ES modules. The existing private IIFE and two class bodies span several files. `manifest.json` declares their exact build order; `tools/source.py` validates that every JS fragment is listed once and concatenates them without altering bytes. This deliberately preserves runtime behavior, scope, and HACS compatibility. Edit the appropriate fragment; never edit the generated root bundle.

| Directory | Responsibility |
|---|---|
| core | constants, helper functions, i18n and color conversions |
| runtime | card lifecycle, construction, layout, area discovery, readings and state updates |
| controls | gestures, actions, lights, power and dialogs/submenus/groups |
| alarms | alarm conditions and running frame |
| editor | schemas, configuration, panels, preview, lists, order |
| styles | card, dialog, editor styles and surface presets |
| register.js | Home Assistant registration and legacy alias |

`python tools/build.py` produces the single root `roompilot-card.js`, including all language files. No imports, extra requests, package manager or runtime dependencies are introduced. A fragment inside a class is not valid standalone JavaScript; syntax-check the assembled bundle. Keep the manifest in dependency order. The initial split is byte-for-byte identical to the former source/bundle.
