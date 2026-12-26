# RoomPilot 1.0.1 runtime performance

Benchmark: [GitHub Actions run 51982036613](https://github.com/albummi/roompilot-card/actions/runs/51982036613). Baseline 1.0.0: `74cc4f30becb8cc3515e841d139bb25fa92d5549`; tested 1.0.1: `ab1affe8575913cff4a4d1f23b1c21899fd1340f`. JavaScript blob: `73396eff35b5c11b79073a8d290aa392b1582147`.

Same GitHub runner, Chromium mock harness, 20 cards, 2,000 filler entities, three repetitions per mode (median). The CPU-throttled frame test is a single measurement per mode with six cards, 6x CPU slowdown, 30 updates. Submenu test uses six cards, 40 toggles at each width and live updates.

| Metric | 1.0.0 | 1.0.1 normal | 1.0.1 low |
|---|---:|---:|---:|
| Initial setup (ms) | 73.70 | 78.40 | 77.20 |
| Irrelevant state (µs/card) | 0.695 | 0.730 | 0.843 |
| Light update (µs/card) | 47.54 | 7.87 | 7.69 |
| Layout-changing update (µs/card) | 111.85 | 70.78 | 71.82 |
| Browser task time (ms) | 724 | 543 | 399 |
| Style recalculations | 92 | 81 | 30 |
| Live submenu updates P95, 320px (ms) | 11.6 | 1.8 | 1.8 |
| Live submenu updates P95, 580px (ms) | 9.9 | 2.4 | 2.1 |
| Frame intervals >33.4ms during submenu live updates | 0 | 0 | 0 |

No artificial update delay or functional changes to confirmations. The low mode reduces decorative animation, not state-update frequency. Results are synthetic and not measured on real HA/NSPanel hardware. Startup is slightly slower and irrelevant updates cost marginally more; the optimization targets interaction and steady-state work. The comparative workflow and raw artifacts are linked above.
