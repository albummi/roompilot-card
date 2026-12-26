# RoomPilot 1.0.1 runtime performance

Benchmark: [GitHub Actions run 51982036613](https://github.com/albummi/roompilot-card/actions/runs/51982036613). Baseline 1.0.0: `74cc4f30becb8cc3515e841d139bb25fa92d5549`; tested 1.0.1: `ab1affe8575913cff4a4d1f23b1c21899fd1340f`. JavaScript blob: `73396eff35b5c11b79073a8d290aa392b1582147`.

Measured on 26 December 2026 in headless Chromium on the same GitHub Actions runner, using the existing mocked Home Assistant harness. `bench.py`: 20 cards, 2,000 filler entities, three repetitions per mode (median). `perf_frames.py`: six cards, 6× CPU slowdown, 30 updates at 100 ms intervals; one run per mode. `perf_submenus.py`: six cards, 6× CPU slowdown, 40 toggles at each width (320/580 px), followed by 30 live updates; one run per mode. P95 is the 95th percentile of the measured sample. Lower values are better. The two-frame timing is not the duration of a completed animation or physical touch-to-photon latency.

| Metric | 1.0.0 baseline | 1.0.1 Standard | 1.0.1 Low Performance |
|---|---:|---:|---:|
| Light update (µs/card/update) | 47.54 | 7.87 | 7.69 |
| Layout-changing update (µs/card/update) | 111.85 | 70.78 | 71.82 |
| Unrelated state update (µs/card/update) | 0.695 | 0.730 | 0.843 |
| Total browser task time (ms) | 724 | 543 | 399 |
| Browser layout time (ms) | 95 | 88 | 80 |
| Browser style calculation time (ms) | 92 | 99 | 30 |
| Style recalculations (count) | 92 | 81 | 30 |
| Submenu toggle synchronous processing P95, 320px (ms) | 6.0 | 4.7 | 5.5 |
| Submenu toggle synchronous processing P95, 580px (ms) | 5.5 | 5.6 | 4.7 |
| Submenu toggle + two animation frames P95, 320px (ms) | 49.5 | 44.9 | 34.5 |
| Submenu toggle + two animation frames P95, 580px (ms) | 47.3 | 35.9 | 34.4 |
| Live submenu updates P95, 320px (ms) | 11.6 | 1.8 | 1.8 |
| Live submenu updates P95, 580px (ms) | 9.9 | 2.4 | 2.1 |
| Frame intervals >33.4ms during submenu live updates (count) | 0 | 0 | 0 |
| Initial setup, secondary metric (ms) | 73.7 | 78.4 | 77.2 |

Compared with 1.0.0, the 1.0.1 Standard mode reduces light-update processing by 83.4%, layout-changing update processing by 36.7%, and browser task time by 25.0%. Low Performance Mode reduces browser task time by a further 26.5% and style recalculations by 63.0% relative to Standard. The normal and low modes have almost identical synchronous state-update costs; low mode is not uniformly faster on every metric. The largest gains are reduced rendering/animation work and targeted updates, not faster first loading. Initial setup and unrelated update times are slightly higher in this sample. These are synthetic browser results, not measured CPU utilization, battery drain or real Home Assistant/NSPanel latency. Test on actual hardware before drawing device-specific conclusions.
