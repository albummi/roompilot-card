# Contributing

Thank you for helping with RoomPilot!

## Translations (easiest way to help)
1. Open the file of your language in [`translations/`](translations) (for example `de.json`).
2. Improve the texts. Keep the keys and placeholders such as `{n}` or `{ago}` unchanged.
3. Open a pull request. A new language: copy `en.json` to `<code>.json` (two-letter code like `fr.json`) and translate the values.

`python tools/build.py` checks that every language file has exactly the keys of `en.json`.

## Code
* Edit the appropriate [source fragment](src/README.md), never the generated `roompilot-card.js` directly. Keep `src/manifest.json` complete and ordered.
* Run `python tools/build.py`, commit the source and the built file together in every commit (HACS loads the built file). Every PR must have a directly downloadable root bundle; Validate uploads the exact head's standalone JS as a test artifact.
* Test with the harness in `tools/` (see [tools/README.md](tools/README.md)) and in a real Home Assistant.
* Read [AGENTS.md](AGENTS.md): it describes the architecture and all design decisions.

## Before you open a pull request

1. `python tools/build.py` (commit the rebuilt `roompilot-card.js`)
2. `python tools/test.py` (needs `pip install playwright` and `playwright install chromium`)
3. New texts only in `translations/*.json`, all four languages, same keys.
