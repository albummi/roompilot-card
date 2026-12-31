# Tools

Everything here is for development. Home Assistant does not need it.

| File | Purpose |
|---|---|
| `build.py` | Builds `roompilot-card.js` from the ordered `src/manifest.json` fragments and `translations/*.json`. Checks that all language files have the same keys. |
| `source.py` | Validates the source manifest and reconstructs the private IIFE/class bodies in exact order. |
| `harness.html` | Test page with a mocked Home Assistant (`ha-card`, `ha-icon`, simplified `ha-form`, mock `hass`). `harness.html?scene=hero&theme=dark&lang=en` |
| `test.py` | **All automatic checks** (build is current, language files, editor labels in 4 languages, layout, entity selection, alarms, now playing, dialogs, performance guard). Run before every release: `python tools/test.py`. |
| `perf_frames.py` | Browser work (script, layout, style) while dimming, with optional CPU throttling: `python tools/perf_frames.py 6 6`. |
| `run.py` | Creates all screenshots in `docs/screenshots/` with the English language file (needs `pip install playwright` and `playwright install chromium`). |
| `bench.py` | Performance measurement (updates per card, forced layout reads) with many cards and entities. |
| `mdi-icons.js` | The Material Design Icons the harness needs (Pictogrammers, Apache-2.0). |

Notes: the card screenshots show the real card in the mock environment. The editor screenshots use a simplified rendering of `ha-form` and only show structure and labels. For marketing material, real screenshots from your own Home Assistant look best.

## Release preparation

Install `playwright` and `markdown`, then install Chromium with `playwright install chromium`. Run `python tools/build.py && python tools/test.py`, `python tools/run.py`, `python tools/marketing.py`, `python tools/manual_features.py`, `python tools/marketing_campaign.py` and `python tools/build_docs.py`. Commit the generated JS, HTML and screenshots. The suite includes group selection/averages, custom button gestures, editor migration, name width and power confirmation regressions. Real Home Assistant and NSPanel Pro testing is still required.

1.0.0 adds vacuum and live submenu regression cases, touch emulation and editor list checks. Run `python tools/bench.py` and `python tools/perf_frames.py 6 6` for performance measurements. After building the manual run `python tools/test_docs.py` to check navigation, YAML code blocks and images.

## 1.0.1 runtime performance

`python tools/bench.py 20 2000`, `python tools/perf_frames.py 6 6` and `python tools/perf_submenus.py` compare steady-state work and interaction. Set `ROOMPILOT_LOW=1` to exercise the optional Low Performance Mode. The comparison workflow pins the 1.0.0 baseline, runs three repetitions per mode on one runner, and publishes raw results. Low mode disables decorative animation but not state updates or control/confirmation interactions.

`python tools/marketing_campaign.py` generates the 1.0.1 bilingual 1440×1800 Facebook campaign from current harness screenshots, with exact size and overflow checks. `tools/marketing.py` now only produces localized lock screenshots; historical campaign images are not regenerated. See `docs/marketing/README.md`.
