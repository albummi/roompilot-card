# Release and repository setup

RoomPilot is a HACS custom Dashboard repository. The built file at the root is the only file Home Assistant loads. Prepare changes in a version branch and review the diff before merging to `main`.

## Prepare

```sh
python -m pip install playwright markdown
playwright install chromium
python tools/build.py
node --check roompilot-card.js
python tools/test.py
python tools/run.py
python tools/marketing.py
python tools/build_docs.py
```

Commit the source, translations, generated JS, documentation and screenshots. Ensure the Validate workflow is green for the exact final commit. Prepare a repository ZIP (for example `git archive --format=zip --prefix=roompilot-card/ HEAD > roompilot-card-1.0.0.zip`) and the standalone built JS.

## Internal test builds

Every source or translation commit includes the updated root `roompilot-card.js`. Download it directly from the PR head via Raw, or extract `roompilot-test-<commit SHA>` from the corresponding Validate run. The artifact is generated after the deterministic build and syntax check, before browser tests; it is for testing, not an approval or release. No other source files are installed in HA.

## Publish only after maintainer approval

1. Merge the reviewed version branch into main; confirm the main CI succeeds.
2. On GitHub, create a **stable**, non-prerelease release with the lowercase tag `v1.0.1` pointing to the approved commit. Use the reviewed text in [v1.0.1 release notes](releases/v1.0.1.md).
3. The **Attach release asset** workflow builds the JS from the release tag and verifies the committed build matches before attaching `roompilot-card.js`. Check the release asset actually exists.
4. Install or update via HACS (custom repository, Dashboard), hard-refresh the browser, and test in a real Home Assistant instance before publishing the Facebook posts.
5. The release pull request uses Closes #1 through #6 for the implemented issues, as requested by the maintainer; GitHub closes them on merge into main. Do not publish the release before maintainer approval.

The prior published tag is uppercase `V0.8.0`; use that exact ref when comparing with it. Do not rename or delete historical tags.
