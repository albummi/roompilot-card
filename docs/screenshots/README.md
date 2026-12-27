# RoomPilot 1.0.1 screenshots and artwork

Only the current version's assets are maintained in this branch. Older Facebook campaigns remain in their respective 0.9.0 and 1.0.0 branches. Functions inherited from earlier versions are still part of RoomPilot; their current screenshots are required by the illustrated manual.

| Files | Purpose |
|---|---|
| `card-*.png` | Current card layouts, themes, sensors, alarms, light bar, confirmation and inline submenus |
| `dialog-*.png` | Current device lists, group controls, confirmation dialogs and localized lock views |
| `editor-*.png` | Mock visual editor, including Low Performance Mode |
| `feature-*.png` | Individual feature and interaction screenshots referenced by the manual |
| `facebook-1.0.1-{de,en}-01..08-*.png` | Current Facebook campaign, 8 graphics per language, PNG 1440×1800 (4:5) |
| `link-preview.png` | Current documentation website and README hero, 1200×630 (1.91:1) |

[Current campaign, image order and both posts](../marketing/README.md) · [Complete manual](../manual.md)

Regenerate using `python tools/run.py && python tools/marketing.py && python tools/manual_features.py && python tools/marketing_campaign.py`. The real card runs with fictional HA entities in the test harness; editor forms are approximations. The campaign includes measured synthetic performance values, not real wall-panel measurements. Do not copy previous campaign files into new releases.

`dialog-light-colors.png` shows supported group/individual color and color-temperature controls; `editor-light-colors.png` shows the element-local Submenus panel and the opt-in Appearance switch. `editor-submenus.png` shows the new per-element editor.

`editor-sensor-value.png`, `card-sensor-value.png`, `editor-average-groups.png` and `card-average-groups.png` show new display choices.

`dialog-expandable-light.png` and `dialog-expandable-switch.png` show expanded Home Assistant groups with individual controls.
