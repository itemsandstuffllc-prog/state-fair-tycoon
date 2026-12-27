# 3D style test: benchmark results

Results pasted by Alex from the benchmark built into the 3D style test. Frame rates are capped by the display's refresh rate, so the CPU and GPU milliseconds are the figures to compare.

## Desktop PC, December 27, 2026

- Browser: Claude desktop app (Electron 45.8.2, Chrome 156 engine), Windows 10 x64
- Graphics: NVIDIA GeForce RTX 4080 SUPER, Direct3D 11 through ANGLE
- Canvas: 1851 x 1258, pixel ratio 1
- Camera: Flat. Shadow map: 4096.

| Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| 250 | Day | 180.0 | 175.4 | 0.2 | 1.0 | 25 | 285,824 |
| 1,000 | Day | 180.0 | 175.1 | 0.3 | 1.2 | 25 | 413,324 |
| 3,000 | Day | 180.0 | 175.4 | 0.3 | 1.1 | 25 | 753,324 |
| 6,000 | Day | 180.0 | 175.4 | 0.5 | 1.1 | 25 | 1,263,324 |
| 250 | Night | 180.0 | 175.1 | 0.3 | 2.5 | 27 | 285,938 |
| 1,000 | Night | 180.0 | 175.4 | 0.3 | 2.6 | 27 | 413,438 |
| 3,000 | Night | 180.0 | 175.4 | 0.4 | 2.8 | 27 | 753,438 |
| 6,000 | Night | 180.0 | 175.4 | 0.5 | 3.1 | 27 | 1,263,438 |

Reading: the heaviest case, 6,000 guests at night, takes 3.6 ms of CPU and GPU time a frame. A 60 fps frame allows 16.7 ms. The 180 fps average is the monitor's cap.

## iPhone, December 27, 2026

- Browser: Safari 26.6.3 on iPhone (user agent reports iPhone OS 18_7)
- Graphics: Apple GPU
- Canvas: 804 x 1240 (page 402 x 620, device pixel ratio 3, drawn at the capped ratio of 2)
- Camera: Flat. Shadow map: 2048. Safari does not report GPU time.

| Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| 250 | Day | 60.0 | 53.6 | 1.5 | n/a | 25 | 285,824 |
| 1,000 | Day | 60.0 | 58.8 | 1.4 | n/a | 25 | 413,324 |
| 3,000 | Day | 60.0 | 49.2 | 1.5 | n/a | 25 | 753,324 |
| 6,000 | Day | 60.0 | 51.7 | 1.4 | n/a | 25 | 1,263,324 |
| 250 | Night | 60.0 | 58.8 | 1.2 | n/a | 27 | 285,938 |
| 1,000 | Night | 60.0 | 58.8 | 1.3 | n/a | 27 | 413,438 |
| 3,000 | Night | 59.9 | 50.8 | 1.5 | n/a | 27 | 753,438 |
| 6,000 | Night | 60.0 | 56.6 | 1.7 | n/a | 27 | 1,263,438 |

Reading: the phone holds its 60 fps cap at every guest count, with the slowest frames between 49 and 59 fps. Without GPU time there is no way to see how much room is left. Each step ran about five seconds, so this does not show heat throttling or battery drain over a long session.

Still needed: a laptop with integrated graphics, an older or mid-range phone, and a ten-minute run on a phone to check for throttling.
