# 3D style test: benchmark results

Results pasted by the designer from the benchmark built into the 3D style test. Frame rates are capped by the display's refresh rate, so the CPU and GPU milliseconds are the figures to compare.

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

## iPhone 17 Pro, December 27, 2026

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

Reading: this is a top-end phone. It holds its 60 fps cap at every guest count, with the slowest frames between 49 and 59 fps. Without GPU time there is no way to see how much room is left. Each step ran about five seconds, so this does not show heat throttling or battery drain over a long session.

## Second desktop PC (AMD Radeon RX 5500), December 27, 2026

- Browser: Claude desktop app (Electron 45.8.2, Chrome 156 engine), Windows 10 x64
- Graphics: AMD Radeon RX 5500, Direct3D 11 through ANGLE
- Canvas: 1095 x 898, pixel ratio 1
- Camera: Flat. Shadow map: 4096.

| Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| 250 | Day | 59.9 | 58.1 | 0.7 | 2.6 | 25 | 285,824 |
| 1,000 | Day | 59.9 | 58.1 | 0.8 | 2.9 | 25 | 413,324 |
| 3,000 | Day | 59.9 | 58.4 | 0.9 | 3.3 | 25 | 753,324 |
| 6,000 | Day | 59.9 | 58.3 | 1.1 | 4.5 | 25 | 1,263,324 |
| 250 | Night | 59.9 | 58.3 | 0.8 | 2.5 | 27 | 285,938 |
| 1,000 | Night | 59.9 | 59.1 | 0.9 | 2.8 | 27 | 413,438 |
| 3,000 | Night | 59.9 | 58.6 | 1.2 | 2.8 | 27 | 753,438 |
| 6,000 | Night | 59.9 | 58.1 | 1.3 | 3.7 | 27 | 1,263,438 |

Reading: an older mid-range graphics card (launched about 2019). It holds its 60 fps display cap at every guest count, with the slowest frames at 58 fps or better. The heaviest case here is 6,000 guests by day at 5.6 ms of CPU and GPU time a frame, about a third of the 16.7 ms a 60 fps frame allows. At 1,000 guests at night, the proposed pass-bar case, a frame takes 3.7 ms.

Two cautions. The canvas has under half the pixels of the first PC's run (0.98 million against 2.33 million), so a full-screen run will cost more GPU time. And this is still a dedicated graphics card, not integrated laptop graphics.

What it shows about the scene: draw calls stay at 25 to 27 from 250 to 6,000 guests, and by day GPU time rises from 2.6 ms to 4.5 ms while triangles grow more than fourfold. The fixed scene (shadows, lighting, fill) costs more than the crowd does, so the setting to lower on weak hardware is shadow quality, not guest count.

## Second desktop PC, full screen in Chrome, December 27, 2026

Run remotely by Claude through the Chrome extension, with the designer's go-ahead. This is the baseline for the detail pass: the same bare scene as above, at full screen, in the browser the next runs will use.

- Browser: Chrome on Windows (window 1936 x 1048)
- Graphics: AMD Radeon RX 5500, Direct3D 11 through ANGLE
- Canvas: 1920 x 900
- Camera: Flat.

| Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| 250 | Day | 57.2 | 53.7 | 0.8 | 3.9 | 26 | 286,832 |
| 1,000 | Day | 57.5 | 54.2 | 0.8 | 4.0 | 26 | 414,332 |
| 3,000 | Day | 57.5 | 53.5 | 0.9 | 4.4 | 26 | 754,332 |
| 6,000 | Day | 57.4 | 54.5 | 1.0 | 5.7 | 26 | 1,264,332 |
| 250 | Night | 57.3 | 54.0 | 0.8 | 3.9 | 28 | 286,946 |
| 1,000 | Night | 57.5 | 54.2 | 0.9 | 3.9 | 28 | 414,446 |
| 3,000 | Night | 57.4 | 54.8 | 1.0 | 4.7 | 28 | 754,446 |
| 6,000 | Night | 57.4 | 54.1 | 1.2 | 5.9 | 28 | 1,264,446 |

Reading: at 1.73 million pixels, against 0.98 million in the small-window run, GPU time rises by about 1 to 2 ms. The heaviest case is 6,000 guests at night at 7.1 ms a frame, 43% of the 16.7 ms budget. At 1,000 guests at night a frame takes 4.8 ms. That leaves roughly 9 to 12 ms on this card for the extra detail at the High setting.

Two cautions. The averages sit near 57 fps, not 60. The tab was being driven and screenshotted remotely during the run, which is the likely cause, so compare the CPU and GPU milliseconds, not the fps. And the triangle and draw call counts are slightly higher than in the earlier runs because the page had a small update in between.

## Detailed scene on the second desktop PC, full screen in Chrome, December 27, 2026

The first run of the detail pass: textured ground, softer light, props, the giant slide, clothed guests and three graphics levels. Run remotely by Claude through the Chrome extension, in the same window as the baseline above. Settings: Restored, no theme, flat camera.

- Browser: Chrome on Windows (window 1936 x 1048)
- Graphics: AMD Radeon RX 5500, Direct3D 11 through ANGLE
- Canvas: 1920 x 900

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.4 | 54.5 | 0.8 | 6.3 | 43 | 571,338 |
| High | 1,000 | Day | 57.4 | 54.0 | 0.9 | 7.1 | 43 | 848,598 |
| High | 3,000 | Day | 57.5 | 54.9 | 1.0 | 7.2 | 43 | 979,470 |
| High | 6,000 | Day | 57.5 | 54.5 | 1.3 | 8.1 | 43 | 1,477,594 |
| High | 250 | Night | 57.3 | 54.2 | 0.9 | 5.6 | 45 | 571,720 |
| High | 1,000 | Night | 57.6 | 54.9 | 0.9 | 6.1 | 45 | 848,980 |
| High | 3,000 | Night | 57.6 | 54.7 | 1.1 | 6.1 | 45 | 979,852 |
| High | 6,000 | Night | 57.4 | 54.1 | 1.3 | 7.6 | 45 | 1,477,976 |
| Medium | 1,000 | Night | 57.5 | 54.5 | 0.9 | 6.3 | 34 | 688,766 |
| Medium | 6,000 | Night | 57.4 | 54.4 | 1.2 | 8.3 | 34 | 1,255,766 |
| Low | 1,000 | Night | 57.4 | 54.9 | 0.8 | 3.4 | 30 | 407,202 |
| Low | 6,000 | Night | 57.4 | 54.4 | 1.1 | 6.3 | 30 | 1,177,202 |

Reading: High holds the same frame rate as the bare scene. Its heaviest case is 6,000 guests by day at 9.4 ms a frame, 56% of the 16.7 ms budget. At 3,000 guests at night, the proposed bar for High, a frame takes 7.2 ms. Against the baseline in the same window, the detail costs about 2 ms a frame (1,000 guests at night: 4.8 ms before, 7.0 ms now). Low at 1,000 guests at night takes 4.2 ms.

Problems seen:

- **Medium is not cheaper than High.** At 1,000 guests at night it took 7.2 ms against High's 7.0 ms, and at 6,000 it took 9.5 ms against 8.9 ms, with fewer triangles and draw calls. Either the level is not saving what it should, or the first seconds after switching levels are being measured. To be looked at.
- **Slow start.** The page showed a blank gray screen for roughly 10 to 15 seconds before the scene appeared.
- The averages again sit near 57 fps, as in the baseline, so that is this setup's cap. Compare the milliseconds.

## Detailed scene on the iPhone 17 Pro, December 27, 2026

Pasted by the designer. Settings: High, Restored, no theme, flat camera.

- Browser: the Claude app's web view on iPhone (user agent reports iPhone OS 18_7)
- Graphics: Apple GPU
- Canvas: 804 x 1516 (page 402 x 758, device pixel ratio 3, drawn at the capped ratio of 2)
- Shadow map: 2048. GPU time is not reported on iPhone.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 60.0 | 53.6 | 1.5 | n/a | 41 | 567,882 |
| High | 1,000 | Day | 60.0 | 53.6 | 0.9 | n/a | 41 | 845,172 |
| High | 3,000 | Day | 59.6 | 34.9 | 0.6 | n/a | 41 | 974,526 |
| High | 6,000 | Day | 60.0 | 52.6 | 0.2 | n/a | 41 | 1,475,244 |
| High | 250 | Night | 60.0 | 53.6 | 1.4 | n/a | 43 | 568,264 |
| High | 1,000 | Night | 60.0 | 55.6 | 0.8 | n/a | 43 | 845,554 |
| High | 3,000 | Night | 60.0 | 49.2 | 0.4 | n/a | 43 | 974,908 |
| High | 6,000 | Night | 60.0 | 52.6 | 0.2 | n/a | 43 | 1,475,626 |
| Medium | 1,000 | Night | 60.0 | 56.6 | 1.3 | n/a | 32 | 685,310 |
| Medium | 6,000 | Night | 60.0 | 55.6 | 0.2 | n/a | 32 | 1,252,310 |
| Low | 1,000 | Night | 60.0 | 58.8 | 1.1 | n/a | 28 | 403,746 |
| Low | 6,000 | Night | 60.0 | 50.8 | 1.8 | n/a | 28 | 1,173,746 |

Reading: this top-end phone holds its 60 fps cap at High at every guest count. The slowest frames are in the same range as the bare scene, with one exception: both 3,000-guest steps dip (34.9 and 49.2 fps). That is the guest count where the crowd switches to the simpler body, so the switch itself probably causes a hitch.

Cautions. The CPU figures are not reliable here: they fall as the crowd grows (1.5 ms at 250 guests, 0.2 ms at 6,000), which cannot be right, and the phone's timer is coarse. With no GPU time there is no way to see how much room is left. Each step ran about five seconds, so heat and battery are untested. The page starts at Medium on a phone. The designer switched it to High by hand for this run.

## After the fix pass, second desktop PC, full screen in Chrome, December 27, 2026

Run remotely by Claude through the Chrome extension, same window as the two runs above. Settings: High, Restored, no theme, flat camera. The fix pass turned the giant slide, made Medium cheaper for each pixel, loaded both guest bodies up front, showed a loading message at once and kept walkers out of lines.

- Graphics: AMD Radeon RX 5500. Canvas: 1920 x 900.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.4 | 54.1 | 0.9 | 5.2 | 43 | 564,054 |
| High | 1,000 | Day | 57.6 | 54.4 | 0.9 | 5.6 | 43 | 842,098 |
| High | 3,000 | Day | 57.5 | 53.9 | 1.2 | 5.9 | 43 | 971,744 |
| High | 6,000 | Day | 57.3 | 53.5 | 1.6 | 7.5 | 43 | 1,467,960 |
| High | 250 | Night | 57.4 | 54.2 | 0.9 | 5.6 | 45 | 564,436 |
| High | 1,000 | Night | 57.6 | 54.2 | 1.0 | 646.4 (bad reading) | 45 | 842,480 |
| High | 3,000 | Night | 57.5 | 54.2 | 1.2 | 6.0 | 45 | 972,126 |
| High | 6,000 | Night | 57.5 | 54.1 | 1.5 | 7.6 | 45 | 1,468,342 |
| Medium | 1,000 | Night | 57.6 | 54.6 | 0.9 | 4.8 | 34 | 479,728 |
| Medium | 6,000 | Night | 57.5 | 54.4 | 1.3 | 7.4 | 34 | 1,249,728 |
| Low | 1,000 | Night | 57.5 | 54.2 | 0.9 | 2.3 | 30 | 407,202 |
| Low | 6,000 | Night | 57.7 | 54.6 | 1.5 | 6.1 | 30 | 1,177,202 |

Reading:

- **Loading.** The loading message showed at once and the scene was up about three seconds later, against 10 to 15 seconds of blank gray before.
- **High** got a little cheaper. Its heaviest case is 6,000 guests by day at 9.1 ms a frame, 54% of the budget. At 3,000 guests at night it takes 7.2 ms.
- **Medium is now cheaper than High at normal crowds:** 5.7 ms a frame at 1,000 guests at night, against about 7 ms for High (taking High's neighbors, since its own reading is bad). At 6,000 guests the two are close (8.7 ms against 9.1 ms), because the crowd is most of the cost by then.
- **Low:** 3.2 ms at 1,000 guests at night, down from 4.2 ms.
- **One bad reading.** High at 1,000 guests at night shows 646.4 ms of GPU time while holding 57.6 fps, which is impossible. One wild sample from the GPU timer got into the average. The benchmark should drop readings like that.

## After the third pass, second desktop PC, full screen in Chrome, December 27, 2026

Run remotely by Claude, same window. The third pass fixed the carousel's frozen shadow, added crowd avoidance and idle motion, rebuilt the dairy building and filtered the GPU timer. Settings: High, Restored, no theme, flat camera. Canvas 1920 x 900, Radeon RX 5500.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.4 | 54.6 | 1.1 | 5.9 | 47 | 588,423 |
| High | 1,000 | Day | 15.1 (not valid) | 1.0 | 1.4 | 5.7 | 47 | 867,247 |
| High | 3,000 | Day | 57.5 | 54.4 | 1.8 | 6.4 | 47 | 1,000,145 |
| High | 6,000 | Day | 57.4 | 54.7 | 2.3 | 7.9 | 47 | 1,499,949 |
| High | 250 | Night | 57.5 | 54.2 | 1.0 | 4.9 | 49 | 588,807 |
| High | 1,000 | Night | 57.3 | 54.2 | 1.4 | 5.4 | 49 | 867,631 |
| High | 3,000 | Night | 57.5 | 54.1 | 1.7 | 6.1 | 49 | 1,000,529 |
| High | 6,000 | Night | 57.6 | 54.1 | 2.4 | 7.9 | 49 | 1,500,333 |
| Medium | 1,000 | Night | 57.5 | 54.2 | 1.3 | 4.6 | 38 | 500,581 |
| Medium | 6,000 | Night | 57.3 | 54.4 | 2.3 | 7.7 | 38 | 1,270,581 |
| Low | 1,000 | Night | 57.5 | 54.3 | 1.2 | 2.0 | 34 | 416,550 |
| Low | 6,000 | Night | 57.6 | 54.2 | 2.2 | 5.2 | 34 | 1,186,550 |

Reading:

- **The crowd now costs script time.** CPU time at 6,000 guests rose from about 1.5 ms to 2.3 to 2.4 ms, and at 1,000 guests from 1.0 ms to 1.4 ms. That is the avoidance and idle motion.
- **High** is at 6.8 ms a frame at 1,000 guests at night, 7.8 ms at 3,000 and 10.3 ms in its heaviest case (6,000 at night), 62% of the budget.
- **Medium** 5.9 ms and **Low** 3.2 ms at 1,000 guests at night.
- **The GPU timer filter works.** No wild reading this time.
- **One row is not valid.** High at 1,000 guests by day shows 15.1 fps. That step ran across a gap between two of Claude's remote commands, and this PC's Chrome slows a tab to about 1 fps whenever the remote control is idle (the window is probably covered or the display asleep). Its CPU and GPU times are in line with the rows around it. Remote runs need one unbroken command for the whole benchmark.

Still needed: a phone rerun to see whether the dip at 3,000 guests is gone, a laptop with integrated graphics at Low, an older or mid-range phone, and a ten-minute run on a phone to check for throttling.

## After the fourth pass: path finding and the ground-level chairlift, December 27, 2026

Not yet run on real hardware. These numbers come from the software-rendering check in the cloud workspace. It is slow, so they are only good for comparing before with after. High, restored fair, 60 simulated seconds.

| Guests | Within 32 cm of another guest, before | After | Walkers stopped, after | Speed as a share of wished, after | Crowd script a frame, before | After |
|---|---|---|---|---|---|---|
| 1,000 | 0% | 0% | 3.2% | 89% | 0.35 ms | 0.35 ms |
| 3,000 | 0.002% | 0% | 7.7% | 78% | 0.65 ms | 1.00 ms |
| 6,000 | 0.34% | 0% | 13.9% | 66% | 1.22 ms | 1.66 ms |

Reading:

- **Nobody overlaps now.** Guests wait or walk around each other. The price is a slower crowd, because waiting replaces shoving.
- **Script cost** is level at 1,000 guests and up by about half at 3,000.
- **Draw calls did not change** (49 at High, 38 at Medium, 34 at Low at night) and triangle counts fell slightly.
- At 6,000 guests knots still form at the busiest corners. About 1 walker in 17,000 at any moment has waited over 20 seconds.

Still needed: this pass on the phone.

### The same pass on the second desktop PC, full screen in Chrome, December 27, 2026

Run remotely by Claude in one unbroken batch, so no row is spoiled by a gap. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.4 | 54.2 | 1.4 | 4.8 | 47 | 576,645 |
| High | 1,000 | Day | 57.3 | 53.9 | 1.5 | 6.5 | 47 | 852,485 |
| High | 3,000 | Day | 57.4 | 54.0 | 2.3 | 6.1 | 47 | 982,015 |
| High | 6,000 | Day | 57.4 | 53.9 | 2.9 | 7.9 | 47 | 1,478,427 |
| High | 250 | Night | 57.4 | 54.5 | 1.2 | 4.5 | 49 | 577,029 |
| High | 1,000 | Night | 57.5 | 54.7 | 1.5 | 5.4 | 49 | 852,869 |
| High | 3,000 | Night | 57.6 | 54.9 | 2.2 | 6.1 | 49 | 982,399 |
| High | 6,000 | Night | 57.4 | 54.6 | 3.0 | 8.0 | 49 | 1,478,811 |
| Medium | 1,000 | Night | 57.6 | 54.6 | 1.4 | 5.1 | 38 | 490,921 |
| Medium | 6,000 | Night | 57.6 | 54.6 | 2.9 | 7.7 | 38 | 1,260,921 |
| Low | 1,000 | Night | 57.5 | 54.5 | 1.5 | 2.1 | 34 | 407,128 |
| Low | 6,000 | Night | 57.6 | 54.3 | 2.8 | 5.6 | 34 | 1,177,128 |

Reading:

- **Path finding costs about half a millisecond of script time at 3,000 and 6,000 guests.** CPU time went from 1.7 to 2.2 ms at 3,000 and from 2.4 to 3.0 ms at 6,000. At 1,000 guests it barely moved, 1.4 to 1.5 ms.
- **Graphics time did not change.**
- **The heaviest case** is still High with 6,000 guests at night: 11.0 ms a frame, 66% of the budget, up from 10.3 ms.
- **Every row is valid** this time, and the frame rate never left 57 fps.


## After pass 5a: natural walking, shadows on people, the chairlift's look, December 27, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude in one unbroken batch. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.4 | 53.6 | 1.2 | 5.0 | 53 | 632,673 |
| High | 1,000 | Day | 57.5 | 53.9 | 1.6 | 6.2 | 53 | 998,683 |
| High | 3,000 | Day | 57.3 | 53.8 | 2.5 | 7.3 | 53 | 1,294,599 |
| High | 6,000 | Day | 57.0 | 54.2 | 3.6 | 9.9 | 53 | 2,078,855 |
| High | 250 | Night | 57.4 | 53.9 | 1.2 | 4.6 | 51 | 596,569 |
| High | 1,000 | Night | 57.5 | 54.5 | 1.6 | 5.6 | 51 | 891,421 |
| High | 3,000 | Night | 57.4 | 54.7 | 2.5 | 6.4 | 51 | 997,329 |
| High | 6,000 | Night | 57.6 | 54.0 | 3.6 | 8.4 | 51 | 1,497,083 |
| Medium | 1,000 | Night | 57.4 | 54.5 | 1.6 | 5.4 | 42 | 513,077 |
| Medium | 6,000 | Night | 57.5 | 54.0 | 3.7 | 8.3 | 42 | 1,310,177 |
| Low | 1,000 | Night | 57.5 | 54.2 | 1.7 | 2.0 | 38 | 427,290 |
| Low | 6,000 | Night | 57.4 | 54.2 | 3.6 | 6.2 | 38 | 1,224,470 |

Reading:

- **Real shadows on people cost most by day at High.** GPU time at 6,000 guests by day went from 7.9 to 9.9 ms, and at 3,000 from 6.1 to 7.3 ms. Night barely moved.
- **Walking costs script time.** CPU time at 6,000 guests went from 3.0 to 3.6 ms, and at 3,000 from 2.2 to 2.5 ms.
- **The heaviest case is now High with 6,000 guests by day:** 13.5 ms a frame, 81% of the budget. It was 10.8 ms. It still holds 57 fps, but there is little room left at that crowd size.
- **At 3,000 guests by day** High takes 9.8 ms, 59% of the budget.
- **Medium and Low** now draw strollers and scooters with a shadow each, which they did not before. Low with 6,000 guests went from 5.6 to 6.2 ms of GPU time.

If later rounds need the room, the first thing to cut is the detail of the shadow bodies above 3,000 guests.


## After pass 5b: grand gate, historic pavilion, sign variety, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500. Two clean runs agreed to within 0.1 ms; the table is the second one.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.5 | 54.7 | 1.3 | 7.0 | 54 | 650,812 |
| High | 1,000 | Day | 57.6 | 53.9 | 1.7 | 8.3 | 54 | 1,021,074 |
| High | 3,000 | Day | 57.6 | 54.2 | 2.8 | 9.4 | 54 | 1,319,282 |
| High | 6,000 | Day | 57.2 | 54.2 | 3.8 | 11.9 | 54 | 2,103,166 |
| High | 250 | Night | 57.6 | 54.4 | 1.5 | 4.8 | 52 | 613,724 |
| High | 1,000 | Night | 57.6 | 54.5 | 1.8 | 5.8 | 52 | 910,728 |
| High | 3,000 | Night | 57.6 | 54.2 | 2.6 | 6.6 | 52 | 1,018,012 |
| High | 6,000 | Night | 57.6 | 54.7 | 3.8 | 8.6 | 52 | 1,517,618 |
| Medium | 1,000 | Night | 57.4 | 54.6 | 1.8 | 5.5 | 43 | 537,224 |
| Medium | 6,000 | Night | 57.7 | 54.6 | 3.6 | 8.3 | 43 | 1,336,476 |
| Low | 1,000 | Night | 57.5 | 54.7 | 1.8 | 2.2 | 39 | 424,981 |
| Low | 6,000 | Night | 57.6 | 54.6 | 3.6 | 6.3 | 39 | 1,219,487 |

Reading, corrected after the tests below:

- **The frame rate holds at 57 fps in every row.**
- **Pass 5b did not make drawing slower. The 2.0 ms the table shows by day is a wait that the timer counted, not work.** The tests in the next section show it. With the two passes timed apart, the same page reads 5.3, 6.5, 7.6 and 10.1 ms by day, against 5.0, 6.2, 7.3 and 9.8 for pass 5a: 0.3 ms more.
- **The heaviest case, High with 6,000 guests by day, is 13.8 ms a frame, 83% of the budget.** It was 81%. The 94% that this table suggests is wrong.
- **Medium and Low did not change.**

A note on running this remotely late at night: with the PC's screen asleep, Chrome slows a window to 1 frame a second for a couple of minutes after it is resized, and a benchmark started then never finishes. The run only counts if the panel shows 57 fps just before the benchmark button is pressed.


## Where the 2 ms by day came from: twelve test runs, December 28, 2026

Same PC and settings. Each page is pass 5b with one thing changed. GPU ms by day at High:

| Page | What differs from pass 5b | Day draw calls | 250 | 1,000 | 3,000 | 6,000 | Reads |
|---|---|---|---|---|---|---|---|
| pass 5a, run again | the pass before | 53 | 5.0 | 6.2 | 7.3 | 9.8 | fast |
| pass 5b | | 54 | 7.0 | 8.3 | 9.4 | 11.9 | slow |
| no shader changes | brick and roof-light shader code taken out | 54 | 7.5 | 8.4 | 9.3 | 12.0 | slow |
| no gate | gate, letters, ticket lines and iron fence taken out | 53 | 5.1 | 6.3 | 7.4 | 10.0 | fast |
| no ticket lines | gate kept, no lines, nobody outside | 54 | 6.9 | 8.2 | 9.3 | 12.0 | slow |
| gate as one group | gate drawn as its own mesh | 57 | 7.5 | 8.6 | 9.6 | 12.0 | slow |
| letters in own group | only the letters moved to their own mesh | 55 | 7.4 | 8.2 | 9.1 | 12.0 | slow |
| no letters | gate kept, name not built | 53 | 5.3 | 6.5 | 7.6 | 10.1 | fast |
| gate split in parts | five separate meshes, normal benchmark | 63 | 7.5 | 8.6 | 9.6 | 12.2 | slow |
| one small box | letters replaced by one 12-triangle glowing box | 54 | 7.3 | 8.3 | 9.4 | 12.0 | slow |
| two timers | pass 5b unchanged, shadow pass and main pass timed apart | 54 | 5.3 | 6.5 | 7.6 | 10.1 | fast |

A diagnostic page (gate split in parts, twelve day rows at 1,000 guests, one part hidden per row, crowd size never changed) read 6.5 ms in every High row, at every draw call count from 53 to 63.

What this shows:

- **No geometry is to blame.** A 12-triangle box in place of the letters reads the same 2 ms slower. The letters only looked guilty because they add one draw call.
- **The slow pages all have 54 or more draw calls by day in the normal benchmark.** The fast ones have 53.
- **With the shadow pass and the main pass timed apart, the 2 ms is gone.** Shadow pass 0.1, 0.3, 0.6 and 1.1 ms. Main pass 5.2, 6.2, 7.0 and 9.0 ms. So the single timer was counting a gap between the two passes, when the card was waiting for the rest of the frame to arrive, not drawing.
- **Not known:** why one more draw call opens that gap, and why the diagnostic sequence never shows it. Size of the big mesh was tested and is not it (a 156,000-vertex page is fast, a 127,000-vertex page is slow).
- **What to do:** time the two passes apart from now on. The benchmark in the next pass does this and adds "Shadow ms" and "Main ms" columns. Keep an eye on day draw calls anyway. When the real game gets a shadow pass of its own, measure it the same way from the start.

The test pages are not kept in the repository.


## After pass 6: vendor kit in four grades, game stalls, ticket booths, restroom building, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500. From this pass on the shadow pass and the main pass are timed apart, and GPU ms is their sum.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Shadow ms | Main ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.3 | 53.9 | 1.4 | 5.5 | 0.1 | 5.3 | 52 | 653,080 |
| High | 1,000 | Day | 57.3 | 54.1 | 1.7 | 6.3 | 0.3 | 6.0 | 52 | 1,020,890 |
| High | 3,000 | Day | 57.4 | 54.2 | 2.6 | 7.4 | 0.6 | 6.8 | 52 | 1,318,502 |
| High | 6,000 | Day | 57.2 | 54.3 | 3.7 | 9.8 | 1.1 | 8.8 | 52 | 2,101,010 |
| High | 250 | Night | 57.5 | 54.0 | 1.3 | 4.6 | 0.0 | 4.6 | 50 | 616,144 |
| High | 1,000 | Night | 57.5 | 54.6 | 1.7 | 5.6 | 0.0 | 5.6 | 50 | 912,082 |
| High | 3,000 | Night | 57.7 | 54.4 | 2.5 | 6.4 | 0.0 | 6.4 | 50 | 1,019,014 |
| High | 6,000 | Night | 57.4 | 54.2 | 3.6 | 8.4 | 0.0 | 8.4 | 50 | 1,517,922 |
| Medium | 1,000 | Night | 57.4 | 54.7 | 1.7 | 3.4 | 0.0 | 3.4 | 41 | 548,612 |
| Medium | 6,000 | Night | 57.5 | 54.3 | 3.7 | 6.1 | 0.0 | 6.1 | 41 | 1,345,992 |
| Low | 1,000 | Night | 57.8 | 54.7 | 1.6 | 2.0 | 0.0 | 2.0 | 37 | 431,990 |
| Low | 6,000 | Night | 57.6 | 54.2 | 3.5 | 4.0 | 0.0 | 4.0 | 37 | 1,232,660 |

Reading:

- **The vendor kit cost nothing.** All the new stands, the game stalls, the booths and the restroom building together draw in two fewer calls than pass 5b (52 by day, 50 at night) and about the same number of triangles.
- **The heaviest case, High with 6,000 guests by day, is 13.5 ms a frame, 81% of the budget.** That is where it stood two passes ago, before the gate and the pavilion.
- **Medium and Low read about 2 ms lower than in every earlier table** (Medium 3.4 and 6.1 ms, where it read 5.5 and 8.3; Low 2.0 and 4.0, where it read 2.2 and 6.3). Nothing in those levels was made faster. Ending one timer and starting the next makes the browser hand the frame to the card sooner, and the wait the old single timer counted is gone. So the earlier Medium and Low figures were too high by about that much, and the earlier High night figures were about right.
- **Every row holds 57 fps.**


## After pass 7: livestock that moves, show ring, rides lit at night, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500. Shadow pass and main pass timed apart.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Shadow ms | Main ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.6 | 54.2 | 1.4 | 5.3 | 0.1 | 5.2 | 56 | 677,734 |
| High | 1,000 | Day | 57.6 | 54.7 | 1.7 | 6.5 | 0.3 | 6.2 | 56 | 1,045,544 |
| High | 3,000 | Day | 57.6 | 54.7 | 2.7 | 7.5 | 0.6 | 6.9 | 56 | 1,341,948 |
| High | 6,000 | Day | 57.4 | 54.2 | 3.8 | 9.9 | 1.1 | 8.8 | 56 | 2,123,428 |
| High | 250 | Night | 57.6 | 54.2 | 1.4 | 4.8 | 0.0 | 4.8 | 53 | 639,418 |
| High | 1,000 | Night | 57.7 | 54.9 | 1.7 | 5.8 | 0.0 | 5.8 | 53 | 935,356 |
| High | 3,000 | Night | 57.4 | 54.0 | 2.6 | 6.6 | 0.0 | 6.6 | 53 | 1,041,694 |
| High | 6,000 | Night | 57.3 | 54.1 | 3.7 | 8.6 | 0.0 | 8.6 | 53 | 1,539,882 |
| Medium | 1,000 | Night | 57.6 | 54.6 | 1.7 | 3.6 | 0.0 | 3.6 | 44 | 584,686 |
| Medium | 6,000 | Night | 57.6 | 54.1 | 3.6 | 6.4 | 0.0 | 6.4 | 44 | 1,381,238 |
| Low | 1,000 | Night | 57.6 | 54.2 | 1.8 | 2.3 | 0.0 | 2.3 | 40 | 470,518 |
| Low | 6,000 | Night | 57.6 | 54.6 | 3.7 | 4.2 | 0.0 | 4.2 | 40 | 1,266,656 |

Reading:

- **Seventy animals and all the ride lights cost about 0.2 ms.** Night at High went from 8.4 to 8.6 ms with 6,000 guests. Day went from 9.8 to 9.9.
- **The heaviest case, High with 6,000 guests by day, is 13.7 ms a frame, 82% of the budget.**
- **Draw calls rose by three or four** at each level (five for the animals, one for their shadows by day, less two saved on ride bulbs). Triangles rose by about 24,000 at High and 37,000 at Medium and Low.
- **Every row holds 57 fps.**

A note on running this remotely with the PC's screen asleep: the page slows to 1 frame a second on and off for some minutes after the window is resized. Taking a full screenshot wakes it. The recipe that works is one batch that takes a small full screenshot, waits 7 seconds, presses the benchmark button and waits 98 seconds.

## After pass 8, first part: restroom doorways, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500. Shadow pass and main pass timed apart.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Shadow ms | Main ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.3 | 53.8 | 1.6 | 5.4 | 0.1 | 5.3 | 56 | 678,430 |
| High | 1,000 | Day | 57.3 | 53.8 | 1.8 | 6.5 | 0.3 | 6.2 | 56 | 1,046,240 |
| High | 3,000 | Day | 57.4 | 54.1 | 2.8 | 7.6 | 0.6 | 7.0 | 56 | 1,342,644 |
| High | 6,000 | Day | 56.8 | 54.4 | 3.8 | 9.9 | 1.1 | 8.8 | 56 | 2,124,124 |
| High | 250 | Night | 57.4 | 54.2 | 1.4 | 4.9 | 0.0 | 4.9 | 53 | 640,114 |
| High | 1,000 | Night | 57.4 | 54.5 | 1.7 | 5.9 | 0.0 | 5.9 | 53 | 936,052 |
| High | 3,000 | Night | 57.3 | 41.1 | 2.7 | 6.6 | 0.0 | 6.6 | 53 | 1,042,390 |
| High | 6,000 | Night | 57.3 | 53.9 | 3.8 | 8.6 | 0.0 | 8.6 | 53 | 1,540,578 |
| Medium | 1,000 | Night | 57.6 | 54.8 | 1.6 | 3.6 | 0.0 | 3.6 | 44 | 585,382 |
| Medium | 6,000 | Night | 57.6 | 54.7 | 3.6 | 6.4 | 0.0 | 6.4 | 44 | 1,381,934 |
| Low | 1,000 | Night | 57.5 | 53.9 | 1.7 | 2.3 | 0.0 | 2.3 | 40 | 470,998 |
| Low | 6,000 | Night | 57.5 | 54.7 | 3.6 | 4.2 | 0.0 | 4.2 | 40 | 1,267,136 |

Reading:

- **The doorway fix costs nothing you can measure.** Graphics time is within 0.1 ms of pass 7 on every row, draw calls are the same, and triangles rose by 696 at High.
- **The heaviest case is still 13.7 ms a frame, 82% of the budget.**
- **One row shows a slowest 1% of 41.1 fps** (High, 3,000 guests, night) with a normal average. That is one slow moment in a ten second sample, on a PC run remotely with its screen asleep. The rows either side are normal.
- **Every row holds 57 fps.**

## After pass 8: food trucks, trailers and the dairy building, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera. Graphics: AMD Radeon RX 5500. Shadow pass and main pass timed apart.

Two things differ from the runs above, so compare with care. The canvas was 1920 x 844, not 1920 x 900, because the browser showed a bar at the top of the window. That is 6% fewer pixels to fill. And the screen ran at 60 frames a second this time, where earlier runs topped out near 57.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Shadow ms | Main ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 59.9 | 59.4 | 1.8 | 5.2 | 0.1 | 5.0 | 55 | 679,411 |
| High | 1,000 | Day | 59.9 | 59.3 | 2.1 | 6.4 | 0.3 | 6.1 | 55 | 1,047,221 |
| High | 3,000 | Day | 59.9 | 59.5 | 3.1 | 7.4 | 0.6 | 6.8 | 55 | 1,346,421 |
| High | 6,000 | Day | 59.9 | 59.5 | 4.1 | 9.7 | 1.1 | 8.6 | 55 | 2,129,405 |
| High | 250 | Night | 59.9 | 59.3 | 1.7 | 4.7 | 0.0 | 4.7 | 52 | 641,187 |
| High | 1,000 | Night | 59.9 | 59.4 | 2.1 | 5.7 | 0.0 | 5.7 | 52 | 937,125 |
| High | 3,000 | Night | 59.9 | 59.5 | 3.1 | 6.5 | 0.0 | 6.5 | 52 | 1,044,629 |
| High | 6,000 | Night | 59.9 | 59.5 | 4.4 | 8.5 | 0.0 | 8.5 | 52 | 1,543,603 |
| Medium | 1,000 | Night | 59.9 | 59.5 | 2.1 | 3.5 | 0.0 | 3.5 | 44 | 591,841 |
| Medium | 6,000 | Night | 59.9 | 59.5 | 4.3 | 6.3 | 0.0 | 6.3 | 44 | 1,390,879 |
| Low | 1,000 | Night | 59.9 | 59.4 | 2.1 | 2.2 | 0.0 | 2.2 | 40 | 472,133 |
| Low | 6,000 | Night | 59.9 | 59.5 | 3.9 | 4.1 | 0.0 | 4.1 | 40 | 1,270,195 |

Reading:

- **The trucks, trailers and the new dairy building cost nothing you can measure.** Draw calls are down by one at High, triangles are within 6,000 of the last run, and graphics time is within 0.2 ms on every row, some of which is the smaller canvas.
- **Script time is up by 0.2 to 0.6 ms** on most rows. Guests now walk in and out of four kinds of doorway and sit at the dairy's tables. It may also be run-to-run noise: the next run will tell.
- **The heaviest case, High with 6,000 guests by day, is 13.8 ms a frame, 83% of the budget.**
- **Every row holds the screen's full rate.**

## After pass 9: four new game stalls and lot number cards, December 28, 2026

Second desktop PC, full screen in Chrome, run remotely by Claude. Settings: High, Restored, No theme, flat camera, canvas 1920 x 900. Graphics: AMD Radeon RX 5500. Shadow pass and main pass timed apart. The screen was back at its usual rate of about 57 frames a second for this run.

| Graphics | Guests | Time | Avg fps | Slowest 1% fps | CPU ms | GPU ms | Shadow ms | Main ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| High | 250 | Day | 57.3 | 54.2 | 1.7 | 5.4 | 0.1 | 5.3 | 55 | 706,437 |
| High | 1,000 | Day | 57.2 | 53.9 | 1.9 | 6.6 | 0.3 | 6.4 | 55 | 1,074,247 |
| High | 3,000 | Day | 57.5 | 54.0 | 2.8 | 7.6 | 0.6 | 7.0 | 55 | 1,372,319 |
| High | 6,000 | Day | 56.9 | 54.6 | 4.0 | 10.0 | 1.1 | 8.9 | 55 | 2,153,827 |
| High | 250 | Night | 57.3 | 54.2 | 1.6 | 5.1 | 0.0 | 5.1 | 52 | 667,985 |
| High | 1,000 | Night | 57.3 | 54.4 | 2.1 | 6.0 | 0.0 | 6.0 | 52 | 963,923 |
| High | 3,000 | Night | 57.3 | 54.1 | 2.9 | 6.8 | 0.0 | 6.8 | 52 | 1,070,873 |
| High | 6,000 | Night | 57.3 | 54.2 | 4.1 | 8.8 | 0.0 | 8.8 | 52 | 1,569,185 |
| Medium | 1,000 | Night | 57.4 | 54.8 | 1.9 | 3.7 | 0.0 | 3.7 | 44 | 610,157 |
| Medium | 6,000 | Night | 57.5 | 54.2 | 4.0 | 6.5 | 0.0 | 6.5 | 44 | 1,407,685 |
| Low | 1,000 | Night | 57.2 | 54.1 | 2.0 | 2.3 | 0.0 | 2.3 | 40 | 486,192 |
| Low | 6,000 | Night | 57.4 | 54.1 | 3.9 | 4.3 | 0.0 | 4.3 | 40 | 1,284,976 |

Reading:

- **Four new game stalls with moving parts, two more plots and a card on every stand cost 0.1 to 0.3 ms.** Compared with the pass 8 run at the same canvas size (the restroom doorway run), graphics time is up by at most 0.2 ms by day and 0.2 ms at night. Draw calls did not rise at any level.
- **Triangles rose by about 27,000 at High,** 18,000 at Medium and 14,000 at Low.
- **The heaviest case, High with 6,000 guests by day, is 14.0 ms a frame, 84% of the budget.** It was 82% two passes ago. The page still has room, but each pass now takes a little of it.
- **Every row holds 57 fps.**
