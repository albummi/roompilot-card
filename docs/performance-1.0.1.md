# RoomPilot 1.0.1 runtime performance

Benchmark: [GitHub Actions run 52117360033](https://github.com/albummi/roompilot-card/actions/runs/52117360033). Baseline 1.0.0: `74cc4f30becb8cc3515e841d139bb25fa92d5549`; tested 1.0.1: `eb8ea81f28026b36cef77b5e7d9b6fe5c1c61b31`. JavaScript blob: `2655ee44f07b1f351edf4a1269a990e6dc289dd3`.

Measured on 27 December 2026 in headless Chromium on the same GitHub Actions runner, using the existing mocked Home Assistant harness. `bench.py`: 20 cards, 2,000 filler entities, three repetitions per mode (median). `perf_frames.py`: six cards, 6× CPU slowdown, 30 updates at 100 ms intervals; one run per mode. `perf_submenus.py`: six cards, 6× CPU slowdown, 40 toggles at each width (320/580 px), followed by 30 live updates; one run per mode. P95 is the 95th percentile of the measured sample. Lower values are better. The two-frame timing is not the duration of a completed animation or physical touch-to-photon latency.

| Metric | 1.0.0 baseline | 1.0.1 Standard | 1.0.1 Low Performance |
|---|---:|---:|---:|
| Light update (µs/card/update) | 72.94 | 9.73 | 11.03 |
| Layout-changing update (µs/card/update) | 162.18 | 81.00 | 80.07 |
| Unrelated state update (µs/card/update) | 0.863 | 0.793 | 0.988 |
| Total browser task time (ms) | 889 | 660 | 585 |
| Browser layout time (ms) | 105 | 93 | 90 |
| Browser style calculation time (ms) | 124 | 155 | 98 |
| Style recalculations (count) | 99 | 87 | 30 |
| Submenu toggle synchronous processing P95, 320px (ms) | 6.9 | 5.3 | 6.4 |
| Submenu toggle synchronous processing P95, 580px (ms) | 7.5 | 6.0 | 6.5 |
| Submenu toggle + two animation frames P95, 320px (ms) | 52.1 | 48.1 | 35.5 |
| Submenu toggle + two animation frames P95, 580px (ms) | 48.9 | 49.9 | 35.3 |
| Live submenu updates P95, 320px (ms) | 12.9 | 3.8 | 3.1 |
| Live submenu updates P95, 580px (ms) | 10.7 | 3.2 | 4.1 |
| Frame intervals >33.4ms during submenu live updates (count) | 0 | 0 | 0 |
| Initial setup, secondary metric (ms) | 97.5 | 103.9 | 101.7 |

Compared with the 1.0.0 development baseline, 1.0.1 Standard reduces light-update processing by 86.7%, layout-changing update processing by 50.1%, and total browser task time by 25.8%. Low Performance Mode reduces total browser task time by 11.4% versus Standard (34.2% versus baseline) and style recalculations by 65.5% versus Standard. Low mode is not uniformly faster: synchronous light updates and some submenu timings are slower than Standard; initial setup is slightly slower than the baseline in both modes. These are synthetic browser results, not measured CPU utilization, battery drain or real Home Assistant/NSPanel latency. The comparison is against the 1.0.0 development baseline, not the previously published 0.8.0 release. Actual-device testing remains necessary.
