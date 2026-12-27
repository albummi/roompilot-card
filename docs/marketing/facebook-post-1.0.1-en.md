# Facebook – English | 1.0.1 release draft

🏠 **RoomPilot 1.0.1 – your entire room in one Home Assistant card. Now more responsive!**

Tired of building a pile of dashboard tiles for every room? RoomPilot brings the important things together in a compact, responsive card configured in the visual editor.

⚡ **New in 1.0.1:** targeted state updates, more efficient live submenus and an optional Low Performance Mode. In our synthetic benchmark against 1.0.0, Standard mode uses around 83% less processing time per light update. Measured browser task time drops from 724 ms to 543 ms, or 399 ms in Low mode (−45%). The low mode reduces decorative animations and scrolling text; live values, alarms and all controls remain available.

Also new: configure submenus inside their owning element and optionally adjust hue, saturation and color temperature with inline sliders in the light dialog where supported.

New: average or individual values for numeric groups, including cover positions, battery levels and custom buttons.

Each of the four light sliders can be enabled independently in the editor: brightness on by default; hue, saturation and color temperature off by default.

Expand Home Assistant groups directly in the dialog and control individual members, from lights and sockets to sensors and vacuums.

**What can RoomPilot do?**

💡 Automatic/manual light groups, individual controls and a light bar reflecting average brightness and color of lights that are on.
🌡️ Temperature, humidity and CO₂ with sensor averages and individual readings.
🪟 Windows, doors, locks, switches and covers with detail views and supported controls.
🔋 Low batteries, offline devices, presence and media player with Now Playing.
🤖 Robot vacuums: state, battery, fan speed and supported commands.
↕️ Responsive inline submenus, no modal popup: up to five live values, scenes or actions per element.
⏻ Power Button with instant, dialog, slide, PIN or hold confirmation modes.
🎨 Custom buttons, alarms, colors, layout, visibility and actions. Display a sensor value while opening a different entity on tap.

One card for phones, tablets and wall displays. Four languages, free and open source (MIT). Install as a HACS custom Dashboard repository; the illustrated manual includes copyable YAML examples.

🔗 GitHub: https://github.com/albummi/roompilot-card
📖 Manual: https://albummi.github.io/roompilot-card/
📊 Benchmark: https://github.com/albummi/roompilot-card/actions/runs/51982036613

What room feature would you add next?

#HomeAssistant #HACS #SmartHome #RoomPilot #OpenSource

---

**Editorial note – do not post:** Publish only after maintainer approval and actual 1.0.1 release. Synthetic Chromium measurements, not real NSPanel hardware results. Actual card screenshots use simulated entities; the editor is mocked. Device actions depend on supported integration features. Attach images 01–08 from the [campaign overview](README.md).
