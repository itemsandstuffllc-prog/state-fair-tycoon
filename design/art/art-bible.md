# State Fair Tycoon: Art Bible

This records the look of the frozen 3D style test, which the designer has seen and approved. Where the real game (`src/grounds/`) differs, aim for the style test unless he says otherwise.

Sources: `experiments/3d-style-test/index.html` ("the test"), `benchmarks.md`, `design/art/building-references.md`, `src/grounds/` (`style.json`, `stands.json`, `motion.json` and the scene code), `docs/concept/CONCEPT.md`. Names in `code` are functions or constants in the test unless another file is named. "Not set" means no value was found.

## 1. The look in five sentences

1. A low-poly, flat-shaded fair seen from above: simple shapes, solid colours, soft real shadows.
2. Warm sun and green lawns by day; cool blue night where lamps, bulbs and ride lights do the work.
3. Variety matters: many food stands, stalls and rides, from dumpy to showpiece.
4. The fair starts run-down and is restored, and you can see the difference.
5. It is busy with clothed guests, staff and animals that move and never push through each other.

## 2. Camera

**Rule: overhead, four headings, no free rotation.** "a overhead 3d design. We don't need full 360 views, we can rotate by 90 degrees". Give buildings four finished sides. Ground-level views are never needed. Roofs and toppers carry the look.

| Setting | Value (`LEVEL`, `PITCH`, `AZ`, `FOV`, `aim`) |
|---|---|
| Pitch | 40 degrees |
| Heading | 28 degrees plus quarter turns (Q and E) |
| Zoom steps (view height, m) | 108, 76 (default), 54, 37, 24 |
| Flat | orthographic, default, camera distance 230 |
| Perspective | FOV 26 degrees |
| Narrow screens | view widens up to 1.5 times |
| Pan limit | 60 m each way |
| Zoomed-out haze | fades in above 30 m view height, up to 0.42 |

**Real game:** same pitch and heading, flat only. Zoom is continuous (closest 24 m, step 1.5, home 112 m) and reaches the whole grounds.

## 3. Palette

**Rule: charcoal interface with butter trim; on the grounds, warm solid colours that stand off the grass.** The test comment reads: "Interface borrows the trailer: charcoal body, one butter-yellow trim line, cream lettering."

### Interface (test CSS)

| Name | Hex | Use |
|---|---|---|
| Body | `#23252b` | panels |
| Deep | `#191b20` | darkest panel |
| Line | `#474a53` | borders |
| Ink | `#f5efe0` | text |
| Soft | `#bdb8aa` | secondary text |
| Trim | `#e9b84a` | accent line, map markers |
| Bad / Good | `#ff9a6b` / `#a9d08a` | warnings / positive |

Fonts: League Spartan 700 and Alfa Slab One 400 for signs, Figtree 500 and 700 for UI (`FONTS`). The real game uses system fonts.

### World

| Name | Day | Night | Use |
|---|---|---|---|
| Sun | `#ffe9c2` (Low: `#fff0d2`) | `#8fb0d8` | main light |
| Sky | `#c6dcf6` (Low: `#d4e4f4`) | `#48678f` | sky fill |
| Ground bounce | `#8d7f5a` (Low: `#7a7a52`) | `#1c2433` | hemisphere ground |
| Fill | `#b4cdea` | `#4a6690` | opposite-side light |
| Haze | `#c9d6d2` | `#22344c` | zoomed out |
| Glass | `#e6f5fa` | `#4c5d68` | glazing |
| Bulb | `#cfc6b2` | `#ffffff` | sign and roof bulbs |
| Grass | `#46622a` to `#6f8c3c` | lit by night lights | lawns |

Background behind the world: `#4d6b35`.

### Food stand colour pairs (`PAIR`, main and second)

| | | |
|---|---|---|
| `#b8362b` `#f8ecd2` | `#1d7f86` `#f6f4ea` | `#27407a` `#efc04a` |
| `#3a7442` `#f6e9b8` | `#64449a` `#f4d25a` | `#cf5f1e` `#fff0cf` |
| `#c5467a` `#ffe6ec` | `#5b3620` `#f0bf62` | `#2f7fb8` `#f4fbff` |
| `#26272b` `#f0b23c` | `#7c2236` `#f2dba6` | `#5f7d24` `#fff3b0` |
| `#2c4fa3` `#ffd94a` | `#cf5346` `#c9efe4` | `#0f6b5c` `#ffd057` |

The concept doc asks that neighbours never share a pair.

## 4. Light and shadow

**Rule: everything that stands up casts a shadow, people and strollers included.** "people need better shadows... the stroller has no shadow"

### Lights (`setNight`)

| Light | Day | Night |
|---|---|---|
| Sun, from (-83, 105, 56) | 3.15 (Low 2.9) | 0.6 |
| Hemisphere | 1.5 (Low 1.75) | 0.95 (run-down 0.68) |
| Fill, from (0.8, 0.12, -0.58), not on Low | 0.42 | 0.2 |

High and Medium add a warm ground bounce by day (linear 0.1, 0.085, 0.05). Day to night takes about 0.7 s, or is instant with reduced motion.

### Static shadow map

Draw it once and keep it (PCF, no auto update). It covers x -98 to 98 and y -92 to 92, near 10, far 290, bias -0.0004, normal bias 0.12.

| Level | Map size | Filter reads |
|---|---|---|
| High | 4096 (2048 on touch or small GPUs) | 17 |
| Medium | 2048 | 4 |
| Low | 2048 | 4 |

Turning rides cast through round stand-in shapes (`casters`), so the shadow is right at every angle.

### Moving things (`castPass`, `lightField`, `BLOBS`)

| Level | By day | At night |
|---|---|---|
| High | 2048 map redrawn each frame and fitted to the view. Guests, workers, strollers, scooters, balloons, chairs. Guests cast an 88-triangle body in the same pose | patches |
| Medium | soft person-shaped patches lying away from the sun | patches |
| Low | plain dark patches | patches |

Night patches lie away from nearby lamps, stands and rides, and fade where there is no light. Strollers and scooters have their own sizes. Animals use flat patches. Patch colour is linear (0.03, 0.03, 0.045).

### Night lamps (`LAMPS`, `lampMap`, `furniture`)

Posts are 4.4 m, `#26282d` with a `#e2ad3a` cap. Globe `#ffe9b8`, glow `#ffc46b` (radius 2.6). Ground pools are RGB 214,156,72 (radius 9.5) and 150,104,46 (radius 4.6). Stand pools are 190,140,78. Bulbs `#ffe3a0`, string lights `#ffdc94`. Lamp light strength 1.25, fading with height from 1.5 m to 13 m.

## 5. Ground, paths, plants

**Rule: ground is textured, never one flat colour, and nothing is planted on a path.**

| Surface (`GROUND`, `groundData`) | Colours |
|---|---|
| Grass patches / dry | `#3f6632`, `#94934f` / `#8b8646`, `#a99a5c` |
| Dirt / mud | `#8d7550` to `#a88f66` / `#4a3323`, `#73523a` |
| Asphalt | `#9d9484` to `#b8ad97`, with `#b09b74`, `#c6b48e` |
| Gate brick plaza | `#8a5341` to `#b07a60`, pale bands `#c9b798` every 4.3 by 4.75 m |
| Low paths | `#c2b69e`, edges `#8d8370`, `#5c6234` |

Add worn dirt tracks across lawns and dirt aprons in front of stands. Darken solid surfaces near the ground (to 0.6 at the base, clear by 1.6 m) with light grain.

In the real game lawns on paving and brick are part of the ground itself (`lawn` in `wear.json`): mottled greens with small tufts, a frayed edge with a rim of dirt, and bare tracks where the ways of people cross them, dry and patchy at a run-down fair. Never lay a flat green shape on the paving. Paths are a little greyer than sand, with fine cracks at a tidy fair too.

**Ways to the halls.** A paved way leads to every door that guests use, 3 to 8 m wide by the building, never as wide as a main walk, with a small paved court before the front door where there is room. They have the paving and frayed edge of the walks. The map build lays them by rule (`tools/map/hall-paths.json`), and the crowd walks on the same lines. Benches, planters, trees and lamps stand beside them (`halls` in `furnish.json`), about half as many at a run-down fair. A building that is closed or outside the fence gets none.

Plants (`tree`, `fullPlants`, `simplePlants`):

| Plant | Colours |
|---|---|
| Broad crowns | `#4c7331`, `#416729`, `#477030`, `#3d6227`, `#4a7431`, `#5d8a3c`, `#567f38` |
| Trunk / birch trunk | `#6d5442` / `#e6e3da` |
| Birch leaves | `#7f9f45`, `#8fae50`, `#88a84a`, `#9abb5a` |
| Round crowns in the real game (`crowns.json`, High and up, close up only) | `#355a24` low to `#7aa54c` at the top |
| Bushes / blossom | `#4d7a34`, `#5a8a3b` / `#e79ab4`, `#f2c1cf` |
| Tufts / weeds | `#a39a52`, `#8a8d45` / `#7f9446`, `#99954c`, `#6a8638` |
| Pot flowers (`BLOOM`) | `#d8402f`, `#f2c230`, `#e77fa4`, `#f4f0e2`, `#a678d0` |

High and Medium add fuller oak, maple, birch and spruce.

## 6. Buildings

**Rule: flat-shaded shapes with a clear roof, contrasting trim and a few big details that read from above.** One vertex-coloured model builder (`Build`) makes them all. Finish all four sides.

**Rule: no roof hides the fair.** When the view comes close over a building that guests can enter, its roof fades and its walls stay, cut level with a pale top edge. Inside stands only what the simulation or the map says is there: the let booths in their category's colour, chalk lines for the empty ones, the stands of the food court, the seats sold at tonight's concert, and the guests who are in there. The rest is plain furniture that tells what sort of hall it is, with no number, name or show that the game does not have. The colours and measures are in `insides.json`. One building is open at a time.

### Main gate (`gate`, `gateState`, `GATE`)

**Rule: grand, and guests pass through it.** "the enterance needs to be more grand... guest can walk through the letters and have the ticketing booths". In the test, guests walk under letters that stand on the canopy.

- Dark steel lattice towers (`#23252a`), inner at x 3 and 13.6 each side, 15.4 m tall. Faceted cage tops on the end towers.
- Slatted canopy, 49 m long at 5.1 m, pale `#ece7db`, warm strip `#ffdf9e` beneath.
- Separate 3D letters, 1.9 m tall: GOLDEN EAR STATE FAIR, body `#1d3557`, face `#f6bb3e`.
- Two 5 m stone booths (`#bba079`, cap `#d9c9a8`) with three windows both sides and clerks in `#2f74b8`.
- Black iron fence `#1c1d21`, brick plaza, lines at the windows.

### Open pavilion (`pavilion`, `PAV`)

- White `#f4f0e5`, dark teal `#2a5556`, dark red `#7d2a26`, roof `#9aa2a8`, posts `#e8e1cf`.
- Two-storey middle 12 m wide, two open wings 13 m each, 9 m deep.
- Posts on stone footings with curved brackets. Booth tables along open edges.
- Six-over-six sash windows, five across the front. Two lines of dark red 3D lettering.
- Fish-scale gable, two square towers with louvred levels, hip roofs and flagpoles.
- Three square cupolas with flags per wing. High adds clapboard lines.

### Livestock barn (`barn`, `RING`)

Red `#9c3a2c`, trim `#f3ecdd`, two-pitch gambrel roof (`#6b6f76`, `#5e6269`) with cupola. Sides are open above a low board wall and both ends are open. Sliding doors `#7f2d22` with cream X braces. Straw pens, ten under the roof and five outside, a show ring of raked dirt `#a98c62`, two bleachers, floodlights and warm roof-edge strips.

### Restroom (`restroom`, `REST`)

**Rule: a real building.** He asked for "actual bathrooms that aren't portapottys". It is 7.6 by 4.4 m, 2.75 m high: brick base `#a0614a`, block wall `#e4dcc8`, gable roof `#55786a` with seams and vents, high windows, two screened doorways, RESTROOM and FAMILY RESTROOM signs (`#fdf6e3` on `#24507a`), bench and bin. Portable units only supplement it.

### Other references

The dairy building (`dairy`) is a pilot, not a likeness: cream `#efe6d2`, trim `#fffaf0`, slate `#3f5f7c`, teal `#2f6a6e`, gold `#e7b549`, stone `#8b8578`. Arena and concert hall notes are in `building-references.md`. Still wanted there: dairy exterior, barn close-up, fine arts building, food truck, game stall front, butterfly house, other gates.

## 7. Signs

**Rule: bulb marquees are for a few landmarks only.** "not every building needs the light bulb wrapped sign. that can be used fora a few". In the test it is exactly three: Dairy Building, SKY DROP and the giant slide.

| Kind | Look | Where |
|---|---|---|
| Marquee (`marquee`) | dark face `#1a1b1f`, bulbs both sides, spacing 0.44 | the three landmarks |
| Painted board (`board`) | flat colour with lettering | tickets, rides, stands |
| Cloth banner (`banner`) | painted on a bed sheet `#e9e3d2` at grade 1 | plain stands |
| Sandwich board, hanging sign | loose board; sign on an iron arm | stands |
| 3D letters (`letters`) | separate solid letters | gate, pavilion, a top-grade topper |
| Menu boards | drawn prices | stands |

Sign faces are drawn once into one atlas (`signX`). Signs glow more at night (emissive 0.22 to 1.0). Stand boards can have plain, bulb or rosette edges (`edging`). Bulb edging is not a marquee.

## 8. Food stands, game stalls, ticket booths

**Rule: no two neighbours alike, and quality shows.** "i want to make sure we have variations of how the food trucks / trailers / food tents (we will have all types) and game stalls look"

### Bodies and parts (`FRAME`, `recipe`, `kit`, scale `KS` 1.32)

Bodies: trailer (box, corner or wrapped), food truck, built stand, canopy tent, cart. A seed picks the parts, so the same seed gives the same stand. Drawn food pictures and lettering; food toppers include corn, lemon, pretzel, cone, donut, pizza, taco and cake. Workers wear aprons behind a warm window `#e9b877`. Stands sit slightly off square.

In the real game (`fronts.json`, `toppers.json`) the camera turns in quarter turns, so **a stand's name can be read from all four sides**: along the front, across the roof and on the walls, with the food it sells painted beside it. From grade 3 that food also stands on the roof. A closed stand has a pale shutter with a red sign down before its window, and **its boards, bulbs, window and pool of light are out**, by day and at night. Workers and the bulbs along the edges are drawn only close up, and not at Low. Towers are slim and stepped under an arched crest. Steam and smoke rise beside the large food on the roof, never through it.

At night the fronts are the brightest thing in a row: an open stand has lit boards and a warm pool on the ground before its counter, weaker at the poor grades, and the ground between is darker. For that the lamps reach 11 m and the strings of bulbs 7 m. **Light lies in pools.** Faint lamplight counts for less and strong light for more (`lamps.pool` in `effects.json`, at every level), so the ground between two lamps stays the blue grey of the night. Never lay a wide tint over an area. **Every walk can be followed.** Where the older lamps left a walk of the midway or the way in from the gate dark, more stand beside it or in the fence of a ride (`lamps.walks` in `style.json`), at least 9.5 m apart. At a run-down fair a third of these are out.

**The first look.** The map opens with the main gate low in the picture and the fair above it, never with the car park (`camera.home`). Trees stand on the lawns behind the gate. The car parks hold plain cars, pickups and a few buses of no make (`parked.json`), as many as the simulation's crowd brings, and the ways of those who walk in stay clear. While the grounds are built the gate picture of the front page stays up, with one line of words and no progress bar. More strings of bulbs hang from High up (`garlands` in `furnish.json`): along the lawns on both sides of the food street, over the walks to poles between the stands, and inside the gate. They keep 3 m off the chairlift and off the stands, and throw half the light of older strings.

### The ladder (`WAYS`)

"We could have dumpy looking vendors before attracting better ones"

| Part | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Body | `#dedad0`, wheels and hitch show | `#efece3`, wheels show | `#fbf8f0` or full wrap | main colour |
| Top sign | tied banner | board or stacked | stacked, shaped or letters | tower or crown |
| Edge | plain | bulbs | plain or rosettes | bulbs or rosettes |
| Roof | vents | plus feather flags, poles or pennants | plus model, floodlight or poles | poles, light bars, hanging models |
| Awning | none or flat | flat or striped | striped | striped or flat |
| Skirt | patchy | striped | polka or wrap | wrap |
| Apron | bare | bare or mat | mat or pots | tiles |
| Extras | propane, weeds | boards, propane | fan, boards | fan, boards |

Some vendors override a slot. A restored fair has 19 food stands and 4 games (`VEND`).

### Game stalls (`GAME`)

| Stall | Shape |
|---|---|
| Pony Dash | long race trailer, 7 seats with ponies, striped awning |
| Star Toss | square, striped peaked top with stars, prizes on all sides |
| Prize Patch | striped awning, prizes fill the front |
| Duck Pond | painted trailer, pond trough of ducks |

In the real game (`games.json`) a stall's name can be read from all four sides too, its boards are lit and it has a pool of light like an open stand. Bulbs run along the edges of its roof, and a large round bear sits on some roofs.

Plush colours: `#f0557a`, `#3fb6c9`, `#f6c22f`, `#7ac74f`, `#9a63d1`, `#f58a34`, `#f4f0ea`, `#4a7be0`.

### Names on the vendor booths (`market.json`)

**Rule: some carry their name, some their mark all over the cloth, some nothing.** Each market booth has a name and a flat mark that fit what it sells. A fixed draw shows them on the roof cloth, as a pattern, on a banner, along the edge or on a tall flag, each to be read from two sides or more, and leaves about one in ten plain, at a run-down fair about half. Letters on cloth have no ground of their own and do not glow like a lit board. Cloth is smoother than plaster and wood.

### Ticket booths (`booth`)

Tall blue `#24507a`, yellow `#f2c230` sign box on all four sides with TICKETS in `#7c2236`, small hip roof, clerk, warm light.

## 9. Rides and chairlift

**Rule: varied rides, each outlined in gentle colour at night.**

| Ride | Day look and motion |
|---|---|
| Big wheel | radius 13 m, 16 gondolas `#d15a40`, `#e6b64e`, `#5f9f98`, `#efe3c6`; rim `#c8492f`; 0.11 rad/s |
| Carousel | radius 6.6, roof `#f6efdf` and `#b8412f`; 0.35 rad/s |
| Drop tower | 36 m mast `#d8dce0`, braces `#a34a78`, 12 seats on car `#e08ab0` |
| Giant slide | 5 lanes `#c8452f`, `#e6b23c`, `#e9dfc6`, `#2f7f80`, `#d9743a`; 8.8 m high, 5.5 wide |

**Two forms (`ride-looks.json`):** every ride has a plain form for far views and for Low, and a fine one below 92 m of camera height from High up. Spinners and the children's rides come in several forms. Rides near each other never share their paints. At a run-down fair panels are patched and lamps are dead.

**Slide rule:** no outside stairs. Riders enter at ground level and face north going down.

**Lights (`tube`):** strips in five sets: rainbow; violet, pink and blue; amber and red; aqua and green; still warm white. Hex values are not set (computed in the shader). Colours drift slowly and brightness waves are never faster than one in two seconds, even at fast game speed. By day, rides show small pale lamps `#d9d0ba`. Stands, barn and slide also get outlines. In the real game (`lights.json`) every kind of ride, each row of game tents and the slide have rows of round bulbs along their edges, spokes and ridges, mostly warm white, pink and teal. From far off a row runs together into a line. At a run-down fair three pieces in ten are gone, and three bulbs in ten of the rest are out. Each ride has one warm pool round it, a quarter wider than its ground.

**Funhouse:** a striped gable roof, diamonds on both ends and behind, a painted sun on the back, and two small round towers, so that it is never a plain box from any side.

**Chairlift (`LIFT`, `chairlift`, `HOOD`):** "is entered from ground level, there's a slope up and down." Cable at 10.6 m, 2.7 m at stations. 26 two-seat chairs on one bent arm, hard canopies mixed `#2f7d50`, `#c4362d`, `#ecb92f`, `#2f70b4`, a panel on the back. Towers blue `#2a5c92` with red `#b5302a` crossarms. Stations are open pens with a black chain-link fence, gate, cones, floodlights and five crew. Speed 1.5 m/s. Riders are real guests.

## 10. People and animals

**Rule: clothed, varied, and well behaved.** "Would like ppl clothed. Theme day outfits etc"

### Build (`body`, `POSE_A`, `POSE_B`, `populate`)

Separate parts: legs, shoes, arms, torso, hips, head, hair, skirt, hat. The full body adds sides, shoes, cap bill, long hair and cup.

| Age | Height scale (then 1.06 times) | Width |
|---|---|---|
| Child | 0.52 to 0.82 | 0.95 to 1.2 |
| Teen | 0.87 to 1.0 | 0.86 to 1.1 |
| Adult | 0.93 to 1.09 | 0.88 to 1.30 |
| Older | 0.88 to 1.01 | 0.88 to 1.30 |

### Clothing

| Set | Colours |
|---|---|
| `SKIN` | `#f6d9c2` `#eec4a2` `#e0ac84` `#cf9468` `#b87a50` `#9c623d` `#7f4c2f` `#643a24` `#4c2b1b` `#e6b795` |
| `HAIR` | `#17130f` `#231a13` `#3a2618` `#553621` `#74502f` `#9a7443` `#c9a566` `#8a4526` `#2a201a` `#5f5a55` |
| `GREY` | `#8f8d89` `#b5b3ae` `#d9d7d1` `#ecebe6` `#a39f98` |
| `TOPS` | `#f2f0ea` `#c9ccd0` `#24304c` `#b8402f` `#6ea3c8` `#dba63c` `#3f6a45` `#e2806a` `#2b2c30` `#a895c8` `#2f7f7c` `#e6a3b4` `#7c8a4a` `#8b2f3d` `#4b6fa8` `#efe0b4` |
| `LEGS` | `#33476b` `#4a6288` `#6f88a8` `#26334d` `#b9a27a` `#cdbb95` `#2a2b2f` `#6a6f5a` `#83868c` `#8c7352` `#e4dfd2` |

Everyday mix: children 17%, teens 16%, adults 51%, older 16%. Groups of one to four: 40, 30, 18, 12%. Carried items: bag, balloon, stroller, cane, scooter, pennant.

### Theme days (`THEMES`)

| Theme | What changes |
|---|---|
| Veterans | more older guests; dark caps, camo, dress blues, flags |
| College | 57% teens; school shirts `#7a2230`, `#1d5c4c`, `#3b4190` |
| Senior | 60% older; sun hats, canes, scooters, soft colours |
| Kids | 44% children; balloons, strollers, bright tops |
| Cause | 46% of guests in `#7a4cc4` |

No real insignia or names.

### Staff (`CREW`)

Officers `#1c2333`. Cleaners in vests `#d8e03c` with caps `#e07a2c`. Vendors in the stand's colour. Gate clerks `#2f74b8`. Lift crew blue. Judge `#2b2c30`, handlers `#f2f0ea` over `#26334d`.

### Behaviour (`walking`, `think`, `steer`, `lines`, `life`)

Guests wait or walk around. No pushing, and nobody standing looks frozen.

- Keep right on paths. Step only when clear (0.43 m), else wait, find a way round, or go elsewhere.
- Turn first, then walk. No sliding.
- Groups walk together; small children hold hands. Older guests and strollers are slower.
- Standing: sway, look about, raise a hand, check a phone, lean, chat in circles, sit on benches, watch rides. Each on their own clock.
- Lines: groups join together and move up after a short delay; blocked over 6 s, they give up.
- Reduced motion starts paused.

### Animals (`SHAPE`, `ANIMAL`, `HERDS`, `roam`, `ringShow`)

He asked for "animations to live stock". Cow, pig, sheep, goat and horse are simple shapes, with coat colours in `ANIMAL`. They stand, walk, lie and graze, with chewing, ears, tails and head turns out of step. They never pass through each other or fences. In the ring, one at a time is led round while the judge turns to watch. About 70 animals when restored.

## 11. Restored against run-down

**Rule: run-down is the same fair, faded, broken and emptier.** (`FADE`, the `worn` flags, "Restored" and "Run-down" buttons)

| Item | Run-down | Restored |
|---|---|---|
| Paint | greyed 30 to 70%, rust streaks (cloth only fades) | full colour |
| Lights | one lamp in five out, bulbs dead in patches (`#4a463c`), strips about 27% dead and 10% flickering slowly, signs 60% dimmer | all on |
| Gate | dull letters `#b08f4c`, some tilted; 3 of 6 windows shut; 5 line places | 9 line places |
| Pavilion | missing letters, bare wood, patched roof, boarded windows, no flags | complete |
| Restroom | boarded, CLOSED, 6 portable units | open, 3 units |
| Ground | cracks, potholes, weeds, bald grass, litter of planks and pallets | tidy |
| Vendors | mostly grades 1 and 2, tents, covered stand, empty lots | full lineup |
| Stock | fewer animals, sagging rails, green water, fewer prizes | full |

## 12. Graphics levels and budget

**Rule: design for a mid-grade card; lower levels drop detail.** "Let's design for mid grade and we could take down the graphics in a setting."

| Draws | Ultra (the game only) | High | Medium | Low |
|---|---|---|---|---|
| World | as High | full, plus fine dairy, pavilion, props, full trees, flowers | full | simple: no giant slide, string lights or detailed extras |
| Ground, fill light, haze | as High | yes | yes | plain noise grass, no fill or haze |
| Static shadows | as High | 4096, 17 reads | 2048, 4 reads | 2048, 4 reads |
| Moving shadows by day | as High | real map | person patches | plain patches |
| Full guest body (under 3,000) | as High | yes | only under 60 m view height | never |
| Carried things | as High | all | strollers, scooters | strollers, scooters |
| Stand halos | as High | full | 0.8 | simpler stands |
| Pixel ratio cap | as High | 2 | 1.75 | 1.5 |
| True reflections, darker corners, light in haze, blur while the view moves | yes | no | no | no |

Defaults: High on desktop, Medium on touch, Low on software rendering.

People drawn at most in the real game (`levels` in `crowd.json`): Low 1,500, Medium 3,000, High 12,000, Top and Ultra 13,500. More than that and the shade on a hot day has no room for its share. From High up people go over to plainer shapes sooner (`draw.people.many`), mesh by mesh, so that nobody is drawn twice.

### Measured frame costs

Latest pass (7): Radeon RX 5500, Chrome, 1920 by 900, restored, no theme, flat. Times are ms. GPU is shadow plus main.

| Level, time | Guests | CPU | GPU | Shadow | Main | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| High day | 250 | 1.4 | 5.3 | 0.1 | 5.2 | 56 | 677,734 |
| High day | 1,000 | 1.7 | 6.5 | 0.3 | 6.2 | 56 | 1,045,544 |
| High day | 3,000 | 2.7 | 7.5 | 0.6 | 6.9 | 56 | 1,341,948 |
| High day | 6,000 | 3.8 | 9.9 | 1.1 | 8.8 | 56 | 2,123,428 |
| High night | 1,000 | 1.7 | 5.8 | 0 | 5.8 | 53 | 935,356 |
| High night | 6,000 | 3.7 | 8.6 | 0 | 8.6 | 53 | 1,539,882 |
| Medium night | 1,000 | 1.7 | 3.6 | not set | not set | 44 | 584,686 |
| Medium night | 6,000 | 3.6 | 6.4 | not set | not set | 44 | 1,381,238 |
| Low night | 1,000 | 1.8 | 2.3 | not set | not set | 40 | 470,518 |
| Low night | 6,000 | 3.7 | 4.2 | not set | not set | 40 | 1,266,656 |

The real game, before and after graphics pass 2: same card, Chrome, 1920 by 900, today's fair, median of two or three turns each way, GPU ms. Draw calls and triangles did not change. The first press of a switch in Settings holds the picture for about 1.5 s while the shaders are made anew.

| Level, view, time | Guests in view | GPU before | GPU after | Draw calls | Triangles |
|---|---|---|---|---|---|
| High, food street, day | 353 | 3.9 | 5.3 | 59 | 1,397,339 |
| High, food street, night | 551 | 4.3 | 5.8 | 64 | 1,509,385 |
| High, food street, rain | 353 | 4.3 | 5.7 | 65 | 1,431,101 |
| High, food street, rain at night | 551 | 4.6 | 6.1 | 65 | 1,511,035 |
| High, close up, day | 74 | 3.8 | 5.1 | 79 | 1,407,903 |
| High, far out, night, crowd size Top | 3,722 | 5.3 | 6.3 | 59 | 1,759,959 |
| Medium, food street, night | 257 | 3.5 | 4.2 | 62 | 1,110,949 |
| Low, food street, day | 80 | 2.9 | 3.0 | 54 | 921,585 |

The real game, before and after graphics pass 3: same card, window and fair, two turns each way, GPU ms. High draws two more calls, one for smoke, dust and confetti and one for the beams. Medium draws one more, Low none. A press of a switch in Settings no longer waits for the shaders: the longest hold was 0.17 s, against 1.6 to 2.2 s before.

| Level, view, time | Guests in view | GPU before | GPU after | Draw calls | Triangles |
|---|---|---|---|---|---|
| High, food street, day | 354 | 5.4 | 5.5 | 66 | 1,536,711 |
| High, food street, night | 526 | 5.9 | 6.0 | 71 | 1,639,154 |
| High, food street, rain at night | 526 | 6.2 | 6.3 | 72 | 1,640,804 |
| High, close up, day | 74 | 5.3 | 5.3 | 86 | 1,546,893 |
| High, far out, night | 3,020 | 5.3 | 5.3 | 66 | 1,801,844 |
| High, nature park, low sun | 34 | 5.0 | 5.1 | 55 | 1,406,293 |
| Medium, food street, night | 249 | 4.3 to 5.1 | 4.3 to 5.3 | 68 | 1,218,947 |
| Ultra, food street, day | 597 | none | 7.1 | 68 | 1,644,350 |
| Ultra, food street, night | 752 | none | 7.6 | 73 | 1,743,615 |
| Ultra, food street, rain at night | 752 | none | 10.6 | 138 | 3,455,569 |
| Ultra, nature park, day | 38 | none | 7.3 | 106 | 2,736,763 |
| Ultra, close up, night | 103 | none | 7.3 | 100 | 1,657,315 |
| Ultra, far out, night | 4,931 | none | 7.6 | 68 | 2,070,747 |

Where water is in view, Ultra draws the fair a second time for it, so its draw calls and triangles nearly double there.

**Working limits**

- Frame: 16.7 ms. The heaviest case, High day at 6,000, is 13.7 ms CPU plus GPU (82%).
- Draw calls: no limit set. Today's High uses 53 to 56.
- Triangles: no limit set. Today's peak is about 2.1 million.
- **Time the shadow pass and main pass apart.** A single timer counted a wait of about 2 ms.
- Lower shadow quality before guest count. First cut: detail of shadow bodies above 3,000 guests.
- Proposed pass bars (concept doc): High at 60 fps with 3,000 guests at night on an RX 5500 class card; Low at 60 fps with 1,000 at night on integrated graphics. Low has never run on integrated graphics.
- An iPhone 17 Pro held 60 fps at High in an earlier pass. Heat, battery and older phones are untested.

## 13. Rules not up for debate

- No real names, sponsor names, logos or mascots anywhere on screen. A real bear mascot stood in the real nature park. It is never drawn. A giant ear of corn takes its place.
- Reference photos are for looking at only. None is in the repository and none is traced.
- Who a guest is, is an even random draw from the whole set of realistic people, by the seed and the guest's number only, independent of anything the guest does, where they go and what happens around them. Clothes colors are drawn separately from who the person is. The box figures, kept as a second choice, still mix skin tone, hair and outfit independently. Nothing singles guests out by how they look. (Reworded December 28, 2026, when the designer chose realistic people.) Restroom doors are not chosen by a guest's look.
- One exception, decided by the designer on December 28, 2026: how many of the guests are children follows the hour and the kind of place, more through the day and in the kid areas, fewer late in the evening. Nothing else about a guest may follow time or place. Which child and which adult it is stays an even draw from all the children and from all the adults, by the seed and the guest's number only. A child walks with an adult, and a person never changes while on screen.
- Night trouble is shown without gore. It is about unsupervised groups and tied to no group of people.
- Light effects stay gentle: no strobing, no full-screen flashes.
- OpenRCT2 was studied for how a park simulation is put together. Nothing is copied from it.

## 14. Real game against the style test

**Rule: the test is the approved target.** The real game has not been approved as a look.

**Already matches or is close:** pitch, heading and quarter turns; flat view; flat-shaded Lambert materials; sun direction and colour; night hemisphere; fill light and haze; static shadow map; lamp light baked onto the ground; warm windows; striped rides with colour strips at night; chairlift with slopes; lattice gate with canopy and fair name; marquees on the landmarks; guests and animals; motion toggle and reduced motion; graphics levels.

**Scenery, after pass 1.** It follows the fair that is open: the run-down one gets the worn set, today's the tidy one. There is no state in between. Counts, sizes and colours are in `wear.json`, `furnish.json`, `stands.json` and `style.json` in `src/grounds/`.

| Area | Run-down fair | Today's fair |
|---|---|---|
| Ground | bald grass, dirt tracks across lawns, dirt at counters, cracks with weeds, stains, patches, potholes, broken paving edges | light tracks, faint cracks, a few patches |
| Empty lots | dirt, a broken outline with pegs, weeds, a board with OPEN LOT and the number | none are empty |
| Between the stands | fewer tables, benches, bins and planters in faded paint; planks, pallets, weeds | the full set, clean |
| Over the streets | fewer strings, bulbs dead in patches, one lamp in five out, few flags | strings, pennants and flags throughout |
| Under the rides | pads of old paving, faint line | pale pads, yellow line |
| Stands | four grades; no mat at grade 1, plain at 2, striped at 3, tiled at 4; a sheet on poles, a painted board, a shaped board with a picture, a board with a sunburst or a tower | the same |
| Big roofs | seams, ridge caps, skylights, vents, patches of other metal, rust | the same without patches and rust |

Medium leaves out flower boxes, weeds, litter, crates, bales, strings, pennants, flags and the extra lobes of the trees. Low leaves out all that stands between the stands except the round planters, and the cracks.

**Light and surfaces, after pass 2.** All of it is made in code. The numbers are in `effects.json` in `src/grounds/`. Six switches in Settings turn the parts marked with a star off and on.

| Part | High | Medium | Low |
|---|---|---|---|
| Faded, rusty, greyer paint at the run-down fair, full colour at today's | yes | yes | no |
| Trees in two greens | yes | yes | no |
| Warmer lamps and bulbs, a little weaker at the run-down fair | yes | yes | no |
| Grain with a slope on grass, paving, walls and roofs, and a shine on wet ground* | yes, with finer grain | coarse grain | no |
| Sky for the hour and the weather as the light of the scene* | yes, and seen in wet ground and glass | light only | no |
| Shadows that widen with distance* | yes | no | no |
| Shade under buildings, stands, trees and furniture* | yes | yes | no |
| Light through canvas, umbrellas, leaves and butter* | yes | yes | no |
| Colour tone by hour, weather and the fair's state* | yes | yes | no |

Level ground gets as much light from the new sky as it got before, so nothing is harder to see. Signs and lights are left out of the colour tone. People, what they carry and animals never fade.

**Effects, after pass 3.** Made in code too, with the numbers in `effects.json`. Smoke, dust and confetti share one switch in Settings, and each other row has its own. Ultra is a new choice under Crowd size, above Top, with as many guests as Top. Nobody starts on it.

| Part | Ultra | High and Top | Medium | Low |
|---|---|---|---|---|
| Smoke from grills, lighter smoke from fryers and steam, only over stands that sell in the hour that is on | yes | yes | fewer puffs | no |
| Dust at the feet of guests who walk on bare dirt, on a dry day only | yes | yes | fewer puffs | no |
| Confetti over the parade as it goes down the food street | yes | yes | less | no |
| A soft glow behind lit signs and round bulbs, besides the one on lamps | yes | yes | no | no |
| Light beams: cones under lamps after dark, shafts through trees while the sun is low, two beams to each pool of light on a stage | yes | yes | no | no |
| The fair in still water: ponds and puddles | yes | sky only | no | no |
| Darker corners where things meet | yes | no | no | no |
| Light through haze round lamps and toward a low sun | yes | no | no | no |
| A light blur while the view moves. Never with Motion off, nor on a device that asks for less motion | yes | no | no | no |

Foods that are not cooked have neither smoke nor steam. All of it moves slowly and nothing flashes. Signs are drawn over their own glow, so letters stay sharp.

**What still differs**

| Area | Style test (approved) | Real game | Left for |
|---|---|---|---|
| Light levels, sun / sky | day 3.15 / 1.5, night sun 0.6 | close, set by the hour of the day; the sky's light comes from a picture | not planned |
| Moving shadows | crowd map on High | oval patches | open |
| Trees | many lobes, two greens, shrubs | four lobes, seven at High, soft light on the crowns, two greens, no shrubs | open, with a far model |
| Camera | 5 steps, perspective option | continuous, flat only | not planned |
| Gate | 2 booths, 15.4 m towers, 1.9 m letters on one edge | 4 booths, 16.5 m, 3.7 m letters on both edges, other font | not planned |
| Parade | not shown | as many floats as the plan has, six designs, a band, flags and people on foot, with guests at the edge of the brick. It goes about 5 m a second, since an hour of the fair is 90 seconds | a slower parade is open: the clock sets its pace |
| Stands | 5 bodies, 15 colour pairs, drawn lettering and pictures, a worker at the counter, scale 1.32 | 6 bodies, 16 pairs, drawn pictures, 16 large foods, workers at the counter, one font, scale 1.4 | lettering in more fonts is open |
| Pavilion | teal `#2a5556`, red `#7d2a26`, scales, sashes | teal `#1f5a5c`, red `#8c2f2a`, lettering, no scales or sashes | open |
| Rides | ticket booths, low fences, signs, people on the rides, long rails for the lines | the same but for people on the rides and long rails: each ride has a fine form near by and a plain one far off, its own name and paints | open: the crowd must learn to ride, and to come round the end of a rail |
| Giant slide | 5 mixed-colour lanes, 8.8 m | 10 yellow lanes, 44 by 11 by 12 m, closer to the photo | not planned |
| Chairlift canopies | as in section 9 | `#3f8a55`, `#c8402f`, `#e0b13a`, `#3a72a8` | not planned |
| Lamps | 4.4 m, strength 1.25 | 4.6 m, reach 15, strength 1.7 at Low, 1.43 and warmer above it | close |
| Density | a small corner, about 150 m | the whole map, pulled to about 70 percent of the site's distances (758 by 1,182 m). Halls and barns shrink less, stands, rides and people not at all. Lawns, trees, tables and strings of bulbs fill the midway, the middle of the food street and the plaza inside the main gate. The brick of the street stays clear. Land round the halls is lawn with paved ways through it, and stays free of scenery | the map |

**Still missing:** theme days, states of repair between run-down and restored, the test's fonts.

**Approved in the concept doc but in neither:** gate windows showing staffing, The Big Redbird statue as specified, the giant ear of corn as specified, sponsor places (with invented sponsors only). The real game has placeholder spots for the bird and corn.
