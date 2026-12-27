# Draft replies — 0.9.0

**Maintainer approval required.** Do not post these comments, add labels or close issues until the release is published and the maintainer approves. The release link becomes valid after publication.

## Issue #2 — Custom buttons

Thanks for reporting this! The generic entity lookup did not resolve a custom button's own entity, leaving entity-based actions without a target.

- Default tap now opens the button entity's more-info.
- Toggle and more-info work on tap, double tap and hold.
- Explicit actions (perform-action, navigate, URL, fire-dom-event) remain supported; a button without an entity or action safely does nothing.

Available in [v0.9.0](https://github.com/albummi/roompilot-card/releases/tag/v0.9.0). No configuration change is needed.

After updating via HACS, hard-refresh the browser (Ctrl+Shift+R), or clear the frontend cache in the companion app. Please confirm and close the issue if this resolves it; otherwise share your card configuration, Home Assistant version, browser/device and any console errors.

## Issue #3 — Row 1 room name

Thanks for reporting this! The name used a fixed number of columns even when more room was available.

- `name_width: auto` (default) measures the name and prioritizes its full width when possible.
- Extra icons move into the flow from row 2.
- `name_width: fixed` reserves `name_span` columns; existing configurations with `name_span` alone remain fixed.

Available in [v0.9.0](https://github.com/albummi/roompilot-card/releases/tag/v0.9.0).

After updating via HACS, hard-refresh the browser (Ctrl+Shift+R), or clear the frontend cache in the companion app. Please confirm and close the issue if this resolves it; otherwise share your card configuration, Home Assistant version, browser/device and any console errors.

## Issue #1 — Light groups and sensors

Thanks for reporting this! The light element now uses a list of selected lights rather than only the first one.

- Select multiple `light_entities`, or use automatic area detection with Include and Exclude.
- The bar averages brightness and color of on lights; tap the overview for all/individual brightness and switching, and double tap to toggle the group.
- Single lights still open native more-info; group color controls are accessed via individual lamp more-info.
- `temp_entities`, `humidity_entities` and `co2_entities` can display valid-reading averages and individual values.

Available in [v0.9.0](https://github.com/albummi/roompilot-card/releases/tag/v0.9.0). Legacy singular entity keys are read and migrate to lists on editor save.

After updating via HACS, hard-refresh the browser (Ctrl+Shift+R), or clear the frontend cache in the companion app. Please confirm and close the issue if this resolves it; otherwise share your card configuration, Home Assistant version, browser/device and any console errors.

## Issue #4 — Confirmation modes

Thanks for the suggestion! The On/Off button now supports additional accidental-tap confirmation methods.

- `power_confirm_mode`: none, dialog, slide, code or hold.
- `power_confirm_code`: numeric keypad with automatic validation (plain-text configuration, not security).
- `power_confirm_seconds`: hold duration, 1–30 seconds (default 3), with a progress ring.
- Confirmation applies to the round button; its text still opens the list.

Available in [v0.9.0](https://github.com/albummi/roompilot-card/releases/tag/v0.9.0). Existing `power_confirm: true` remains dialog confirmation.

After updating via HACS, hard-refresh the browser (Ctrl+Shift+R), or clear the frontend cache in the companion app. Please confirm and close the issue if this resolves it; otherwise share your card configuration, Home Assistant version, browser/device and any console errors.

## Issue #5 — Vacuum (planned, not implemented)

Thanks for the suggestion! A native Vacuum element is planned for 0.10.0, subject to maintainer approval.

- Should default tap open the dialog or directly start/pause cleaning?
- Should battery level always appear alongside the icon?
- One summary icon for all vacuums or an icon per vacuum?

Suggested label after approval: `planned`.

## Issue #6 — Submenus (planned, not implemented)

Thanks for the idea and reference! Submenus are planned for 0.10.0, subject to maintainer approval.

- Should entries open as an extra card row or as a popup beside the element?
- Should the arrow sit inside the element or at the right edge of the row?
- Should the arrow on a grouped single-element type also list its grouped entities?

Suggested label after approval: `planned`.
