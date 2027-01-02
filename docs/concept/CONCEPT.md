# State Fair Tycoon: Concept

A management game where you run a state fair: twelve days a summer, a winter
to plan the next one, and a board that wants to know how it went. You set the
gate price, sign the vendors, book the acts, staff the grounds and get
everyone home safely at night. Ohio is the first fair. You take it over
run-down and build it back up to the fair it really was in 2026.

**State Fair Tycoon** is a working name. The game ships for desktop browsers
first. A desktop app follows only if a browser cannot carry the load, and
phones come later. The view is overhead 3D that turns in 90 degree steps, with
clean models, marquee signs with bulbs, awnings, soft light and clothed guests
whose outfits follow the day's theme.

Three cautions before anything else:

- **Names.** Real fair, landmark and sponsor names stay in one swappable data
  file. Whether we can use them has not been researched.
- **OpenRCT2.** Its code is GPL v3. We borrow the shape of its mechanics and
  copy no code or number tables.
- **Guesses.** The simulation is tuned to real totals, but many of its inputs
  are guesses. The important ones are in section 8.

**How to read the numbers**

| Label | Meaning |
|---|---|
| Sim | From the balance simulation, 1,000 seeds, or 300 to 600 for some longer tests. The CSV is named above each table and sits in `state-fair-tycoon/sim/results/` with `REPORT.md` |
| Real, with a year | From `State Fair Tycoon design research.md`, `Top state fairs rides and vendors.md` or the research notes behind them |
| Design choice | A value we picked, listed in `sim/src/tunables.ts`. Change it freely |
| **Proposed** | Not decided by the designer yet |

"Net" is before the loan payment.
Multi-season price tables change one setting and hold it, with no loan.

**Two fairs appear in the tables.** `rundown` is the game's start. `today` is the
2026 fair as modeled, kept as the calibration reference. A table uses `today`
unless it says otherwise. Compare rows inside a table, not across tables. The same
default settings net $1,791,791 over five seasons in files 01 to 16, where the newer
systems are neutral, and $2,586,370 in later files, where they are on.

---

## 1. The game

**Where a run starts.** The default start is a run-down fair. Half its food lots
are shut, most of its stands are pop-up tents, the carnival is small and old,
one exhibit hall is half used, the landmarks are tired and reputation sits at its
floor. You repair it, reopen it and win the crowd back. **The real 2026 fair is
the goal state.** The loan story is unchanged: $2.0 million already spent on
basic repairs, and five yearly payments to make. Section 3.14 has the rebuild.

**The yearly loop**

| Phase | What happens |
|---|---|
| Winter | Vendors return, counter or leave. Repair, plan the season, buy land, meet the board |
| 12 fair days | Each day runs 14 hourly steps, 9:00 to 23:00 |
| Day phase, 9:00 to 18:00 | Arrivals, parking, lunch, heat or rain, rides, exhibits |
| Night phase, 18:00 to 23:00 | Dinner, concerts, more teens and adults, rising tension by zone |
| Closing night | Final settlement: vendors paid, season profit booked, loan payment collected |

Each day ends with a report that says why, not just how much. Example: "Down
8%: rain 5, price 2, bad press 1." Year one is the tutorial. Later years
start from last year's setup.

**What the player controls**

| When | Controls |
|---|---|
| Winter only | Repairs, commission, vendor list, RV hookups and fee, concerts, carnival contract, hall booth mix and rent, sponsor deals, parcels, night rules |
| Before opening | Gate and parking price, theme cards, food deal days, closing shows, fair-run stands, staff levels, security plan, cooling stations |
| During the fair | Move officers and staff, run buses, open a cool room, respond to a tense zone |

Vendor terms lock at opening, as they largely do in Ohio. That stops a player
from raising commission for the last weekend.

**Guests are crowd math.** The game tracks groups by hour and type (families,
adults, seniors, teens). A few hundred visible guests are a sample of that crowd.

**Goals and how a run ends**

- **First act: the loan.** Five yearly payments, each due after closing day.
  A second miss gets you fired (3.12).
- **Second act: the board (proposed detail).** Each winter it scores attendance, guest
  satisfaction, safety and profit, and offers targets. A bolder pledge earns a
  bigger capital budget.
- **Proposed: ten seasons at one fair**, a board review at the end, then
  optional endless play. Reason: a fixed end gives savings a purpose. Ten seasons
  now run from the run-down start, and the balanced manager ends them at 96.4%
  of today's crowd on average.
- **Proposed: the career ladder.** A good review leads to an offer from a
  bigger fair. Reason: it leads into the later fairs.

**Proposed: three interface ideas.** None is built.

- **Goals always on screen,** for right now, today and the whole run.
- **Money you can see,** ticking up from the stand that earned it.
- **A progress cue** when something is nearly done, such as a repair or a stand
  about to move up a grade.

Reason: the player always knows what to do next and what just worked.

**Proposed: a relaxed setting.** Night trouble is softened or off, and a missed
payment never ends the run. Reason: some players just want to run a fair.

---

## 2. Ohio, the first fair

**Calendar.** Twelve days, Wednesday to the second Sunday, so two full
weekends. The 2027 fair is set for July 28 to August 8. The game's 9:00 to
23:00 day is simplified: in 2026 the gates opened at 7 a.m., general
programming ended at 9 p.m. and the grounds cleared by 11 p.m.

**Why Ohio first.** It drew a record 1,025,190 in 2026, its $460 million rebuild
is finished, and its vendor rates are published. It is also thin: FY2024 fair
revenue was $10.45 million in the audit or $11.6 million in the state's
analysis, which reported a small loss.

### Zones

The simulation runs on these six invented zones. Comfort, lighting and officers
are design choices from `tunables.ts`.

| Zone | Setting | Comfort capacity | Lighting (0 to 1) | Default night officers |
|---|---|---|---|---|
| Gate Plaza | Outdoor | 5,600 | 0.85 | 12 |
| Food Row | Outdoor | 8,600 | 0.75 | 15 |
| Midway | Outdoor | 8,800 | 0.70 | 26 |
| Kiddieland and Park | Outdoor | 6,800 | 0.55 | 8 |
| Barns and Exhibits | Indoor | 11,500 | 0.70 | 9 |
| Concert Hall | Indoor | 6,500 | 0.80 | 12 |

The real site is 360 acres. `ohio_map_layout.md`, in the design research notes,
holds a written reading of the official 2026 map with relative positions. **North
is on the left of the printed map,** so turn it 90 degrees clockwise for a
north-up game map. It has no scale bar, so check sizes against aerial images.
17th Avenue is closed to traffic during the fair, so guests walk across it between
the two halves of the grounds (the designer). A north-up layout built from this reading is
in `assets/data/ohio/map.json`, with a sketch in `design/maps/`.

**Building sizes were fixed on December 27.** The map's building footprints were
traced from the visitor map, which draws buildings larger than life, about 1.5 to 2
times too long and wide. Each one was shrunk about its centre: to a published size
where the venue gives one, and by a typical factor where it does not. Positions did
not move. 11 of the 31 rest on a published size. The other 20 are estimates and are
marked low confidence in the data. See
`docs/research/notes/design/ohio_building_sizes.md`.

**Proposed: use the fair's own districts as the zones.** The map already divides
the grounds into eight named districts and parks. Reason: the borders are already
drawn, and visitors know the names. Town Square becomes a seventh zone, or one zone
would cover a quarter to a third of the grounds south of 17th Avenue. **The
simulation still runs on the original six.**

| Real area | Game zone it replaces |
|---|---|
| Cardinal District, plus a small second plaza at OHIO Gate | Gate Plaza |
| Main Street District, the Food Highway | Food Row |
| Both midway areas of the Midway District | Midway |
| Kiddieland, Central Park, Carousel District, Natural Resources Park | Kiddieland and Park |
| Town Square District, with the Ohio Showcase and misting park | New |
| Livestock District, Bricker and the outlying halls | Barns and Exhibits |
| Celeste Center | Concert Hall |

### Fixed landmarks

Players cannot move or sell these.

| Landmark | Real facts | Status |
|---|---|---|
| Butter cow, Dairy Building | Shown since 1903; more than 2,200 lb of butter; about 500,000 visitors a year | Confirmed |
| SkyGlider | Half-mile ride from 1969; $5 one way, $8 round trip (2026). North end in the Cardinal District, between Cardinal Stage and Rhodes Center. South end where Town Square, Central Park and Kiddieland meet. Riders board at ground level, and the line slopes up after each station and back down into the next (the designer) | **A chairlift, not a gondola.** Owner needs checking |
| Smokey Bear, Natural Resources Park | At the fair since 1959; 14 feet tall; 8-acre park | Confirmed. A protected real character, so **not used in the game.** Its place in the park is taken by the game's own landmark, The Giant Ear of Corn |
| Carousel, Carousel District | Near OHIO Gate on 11th Avenue. New in 2026; 32 figures; $3; about 26,000 rides | Confirmed |
| Celeste Center | 10,200 seats, indoor | Confirmed |
| Giant Slide | Opened in 1969. On the 2022 map it stands at the north edge of Kiddieland, beside the SkyGlider's south station | **In the game, by the designer's decision,** at its 2022 spot. Whether it still stood in 2026 is unconfirmed: it is not on the 2026 map, which names no individual midway rides, or on the carnival's 2026 list, which covers only the carnival's own 55 rides |

In the sim, fully restored landmarks add a flat 7 satisfaction points. The
run-down fair starts with them at 40% condition. Chairlift, carousel and slide
ticket income is not modeled yet.

### Lots

| Lot type | Opening count | Basis |
|---|---|---|
| Food, prime frontage | 40 | Design choice |
| Food, back row | 80 | Design choice |
| Food, indoor hall | 14 | Design choice |
| **Food total** | **134** | Real, 2025 |
| Outdoor merchandise booths | 180 | Design choice |
| Indoor merchandise booths | 220 | Design choice |

These are the `today` counts. The run-down fair opens with 67 food lots and 50
indoor booths. The rest reopen as you pay for repairs.

### Eight parcels

Land is sold in winter as whole named parcels. Names are placeholders. Prices
and effects are design choices, except the Armory Lot's 850 spaces, copied from
a real lot Ohio already opened in 2024.

Sim: `12_parcels.csv`, 600 seeds, five open seasons. Profit is after upkeep.

| Parcel | What it opens | Price | Upkeep | Build | Added profit a year | Payback |
|---|---|---|---|---|---|---|
| South Midway | More rides and room, busier nights | $1,600,000 | $90,000 | 1 yr | $524,984 | 4.0 yrs |
| Firefly Food Frontage | 16 prime food lots | $900,000 | $40,000 | 1 yr | $273,662 | 4.3 yrs |
| Discovery Farm | Family draw, happier guests | $1,100,000 | $60,000 | 1 yr | $330,561 | 4.3 yrs |
| Bluebell Campground | Camping income | $1,350,000 | $45,000 | 1 yr | $343,940 | 4.9 yrs |
| Grandstand Field | Bigger concert crowds | $2,400,000 | $120,000 | 1 yr | $486,214 | 5.9 yrs |
| North Shuttle Lot | Cheaper, larger park and ride | $260,000 | $12,000 | None | $29,116 | 8.9 yrs |
| Vendor Village | 40 more RV hookups, better applicants | $350,000 | $14,000 | None | $36,900 | 9.5 yrs |
| Armory Lot | More on-site parking | $180,000 | $6,000 | None | $9,038 | 19.9 yrs |

All eight cost $8.14 million by addition. A sensible scripted manager ends an
eight-season run with 2.6 parcels on average, so land stays a choice.

**Proposed: retune the Armory Lot and Vendor Village so every parcel pays back
in under ten years.** Reason: a parcel that cannot pay back within a run is a
trap. Vendor Village already passes at 9.5 years, but only just.

**Proposed: rename South Midway to Clara Street Midway.** Reason: the open land
that fits this parcel lies east of the midway, along Clara Street, not south of
it. The other names fit the map well enough, with one exception: the Armory Lot
cannot be located on it (question 12).

**Three parcels sit on land the real fair already uses** (the designer). The Clara Street
land is where the helicopter rides take off. The fair also uses the lot by the
History Center (the North Shuttle Lot parcel) and the land west of Korbel Avenue
(the Bluebell Campground parcel). Whether they stay land to buy in the game is
question 25.

**Proposed: helicopter rides.** A premium paid ride from the Clara Street field.
High ticket price, few riders, some noise complaints, grounded in bad weather. Not
simulated.

### Smaller ideas from the map

**Proposed, none simulated.**

- **Shuttle loop.** A free ride around the edge of the grounds. The real one has
  eight stops and runs every 15 to 20 minutes.
- **Parking lot tractor trolley.** A tractor pulls a hay wagon around the paid
  lot so guests do not have to walk far. The real one runs in the north lot and
  drops guests by the main gate (the designer).
  Effects to try: the far rows fill more willingly, arrival and exit moods
  improve, the rush after a closing show clears faster, and seniors and families
  gain most. It costs a driver and fuel for each tractor each day, and it is a
  natural asset for a farm equipment sponsor.
- **Small attractions.** Camel rides cost $10 and floating water bubbles $12 in
  2026. Pig races and the petting zoo were free, so they work as crowd pullers.
- **Guest services to place.** First aid, lost children posts, stroller rental, a
  quiet room and nursing stations. The real map marks first aid only in the north.
- **Misting park.** A landmark-size version of a cooling station (3.6).
- **Sponsor names on assets.** The midway, chairlift, concert hall and Food Highway
  all carry one. This feeds sponsorships (3.18).

### Weather

Each season is drawn as a kind of summer, then each day is drawn from its odds.
All odds are design choices.

| Summer | Chance | Fine | Normal | Hot | Rain | Storm |
|---|---|---|---|---|---|---|
| Kind | 25% | 46% | 33% | 12% | 7% | 2% |
| Typical | 50% | 33% | 31% | 19% | 12% | 5% |
| Rough | 25% | 18% | 23% | 26% | 20% | 13% |

Weather decides more seasons than any single setting. Sim: `10_weather.csv`.

| Seasons with | Count of 1,000 | Visitors | Net | Losing year |
|---|---|---|---|---|
| No storm days | 634 | 1,063,767 | $989,696 | 2.4% |
| Weekday storms only | 186 | 983,501 | -$20,856 | 40.9% |
| One weekend storm | 127 | 963,043 | -$274,026 | 61.4% |
| Two or more weekend storms | 53 | 890,715 | -$1,142,631 | 88.7% |
| **All seasons** | **1,000** | **1,026,874** | **$528,227** | **21.6%** |

---

## 3. Systems

### 3.1 Demand and access

**Rule.** A day's crowd is the base draw times weekday, weather, reputation,
price, promotions and novelty, plus concert ticket holders. Parking then caps
it. Some drivers who find the lots full go home.

Sim: `02_attendance.csv`, second week shown.

| Day | Mean | Fine day | Hot day | Rain day | Storm day |
|---|---|---|---|---|---|
| Monday | 67,016 | 73,754 | 60,814 | 66,838 | 29,182 |
| Tuesday | 72,865 | 79,987 | 67,431 | 72,777 | 33,009 |
| Saturday | 109,637 | 120,219 | 100,867 | 109,524 | 53,851 |
| Sunday | 90,091 | 99,306 | 82,311 | 90,159 | 48,827 |

On-site lots fill on 64.3% of fine Saturdays and never Monday to Thursday.
Capacity is 16,200 spaces used 1.9 times a day. **That is a guess.** Ohio
publishes no total.

Parking price, sim: `04b_parking_price.csv`.

| Price | Visitors, year 1 | Net, year 1 | Five-season net |
|---|---|---|---|
| $0 | 1,097,403 | -$733,153 | -$4,931,303 |
| $10 (default) | 1,026,874 | $528,227 | $1,791,791 |
| $12 | 1,010,463 | $724,877 | $2,208,349 |
| $15 | 976,418 | $882,993 | $2,102,131 |
| $20 | 898,139 | $777,864 | -$257,137 |

**Park and ride.** Guests park free and take a bus of about 10
minutes. Each lot costs $20,500 a day and carries up to 5,500 guests, both
design choices. Sim: `05_park_and_ride.csv`.

| Day | Extra visitors, 1 lot | Daily profit, 1 lot | Daily profit, 2 lots |
|---|---|---|---|
| Monday | 1,189 | -$12,122 | -$29,249 |
| Tuesday | 1,408 | -$10,343 | -$26,596 |
| Wednesday | 1,758 | -$7,319 | -$22,063 |
| Thursday | 1,405 | -$10,374 | -$26,647 |
| Friday | 2,764 | $1,148 | -$9,111 |
| Saturday | 4,733 | $16,865 | $15,359 |
| Sunday | 3,048 | $3,804 | -$5,618 |

Run one lot Friday to Sunday, with a catch. In a separate five-season test,
weekend buses with no added staff lost about $0.2 million overall, because the
extra guests strained gates, cleaning and patrols.

**Proposed: park and ride needs extra staff as crowds grow, and the interface
shows that need** next to the bus control. Reason: otherwise the daily profit
looks good while reputation slips.

**Player decides:** parking price, which days buses run, how many lots.

**Real anchors.** Ohio charged $10 to park in 2025 and 2026, and the main lot
was free in 2024. It runs free shuttles from Columbus State and, on Saturdays,
an Ohio State lot. Ride time, cost and ridership were not found.

### 3.2 Gate price, deal days and theme cards

**Rule.** Guests judge the gate against what the fair offers. A price above
that value costs visitors now and reputation later.

Sim: `04a_gate_price.csv`.

| Adult price | Visitors, year 1 | Satisfaction, year 1 | Net, year 1 | Reputation after year 5 | Five-season net |
|---|---|---|---|---|---|
| $9 | 1,105,353 | 72.4 | -$1,136,467 | 0.99 | -$6,847,393 |
| $13 (default) | 1,026,874 | 73.7 | $528,227 | 1.00 | $1,791,791 |
| $14 | 1,005,046 | 71.0 | $860,077 | 0.97 | $1,845,880 |
| $15 | 978,279 | 68.4 | $1,105,216 | 0.93 | $1,283,509 |
| $16.25 | 938,609 | 65.1 | $1,283,111 | 0.88 | -$406,466 |
| $18 | 873,687 | 61.3 | $1,297,791 | 0.82 | -$3,839,699 |
| $20 | 789,661 | 61.6 | $993,216 | 0.81 | -$7,516,868 |

A 25% rise costs 8.6% of visitors in year one. The first season rewards up to
about $18. Five seasons reward $13 to $14.

**Food deal day.** On a deal day every food vendor sells a small portion of one
item at a price you set, $2 to $5. Guests buy more, smaller things. The fair gives
up nothing at the gate. The vendors carry the cost.

Sim: `25_deal_day.csv`, normal weather. Take-home is one grade 4 stand's day.

| Day | Deal | Visitors | Purchases per head | Spend per head | Grade 4 take-home | Change in day profit |
|---|---|---|---|---|---|---|
| Thursday | None | 76,428 | 1.18 | $9.48 | $2,275 | $0 |
| Thursday | $3 | 82,268 | 1.51 | $9.38 | $1,149 | $64,980 |
| Saturday | $3 | 117,034 | 1.46 | $9.08 | $2,509 | $15,002 |

A Saturday gains little because the lots are nearly full. At $2 a Thursday earns the
fair more, $76,189, and the grade 4 stand less, $970. Sim: `26_deal_days.csv`,
at $3.

| Deal days a season | Grade 3 back | Grade 4 back | Net, year 1 | Five-season net |
|---|---|---|---|---|
| 0 | 97.1% | 91.7% | $526,484 | $2,586,370 |
| **2** | 96.8% | 90.0% | $648,621 | **$3,003,837** |
| 4 | 93.6% | 82.4% | $660,951 | $2,611,534 |
| 12 | 71.2% | 32.5% | $655,406 | -$81,919 |

Two deal days are a treat. Twelve are a trap, and year one hides it. A varied
food list gains 1.56 satisfaction points from a deal Thursday, a bunched list
0.48 (`27_deal_variety.csv`).

**Theme cards.** Each day can hold one card, set before the season. It changes who
comes, what they pay and when they arrive. A deal day and a day sponsor stack with
it. Part of a discount day's extra crowd would have come on another day anyway,
about 30% for most cards.

Sim: `32_cards.csv`, normal weather, against no card.

| Card | Visitors, Tuesday | Gate per head, Tuesday | Tuesday profit | Saturday profit |
|---|---|---|---|---|
| No card | 76,660 | $7.20 | $0 | $0 |
| Senior Day | +9.5% | $6.00 | -$34,027 | -$80,479 |
| Family Discount Day | +10.1% | $5.84 | -$38,107 | -$123,140 |
| Free Morning, 9:00 to 12:00 | +8.4% | $6.20 | -$10,066 | -$35,099 |
| Charity Drive Day | +10.7% | $6.34 | $12,976 | -$65,101 |
| College Student Day | +6.1% | $6.87 | $18,748 | -$20,432 |
| Kids Day | +5.0% | $7.14 | $30,422 | $11,363 |
| Veterans and Military Day | +3.9% | $6.91 | $2,578 | -$17,939 |
| Sensory Friendly Morning | +0.3% | $7.20 | -$477 | -$1,718 |
| Cause Day | 0% | $7.20 | -$1,000 | -$1,000 |

With ride lines off, every card lifts satisfaction on a Tuesday, so the ones that lose money still
buy goodwill. The free morning covers eligible groups only, 35% of morning visitors.
Letting everyone in free lost about $145,000 in one day in an early test. Senior Day
and a free morning together cost $59,777 (`08_promotions.csv`).

Over a season, sim: `33a_calendars.csv`.

| Calendar | Visitors, year 1 | Net, year 1 | Reputation after year 5 | Five-season net |
|---|---|---|---|---|
| No cards | 1,026,896 | $526,484 | 0.997 | $2,586,370 |
| Ohio's real 2026 calendar | 1,052,589 | $406,555 | 1.003 | $2,678,678 |
| The same with its two $3 Thursdays | 1,063,897 | $528,580 | 1.006 | $3,042,277 |
| A discount every day | 1,052,333 | -$477,613 | 1.001 | -$2,050,025 |

- **Placement.** Family Discount Day costs $36,767 on a Monday and $122,502 on the
  first Saturday, where it replaces full-price guests (`34_placement.csv`).
- **Repeats.** A second use in the same season draws 55.2% as much as the first
  (`36_repeats.csv`, `targets.csv`).
- **Heat.** Senior Day on a hot Tuesday lifts heat events from 2.02 to 3.14. Two
  cooling stations bring them back to 2.07 (`35a_senior_heat.csv`).
- **Rides.** Kids Day gains $39,996 with a lineup rich in kiddie rides and $305
  with a poor one (`35c_kids_day.csv`). These figures have ride lines off. With
  lines on, Family Discount Day and Kids Day do strain the kiddie rides (3.8).

Two cards move the night in opposite directions. Sim: `35b_college_night.csv` and
`35d_veterans_night.csv`, no night officers.

| Card and night | Mean tension from 20:00 | Serious incident |
|---|---|---|
| College Student Day, Thursday | 16.8 to 20.7 | 20.2% to 28.3% |
| Veterans and Military Day, Sunday | 25.8 to 20.4 | 44.9% to 34.9% |
| Veterans and Military Day, Saturday | 34.6 to 29.1 | 62.1% to 52.6% |

College Student Day also lifts sales after 19:00 by 14.4%. With the weighted
officer plan its risk is only 1.7%. The Veterans and Military Day effect works
through presence alone: a calmer evening crowd, displays and an honor guard.
These guests never act as staff or security, and the card never replaces officers.

**Player decides:** gate price, the card for each day, how many deal days and at
what price.

**Real anchors, 2026.** $13 adult, $10 youth and senior, $9 advance, and a free
Senior Day for guests 60 and over. Ohio named 10 of its 12 days. The
Monday had $10 adults, free entry for children 12 and under and $20 wristbands
until 17:00. $3 Thursdays ran on both Thursdays, with 64 vendors and 102 items. No
sales or attendance by day were published, so every card and deal effect is a
design choice. No morning-only free entry turned up at any fair.

### 3.3 Vendors, grades and commission

**Rule (the core system).** Food vendors pay a share of sales. Merchandise pays
flat rent. Each winter a vendor compares last season's take-home with what it
needs, then returns, asks for better terms or leaves. A higher rate also pushes up
menu prices, which cuts sales and mood.

Every food stand shows a grade. A stand that earns well for two seasons in a row
will probably move up one.

| Grade | Tier | Count, `today` | Count, run-down | Character |
|---|---|---|---|---|
| 1, pop-up | Pop-up | 0 | 45 | Tent and hand-painted sign. Slow, takes almost any terms, needs no hookup |
| 2, plain trailer | Local | 50 | 22 | Low volume, new foods |
| 3, polished trailer | Established | 70 | 0 | High volume, reliable, needs an RV hookup |
| 4, signature stand | Iconic | 14 | 0 | Draws guests by itself, picky about terms, needs a hookup |

Too many pop-ups cap the food bonus and make the fair look shabby. All counts are
design choices. Sim: `03_commission.csv`, `today`, each rate held for five seasons.

| Rate | Fee income, yr 1 | Vendors back, winter 1 | Vendors, yr 5 | Iconic after 2 winters | Food per head, yr 5 | Net, yr 1 | Net, yr 5 | Five-season net |
|---|---|---|---|---|---|---|---|---|
| 10% | $981,241 | 97.8% | 134 | 15.9 | $9.32 | $79,577 | $160,165 | $690,663 |
| 12.5% | $1,207,433 | 97.6% | 134 | 15.2 | $9.20 | $306,641 | $217,042 | $1,304,751 |
| 15% (default) | $1,428,330 | 97.1% | 134 | 14.3 | $9.07 | $528,227 | $230,512 | $1,791,791 |
| **17.5%** | $1,643,636 | 96.0% | 134 | 12.9 | $8.88 | $744,762 | $169,474 | **$2,047,844** |
| 20% | $1,852,791 | 93.6% | 132 | 9.8 | $8.55 | $954,516 | -$126,675 | $1,655,177 |
| 22.5% | $2,055,411 | 89.0% | 124 | 7.8 | $7.97 | $1,158,003 | -$673,044 | $717,867 |
| 25% | $2,251,042 | 80.4% | 95 | 5.2 | $6.81 | $1,355,320 | -$1,902,602 | -$1,879,026 |
| 30% | $2,619,320 | 47.9% | 36 | 1.2 | $4.19 | $1,726,203 | -$4,577,761 | -$10,153,822 |

**Commission is a slow trap.** Raising it always pays in year one, because
contracts are already signed. The bill arrives after the first winter.

Two cautions on the 17.5% result:

- **It depends on the run length.** In year five, 15% earns more than 17.5%.
  Over ten seasons the best rate may be lower. Not tested on this fair.
- **It is partly built in.** New iconic stands ignore any fair above 17.5%,
  which is a design choice.

**In a rebuild, commission sets the speed of the climb.** Sim: `19_grades.csv` and
`REPORT.md`, run-down start, same repairs at every rate, no loan.

| Rate | Grade 1 share, season 6 | Mean grade, season 6 | Grade 4 stands, season 8 | Eight-season net |
|---|---|---|---|---|
| **12.5%** | 0.1% | 2.72 | 20.7 | **$6.93M** |
| 15% | 0.9% | 2.52 | 13.2 | $6.65M |
| 17.5% | 13.2% | 2.19 | 6.9 | $5.81M |
| 20% | 34.8% | 1.82 | 2.9 | $4.66M |
| 25% | 71.8% | 1.31 | 0.1 | $1.36M |

**So the best rate changes with the fair.** While rebuilding, the lowest rate tested
earned the most. At the `today` fair 17.5% won over five seasons, because the good
vendors are already there. Go low to grow, then raise it with care. Rates under
12.5% were not tested in a rebuild.

**Player decides:** the rate, any premium for prime lots, which counter-offers
to accept, and whom to sign from the applicant list. The slider runs from 10%
to 30%.

- **Proposed: tolerance scales with a stand's sales**, so a bigger fair can
  charge more. Reason: 25% ruins the Ohio model, yet Texas charges at least
  that. In 2025 Texas grossed $48.5 million across 251 food and drink
  locations, about $193,000 each by division. Ohio's 134 took about $63,000
  each.
- **Proposed: greed stays harsh but is warned.** The order is vendor mood, then
  board letters, then falling reputation. Reason: the greedy manager is fired by
  year four in every `today` run, and players need to see why.

**Vendor mood is built as a readout.** It updates each fair day, names its causes
and changes no outcome. Warnings climb from a note to a vendors' letter to a
public complaint. At closing day, the unhappiest vendors left 91.8% of the time and the settled ones 3.1% (`40b_mood_bands.csv`).

Sim: `41a_warnings.csv` and `41b_listening.csv`, `today`. The last column is five
seasons for a manager who answers warnings the next year, against one who does not.

| Opening settings | Season one warning | First cause named is the setting | Gain from answering |
|---|---|---|---|
| 25% commission | 93.7% by day 4 | 93.5% | $2,151,621 |
| 15%, two deal days | 8.0% at any time | Weather leads | -$47,865 |
| 15%, twelve deal days | 100% by day 6 | 100% | $901,468 |

The cause figures for 25% and twelve deal days are in `targets.csv`. In the
run-down start, 25% commission warns only 6.7% of first seasons, because pop-ups
and plain trailers accept almost any terms.

**Proposed: what the player sees.** Mood stays on screen all season, and the
applicant list shrinks as you move the slider. Reason: the trap should be a
choice, not a surprise.

**Real anchors.** In 2026 Ohio took 15% outdoors and 12.5% to 22% in its food
halls. North Carolina moved from footage rent to 15% in 2026, and a vendor of
nearly 70 years left. No published source for vendor grades was found. Minnesota
operators described keeping about 20% at a 15% fee (about 2018). Over 95% of
Indiana's vendors return each year.

### 3.4 Rushes and queues

**Rule.** Meals peak twice, 11:30 to 13:30 and 17:30 to 19:30. Drinks and
snacks are flatter. Each stand can serve only so much an hour. Demand above that
becomes a line, then lost sales and lower satisfaction.

The two windows carry 56.2% of Tuesday's meal sales and 52.3% of Saturday's.
Sim: `14b_queues.csv`, 400 seeds, same mix of stands.

| Stands | Tuesday meals lost | Tuesday worst wait | Saturday meals lost | Saturday food sales lost | Saturday worst wait |
|---|---|---|---|---|---|
| 94 | 4.7% | 27 min | 17.7% | $93,665 | 79 min |
| **134 (default)** | 0.3% | 1 min | 6.6% | $34,772 | 34 min |
| 154 | 0.0% | 0 min | 3.4% | $17,790 | 22 min |

**Player decides:** how many meal, drink and snack stands to sign, and where
fast stands go.

**Real anchors.** Ohio's 2026 best sellers were lemonade (93,677) and fries
(62,116). No hourly sales data was found, so the curve is a design choice.

### 3.5 Weather and the sales mix

**Rule.** Heat sells drinks, shortens stays and pushes guests to shade and
evening. Rain moves crowds indoors: hall vendors gain, outdoor stands lose and
rides lose most. Storms close the grounds for hours. Rain gear sells.

Sim: `13_sales_by_weather.csv`, Saturday.

| Weather | Visitors | Drinks per head | Meals per head | All food per head | Sales per outdoor stand | Sales per indoor stand | Ride sales |
|---|---|---|---|---|---|---|---|
| Fine | 119,759 | $2.57 | $4.11 | $9.22 | $8,203 | $8,569 | $429,758 |
| Hot | 101,078 | $3.39 | $3.75 | $9.37 | $6,941 | $8,139 | $301,682 |
| Rain | 109,882 | $1.65 | $3.68 | $7.35 | $5,324 | $12,039 | $185,794 |
| Storm | 52,682 | $1.23 | $2.56 | $5.21 | $1,988 | $4,579 | $84,237 |

Against a fine Saturday, heat lifts drinks per head 32.3%. Rain cuts outdoor
stand sales 35.1% and ride sales 56.8%, and lifts indoor sales 40.5%.

**Player decides:** the indoor and outdoor mix, the drink mix, and how to staff
for a forecast.

- **Proposed: storm protection.** Two parts: rain insurance bought before the
  season, and one forgiven payment in a year with a storm day. Reason: 86%
  of the sensible manager's missed payments came in years with a storm day,
  while only 39% of all years had one. The trigger is any storm day, not just
  weekends, because weekday storms alone still give a losing year 40.9% of
  the time (question 6). The premium and payout are not modeled yet.

**Real anchors.** Minnesota days of 90F or more drew about 13% fewer visitors
(1994 to 2024). Wisconsin's 2025 flood year fell about 21%. The sim's hot day is
10.0% under all other days and 15.6% under a fine Saturday.

### 3.6 Cooling stations

**Rule.** A misting tent, water refill point or cool room is assigned to a
zone. It keeps guests longer on hot days, lowers heat illness and trims drink
sales slightly. Each station costs $6,000 a season and $2,000 a
running day, both design choices.

Sim: `15_cooling.csv`. Running cost and a share of setup are charged.

| Day | Stations | Stay | Satisfaction | Heat events | Net result |
|---|---|---|---|---|---|
| Hot Tuesday | 0 | 3.71 h | 71.0 | 2.02 | $0 |
| Hot Tuesday | 2 | 3.80 h | 73.0 | 1.31 | $1,340 |
| Hot Saturday | 0 | 3.72 h | 69.2 | 3.03 | $0 |
| Hot Saturday | 2 | 3.80 h | 70.9 | 2.05 | $3,257 |
| Hot Saturday | 4 | 3.88 h | 72.1 | 1.39 | $5,441 |
| Mild day | 2 | No change | No change | 0 | -$5,000 |

The margin is thin, but the net leaves out the value of happier guests.

**Player decides:** how many, which zones, and whether they run only on hot
days.

**Real anchors.** Ohio's Town Square added a misting feature in 2026. No running
costs were found.

### 3.7 Vendor RV hookups

**Rule.** Traveling vendors live on site. Established and iconic vendors need a
hookup, and 84 of the opening vendors do. Without one, a vendor quits half the
time each winter. The vendor lot uses land that could be guest parking.

Sim: `16a_rv_hookups.csv` and `16b_rv_fee.csv`. "Big vendors" means established
and iconic. Hookups are at the $600 fee; fees are at 90 hookups.

| Setting | Big vendors back, winter 1 | Big vendors back, 3-winter mean | Iconic, year 4 | RV income, year 4 | Four-season net |
|---|---|---|---|---|---|
| 40 hookups | 71.3% | 80.5% | 12.2 | $24,000 | $1,323,809 |
| 70 hookups | 88.7% | 93.1% | 12.8 | $42,000 | $1,524,414 |
| 90 hookups, $600 (default) | 97.0% | 96.5% | 14.1 | $54,000 | $1,542,264 |
| $1,200 fee | 94.9% | 94.3% | 13.2 | $107,982 | $1,688,779 |
| $2,000 fee | 92.0% | 91.1% | 11.7 | $179,657 | $1,814,152 |
| $3,000 fee | 47.9% | 48.0% | 1.4 | $0 | -$2,278,191 |

The fee works as a second, flat commission. Above $2,600 lodging off site is
cheaper, nobody rents, and the vendor list falls apart. A shortage hurts
quality more than money, because locals fill the empty lots.

**Player decides:** size of the vendor lot and the hookup fee.

**Real anchors.** Ohio charged a flat $600 for vendor camping in 2026. No hookup
count is published, so 90 is a design choice.

### 3.8 Rides and the carnival contract

**Rule.** The fair does not own most rides. A carnival brings them and pays a
share. Rides wear, inspections restore them, a breakdown costs sales, and a
serious accident is rare but costs reputation. Each ride is a thrill, family or
kiddie ride with an age and a minimum height. Guest types want different classes.
Age and second copies lower the draw, and a new ride gets a bump that fades. A
better carnival signs once the crowd is big enough.

| Sim result, default season | Value |
|---|---|
| Guest ride spending | $3,300,564, or $3.21 a head |
| Fair's 35% share | $1,155,197 |
| Share, bad season to good (P10 to P90) | $916,336 to $1,353,254 |

The lineup matters as much as the count. Sim: `21_rides.csv`, fine Saturday.

| Lineup | Thrill, family, kiddie | Ride spend per head | Family spending index |
|---|---|---|---|
| Ohio's 2026 list | 24, 14, 17 | $3.59 | 1.00 |
| Mostly kiddie | 8, 8, 39 | $3.18 | 1.10 |
| Short on rides for small children | 45, 8, 2 | $3.35 | 0.69 |
| Run-down fair's 26 old rides | 8, 7, 11 | $2.09 | 0.64 |

Ohio's real list is already close to the best mix, so there is little to gain by
reshuffling it. With 25 second copies in a 55-ride lineup, spend falls to $3.23. The
55 names sit in a swappable data file, `ohio_rides.ts`. Ride
ages are invented.

**Rides have capacity and lines.** Each ride carries a set number of riders an hour,
and a broken one carries none. Guests who wait too long give up, which loses sales
and satisfaction. Capacities are design choices.

Sim: `38a_ride_lines.csv` and `39a_theme_lines.csv`.

| Case | Result with lines |
|---|---|
| Fine Saturday, Ohio's list | 7.2% of ride sales lost |
| Normal Tuesday, Ohio's list | 0.0% lost |
| Family Discount Day, Monday | Small children's longest wait 25 min, against 0.2 |
| Kids Day, Tuesday, 11:00 to 14:00 | 24.3 min, against 0.2 |
| Eight more kiddie rides | Lost sales fall from $12,182 to $5,371 on Family Discount Day, $1,122 to $24 on Kids Day |
| Run-down fair's old rides, fine Saturday, 74.9% of today's crowd | 10.5% lost |

So replace the old carnival before the crowd returns. Files 01 to 36,
and the tables taken from them, run with lines off. Turning them on lowers
`today`'s five-season net from $2,599,729 to $2,309,282 (`39b_lines_seasons.csv`).

**Proposed: the midway is one winter choice.** Reason: it is a clear decision
with two different kinds of work. Ohio starts with one carnival, as in real
life.

| | One carnival under contract | Rides booked one at a time |
|---|---|---|
| Income | A share of ride sales, possibly a guarantee | A share from each owner, more upside |
| Work | Adjust the lineup | Choose, place and renew every ride |
| Risk | One partner to lose | Gaps in the lineup |
| Simulated? | Yes, as a contract that grows from 26 to 55 rides | **No. Needs a model and a test** |

**Proposed: sign one outfit, then pick a few extras.** Each winter the player signs
a budget or a premium carnival and adds a handful of rides by hand, such as a
headliner or a second kiddie train. Reason: it keeps the lineup choice without
making anyone book 55 rides. The contract sizes are simulated. The extras are not
(question 9).

**Player decides:** the deal, wristband price, maintenance level and, later, a
touring headliner ride.

**Real anchors.** Talley Amusements runs Ohio's midway: more than 60 rides by
the fair's count, 55 named on Talley's 2026 list (22 thrill, 12 family, 14 kiddie,
7 untagged), and a $38 wristband. Ohio's
share is unpublished, so 35% is borrowed from a contract in Orange County,
California. Texas, Minnesota, Iowa and Wisconsin run independent midways.

### 3.9 Concerts, stages and the closing show

**Rule.** A concert ticket includes fair admission, so ticket holders skip the
gate. Acts pay through the friends who come along and the money spent inside.

Sim: `09_concerts.csv`, against no concert that day.

| Day | Act | Tickets | Ticket profit | Extra visitors | Total effect on the day |
|---|---|---|---|---|---|
| Tuesday | Local | 3,009 | -$1,810 | 3,419 | $10,666 |
| Tuesday | Mid | 5,568 | $1,431 | 6,332 | $26,702 |
| Tuesday | Top | 9,643 | -$34,991 | 10,954 | $10,022 |
| Packed Saturday | Local | 3,015 | -$1,704 | 3,186 | $14,173 |
| Packed Saturday | Mid | 5,577 | $1,785 | 5,440 | $15,801 |
| Packed Saturday | Top | 9,668 | -$33,565 | 8,174 | -$32,338 |

These three tiers are still the default, because named acts stay off until a bill
is set. A mid act beats a top act every day tested. A star on a packed Saturday pushes out
paying guests who cannot park. Past ten ticketed nights, shows split the same
audience.

**Proposed: give headliners a season-long lift** to reputation and press. Not
simulated (question 15).

**Decided: named acts with booking prices** (the designer, December 27). The three tiers
become a roster of acts. Each has a draw, a booking price that rises with it and a
ticket price its fans will bear. The fair pays to book the act and hopes to recoup
that from tickets plus what the audience spends inside. Display names are parodies
of real acts that have played the fair, each with a fully invented fallback, and
they go on the legal read list. An act changes the night only through crowd size
and age mix. No kind of music carries a trouble value.

The simulation has 24 acts in four levels. Booking price per expected ticket is
$17.32 local, $32.29 regional, $46.81 national and $66.27 headliner
(`targets.csv`). At its best price a headliner adds $6,591 to $14,646 to a Tuesday
and takes $7,182 to $35,517 from a packed Saturday, where its fans use up parking
(`42_acts.csv`).

Sim: `44_bills.csv`, ten nights a season, no loan.

| Bill | Visitors, year 1 | Lowest winter cash change | Five-season net |
|---|---|---|---|
| All local | 992,395 | -$603,084 | $941,432 |
| **Balanced** | 1,045,197 | -$1,166,323 | **$3,356,531** |
| Star-heavy | 1,070,114 | -$2,848,421 | $1,918,308 |

On a Tuesday in the 10,200-seat hall every headliner loses at least $29,995 on
tickets. With Grandstand Field the best one earns $176,856, before the parcel's
costs (`45_grandstand.csv`).

**The closing show.** Fireworks or drones at 22:00, about 15 minutes, on no nights,
Fridays and Saturdays, or every night. Guests stay for it and spend. Then everyone
leaves at once, and an exit crew keeps the lots moving. Fireworks cost $12,000 a
night, drones $30,000 and a full crew $2,500, all design choices.

Sim: `28_show_night.csv`, normal weather, weighted officer plan. Sales are after
19:00. Profit is after the cost of the show.

| Night | Show | Exit crew | Sales | Satisfaction | Change in day profit |
|---|---|---|---|---|---|
| Tuesday | Fireworks | Full | +8.5% | +3.0 | -$8,372 |
| Saturday | Fireworks | Full | +11.4% | +2.0 | $13,990 |
| Saturday | Fireworks | Lean | +11.4% | **-1.9** | $15,865 |
| Saturday | Drones | Full | +11.2% | +2.5 | -$3,756 |

A lean crew, a quarter of the full one, earns slightly more that night and turns a
happy crowd into an angry queue. Weekend drones need a sponsor to match fireworks.
Sim: `29a_show_schedule.csv`, full crew.

| Closing show | Net, year 1 | Satisfaction, year 1 | Five-season net |
|---|---|---|---|
| None | $582,481 | 73.78 | $2,983,569 |
| **Fireworks, Fridays and Saturdays** | $608,547 | 74.45 | **$3,474,918** |
| Fireworks, every night | $479,736 | 74.71 | $2,943,273 |

A show needs officers. Sim: `30_show_trouble.csv`, fine Saturday, any serious
incident.

| Security | No show | Fireworks |
|---|---|---|
| No night officers | 62.1% | 83.7% |
| Weighted plan | 0.0% | 3.0% |
| Weighted plan, a quarter fewer officers | 3.9% | 16.2% |

Weather cancels 17.7% of weekend fireworks and 21.8% of weekend drone shows, and
half the price is still owed, plus the crew (`31_show_weather.csv`).

**Proposed: a stage timeline.** The player drags set times for each stage. Shows
that overlap split the audience. Good gaps pull the crowd past vendors on the way to
the next one. Reason: Ohio already staggers its stages this way. Not simulated.

**Proposed: a day with a shape.** Livestock in the morning, shows in the afternoon,
a concert in the evening, rides late. Guests leave when nothing is on. Reason: it
gives every hour a job. Ohio's own scheduled starts peak from 1 to 3 p.m. Not
simulated.

**Player decides:** the act or tier for each night, the ticket price for a named
act, which nights stay dark, the closing show schedule and the size of the exit
crew.

**Real anchors.** Ohio's advance concert tickets include admission. In 2022 it
had nearly 54,000 ticket buyers over ten concerts. Iowa's grandstand earned $8.33
million against $7.97 million in costs (FY2025). What Ohio pays its acts was not
found, so act costs and booking prices are design choices. Ohio's 2026 schedule has no nightly
closing show. Texas ran a nightly one and New York had closing-night fireworks. **No
real figure was found for any effect of a show on guests, sales or safety.**

### 3.10 Staff and satisfaction

**Rule.** Satisfaction runs from 0 to 100. It starts at 60, adds capped bonuses
and subtracts capped penalties. The daily report shows every line. A season at
73.4 holds reputation steady.

Main lines, all design choices from `tunables.ts`.

| Adds up to | Points | Takes off up to | Points |
|---|---|---|---|
| Food offer | 8 | Incidents seen | 18 |
| Landmarks | 7 | Gate price over value | 14 |
| Shows | 5 | Crowding | 12 |
| Clean grounds | 5 | Gate lines | 8 |
| Cheap menus | 2.5 | Food lines | 8 |
| Fine day | 1.5 | Litter | 8 |
| | | Heat | 8 |
| | | Menu prices | 8 |
| | | Parking price | 8 |
| | | Full lots | 5 |
| | | Ride downtime | 5 |
| | | Ride lines | 5 |

The newer systems add their own lines: pop-up clutter, small-child ride choice,
hall mix, deal days, theme cards, the closing show and the exit queue.

Reputation runs from 0.8 to 1.2, multiplies demand and moves each winter.

| Default seasonal crew | Count | What short staffing causes |
|---|---|---|
| Gate | 270 | Longer entry lines |
| Sanitation | 230 | Litter, lower satisfaction, more night tension |
| Maintenance | 90 | Ride wear and downtime |
| Other | 210 | Fixed in the sim |

**Player decides:** staffing by department, never person by person.

**Real anchors.** About 800 seasonal staff, at $11.30 an hour for most roles
(2026). The split is a design choice. Staffing levels were not tested alone, so
there is no table.

### 3.11 Night tension

**Rule.** From 18:00 every zone has a tension score from 0 to 100.

- **Pushes it up:** unsupervised teens in a dense crowd, litter, dark corners,
  long lines, heat left from the day, late beer sales and a bad mood.
- **Brings it down:** officers in the zone, lighting, cameras, a supervised
  late activity, and closing earlier.
- **At 40 the zone turns amber. At 70 it turns red.** A red zone without enough
  officers risks vandalism, a fight that closes the zone, or a rare crowd panic
  that closes the fair.

Warnings always come in order: guest comments, a note from the security chief,
amber, red. The game describes this as unsupervised groups or unsupervised
teens, ties it to no demographic, and shows nothing graphic.

Sim: `06_security.csv`, equal officers in all six zones. "Serious" means a fight
or a panic. Total cost includes officers, refunds, lost sales and reputation.

| Officers per zone | Quiet Tuesday, serious | Tuesday total cost | Packed Saturday, serious | Saturday total cost |
|---|---|---|---|---|
| 0 | 18.5% | $74,675 | 62.1% | $290,883 |
| 6 | 4.7% | $30,574 | 48.6% | $228,779 |
| 9 | 2.0% | **$25,188** | 43.9% | $210,015 |
| 20 | 0.1% | $39,877 | 21.3% | $137,445 |
| 30 | 0.0% | $59,400 | 3.6% | **$75,307** |
| 40 | 0.0% | $79,200 | 0.0% | $79,200 |

Where officers stand matters more than how many. Sim: `06b_security_plans.csv`.

| Season plan | Cost | Share of expenses | Saturday serious | Serious incidents a season | Net, year 1 |
|---|---|---|---|---|---|
| No officers | $220,000 | 1.3% | 72.0% | 4.56 | $78,862 |
| Same every night (default) | $858,125 | 5.1% | 8.9% | 0.14 | $528,227 |
| Weighted to busy nights | $823,133 | 4.9% | 0.0% | 0.06 | $581,285 |

The weighted plan puts 123 officers on a Saturday, most heavily on the Midway.
Spread evenly, 180 still leave a 3.6% chance. "No officers" also drops the day
patrol, and still pays for a command post, medics and radios.

**The policy ladder** is set in winter. Sim: `07_policies.csv`, packed Saturday
with only 55% of the default night officers. Five-season figures use 400 seeds
and apply only to a fair that is short of officers.

| Policy | Season cost | Peak tension | Serious incident | Evening crowd | Complaints | Five-season change |
|---|---|---|---|---|---|---|
| None | $0 | 95 | 31.9% | 0% | 0 | $0 |
| Better lighting | $25,000 | 94 | 31.1% | 0% | 0 | $3,068 |
| Cameras | $45,000 | 92 | 27.4% | +0.4% | 0 | $297,022 |
| Late teen activity | $60,000 | 89 | 23.5% | +0.7% | 0 | $787,347 |
| Beer stops at 20:00 | $0 | 93 | 29.5% | +0.1% | 0 | $217,319 |
| Bag checks and detectors | $190,000 | 95 | 20.6% | +0.9% | 22 | -$738,992 |
| Chaperone rule after 18:00 | $45,000 | 45 | 0.7% | -2.9% | 63 | $751,651 |
| Close at 22:00 | $0 | 94 | 25.8% | -12.8% | 31 | -$128,553 |

The chaperone rule is strongest and draws the most complaints. When nights are
already safe, it costs 4.7% of evening attendance and 1.3% of day income. The
late activity turns nobody away.

**Player decides:** officers by zone and night, the ladder, and a live response
when a zone turns amber: shift officers, light everything, call deputies or
close early. The responses are proposed. The core can already move officers, close
a zone or close early between hours, with no call-out fee or delay (question 26).

**Real anchors.** Ohio already screens every guest and, since 2024, requires
under-18s to have a chaperone of 21 or older after 6 p.m. No reported teen-driven
closure turned up at the State Fair itself. Both rules start switched off so the
player can choose them. After a rough final night in 2026, Wisconsin announced a
chaperone age of 25 after 5 p.m. The odds above are tuned to our targets, not to
any incident record.

### 3.12 The loan, the board and land

**Rule.** The run opens with a $2.0 million loan at 8%, already spent on
basic repairs, and $600,000 in cash. All are design choices.

- **Payment:** five equal yearly payments of about $501,000, calculated from
  those terms. An average season at the `today` fair nets $528,227, so it barely
  covers one. The first run-down season nets $159,479, so the opening cash has to
  cover the rest.
- **First miss:** the balance is restructured with 10% added and an extra year.
  If you own land, the most expensive parcel is sold at 70% of its price.
- **Second miss:** you are fired. Clearing the loan wipes the slate.
- **Early payoff** is allowed.

**The board (proposed)** offers three targets each winter across attendance,
guest satisfaction, safety and profit. Repeated misses end the job. Reason: a
paid-off loan leaves nothing to push against. None of this has been simulated,
so it has no numbers yet.

**Land** is bought with savings in winter. Construction lowers the next season's
attendance by 2%. Ohio dipped about that much each year of its rebuild (988,859
in 2024, 969,082 in 2025), then rose 5.8%. Weather differed too, so treat that as
a guide.

**Player decides:** what to pledge, when to pay early, what to buy and when.

### 3.13 The event deck

**Rule.** A few cards a season, drawn from a deck filtered by the current state.
A clean, well-staffed fair sees different cards from a neglected one. Every card
offers a choice with a cost. The number per season is open.

| Card | Precedent | Status |
|---|---|---|
| Storm or flood closes a weekend | Wisconsin's final weekend, 2025 | Storms are in the sim |
| Ride fails inspection | Ohio's tighter rules after the 2017 accident | Wear and accidents are in the sim |
| Livestock illness limits the barns | H5N1 rules ended live calf births at Minnesota, 2024 | Card only |
| Famous vendor threatens to leave | North Carolina, 2026 | Counter-offers are in the sim |
| Vendor asks for an exception to the deal price | One vendor on Ohio's $3 Thursday list sold a $5 item, 2026 | **Proposed.** Card only |

**Proposed: start with five invented cards** from the research idea bank. None
is a claim about a real fair. Reason: each year gets its own story.

- **Butter sculptor's choice.** Pick the theme beside the cow. A good pick lifts
  the Dairy Building.
- **One more hour.** Keep the midway open for extra sales while tension climbs.
- **Rumor meter.** A false scare spreads until you make a clear announcement.
- **Closing-night table.** Hand out rebates, bonuses and invitations to return.
- **Food of the year.** Feature one wild new item as a deal and a risk.

### 3.14 The run-down start and the rebuild

**Rule.** The fair starts at the bottom and grows by repairs, better vendors, a
better carnival and a rising name. Repairs are winter projects, cheaper than most
land: closed food lots, exhibit halls and tired landmarks. The full repair list costs
$0.98 million. Running costs grow as the site reopens and the crowd returns.

The managers are the five in section 4, with settings scaled to the smaller fair.
Attendance as a share of today's. Sim: `17b_rundown_arc.csv`, 1,000 seeds, runs
still going.

| Manager | Year 1 | Year 2 | Year 4 | Year 6 | Year 8 | Year 10 |
|---|---|---|---|---|---|---|
| Balanced | 56.8% | 58.0% | 66.8% | 84.0% | 92.4% | 96.4% |
| Cautious | 57.5% | 58.7% | 64.9% | 75.1% | 87.9% | 92.5% |
| No security | 55.9% | 54.6% | 59.2% | 68.1% | 71.8% | 74.0% |
| Baseline | 56.7% | 55.9% | 61.2% | 65.3% | 66.1% | 66.2% |
| Greedy | 49.9% | 39.7% | 27.2% | Fired | Fired | Fired |

Loan and recovery. Sim: `18_rundown_loans.csv`.

| Manager | Loan paid by year 6 | Missed a payment in 5 years | Fired by year 4 | 90% of today by year 8 |
|---|---|---|---|---|
| Balanced | 85.0% | 42.7% | 13.9% | 68.4% |
| Cautious | 59.0% | 71.2% | 35.9% | 30.0% |
| No security | 70.2% | 56.7% | 28.0% | 0.0% |
| Baseline | 49.5% | 71.0% | 42.5% | 0.0% |
| Greedy | 0.0% | 100.0% | 67.0% | 0.0% |

- **Cash is the brake** in years one to three. Then the climb is quick: balanced
  first reaches 90% of today in a median of seven seasons.
- **Doing nothing stalls** near two thirds of today's crowd.
- **Skipping security is punished less here,** because small crowds make less
  trouble. Those runs stall instead of ending (question 18).
- **Events help.** In a smaller test, balanced reached 90% by year eight in 70.3% of
  runs without them, 81.0% with two deal Thursdays and weekend fireworks, and 83.5%
  with theme cards too (`29b_event_managers.csv`, `33b_theme_managers.csv`).

**One rule was added during the build.** Reputation cannot fall below its floor, and
the run-down fair starts there, so a greedy manager had nothing to lose and got
rich. Now part of the public stays away after a season worse than the floor
(question 16).

**Player decides:** what to repair first, and how much cash to keep for the loan.

**Real anchors.** Ohio's rebuild cost $460 million and is finished. Every repair
price here is a design choice.

### 3.15 Food variety

**Rule.** Each stand sells one of 21 item types. Stands with the same item share its
demand, with a smaller return for each extra one. More kinds of food lift the food
bonus, and an item new this year gets a bump that fades.

Sim: `20_variety.csv`, 134 stands either way. Saturday shows the same pattern.

| Day | List | Visitors | Food spend per head | Satisfaction |
|---|---|---|---|---|
| Tuesday | 21 items | 76,595 | $9.48 | 76.5 |
| Tuesday | 6 items | 74,412 | $8.33 | 73.6 |

**Player decides:** which applicants to sign, and whether a lot goes to a tenth fry
stand or the only gyro.

**Real anchors.** On the fair's 2026 $3 Thursday list of 64 vendors, 13 chose some
kind of fries, 5 pizza, 4 corn dogs and 4 fried Oreos. Duplicates are normal at a
real fair.

**Proposed: reward one-of-a-kind stands more than repeats are punished.** Reason: a
fair with ten fry stands is an ordinary fair, not a badly run one. The balance
between the two has not been tested.

### 3.16 Exhibit halls

**Rule.** Indoor booths come in ten categories, from crafts to home improvement.
Each has a rent, an appeal and a level of pushiness. The hall counts most when the
crowd is indoors, so mostly in rain. Past 20% of the hall, more of one category
annoys guests. **That saturation rule is the same number for every category,
churches, causes and political parties included.**

Sim: `22a_halls.csv`, 220 booths. Points are the hall's effect on satisfaction.

| Mix | Points, fine | Points, rain | Booth rent, year 1 | Five-season net |
|---|---|---|---|---|
| Highest rent | -3.3 | -5.4 | $540,000 | $580,501 |
| Balanced | 0.0 | 0.0 | $487,000 | $2,586,370 |
| Guest-pleasing | 0.6 | 1.0 | $462,800 | $2,922,412 |

Chasing rent earns $53,000 more in year one and $2.01 million less over five. Any
category at half the hall costs about 3.1 points on a rain day from saturation
alone (`22b_saturation.csv`).

**Player decides:** the booth mix and the rent.

**Real anchors.** About 300 commercial exhibitors, and indoor booths at $900 to
$1,500 (2026). The real booth mix is not published.

### 3.17 Fair-run stands

**Rule.** The fair can run a few food stands itself, selling local products. It keeps
the whole sale and pays for stock, labor and setup. Guests like them. Priced far
under the market, they take trade from private vendors nearby.

Sim: `23a_own_stands.csv`, two stands, one stand's result for the day.

| Day | At market price | Commission from a private stand there | At 40% of market price |
|---|---|---|---|
| Fine Saturday | $3,732 | $1,801 | -$1,216 |
| Ordinary Tuesday | $1,041 | $1,185 | -$2,213 |
| Rainy Tuesday | -$884 | $746 | -$2,929 |

Over five seasons four stands at market price lift net from $2,586,370 to
$3,102,672, so they are nearly always right (question 19). Four at 40% drop it to
$1,918,533, and private vendors back fall from 96.1% to 88.5%
(`23b_own_stands_seasons.csv`).

**Player decides:** how many, what price, and which lots to give up.

**Real anchors.** In Ohio farm commodity groups run the local-product stands. The
dairy, cattlemen's and poultry associations are on the 2026 vendor list, and several
share the Taste of Ohio Cafe in the Agriculture Center. New York's 25 cent milk bar
poured nearly 300,000 cups in 2026.

**Proposed: describe these stands as run by farm groups in partnership with the
fair.** Reason: that is how Ohio does it.

### 3.18 Sponsorships

**Rule.** Sponsors sign in winter for one to three years: naming rights, a sponsor
for each day, banner packages, or an exclusive soft drink. Offers follow the crowd
and the fair's name. The `today` fair earns $500,000 in its first season, the
run-down fair $100,764.

Sim: `24b_sponsor_incident.csv`, `24c_deal_length.csv` and `24d_exclusive.csv`.

| Choice or event | Result |
|---|---|
| One fight on the Midway | Next year's sponsorship down 20.0% |
| One panic on the Midway | Down 28.6% |
| Three-year deals, six ordinary seasons | $100,761 less than one-year deals |
| Three-year deals, second season washed out | $13,390 more |
| Exclusive drink deal | $120,001 more a season. Drink vendors back 88.6%, against 95.4% |
| Exclusive drink deal, five-season net | $2,761,796, against $2,586,370 |
| Every naming right sold, no exclusive | $2,535,710. The fair starts to feel like an ad |

**Player decides:** what to sell, to whom and for how long.

**Real anchors.** Iowa reported $1.8 million of sponsorship in FY2025. Ohio's income
is unpublished. Ohio does not grant exclusive products to vendors, so the drink deal
is a game choice. Real sponsor names are placeholders, like every other real name.

**Proposed: end the season with a livestock auction.** On the last day, animals from
the youth shows sell to sponsors. The total depends on how well you treated those
sponsors all year. Reason: it gives twelve days a finale and makes sponsor relations
visible. Ohio's Sale of Champions closed the 2026 fair and raised $396,500. Not
simulated.

### 3.19 Restrooms

Approved by the designer on December 27. Built in the simulation on December 28.

**Rule.** Guests need restrooms, small children and older adults more often.
Visits rise in the hour after each meal rush and with evening beer sales. The
grounds have permanent restroom buildings, and the fair can rent portable units
by zone for the season. At least one portable unit in twenty in each zone must be
accessible, and it costs more. When a zone is full, guests walk to the
neighboring zones and then wait in line, and some leave early. Long waits and
poor condition each cost satisfaction, up to a cap, and families mind both more.
Condition falls with every visit and attendants, paid by the day, restore it.
Portable units count against it however clean they are. The run-down fair has 8
of the 23 buildings closed: 5 in Barns and Exhibits, and 1 each in Gate Plaza,
Kiddieland and Park, and Concert Hall. Each can be repaired in winter. A new
building costs much more, up to two new ones a zone.
A building has 16 fixtures and each serves 27 visits an hour. A portable unit
serves 20 visits an hour and rents for $600 a season, or $950 if accessible. A
guest waits in line at most 12 minutes, after a 1.5 minute walk if they go to
another zone. A full attendant complement is two a building at the seasonal wage.
Repairing a closed building costs $10,000 and a new one $150,000.

Sim: `47b_rent_or_repair.csv`, run-down start, default settings and no loan. The
five-season net is after the repair bill.

| Plan | Repair bill | Net, year 1 | Net, year 5 | Five-season net |
|---|---|---|---|---|
| Do nothing | $0 | $187,202 | $664,599 | $1,950,522 |
| Rent portable units every year | $0 | $109,998 | $596,764 | $1,574,174 |
| Rent in year one, reopen all 8 in the first winter | $80,000 | $109,998 | $684,288 | $1,830,586 |
| Reopen all 8 in the first winter, never rent | $80,000 | $187,202 | $684,679 | $1,908,159 |

Repairing beats renting. A fair that never improves still does best by doing
nothing, but under the balanced manager, who rebuilds the rest of the fair,
reopening all 8 adds $323,719 over five seasons (`47c_repair_and_grow.csv`).

**Player decides:** repairs and new buildings in winter, portable units by zone
before the season, and attendants by day.

**Real anchors.** Ohio's 2026 map marks 23 restroom locations. The Access
Board's guide to the ADA standards says at least 5% of the single-user portable
units in each cluster must be accessible. Visit rates, fixture counts and prices
are design choices.

### 3.20 Chairlift crews and tickets

Approved by the designer on December 27. Built in the simulation on December 28.

**Rule.** The fair runs the chairlift itself, apart from the carnival contract
and the wristband, and sells one-way and round-trip tickets. Chairs do not stop,
so capacity depends on how fast the crew at each station can seat riders. A full
crew is five a station. Each one short slows that station, and with fewer than
two at either end the ride cannot run that hour. Demand follows the crowd, the
weather (none in a storm), the price and the ride's condition. Before it is
repaired at the run-down fair, capacity and demand are both lower. Riders who
cannot be carried wait in line. Some give up, which loses the sale and costs
satisfaction.
A full crew carries 450 riders an hour each way, and each attendant short takes
20% off. Tickets are $5 one way and $8 round trip, from 9:00 to 22:00. Riders
wait at most 20 minutes. Before the repair, capacity is down 30% and demand down
35%.

Sim: `49_chairlift_crews.csv`, the same crew at both stations all day, at the 2026
prices. The net leaves out power and upkeep, which are in the fixed running costs.

| Day | Crew a station | Tickets sold | Sales lost to the line | Net for the day |
|---|---|---|---|---|
| Normal Tuesday | 3 | 3,514 | $0 | $21,432 |
| Normal Tuesday | 5 | 3,514 | $0 | $20,844 |
| Fine Saturday | 3 | 4,412 | $8,169 | $27,135 |
| Fine Saturday | 5 | 5,699 | $0 | $34,720 |

Match the crew to the day: 3 is enough on a normal Tuesday, and a fine Saturday
wants a full one. On that Saturday $5 one way gives the best net of any price
tried from $2 to $10 (`50_chairlift_price.csv`).

**Player decides:** the ticket prices, and the crew by the day, with changes
allowed between hours.

**Real anchors.** The fair calls it a half-mile ride, opened in 1969. In 2026 a
one-way ticket was $5 and a round trip $8, and it ran 9:00 to 22:00. In 2024
one way was $3. Capacity and ridership are not published.

### 3.21 The butter display

Approved by the designer on December 27. Built in the simulation on December 28.

**Rule.** Each winter the fair keeps last year's butter theme or pays more for a
new one. The cow and calf are in it every year. A new theme lifts interest, most
on opening day and fading over the first days, and adds a little to the landmark
bonus for the whole fair. A theme kept for a second year does neither. From the
third year in a row the display's landmark bonus is trimmed. A display in poor
condition gives less lift, and before the dairy building is repaired at the
run-down fair the lift is halved. A sponsor can buy the right to present the
display. It is worth more with a bigger crowd in Barns and Exhibits and a
landmark in better condition, and counts toward the share of sponsor assets sold.
Keeping the theme costs $15,000 a year and a new one $60,000 more. A new theme
adds 3% to visits on opening day, and each day after gets 70% of the lift of the
day before. It adds 0.4 landmark points. From the third year the display loses
0.25 points a year, at most 0.75. The presenter pays $40,000 at today's crowd in
the barns.

Sim: `51_butter.csv`, five seasons, today start, no loan. The presenter's place is
on offer in all three.

| New theme | Spent on the display | Visitors, year 1 | Reputation after year 5 | Five-season net |
|---|---|---|---|---|
| Never | $75,000 | 1,028,857 | 0.972 | $2,406,942 |
| Every other year | $255,000 | 1,036,121 | 0.982 | $2,748,150 |
| Every year | $375,000 | 1,036,121 | 0.982 | $2,896,680 |

A new theme pays at a healthy fair: it brings 0.71% more visitors that season,
and new every year is best. It becomes a real choice when money is tight in the
first years. The presenter brings about $38,393 a season.

**Player decides:** keep the theme or commission a new one, and whether to sell
the presenter's place.

**Real anchors.** The real display changes its theme every year, and its wall
names a presenting group. What it costs is not published.

### 3.22 The dairy counter

Approved by the designer on December 27. Built in the simulation on December 28.

**Rule.** One fair-run stand has a fixed place: a counter inside the dairy
building, beside the butter display, selling ice cream and milk. It follows the
rules for fair-run stands (3.17) and is counted apart from the stands the player
places. It is indoors, so rain does not hurt it, and a hot day lifts it. Its
customers come from the people visiting the butter display, not the passing
crowd, and a new butter theme lifts it for the same days. At the run-down fair it
stays closed until the dairy building is repaired.
A visit to the display is worth $0.64 at the counter, and it can sell at most
$4,500 in an hour. A hot day lifts frozen sales by half and brings 1.35 times
the normal visits to the display. A rainy day brings 1.1 times.

Sim: `52_dairy.csv`, one day each, today fair. Net is after stock, labor and one
twelfth of the setup cost.

| Day | Price against market | Counter net | Indoor drink stands' sales |
|---|---|---|---|
| Mild Tuesday | 100% | $944 | no change |
| Mild Tuesday | 40% | -$2,202 | down 24.8% |
| Hot Saturday | 100% | $8,102 | no change |
| Hot Saturday | 40% | -$1,535 | down 3.4% |

At market price it earns a little every day and a lot in the heat. At 40% of
market it loses money and takes trade from the indoor drink stands, though on a
hot Saturday they barely notice.

**Player decides:** open or closed, and the price level.

**Real anchors.** The real dairy building sells ice cream and milk beside the
display (the designer). New York's 25 cent milk bar poured nearly 300,000 cups in 2026.

### 3.23 Shade and the nature park

Approved by the designer on December 27. Built in the simulation on December 28.

**Rule.** Every outdoor zone has some shade and a number of shaded places to
rest. The zone with the nature park, Kiddieland and Park, has by far the most.
In the hot hours of a hot day some guests move into the shade, which eases the
heat and keeps more of them from leaving early, at no running cost. While they
rest they are away from the stands and spend less. A cooling station keeps people
near the stands, and the two together help less than their sum. Before the park
is repaired at the run-down fair, its shaded places are halved. In winter the
fair can plant shade trees in an outdoor zone. They cost money at once, give
nothing the first season, then add a little shade and a few places each season
for several seasons.
In a hot hour 30% of outdoor guests look for shade, and the deepest shade gives
80% heat relief. Resting guests spend 65% of normal on food. Gate Plaza, Food
Row, the Midway and Kiddieland and Park have 700, 500, 300 and 4,500 places to
rest. A planting costs $15,000, then adds 300 places and 0.06 of shade a season
for 8 seasons.

Sim: `53_shade.csv`, a heat wave Saturday, today fair, and `54_trees.csv`.

| Relief | Early exits | Food and rides per head | Day contribution |
|---|---|---|---|
| No relief | 8,491 | $12.33 | $1,038,501 |
| Shade only | 7,673 | $11.73 | $1,029,343 |
| Cooling stations only, one a zone | 2,252 | $12.78 | $1,052,312 |
| Both | 2,207 | $12.10 | $1,039,913 |

Shade helps a little and cooling stations help a lot, and resting guests spend
less. Trees planted in Food Row are a slow buy: $14,126 behind after season three
and $22,569 ahead after season eight, against no trees.

**Player decides:** where to plant shade trees, and when.

**Real anchors.** None. The designer's photos show the real nature park in deep shade,
with long benches facing a pond.

**What the first results say.** The chairlift clears $250,793 in a season, and
crew wages are the only cost charged to it. It takes no money from rides or food.
Repairing restrooms beats renting portable units. Half a crew of restroom
attendants scores -3.83 on condition on a fine Saturday, against -4.33 with none
and -1.87 with a full crew (`48_attendants.csv`). Milk at 40% of market cuts
indoor drink stand sales by 3.4% to 24.8%, depending on the day. In a separate
check of 400 fairs, shade trees had paid for themselves by season eight in about
six of ten. With all five parts on, the today fair nets $736,853 in year one
against $531,193 with them off, but satisfaction falls from 73.35 to 72.01,
mainly from restrooms, and the five-season net is a little lower, $2,266,695
against $2,309,282. From the run-down start, the balanced manager reaches 90% of
today by year eight in 64% of runs, against 80.7% with the parts off, or 72% if
it reopens the restrooms (`54b_all_parts.csv`).

---

## 4. A season in numbers

### The default season at today's fair

This is the reference season, not the one a new player sees. Every setting left
alone. Sim: `01_baseline_pnl.csv`.

| Line | Mean | P10 | P90 |
|---|---|---|---|
| **Visitors** | 1,026,874 | 931,432 | 1,094,278 |
| Gate | $7,543,144 | $6,812,766 | $8,055,350 |
| Offseason rentals, net | $2,200,000 | $2,200,000 | $2,200,000 |
| Concert tickets | $2,190,010 | $2,102,979 | $2,274,145 |
| Parking | $1,899,823 | $1,724,481 | $2,024,025 |
| Food commission | $1,428,330 | $1,248,072 | $1,566,286 |
| Midway share | $1,155,197 | $916,336 | $1,353,254 |
| Sponsorship | $500,000 | $500,000 | $500,000 |
| Merchandise rent | $487,000 | $487,000 | $487,000 |
| Vendor RV fees | $54,000 | $54,000 | $54,000 |
| Rain gear share | $30,033 | $0 | $72,231 |
| **Total revenue** | **$17,487,536** | $16,231,713 | $18,434,076 |
| Year-round overhead | $6,790,000 | $6,790,000 | $6,790,000 |
| Utilities and maintenance | $3,670,155 | $3,598,574 | $3,720,709 |
| Entertainment | $2,869,000 | $2,869,000 | $2,869,000 |
| Seasonal wages | $867,840 | $867,840 | $867,840 |
| Security | $858,125 | $858,352 | $858,352 |
| Insurance | $580,000 | $580,000 | $580,000 |
| Agriculture premiums | $480,000 | $480,000 | $480,000 |
| Marketing | $425,000 | $425,000 | $425,000 |
| Sanitation | $365,375 | $346,286 | $378,856 |
| Incident repairs and refunds | $53,814 | $0 | $109,654 |
| **Total cost** | **$16,959,309** | $16,864,338 | $17,029,923 |
| **Net before loan** | **$528,227** | -$681,708 | $1,443,922 |

Against the real fair:

| Measure | Sim | Real |
|---|---|---|
| Visitors | 1,026,874 | 1,025,190 (2026) |
| Fine Saturday | 119,828 | 119,660, record day (2023) |
| Guest food spending | $9,336,995 | $9.2 million (2026) |
| Guest ride spending | $3,300,564 | $3.3 million (2026) |
| Receipts without parking and rentals | $13.39 million | $10.45 to $11.6 million (FY2024) |

The model runs richer than Ohio on that last line, and the gap cannot be pinned
down because Ohio publishes no revenue by line. FY2024 ran from July 2023 to June
2024, so it most likely holds the 2023 fair, whose prices still need checking.

### Season one at the run-down fair

Every setting left alone, with the cheaper habits the old fair had, such as a $10
gate. Sim: `17a_rundown_pnl.csv`.

| Line | Mean | Share of today |
|---|---|---|
| **Visitors** | 582,440 | 56.7% |
| Gate | $3,343,471 | 44.3% |
| Midway share | $372,156 | 32.2% |
| Sponsorship | $100,764 | 20.2% |
| **Total revenue** | **$7,163,524** | 41.0% |
| **Total cost** | **$7,004,044** | 41.3% |
| **Net before loan** | **$159,479** | 30.2% |

### Ten seasons of rebuilding

The balanced manager from the run-down start. Sim: `17b_rundown_arc.csv`, means over
runs still going, except cash.

| Season | Visitors | Net before loan | Median cash | Food lots open | Grade 4 stands | Sponsorship |
|---|---|---|---|---|---|---|
| 1 | 582,970 | $132,411 | $308,534 | 67 | 0 | $100,764 |
| 3 | 629,600 | $961,579 | $654,086 | 83 | 0 | $100,420 |
| 5 | 769,675 | $1,328,414 | $1,238,451 | 130 | 6.2 | $163,255 |
| 8 | 949,242 | $949,688 | $2,105,636 | 134 | 13.3 | $401,800 |
| 10 | 989,917 | $1,165,132 | $2,260,474 | 134 | 14.0 | $458,038 |

It matches today's crowd within ten seasons in 41.2% of runs. Section 3.14 compares
all five managers.

### Five managers at today's fair

Scripted players ran the `today` fair for up to eight seasons. Sim: `11a_loans.csv` and
`11b_cash.csv`.

| Manager | How it plays |
|---|---|
| Baseline | Never changes a setting |
| Cautious | More security and staff, no headliner, buys land slowly |
| Balanced | 17% commission, $13.50 gate, $12 parking, officers moved to busy nights, weekend buses, cooling, buys land |
| Greedy | 30% commission, gate up 30%, no officers |
| No security | Balanced, with zero officers |

| Manager | Loan paid by year 5 | Missed a payment in 5 years | Fired by year 4 | Fired by year 8 | Median cash, year 1 | Median cash, year 8 |
|---|---|---|---|---|---|---|
| Balanced | 75.9% | 27.3% | 17.2% | 30.8% | $1,262,725 | $1,603,061 |
| Baseline | 41.2% | 58.8% | 35.2% | 53.4% | $804,289 | $2,741,831 |
| Cautious | 36.4% | 63.6% | 39.4% | 57.4% | $715,549 | $1,521,144 |
| No security | 1.0% | 99.0% | 98.7% | 100.0% | $853,947 | None left |
| Greedy | 0.0% | 100.0% | 100.0% | 100.0% | $2,406,058 | None left |

Cash counts only runs still going, after land purchases, so baseline looks rich
partly because it bought nothing.

**What this says about the design**

- **Greed looks brilliant for one season,** then 88.2% are fired by year three.
- **Good play is still too fragile.** Balanced is fired in 30.8% of runs by year
  eight, and most of its missed payments fall in storm years. Storm protection
  answers this.
- **Caution alone does not win.** It does not grow the fair.

---

## 5. Technology and build

**The core exists.** The simulation is plain TypeScript: pure functions, seeded,
no file access, no runtime dependencies. It has 192 passing tests, 120 of them
balance targets. The same seed and choices always give the same fair. It
becomes the game core.

| Layer | Choice | Notes |
|---|---|---|
| Core | TypeScript, already built | No knowledge of graphics |
| Renderer | three.js | Reads results and draws them. Decides nothing |
| Interface | **Proposed:** HTML panels over the 3D view | Sharp text, easier to reuse on phones |
| Hosting | Static site on Cloudflare Pages | No game server |
| Phones | **Proposed:** Capacitor wrapper | Same bundle, all files inside the app |

**The day can pause between hours.** The core begins a day, advances it an hour at
a time and finishes it, and the state can be saved between any two hours. Stepped
and whole days differed in 0 values over 3,600 days, 300 seeds in each of 12 settings (`37_stepped.csv`, `targets.csv`).

**The camera**

- Overhead 3D with four headings, 90 degrees apart. No free 360.
- Buildings need four finished sides, but never a view from ground level.
- **Proposed:** marquee signs stay readable from all four headings, by facing
  the camera or repeating on each side. Settle this in the style test.

**The look: approved, with more detail to come.** The designer approved the overhead 3D
direction on December 27, with one request: more detail, so the fair looks more
natural.

**Proposed detail pass.** Reason: the style test is clean but bare.

- **Ground:** grass, worn paths and patched asphalt in place of flat color.
- **Planting and props:** trees, benches, bins, light poles, string lights, banners.
- **Stands:** menus, coolers, a line at the counter, small differences between
  neighbors.
- **Every kind of vendor** (the designer, December 27): food trucks, trailers, tents, carts
  and permanent stands, each with its own shape, plus game stalls on the midway.
  Two stands of the same kind should still not look alike.
- **Signs vary** (the designer): the marquee sign wrapped in bulbs is for a few headline
  stands and landmarks only. The rest use painted boards, banners, awning
  lettering, chalkboards and plain panels.
- **Shadows on people** (the designer): guests cast real shadows, and so does anything
  they push or ride, such as a stroller or a scooter.
- **A grand main gate** (the designer, from a photo of the real one): a row of tall open
  steel towers, a long pale canopy carrying the fair's name in big separate
  letters that guests walk under, ticket booths with windows between the towers,
  an iron fence either side and a paved plaza. The letters come from the fair's
  display name, so they change if the name does.
- **The gate shows your staffing** (approved by the designer on December 27, not
  built yet). Open ticket windows match the gate
  crew you hired, shut windows show a short crew, and the line outside is the
  gate line the simulation already measures. Reason: the player sees an
  understaffed gate without opening a panel.
- **Guests:** clothed, not mannequins (the designer, December 27). Children, teens,
  adults and older adults in summer clothes, in groups and with strollers.
- **Theme day outfits:** the crowd shows the day's card. Veterans and Military Day
  brings caps and uniform colors, College Student Day matching school shirts,
  Senior Day sun hats and canes, Kids Day balloons and strollers, Cause Day one
  shirt color. No real insignia, school names or logos.
- **One rule for looks:** who a guest is, is an even random draw from the whole
  set of people, by the seed and the guest's number only. It is independent of
  anything the guest does, where they go and what happens around them. Clothes
  colors are drawn separately from who the person is. Nothing in the game, night
  trouble included, singles out guests by how they look. Changed December 28,
  2026, when the designer chose realistic people: a ready-made person's face,
  hair and build come together, so they can no longer be mixed one by one. The
  box figures, kept as a second choice, still mix skin tone, hair and outfit
  independently.
- **Children, the one exception:** decided December 28, 2026: how many of the
  guests are children follows the hour and the kind of place, more through the
  day and in the kid areas, fewer late in the evening. That is the only thing
  about a guest that may follow time or place. Which child and which adult it
  is stays an even draw from all the children and from all the adults, by the
  seed and the guest's number only. A child still walks with an adult, and a
  person never changes while on screen. As built: a party made for the kid
  areas has more children in it and keeps to those places, and in the evening
  parties with children go home first, which is how the share falls with the
  hour. The shares are data: about 0.28 in the morning falling to 0.07 at
  22:00, 1.8 times that in the kid areas, never over half, and 1.3 times on
  Kids Day. When a party rests or sits, its adults take the places that keep
  every child nearest.
- **Placement:** slightly off the grid, so nothing looks stamped.
- **Wear:** the run-down fair shows faded paint, weeds and cracked asphalt, and
  repairs visibly freshen it.

Detail costs frame time, so the benchmark is rerun after the pass.

**Performance: a browser is enough on the three machines tested.** The 3D style test
ran its benchmark from 250 to 6,000 visible guests, by day and night. Results:
`experiments/3d-style-test/benchmarks.md`. Every average sat at the display's cap.

| Machine | Average fps | Lowest "slowest 1%" fps | CPU and GPU time, 6,000 guests at night |
|---|---|---|---|
| Desktop, RTX 4080 SUPER | 180.0 | 175.1 | 3.6 ms |
| Desktop, Radeon RX 5500 (about 2019) | 59.9 | 58.1 | 5.0 ms |
| iPhone 17 Pro, Safari | 59.9 to 60.0 | 49.2 | CPU 1.7 ms. Safari hides GPU time |

A 60 fps frame allows 16.7 ms.

- **The crowd is cheap.** Draw calls stay at 25 to 27 at every guest count.
- **The fixed scene is the cost,** mostly shadows and lighting. On weak hardware,
  lower shadow quality first, not guest count.
- **Untested:** a laptop with integrated graphics, an older phone, a long phone
  session with its heat and battery drain, and a full-screen run on the RX 5500.

**Decided: design for a mid-grade graphics card, with a setting to turn graphics
down** (the designer, December 27). The game has a Graphics setting with three levels.
High is what the art is built for. Medium and Low drop props, shadow quality and
guest detail for weaker machines.

**Proposed pass bars**, to be checked once the detail pass is benchmarked:

| Level | Machine | Bar |
|---|---|---|
| High | A mid-grade dedicated card, such as the RX 5500 | 60 fps with 3,000 visible guests at night, full screen |
| Low | A laptop with integrated graphics | 60 fps with 1,000 visible guests at night |

First measurement of the detailed scene, RX 5500, full screen (1920 x 900): High
takes 7.2 ms a frame at 3,000 guests at night and 9.4 ms in its heaviest case, so
it meets the High bar with room to spare. The detail costs about 2 ms a frame over
the bare scene. Low has not been run on integrated graphics yet, and Medium came
out no cheaper than High, which needs a look. Details: `benchmarks.md`.

**Saving.** A save holds the seed, the player's choices and the fair's state,
written at the end of each day. Safari can erase a site's saved data after seven
days of browser use without a visit, so export and import of a save file belong
in the first playable build.

**Repository.** `itemsandstuffllc-prog/state-fair-tycoon`, created from the
Claude Code Game Studios template. The GitHub copy was compared with the reviewed
template file by file and matched. The changes that `Game Studios template
review.md` called for are in the first pull request
(`setup/harden-template-and-import`). The template's hooks stay off in any copy
that does not have them.

1. The update check, the one hook that uses the network, is turned off.
2. The Notification hook is removed.
3. Hooks prefer the project folder over the current folder.
4. The grants in three skills that let any shell command run unprompted are gone.
5. The pytest and `get_yaml_key` rules are removed.
6. `validate-write.sh` no longer runs as a hook.
7. `CODEOWNERS` and `FUNDING.yml` are deleted.

Left alone on purpose: most skills still write files without asking, and the
prototype skill can still run a few git commands unprompted. The review lists
them. Keep game data in `assets/data/`, because the template's commit check only
reads JSON there.

**Each fair is data (proposed).** Five settings and a set of rosters describe a
fair. Reason: one engine can then run every fair, and new ones become content
rather than code.

| Setting | Ohio | Texas | Minnesota | New York | Arizona |
|---|---|---|---|---|---|
| Food fee | 15% outdoors | At least 25% | 15% | Rent, about $22.50 to $25 per sq ft | 23% net of tax |
| Currency | Cash and card; ride credits | $1 coupons | $1 ride tickets | Not found | Ride tickets, about $1.25 |
| Midway | One carnival | Many owners | Many owners | One carnival | One carnival |
| Opening pattern | 12 days | 24 days | 12 days | 13 days | Thursday to Sunday, 20 days |
| Youth policy | Chaperone after 6 p.m. | Minor-entry rule since 2023 | Officers and screening instead | Not found | Not found |

Figures are the latest found: mostly 2026, with youth policies from 2023 to 2026.
Rosters are partial and must be spot-checked before use. Two landmarks to leave
out: Tulsa's sky ride (shipped away in 2023) and Oklahoma City's tower
(dismantled from 2018) are gone.

### What the photos settled

Every item below: Approved by the designer on December 27. Not built yet. Detail
is in `design/art/building-references.md`. No real building, sponsor or vendor
name appears in the game.

**Buildings and landmarks**

- **Main gate:** open dark steel towers, a long pale canopy with big separate
  letters that guests walk under, and ticket booths between the towers.
- **Gate staffing:** open ticket windows match the gate crew, and the line
  outside is the simulation's gate line.
- **Three pavilions:** one historic open type. White clapboard, teal and dark red
  trim, two towers, open ground floor, long gray roofs with small cupolas.
- **Arena:** a long arched roof of gray metal over a red brick front with two
  tall piers. When a show is on, its event card uses a view of the floor.
- **Concert hall:** a plain gray box with three red-capped cupolas. The entrance
  board shows the act booked that night and stays dark without a concert.
- **Big vendor hall:** long, flat-roofed red brick, with a tall concrete canopy
  and large letters marking the door.
- **Inside the vendor hall:** opening it lifts the roof, so the booth mix is set
  on the floor itself. Booths are drape or table booths, colored by category.
- **Long modern hall, north of 17th Avenue:** a plain gray roof, a white band cut
  by diagonal lines over red brick, and a glass box above the doors.
- **Second hall, north of 17th Avenue:** plain and gabled, told apart by diamond
  letter tiles and a round wall opening. It has a stage and a cool room to eat in.
- **Butter display:** a long glass case in the dairy building. The cow and calf
  stay every year, rope posts hold the crowd back, and guests stop for pictures.
- **Three building eras on one grounds:** wooden pavilions, the brick arena and
  the modern hall.
- **Old and new looks:** where a building was renovated, the old look is its
  run-down state and the new look is its restored state.

**Sponsor places a player can see**

- The arena's end wall, the backs of the chairlift chairs and the wall over the
  butter display.

**The nature park**

- **The look:** a stone and wood park gate, a shaded pond with a fountain and
  waterfalls, a timber stage on a deck and curved benches. The calm corner of the
  grounds.
- **Timber shows** on the pond, one of the fixed daily events.
- **A big red bird statue** of the fair's own design, as a meeting point and
  photo spot.
- **The bear's place** in the park is taken by the game's own landmark, The Giant Ear of Corn, never the real bear.
- **A bird house and a butterfly house.** Not yet placed on the map.
- **Shade:** guests drift here to rest on hot days (3.23).

**Midway, food and games**

- **Food midway look target:** stands shoulder to shoulder, signs bigger than the
  stands, brick paving down the middle, small groups and long clear shadows.
- **Night look target:** the dusk photo. Rides are outlined in light strips that
  come on at dusk, and a run-down ride has dead sections.
- **Around the rides:** vendor and operator trailers park in the lot behind them,
  and a plain made-up skyline sits on the southern horizon.
- **Stand types:** one-side box trailer, corner trailer, wrapped trailer with a
  sign topper, fabric-roof built stand, canopy tent, cart or kiosk, food truck
  and game stall. The food truck still needs a reference.
- **Parts that vary:** topper, edge, roof, awning, skirt, apron, loose items and
  two colors per vendor. Neighbors never share a color pair.
- **Four grades, shown in the sign:** (1) plain trailer with a tied banner,
  (2) sign boards with bulbs and flags, (3) full wrap or clean white body with an
  awning and planters, (4) a sign taller than the stand, with light bars.
- **One thing or everything:** the sign shows which a vendor sells.
- **Game stalls:** long race trailers, small peaked or striped stalls hung with
  prizes, and painted trailers. **Ticket booths:** tall blue boxes, yellow signs.

**Rides, facilities and life**

- **Chairlift:** entered at ground level, with a slope up from each station and
  down into the next. A station is an open fenced pen with a crew, not a
  building. Guests line up along the fence. Chair canopy colors are mixed.
- **Restrooms:** real restroom buildings as well as portable units (3.19).
- **Livestock** is animated.
- **Guests** walk more naturally and cast clear shadows, the stroller included.

---

## 6. Rough costs

Cash costs only. Legal advice, a domain, music, bought models and a desktop
store listing have no figures yet.

| Item | Cost | When |
|---|---|---|
| Hosting, static site | $0 planned; Cloudflare's paid plan starts at $5 a month | From the first public build |
| Apple developer account | $99 a year | Phone phase |
| Google Play account | $25 once | Phone phase |
| Store share | About 15% of sales on either store in the US | On sales |
| Legal read on names and landmarks | Get a quote | Before launch |
| **First phone year** | **$124** | |

A new personal Google account also needs 12 testers for 14 days before release.

**Pricing the game. Proposed: pay once, with later fairs as paid packs.** Reason:
players of tycoon games respond best to one price and no timers. The research
suggests a free first season on the web, a $4.99 unlock (about $4.24 after a 15%
store share) and packs at $1.99 to $2.99. Similar games sell for $2.99 to $5.99.

**Making the art cheaply**

| Need | Method |
|---|---|
| Food stands and booths | A vendor kit with several bodies (truck, trailer, tent, cart, permanent stand, game stall), awnings, counters and several kinds of sign. Body, color, sign type, sign text and a food prop make each vendor different, and a rename needs no new model |
| Rides | Built from shared simple parts: towers, arms, wheels, cars, bulbs. Motion does most of the work |
| Guests | A few body sizes built from shared parts. Clothing, skin and hair are colors on those parts, plus a small set of hats and accessories. A theme card swaps the palette, so a new outfit needs no new model |
| Landmarks | Custom models, one at a time. This is where the art hours go |
| Night | The same models with lit bulbs and signs, not a second set |

---

## 7. Build phases

No calendar dates until phase 1 gives a basis for them.

| Phase | What gets built | Exit test |
|---|---|---|
| **0. Research and simulation** (done) | Reports, rosters, balance model | 142 of 145 balance target checks hit, and the three misses belong to fixes that are switched off; 281 of 284 tests pass and the other 3 mark those misses |
| **1. 3D style test and art rules** | Test scene, stand kit, one ride, one landmark, day and night, four headings | Benchmark results recorded, done on three machines, with a laptop on integrated graphics still to run. Browser chosen on those results. The designer approved the look on December 27 and asked for more detail; the detail pass and a benchmark rerun are still to do. Art rules on one page |
| **2. A playable Ohio season** | Twelve days on the real map, prices, vendors, staff, security, daily report, save export | A default season in the game matches the headless core exactly for the same seed. A new player can say why attendance moved, from the report alone |
| **3. The multi-year loop** | Winter, repairs, contracts, loan, board, parcels, storm protection, warnings | A ten-season run finishes. All 120 target checks are rerun and any change is explained. No tester is fired without having seen a warning |
| **4. Content and polish** | Event deck, sound, full rosters, relaxed setting, endless play | Strangers finish year one without help. The legal read is done and every name is cleared or swapped |
| **5. Phones** | Portrait layout, touch, store builds | Saves survive a restart and an app update. Google's 12-tester run is complete |

**Order inside phase 3.** Add storm protection and sales-based tolerance to the
simulation first. Ride lines and vendor mood are already in. Test the newer systems
together, rerun the tables, then build the screens. Expect the loan results in
sections 3.14 and 4 to move.

Other fairs come after phase 4. **Proposed:** make Texas the second. Its coupons,
many ride owners and 24-day run would test the data format hardest.

---

## 8. Open questions for the designer

One line each. The default applies if you skip it.

1. **Giant Slide:** decided. It stays in the game as a fixed landmark, at the
   north edge of Kiddieland beside the SkyGlider's south station, where the 2022
   map shows it. Still open: whether it was there in 2026.
2. **Which ten fairs?** By attendance: Texas, Minnesota, Iowa, Arizona, Tulsa,
   Ohio, North Carolina, New York, Washington, Wisconsin. For variety, the
   research swaps Tulsa and Washington for the Big E and Indiana. Default: the
   variety list.
3. **Names:** will you get a legal read, and who does it? Default: invented names
   in every public build until then.
4. **High commission:** should 25% in Ohio be ruinous, as now, or just bad?
   Default: ruinous, with warnings.
5. **Storm protection:** insurance, a forgiven payment, or both? Default: both.
6. **Forgiveness trigger:** any storm day, or weekend storms only? Weekday storms
   alone still give a losing year 40.9% of the time. Default: any storm day.
7. **Run length:** ten seasons, or eight? Both are now simulated. Default: ten.
8. **Being fired:** any second miss, as simulated, or only two misses in a row?
   Default: any second miss.
9. **Midway:** sign one carnival, budget or premium, and pick a few extra rides,
   instead of booking every ride? Default: yes.
10. **Game price:** pay once with paid fair packs? Default: yes.
11. **Park and ride, detectors and chaperone rule:** Ohio already has all three.
    Start them off so the player chooses? Default: off.
12. **Armory Lot:** cheaper, bigger, or replaced? Ohio already opened the real
    one, and the 2026 map does not show where it is. Do you know the spot?
    Default: replaced.
13. **Performance target:** decided. Design for a mid-grade graphics card, with a
    Graphics setting to turn detail down. Still open: the exact bars in section
    5, once the detailed scene has been benchmarked.
14. **Board areas:** four, or add agriculture and neighbors? Default: four.
15. **Headliners:** should a top act earn a reputation bump so it is worth
    booking? Named headliners now help a weekday but still lose on tickets in the
    hall. Default: yes.
16. **The stay-away rule:** the build added it so that greed cannot pay at a fair
    with no name to lose. Part of the public stays away after a season worse than
    the reputation floor. Keep it? Default: keep it.
17. **Speed of the rebuild:** balanced play first reaches 90% of today's crowd in
    a median of seven seasons. Too fast? Default: keep it, with ten seasons to
    play.
18. **No security at a small fair:** should it hurt more? 70.2% of those runs
    still pay off the loan by year six. Default: yes, a little.
19. **Three easy answers:** fair-run stands at market price, the guest-pleasing
    hall mix and the exclusive drink deal are nearly always right. Add a cost or a
    limit? Default: yes, starting with a cap on fair-run stands.
20. **Vendor mood:** the readout is built. Show it on screen all season, so harm
    is visible before winter? Default: yes.
21. **Theme cards:** make discounts scarce, trim Senior Day's 9.5% draw, and let
    too many cause and sponsor days annoy some guests? Default: yes to a limit on
    discount days, and hold the other two for playtests.
22. **Deal price floor:** a $2 deal beats $3 for the fair on the day. Set a floor,
    or leave it to the vendors' reaction? Default: leave it, once mood is visible.
23. **Exit crew:** a season-long hire that also helps on concert nights? Default:
    yes. As simulated, it is hired only for show nights.
24. **Real districts as zones:** replace the six invented zones with the fair's
    own, plus Town Square? Default: yes, then rerun the targets.
25. **Parcels on land the fair already has:** the Clara Street field, the History
    Center lot and the land west of Korbel Avenue. Keep them as land to buy, or
    make them closed lots to reopen in the run-down start? Default: keep them as
    land to buy. It is a game.

Defaults 26 to 36 are my recommendations.

26. **Officers called in at night:** cost more, or take time to arrive?
    Recommended: an hour to arrive, so running bare is a real risk.
27. **Lines:** sell a skip-the-line pass, or cap wristband sales on busy days?
    Recommended: the cap first. A pass can wait for playtests.
28. **Quiet complaints at the run-down fair:** should pop-ups complain louder, so a
    new player learns about commission in year one? Recommended: yes.
29. **Short winter cash:** which act does the fair keep? Recommended: the one the
    player ranks highest, not the first on the calendar.
30. **Act price:** show the fair range, or learn it from last year's sales?
    Recommended: show a rough range, and sharpen it with sales.
31. **Early close on a concert night:** refund the tickets? Recommended: yes.
32. **People in line:** spend less on food, or more? Recommended: less.
33. **Is about 7% lost on a fine Saturday** enough to notice? Recommended: keep it,
    and show the lines on screen.
34. **Answering a warning:** calm vendors now, or only change next year?
    Recommended: only next year, so the trap keeps its cost.
35. **Warning ladders:** one for each grade? Recommended: no, one is easier to read.
36. **Repeat acts:** draw less the next year? Recommended: yes, a little.

Questions 37, 38 and 40 were answered on December 27. Question 39 has no default yet.

37. **The gate photo:** which real gate does it show? **Answered December 27:**
    the grand lettered gate is the game's main gate, on the north side. The map
    does not have to be exact.
38. **Bird house and butterfly house:** where do they sit in the nature park?
    **Answered December 27:** near the entrance to the park. The red bird statue is
    in the park too. Exact spots are ours.
39. **Fine arts building:** has it changed? **Answered December 28:** no photo
    could be found, and it is thought to be a plain brick building. The game draws
    the Willow Art Gallery as a small plain brick building.
40. **Giant slide direction:** **Answered December 27:** the top is at the south
    end and riders face north going down. There are no outside stairs. Riders
    enter at ground level.
41. **Balance fixes:** which of the nine do you want turned on? A review found
    that rebuilding loses money, the lowest commission always wins, and the loan
    is mostly a weather test. Each fix is built as a switch, and every switch is
    off. The recommended set is the first six: the running cost curve, a limit on
    signature stands, a storm clause on the loan, a chaperone rule that needs
    officers, empty booths when rent is over market, and two readouts. With the
    first five on, a sound manager is fired in 5.5% of runs instead of 17.5% and
    earns $16.69M over ten seasons instead of $6.63M, which is more money than
    the late game has a use for yet. The full list, with what each one breaks, is in
    `design/balance/fix-pick-list.md`. **Answered December 28:** the first five
    are on in the game (item 71). The season page names them in one line. The
    other four, and the shakedown day of Addendum 9, are off. The simulation's
    tables still compare every switch on and off.
42. **Milestone 2:** go ahead with "a day", and with which of four small choices?
    **Answered December 28:** a day takes about 20 minutes at normal speed, with
    pause and faster speeds, so there is time to manage while the fair runs. More
    figures on screen: up to 6,000 at High. It opens on Day 1, the opening
    Wednesday. Night trouble stays as words in the panel. The things a manager
    changes on the day are in this milestone too. See
    `production/milestones/milestone-2-a-day-plan.md`.
43. **The butterfly house:** **Decided December 28.** The one at the real fair is
    not much to look at, so the game's is a glasshouse with a giant butterfly over
    the doors, modeled on a different butterfly house the designer chose. At the
    run-down fair it starts as the plain timber and mesh frame, and the glasshouse
    is something the player buys. Its price and what it does for the fair are not
    set yet and are not in the simulation. They will come as Addendum 8 for your
    approval.
44. **The Hometown Showcase and its food hall:** **Decided December 28.** The new
    hall in the middle of the grounds takes the look of the real one in the
    designer's photos. Its food hall is six indoor restaurant spots that the player
    fills, and it counts as a place to cool off on hot days. Rents, sales and how
    much cooling it gives are not set yet and are not in the simulation. They will
    come as Addendum 8 for your approval.
45. **Ready-made models:** the designer supplied a free farm animal pack and a
    golf cart on December 28. They will be tried in the game beside the animals
    built in code, with a switch on the page, so you can pick. Default: the
    code-built animals stay until you choose.
46. **Late-game money:** what is there to buy once the fair is rebuilt?
    **Proposed December 28,** after you asked and liked the list: a $5.0 million
    unlock for a second fair, five building projects, permanent rides and a bus
    fleet the fair owns, off-season hall rentals, a daily parade, six yearly
    "giving back" pledges that each lift one of the fair's numbers, and rain
    insurance. It also puts first numbers on questions 43 and 44. **Your answers
    the same morning:** $5.0 million is right; the money does not roll over, so a
    new fair starts with its own loan and books; every new fair has mechanics and
    buildings of its own region; the parade runs at 2 p.m. by default, and other
    hours change what it does. Nothing is in the simulation. The full proposal is
    in `design/balance/addendum-8-things-to-buy.md`.
47. **Opening Wednesday as a shakedown day:** you pointed out on December 28 that
    the real fair opens on a Wednesday, to finish setting up and work out problems
    before the weekend. **Proposed:** the first day has a small crowd and a few
    first-day problems to fix, such as a ride not yet signed off, a stand that
    arrives late and staff who do not show. **Decided December 28:** yes. The
    opening crowd at the run-down fair is 70% of a Wednesday; a fault shows up
    when the first guest reaches it, not on a list at 9:00; from the second
    season a manager can pay for a Tuesday walk-through that finds some faults
    a day early; a ride safety inspection is to be tried as a further option
    ("Maybe even a ride safety inspection"). The proposal is in
    `design/balance/addendum-9-shakedown-wednesday.md`; it goes into the
    simulation behind a switch that is off.
48. **Realistic animals and people:** decided December 28 ("i like the
    realistic"). The animals and the guests are ready-made realistic models
    from a free library (MIT licence, see `THIRD-PARTY-NOTICES.md`). The box
    figures and the earlier animals stay as choices in the Settings panel
    (called Graphics until December 30).
49. **Llama and rabbit:** decided December 28: remove them. They came from
    other packs and do not match the realistic animals.
50. **More people:** decided December 28: yes, add more, so that faces, hair
    and headwear repeat less in a crowd.
51. **Camera zoom:** decided December 28: the closest zoom is good as it is.
52. **Stands:** decided December 28: bring the older tent, booth and stalls up
    to the detail of the new trucks, trailer and game stalls. The four new game
    stall names stay: Burst Barn, Clatter Shelf, Soggy Derby, Three In A Row.
53. **The name that unlocks the next fair:** decided December 28: 0.95, down
    from 1.10. In the simulation no manager ever reached 1.10, and "the game
    shouldn't be impossible to beat". At 0.95 a sound manager gets there in
    about season 8 to 11. It is one number and can be raised if it proves easy.
54. **Night light on people:** decided December 28: people are lifted by a cool
    fill light at night from the usual height ("Good for now") and by a softer
    one in the close views ("Yes").
55. **Stages:** decided December 28: a few performers stand on a stage while an
    act is on; a stage roof fades when the view comes down to it, and so do
    trees standing in front of it; the theater and the gazebo get stage lights
    at night.
56. **Lines and the theater:** decided December 28: people walk round a waiting
    line, not through it, even if busy spots get tighter; every row of the
    theater is a bench people can sit on.
57. **A farm dog:** decided December 28: dropped for now. **Idea for a later
    fair:** a dog show.
58. **Pull request 3** was merged into main on December 28 on your word.
59. **The older games move:** decided December 28: yes. The ponies of Pony Dash
    and the ducks of Duck Pond move, the way the balloons and the water race
    of the newer stalls do.
60. **Wear on game stalls and market booths:** decided December 28: no. They
    get no grades. Only the food stands wear with their grade.
61. **The pens after the llama and rabbit:** decided December 28: right as
    built. Ducks and geese are in the two old rabbit pens, goats stand with
    the donkeys, and the kids' barn has sheep with goats and chickens with
    ducks.
62. **The pony board:** decided December 28: yes, change the stall so all
    seven lanes show under the awning.
63. **The duck lift:** decided December 28: yes, make it plainer, with a net
    that scoops the duck up.
64. **Ride safety inspection:** decided December 28: it goes in. Its strength
    was not chosen. It stays at 25% fewer breakdowns through the first Sunday
    for now, and the simulation measures 10% beside it.
65. **People who skip opening Wednesday:** decided December 28: they come on a
    later day of the season.
66. **Opening week faults:** decided December 28: repairs take about two and a
    half times as long as first proposed, and each new ride, stand or building
    has a 5% chance of a fault, not 20%.
67. **Children among the guests:** decided December 28: 14% all day everywhere
    is not right. "Children population probably would change through out the
    day and be more in kid areas." See "Children, the one exception" under the
    rule for looks.
68. **Stage lights:** decided December 28: the timber stage gets them too.
69. **The theater at the start of a show:** decided December 28: fuller.
70. **The box figures:** decided December 28: they no longer matter. They stay
    as a choice in the Settings panel and keep working, but new work is not
    held up to keep them in step.
71. **The five balance fixes:** decided December 28: on in the game. They are
    the running cost curve, the limit on signature stands, the storm clause on
    the loan, the chaperone rule needing officers, and rent over market leaving
    booths empty. The shakedown day itself is still off: it has no screen yet,
    and switching it on was not asked.
72. **Crowd movement:** decided December 28: fix what is left, walkers cutting
    through a line where it bends and passers-by bunching.
73. **Hometown Showcase:** decided December 28: build the hall.
74. **The pin over the theater:** decided December 28: "it should be there
    during the event". The gold pin stays visible while an act is on. At
    first it lifted above the stage roof, which made it float over the grass
    from the side turns. Since the polish pass (item 82) it steps a little
    toward the audience and comes down, so it sits over the benches from
    every turn, clear of the performers, and goes back afterward.
75. **The lifted duck and its net:** decided December 28: fine that they grow
    a little while up, so the lift is easy to spot.
76. **The pony stall's height:** decided December 28: fine that it now stands
    a little taller than the water race stall beside it.
77. **Weather you can see, and tap a zone:** decided December 28: build it. It
    is the last step of Milestone 2. As built that night: each weather has
    its own light and sky, and lamps come part way up in rain and a storm;
    rain falls and the ground gets wet, stays dry under roofs and dries over
    2.5 hours; a storm's clouds glow in one slow swell at a time, far off
    only, never a flash; on a hot day guests rest in shade up to the
    simulation's share, in rain those who are only waiting go under cover,
    and about 42% carry an umbrella, which is a draw of its own by seed and
    number like clothes colours; a tap or key press on a zone shows its
    guests, longest line, money this hour, comfort, what hurts it and the
    night mood. On the designer's older card: 57 frames a second in fine
    weather, rain and storm, 53 to 56 at the closest view of the food street
    at lunch in the rain.
78. **The opening Wednesday screen:** decided December 28: build the fault
    list with crews, overtime, the Tuesday walk-through and the ride
    inspection, then switch the shakedown day on. Built that night and
    switched on: a To fix list on the grounds page from Wednesday to Friday,
    with what is not ready and where, what is happening to it, when it will
    be done and what it has cost; orders (send a crew now, fix this next, the
    call-in bonus, overtime), each shown with its price and effect before it
    is given; the ride inspection before the gates open on day one, and the
    walk-through shown as coming from season two; orders and the inspection
    carried in the address and from day to day; nothing that has not turned
    up is shown, counted or hinted at. A day played by hand equals the
    headless season with the same orders, hour for hour.
79. **Ride inspection strength:** decided December 28: 25% fewer breakdowns
    through the first Sunday, at $150 a ride.
80. **Today's bigger opening crowd:** decided December 28: under the shakedown
    the extra 10% that opening day draws now also comes back later in the
    season.
81. **Small faults:** decided December 28: a no-show, dead card readers and a
    dry restroom cost more than they did. As measured that night: left alone
    through opening Wednesday they cost a run-down fair about $3,500, $1,600
    and $1,600, and with items 79 and 80 the opening Wednesday costs a first
    season about $30,200 before the loan (it was $64,200). See Addendum 9 and
    Part 9 of the simulation report.
82. **Polish pass:** decided December 28: yes, on the rough spots reported that
    day. Done that night: the Showcase's cafe terrace (open hoops, tables
    show), a smaller and taller plaza umbrella, bigger gallery windows, the
    planting bed lit at night, a name board on the information post, shade
    under the ponies and ducks, nine kinds of service hut brought up to the
    stands' detail, the season page saying why when the storm clause moves
    part of a loan payment, the theater's marker over the benches during an
    act (it replaces the lift above the roof of item 74), and stage roofs that no longer
    glow. Left: the second Pony Dash stall (the map turns it edge on) and
    the kiddie tents.
    A crowd follow-up the same night: early arrivals at the outdoor theater
    sit down and about a third of an audience keeps its seats for the next
    act; a day opened at a clock time has its stages full; rides have lines
    of about seven where they had about one; the children's places hold
    about 8% of guests by day; shade is shared over more trees; in rain,
    walkers no longer all take one lane across the food street, so the
    clumps there are gone.
83. **Milestone 3:** decided December 28: mockups first for the screens for
    gate and parking price, commission, staff and security. No game code yet.
84. **Pull request 4:** decided December 28: open it from the working branch
    once the night's work is joined. The designer merges.
85. **Jobs at a time:** decided December 28: three, and one of them can wait
    for the usage reset.
86. **The price of ignoring the whole list:** decided December 29: about
    $102,800 is right, it stays. As asked: With item 81 in, a
    manager who fixes nothing in a first season loses about $102,800. The
    goal written before item 81 was $40,000 to $90,000 (it was $64,100
    without the three new costs). Nobody has to ignore the list, so it reads
    as a warning. If it is too hard, card readers and portable units could
    cost the same on the weekend as in the week, not double. Not measured.
87. **Open: shade at today's fair.** The simulation works out no shade for
    the fair as it stands today, so on a hot day only guests who are already
    waiting move into shade there, up to its general share. Switch shade on
    for today's fair too?
88. **Open: a second tap.** A tap anywhere closes the zone panel. Should a tap
    in another zone switch to that zone instead?
89. **Open: comfort in the rain.** The simulation takes no comfort points for
    rain. The zone panel never calls an outdoor zone better than "Fair" in
    the rain. Right?
90. **Open: zone money.** It is the fair's own income, so the food street
    shows about $1,000 an hour while the gate shows over $50,000. Say so on
    the panel, or show what guests spend there?
91. **Open: open-air shows in the rain.** Audiences stay seated in the rain.
    Should they thin out?
92. **Open: looks from the polish pass.** Is the large name board on the plaza
    welcome, or should it be smaller? Are the taller umbrella and the
    open-topped terrace right? Should the second Pony Dash stall be turned
    on the map so its board shows from more sides?
93. **What carries from day to day:** decided December 29: yes, staff moves
    and the other changes carry over too. As asked: Orders from the To fix list hold
    on later days. Staff moved on Wednesday are forgotten when Thursday is
    opened. Should staff moves and other changes carry over too?
    As built on December 29: every order is kept with its day and hour, and
    opening a day plays the days before it with their orders. Staff by
    department and chairlift crews stay where they were left. Bus lots, cool
    rooms, closed zones and an early close end with the day, because the
    simulation resets them each morning. Officers: see item 100. The Changes
    panel has a part "From the day before" that says what carried over and
    what the officers cost tonight. The address carries every order.
94. **The season report and the player's orders:** decided December 29: yes,
    the season page uses the orders given on the grounds. As asked: The season page
    plays its own manager, with the inspection if booked. Should it use the
    orders given on the grounds?
    As built on December 29: the season page plays the days with orders as
    they were played, then the manager chosen in its form, and says so above
    the table. With no orders every season is number for number what it was.
95. **Open: going back.** Opening an earlier day, or starting a day again,
    drops the orders of that day and later ones without a word. Warn first?
    As built on December 29: the day picker now says so in a line whenever
    there are orders. Looking at an earlier day from the season table keeps
    the later days' orders. Still open: see item 99.
96. **Open: streams of walkers on dry days.** Dry days have the streams that
    made the clumps in the rain, up to about 70 people within 5 m on the
    path by the children's area. The rain fix would thin them, and streets
    would look emptier. Apply it every day?
97. **The plaza seats in the rain:** decided December 29: "wider umbrella".
    As asked: The umbrella is smaller now and
    its seats stand outside it, so people leave them when it rains. A wider
    umbrella, tables closer in, or as it is?
    As built on December 29: one solid umbrella of 3.8 m radius (was 2.3),
    every seat at least 0.4 m inside its edge, and guests at its tables stay
    seated in the rain. Open: it now stands taller than the plaza's lamps,
    is that height right? And the tables under it are dim at night: add a
    soft light under the canopy?
98. **The first Milestone 3 screens:** mockups of Prices, Vendors and
    commission, Staff and Security were shown on December 29 with five
    questions. The designer answered "Yes to all". Read as: build them as
    drawn. That is one planning screen with tabs before opening, crew size
    as Lean, Normal or Full, night officers as a table with a "weight to
    busy nights" button, and night rules that can be changed only before the
    season. He named no screen to build first, so Prices goes first, after
    the work of item 93. To be confirmed with him.
99. **Open: going back.** Still item 95. The warning is built. Is a warning
    enough, or should picking an earlier day keep the orders of later days?
    With a whole season of orders, one tap now drops a lot.
100. **Open, built one way: how officer changes carry.** The first build
    carried a zone's officers as a fixed number. Raising the Midway from 9
    to 13 on the first Wednesday then left 13 there on Saturday, when the
    plan sends 24, and Saturday's peak tension went from 25 to 56 of 100
    (seed 1). Built instead, as the safer choice and for the designer to
    confirm: a change carries as so many more or fewer than each day's plan.
    The same order now gives 28 on Saturday and a peak of 19. Four extra
    officers cost $1,320 on a Saturday night.
101. **Open: a zone taken to no officers.** By the rule of item 100, taking
    a zone from 9 to 0 carries as "9 fewer", so a Saturday still has 15
    there. The panel says so. Should "none" mean none on every later night?
102. **The Prices tab, started December 29.** The first planning screen,
    "Before opening": gate, parking and wristband prices and bus lots by
    day, kept in the address, with a forecast averaged over other seeds.
    Whatever the player does not set stays with the manager chosen in the
    season page's form. Prices can be set only before opening for now.
    As built on December 29: "What to expect" shows visitors, money before
    the loan payment, guest satisfaction, the fair's name after the season
    and the days the lots fill, each against the manager's prices, plus
    four "If you change it" lines. Orders given on the grounds belong to
    the prices they were given under.
103. **Three answers on the Prices tab,** December 29: "1. 3 , 2. In
    dollars, 3. Yes". Bus lots go to three a day, like the Changes panel on
    the grounds. The gate scale also says what the fair is worth in dollars.
    The grounds page follows the manager picked on the season page. Built
    the same day. Following from the third answer, and for the designer to
    confirm: the manager is part of a season's settings on every page, and
    orders belong to the manager they were given under. The mixed season
    of item 94 (days played by hand, then another manager) is retired.
104. **Overcharging on admission paid well at once (settled in items 112
    and 115).** Forecast, balanced manager,
    average of twelve other seasons. Run-down fair: gate $10.00 gives about
    580,000 visitors, about $100,000 before the loan, satisfaction 57 and a
    name of 80%; gate $12.50 gives about 530,000, about $430,000, 49 and
    80%. Today's fair: gate $13.50 gives about 1,010,000, about $1,000,000,
    71 and 99%; gate $17.00 gives about 900,000, about $1,520,000, 62 and
    92%. Seed 1 itself went from $560,358 to $906,856 at $12.50 with one
    Saturday bus lot. A run-down fair's name is on its floor of 80%, so the
    cost there is fewer guests the next season, which one season's forecast
    cannot show. Is a first-season gain this large wanted?
    Measured the same day over six seasons (twelve forecast fairs, the
    player's price held, the manager moving the rest). Run-down fair: the
    manager's $10.00 ends at a name of 92%, about 850,000 visitors in
    season six and about $6.9M in all before loan payments; a gate held at
    $12.50 ends at 86%, about 720,000 and about $7.8M. So at the run-down
    fair overcharging cost name and guests and still earned about $0.9M
    more. Today's fair: $13.50 ends at 99% and about $3.9M; $17.00 has the
    lender end all twelve runs. The question was: should the run-down fair
    punish overcharging more?
    Decided December 29: "it should hurt more". Asked when, the designer
    chose "Both": a smaller first-season gain, and a loss over six seasons.
    ("Overcharging" here means an admission price set over what guests
    think the fair is worth.) A rule for it was built in the simulation
    behind a new switch, with these targets at a quarter over: the
    first-season gain cut to a third or less, and six seasons at least
    $0.5M below the manager's price; one step over costs little; an
    honest manager is untouched.
105. **Open: the Prices tab's rough spots.** Should the "If you change it"
    lines show satisfaction too? Should the page say how many guests a low
    score costs next season? Should the headers of the grounds page and the
    planning page name the manager (under Greedy the Changes panel shows no
    officers tonight, which can look like a mistake)?
106. **The Vendors tab, built December 29.** The fair's share of food
    sales in steps of 2.5 points from the floor of 10% to 30%, the stands
    by grade, and forecasts for this season, the first winter and six
    seasons. Stand names and a mood column are left out: the names file
    does not cover every stand, and the simulation has no mood before the
    first day. Measured, balanced manager, twelve forecast fairs, in
    order: share, commission this season, stands back after the first
    winter, pop-ups and signature stands at season six, name, money over
    six seasons, runs the lender ended.
    Run-down fair: 10%: $272k, 99.0%, 1, 15, 96%, $7.36M, 2 of 12.
    15% (the manager's): $398k, 98.8%, 12, 7, 92%, $6.86M, 2.
    17.5%: $460k, 98.4%, 37, 3, 89%, $5.88M, 2.
    25%: $637k, 96.3%, 65, 0, 81%, $3.65M, 2.
    Today's fair: 10%: $0.97M, 98.8%, 0, 18, 102%, $2.50M, 3 of 12.
    17% (the manager's): $1.59M, 97.1%, 0, 13, 99%, $3.90M, 3.
    25%: $2.24M, 81.0%, 0, 1, 86%, -$1.04M, 7.
    The slow trap holds at both fairs. At the run-down fair the harm is
    stands not moving up a grade; few leave.
107. **Open, from the Vendors tab.** The 10% floor is the best long-run
    share at the run-down fair, better than the manager's 15%: should the
    manager start lower, or is that the lesson? The lender ends 2 or 3 of
    the 12 forecast runs even on the manager's own choices: is that the
    difficulty to show? Should the names file grow so every stand has a
    name?
108. **The Staff tab, built December 29.** Gate, cleaning and maintenance
    crews as Lean, Normal or Full. Normal is the manager's size; Lean and
    Full are 0.75 and 1.25 of it (the game's own shares). A day-by-day
    grid marks each crew Fine, Tight or Short from the forecast seasons,
    by the game's own thresholds: gate wait tight from 2 minutes and short
    from 5; litter tight from 5% and short from 10%; ride hours lost tight
    from 10% and short from 13%. Weekend help is left out: the simulation
    takes one crew size for a season. Measured, balanced manager, twelve
    forecast fairs, one crew changed at a time, run-down fair: a lean gate
    crew (142 for 189) waits 2.5 minutes on average and 8 on the worst
    day, earns about $51,000 more this season and about $0.08M less over
    six; lean cleaning (133 for 177) has litter at 5% and 14% on the worst
    day, about $48,000 more this season and $0.12M less over six; lean
    maintenance (61 for 82) has rides still 10.6% of the time for 8.0%,
    about $21,000 more this season and $0.24M less over six. A lean crew
    always earns more this season and less over six.
109. **Open, from the Staff tab.** Lean gate and lean cleaning together
    earn about $7.4M over six seasons at the run-down fair against $6.9M
    for the manager's sizes, with the name at 88%: should lean crews hurt
    more there? A full gate or cleaning crew costs about $50,000 a season
    there and adds almost nothing: worth offering? Are the shares and the
    thresholds right? Is weekend help worth a change to the simulation?
110. **The Security tab, built December 29.** The day patrol, a night
    number for each zone, the weighting of the nights (the manager's own,
    even, or weighted to busy nights) and the simulation's seven night
    rules as switches, set before the season. A table marks each zone
    Calm, Restless or Tense on each kind of night by the simulation's own
    levels (40 and 70) and says what full cover would take on a packed
    Saturday. Night trouble is told only as unsupervised groups gathering
    in a crowd, by place and time; a test holds the tab's words to that.
    Measured, balanced manager, twelve forecast fairs. Run-down fair: the
    manager's plan costs $442,000, the highest tension averages 33 of 100
    and no zone closes; with no night officers tension reaches 95, a zone
    closes in 7 of 12 seasons and six seasons bring $3.9M for $6.9M; night
    officers halved leave $66,000 more this season and $7.9M over six,
    with a zone closing in 1 of 12 seasons; the chaperone rule takes the
    highest tension to 6 and costs about $107,000 this season. Today's
    fair: the manager's plan has a zone close in 1 of 12 seasons at a
    highest tension of 85; with no night officers the lender ends all
    twelve runs; night officers halved bring $2.0M over six for $3.9M.
    Every night rule loses money this season and none pays back over six.
111. **Open, from the Security tab.** Halving the night officers pays at
    the run-down fair (about $1.0M more over six seasons): should thin
    security hurt more there, like overcharging and lean crews? Should any
    night rule ever pay for itself, or do they only buy calm? Should
    "Weight to busy nights" go further than the balanced manager already
    does? The planning page says "Supervised evening program" and the day
    report says "Late activity": one name for both.
112. **Overcharging, measured (Addendum 10).** The rule of item 104 is in
    the simulation behind the switch `overcharge`. Past 30 cents over the
    fair's worth more guests stay home the same season, most at a fair
    with a poor name and none at a name of 95%; and at a fair whose name
    is on its floor a small grudge keeps guests away for a few seasons.
    The first tuning was much harder than the designer chose (a quarter
    over ended one run in three), because one target read as a cap on
    what a small overcharge may earn; it was softened. Run-down fair, a
    quarter over, held, 1,000 seeds, rule off and on: first season
    $477,000 and $253,000 (the manager's own price brings $143,000); six
    seasons $7.84M and $5.90M (own: $6.94M); the lender ends 3.0% and
    13.6% of runs (own: 8.6%). One overcharged season and then fair
    prices costs $0.48M over six. A price at or under the worth is
    unchanged. Switched on in the game the same day (item 115).
113. **Answers on the Security tab,** December 29. Should thin security
    hurt more at the run-down fair: "Yes". Should a night rule pay for
    itself: "Could there be random theft or vandalism over night? Calm
    helps is good too, could help a player who is missing a fundamental."
    Should "Weight to busy nights" go further: "Yes". The evening
    program's name: "Maybe something along the lines of 'Teen event
    activity' - could also make a curfew or have to be with an adult past
    a certain time. Or all together." Then: "By all together we could ban
    teens after a certain time too. Yes build". Built the same day: the
    button sets the game's own weighting (55, 100, 165 and 110%), which
    lowers the highest tension by a point or two for 0.9% more cost (is
    that worth a button?); the program is the "Teen evening event" on the
    planning page and in the day report; the chaperone rule's line opens
    "After 6 PM, teens need an adult with them." The wording rule now
    reads: age is named only in the policies about age (the teen event,
    the chaperone rule, the curfew to come). How a night goes wrong is
    still told as unsupervised groups gathering in a crowd, by place and
    time, and never by who people are or how they look.
114. **Nights, as planned (Addendum 11; measured in item 116).** Approved by the designer on
    December 29. Theft and vandalism after closing: the chance rises with
    thin night cover and a restless evening and falls with lighting and
    cameras; in the morning a stand is found broken into, a ride or
    building damaged (on the To fix list) or a mess to clean. The
    chaperone rule gets an hour to choose (6, 8 or 9 PM). A teen curfew is
    the third and strongest step: no teens on the grounds after a chosen
    hour, at the cost of families leaving, evening sales, the most
    complaints and a little of the fair's name. Targets: halved night
    officers no longer earn more over six seasons at the run-down fair;
    lighting and cameras each earn back their price at a fair with thin
    cover; a manager with proper cover loses at most about $40,000 a
    season; the curfew pays only at a fair in real trouble at night.
115. **Overcharging switched on in the game,** December 29. The rule of
    item 112 joins the game's rules after the five balance fixes and the
    shakedown day, and the house rules line ends "overcharging keeps
    guests away". The rules as Addendum 10 measured them are frozen
    (`RULES_BEFORE_OVERCHARGE`), so every older table is byte for byte
    the same (122 files at 40 seeds). Of the pinned seasons only the
    greedy manager's moved (seed 1: $552,901, $1,651,746 and $1,750,833
    became $524,261, $1,365,574 and $1,464,661). The forecast at the
    run-down fair now reads: $10.00 as before; $11.00 about 550,000
    visitors and about $210,000 (was $280,000); $12.50 about 500,000 and
    about $210,000 (was $435,000), and over six seasons a name of 85%,
    about 670,000 visitors in season six and about $6.4M against the
    manager's $6.9M (was $7.8M). The Prices screen says "You may take in
    more this year, but fewer guests come, and it can cost the fair in
    the seasons after." only where its scale reads "More than it is
    worth", which is more than 5% over. Closer than that the rule takes
    little, and 50 cents over still earns more over six seasons.
    Open: at today's fair the manager's own $13.50 is 51 cents over the
    worth of $12.99, so should he ask $13.00? At today's fair
    overcharging still pays in the first season ($17.00 brings about
    $520,000 more that year, and then the lender ends all twelve forecast
    runs), because guests at a fair with a name of 95% or better forgive
    the price for the season: should it hurt there too? At 10% over, the
    twelve-run forecast still shows a gain over six seasons ($7.1M
    against $6.9M) where 1,000 seeds show a loss of $0.24M; twelve runs
    are too few to show a loss that small. Part 10 of the simulation
    report was written before the switch and still says that nothing is
    switched on; it was left so that its tables stay as measured.
116. **Nights, measured (Addendum 11).** The rules of item 114 are in the
    simulation behind the switch `nights`, which is off and not yet among
    the game's rules. After closing, a zone that was short of officers in
    the evening may have a stand broken into ($7,000 to $19,000 to the
    fair, and its owner is likelier to leave), a ride or restroom damaged
    ($12,000 to $34,000, on the To fix list, which now takes damage on
    any day) or a mess ($4,000 and cleaners). Lights take 40% off the
    chance and cameras 65% off what is left. It is told as what was found
    and where. The chaperone rule can begin at 6, 8 or 9 PM, and a teen
    curfew from the same hours is the strongest and costliest step. Run-
    down fair, balanced manager, 1,000 seeds: his own security has a find
    on 0.9 nights a season and pays about $15,000; with half the night
    officers 4.0 nights, and six seasons come out $0.24M below his own
    plan (they were $0.71M above it); with none 10.2 nights, and the
    lender ends 59% of runs within six seasons (16% before). Lights and
    cameras each earn back their price at half cover. 13 of 15 targets
    hit. The two misses are the curfew at a fair in trouble at night: it
    calms the evening, but the trouble there comes from missing officers,
    so it never pays (it loses $1.01M over six seasons at half cover and
    $1.70M at a calm fair; about even at today's fair with half the
    officers). Open: is no security now too hard? Is half the officers
    plus cameras, which earns $0.13M more over six seasons than the
    manager's plan, a welcome choice? Should a curfew ever pay? Next: the
    game's screens (an hour for each rule on the Security tab, the
    morning's list on the grounds), and then the switch.
117. **The night rules in the game,** built the evening of December 29.
    `nights` is among the game's rules, and the house rules line ends
    "too few night officers can mean theft and damage after closing".
    The season page tells under Night what the next morning found, with
    the zone and the amount, and has a cost line "Theft and damage after
    closing". The Security tab has an hour for the chaperone rule (6, 8
    or 9 PM), a teen curfew (off, 6, 8 or 9 PM), a sentence on how the
    two combine, and "Nights with something found" in its forecast. The
    plan's address carries the hours (`h18`, `h20`, `h21`; `t18`, `t20`,
    `t21`, `t0`); older addresses mean what they did. On the grounds the
    first hour of a morning tells what was found, overnight damage is on
    the To fix list on any day with its crew and its finish time, and an
    evening shows nothing of the morning to come. The drawn crowd follows
    both rules by head count only. An officer change above 60 in a zone
    now stays in the address (up to 104). Of the pinned seasons the
    greedy manager's moved (eleven nights with finds, $168,725) and
    today's fair, seed 12 (damage after day 2, a mess after day 9); the
    two balanced run-down seasons had no finds. The forecast for the
    run-down fair, twelve other seasons: the manager's own security
    about $79,000 this season, 1.3 nights with a find, $6.6M over six;
    half the night officers about $105,000, 3.5 nights, $6.5M; none
    about -$212,000, 9.7 nights, $0.7M, and the lender ends 8 of 12.
    A calm evening whose morning found something reads "No trouble
    before closing." Rough spots: the bills of a night are in no day
    report on the grounds, only in the morning's sentence, so the days
    there add up to more than the season page; damage joins the To fix
    list after the first hour and not at 9:00; at today's fair the list
    says "One restroom" with its zone and not which one; two finds push
    the Play button below the fold on a phone, and the Security tab is
    about 370 pixels longer there; the season page does not say why a
    stand left. Open: should a morning with nothing found say "A quiet
    night"? Should it name the zones that were short of officers?
118. **Decided December 30: difficulty levels, a curfew that helps at
    night, and a quiet night that says so.** The designer's answers:
    - Three difficulty levels, picked when a fair is started, with
      today's numbers as Standard ("We can have different difficulty
      levels"). No security at all stays a losing plan on Standard.
      Easy: one more missed loan payment is forgiven, fewer finds after
      closing, more room before overcharging bites. Hard, in his words:
      "maybe higher interest. More unrest. More pain from stuff
      breaking."; also overcharging hurts in the first season even at a
      fair with a good name, and thin security costs more. Starting cash
      and the weather are not changed by a level (the overseer's call:
      he did not pick them). This also answers whether overcharging
      should hurt in season one at today's fair: on Hard.
    - A curfew night also cuts what is found after closing, so that a
      curfew comes out about even at a fair in trouble at night. It
      still needs officers to work and still loses at a calm fair.
    - A morning with nothing found says "A quiet night. Everything is
      where it was.", and a zone that was short of officers but had
      nothing found is named ("The Midway was short of officers last
      night.").
    The manager's price at today's fair stays $13.50 for now: at a name
    of 99% the 51 cents over cost nothing on Standard. Being built:
    the simulation side as Addendum 12, and a polish pass on the night
    screens.
119. **Night screens, polish (built December 30).** On the grounds the
    first hour of a morning with nothing found says "A quiet night.
    Everything is where it was."; when the evening before had trouble
    it says "Nothing was found after closing." instead (the overseer's
    wording: such a night was not quiet; 17 of 924 mornings played with
    thin cover). The bill of a night is now in the report of the morning
    that found it, as the cost line "Found this morning, from the night
    before" with a sentence saying that the season page has it under
    the day before, so the grounds' days add up to the season page but
    for the last night, which has no morning there. "Run the season" on
    the planning page runs it in one press; a reload or a saved address
    still waits for the player. Damage found overnight is on the To fix
    list from 9:00. Left: two finds push the Play button partly out of
    the hour panel; the last day's report does not say that its night
    is on the season page; the short-of-officers hint waits for the
    simulation to expose it.
120. **Difficulty levels and the curfew, measured (Addendum 12, and
    section 10 of Addendum 11).** In the simulation; the game has no
    picker yet, so every fair is still on standard.
    A level changes numbers and no rule. Easy: two missed loan payments
    are forgiven (one on standard), half the finds after closing, and a
    price up to $1.00 over the worth goes unnoticed ($0.30 on standard).
    Hard: 12% interest (8%), tension builds 30% faster, rides are down
    40% more of the time, a repair takes a fifth longer, damage found in
    the morning costs half as much again, finds after closing are half
    as likely again, and no name makes guests forgive overcharging.
    Starting cash and the weather are the same on every level, and so is
    the luck. Standard is byte for byte the game as it was.
    Run-down fair, balanced manager, ten seasons, 1,000 seeds, easy /
    standard / hard: first season $136,000 / $128,000 / $90,000; six
    seasons $7.28M / $6.66M / $4.68M; the lender ends the run in 0.8% /
    10.0% / 23.6%; the loan is paid by season six in 97% / 89% / 73%;
    the next fair is reached within ten seasons in 90% / 83% / 39%. With
    no security the lender ends 23.5% / 73% / 100% of runs. Today's
    fair, balanced: the lender ends 25% / 33% / 60%.
    11 of 13 goals hit. Missed: money over six seasons is not in order
    for three managers who lose money every year (on easy they last a
    year longer and lose that year too), and on hard the first loan
    payment is made in 79% of runs against a wanted 85% (standard makes
    it in 87%, so the goal could not hold beside "the lender ends two to
    four times as many runs").
    The curfew: a night with a curfew in force has 95%, 90% or 85% less
    chance of a find (from 6, 8 or 9 PM), as far as officers enforce it.
    A 9 PM curfew over six seasons, old to new: run-down fair with half
    the night officers -$1.01M to -$0.19M (about even, as decided), with
    his own officers -$1.70M to -$1.45M, with none -$0.32M unchanged;
    today's fair with half the officers -$0.02M to +$0.49M. Half the
    officers with a curfew stays $0.42M under his own plan.
    A day now also tells which zones were short of officers that evening.
    Open: is hard right at about one run in four lost? Should easy be
    kinder in more than the forgiven payment, which is nearly all of it?
    Should hard be offered at today's fair, where the lender ends 60% of
    runs? Should overcharging on hard lose money in the first season at
    a fair with a good name (a quarter over still gains $233,000 there,
    against $488,000 on standard)? Is 85% off the finds too much for one
    rule (cameras take 65%)?
121. **Difficulty levels in the game, and the morning's line on officers
    (built December 30).** The season page has a Level picker: Easy,
    Standard, Hard, with a sentence under it that says what the level
    changes. The level rides in the address (`level=easy`,
    `level=hard`). Standard writes nothing, so every older address plays
    as it did. The level reaches the season, the grounds, the planning
    forecasts and the six-season follow, and the sentences about the
    loan, about overcharging and about the curfew follow it. The game's
    own forecast for the run-down fair with the manager's plan, 12
    seasons, easy / standard / hard: this season $90,000 / $80,000 /
    $30,000; six seasons $7.7M / $6.6M / $4.4M; the lender ends 0 / 2 /
    3 of the 12.
    The morning on the grounds names the zones that were short of
    officers the evening before, under what was found or under the
    quiet-night line. A zone where something was found comes first and
    is named from 30% of its officers missing. Any other zone is named
    from 60% missing. Two are named and the rest are counted. Measured
    over 12 seasons: with the manager's own officers the line comes on
    about one morning in ten, with half the officers on 57% of mornings
    at the run-down fair and 96% at today's. At 30% for every zone it
    came on 56% of mornings with the manager's own officers, which told
    a player with a sound plan that they were short on most days. And
    with the two shortest zones named, 30 of 47 finds at the run-down
    fair with half the officers were in a zone the line left out.
    The report of the last day says that what is found after that night
    is on the season page, in the same words whatever is found.
    Open: are 60% and 30% the right points for the line?
122. **The night's news opens by itself (decided and built December
    30).** Asked whether the "This hour" panel should open by itself on
    a morning when something was found, the designer said: "Yes and make a
    setting for this". When a day arrives at 9:00 after a night with a
    find, the panel is open without a press, on a wide screen and on a
    phone. It stays as it was on a quiet morning, on day 1 and at any
    later hour, and once the player closes it it stays closed for that
    morning. It takes no keyboard focus, does not scroll the page or
    touch the clock, and does not slide while Motion is off.
    The setting is "Morning news" in the page's panel of choices:
    "Opens by itself" or "Stays closed". A press is remembered in the
    browser for the next visit, and the address can ask for either for
    one visit (`news=closed`, `news=opens`). This is the first thing
    the game keeps in the browser. Until now the rule was no browser
    storage at all. The rule is now: one small module may keep a choice
    about how a page behaves, by name, and nothing of a fair. The seed,
    the plan and every order stay in the address, so the same address
    plays the same fair for anybody. A test holds that.
    Seen: with this fourth row the panel of choices is taller, so on a
    screen about 820 high the zone list shows five of its seven zones
    before it scrolls, and two at 720.
    Both questions that were open here were decided the same day: see
    123.
123. **The panel is called Settings and remembers its choices (decided
    and built December 30).** Asked whether the Graphics panel should
    be renamed Settings, and whether Motion and the graphics choices
    should be remembered between visits like Morning news, the designer said:
    "Both yes". The panel's title is "Settings". Motion, Animals, Guests
    and Crowd size are each kept in the browser under their own name
    when the player presses them. A choice opens as the address asks,
    or else as the player left it, or else as the page picked it
    before: Motion on unless the system asks for less of it, realistic
    animals and guests, and a crowd size that suits the device. A
    remembered press wins over the system's wish for less motion. The
    address has the last word for one visit and never changes what is
    remembered. "Nobody" can only be asked for by the address and is
    never remembered. Nothing of a fair is kept.
    Not remembered, because nobody asked: Day and Night, the clock's
    speed, and whether the Settings and Zones panels are open.
    Open: should the clock's speed be remembered too? Should the Motion
    button move from the header into Settings?
124. **A kinder easy, and overcharging that loses on hard (Addendum 12,
    section 8, measured December 30).** The designer's four answers: hard at
    about one run in four lost is right; easy should be kinder in more
    ways, "like calmer evenings and fewer breakdowns"; hard stays
    offered at today's fair; and on hard, overcharging at a fair with a
    good name should lose money in season one.
    Easy: evenings get tense a fifth less easily, and rides are down a
    quarter less of the time. Nights with a restless zone fall by 36%
    or more and nights with a tense one by 56% or more. Run-down fair,
    balanced manager, old to new: first season $136,000 to $146,000,
    six seasons $7.28M to $7.80M, the lender ends 0.8% to 0.5% of runs,
    the next fair is reached in 90% to 96%. Today's fair: the lender
    ends 25.2% to 20.3%.
    Hard: one new number makes guests stay home 2.1 times as steeply
    for a price past what the fair is worth. A quarter over the worth,
    first season, old to new: today's fair a gain of $239,000 to a loss
    of $68,000, the run-down fair a gain of $124,000 to a loss of
    $107,000. A tenth over still gains $40,000 to $51,000 in the first
    season and loses over six. One 50 cent step costs nothing.
    Standard did not move: 3,600 of 3,600 runs are the same.
    Seen. On easy a fair with no security went from $4,000 to $211,000
    in its first season, more than the balanced manager on the same
    seeds ($168,000). Over six seasons it ends $2.0M behind, and the
    lender ends 3% of its runs. At today's fair on hard the balanced
    manager's own $13.50 is 20 cents past the grace (that fair is worth
    $13.00), so the lender now ends 64.1% of those runs and not the
    60.3% that the designer was told. One new known miss, 122c: the hours that
    broken rides stand still fall 14% on easy, not a quarter.
    Open: on easy, should evenings be a little less calm (0.85 for
    0.8), which leaves a fair with no security level with a well-run
    one in season one and $2.7M behind over six? Is 64% at today's fair
    on hard fine, or should the manager charge what that fair is worth
    there? Should a tenth over lose at once on hard too (2.7 does it)?
    The designer answered all three at 12:55 the same day: yes to the less calm
    easy, 64% is fine, and yes, a tenth over should lose at once. See
    126 once it is measured.
125. **The clock's speed is remembered and Motion sits in Settings
    (decided and built December 30).** Asked whether the clock's speed
    should be remembered and whether the Motion button should move from
    the header into Settings, the designer said yes to both. A press on 1x, 2x
    or 4x is kept in the browser and the page opens at that speed, or
    else at 1x. A remembered speed never starts the clock. Motion is
    the first row of the Settings panel, "On" and "Off", remembered as
    before. The panel's buttons are 34 pixels high now (36 on small
    screens), so its five rows take 8 pixels more than four did, and
    the zone list still shows all seven zones on a window 1903 by 907.
    At 1366 by 820 it shows five and a half before it scrolls, at 1280
    by 720 three.
    Seen: where Settings starts closed (phones, touch screens, small
    windows), Motion now takes two presses. The People test page keeps
    its own Motion button.
126. **Easy a little less calm, and a tenth over loses on hard
    (Addendum 12, section 9, measured December 30).** The designer's "Yes to
    all" at 12:55: easy should be a little less calm so that no
    security does not out-earn a well-run fair, 64% lost at today's
    fair on hard is fine, and a tenth over should lose at once on hard.
    Easy: evenings get tense 15% less easily, where it was 20%. A fair
    with no security now ends its first season level with a well-run
    one, $166,000 against $168,000 on the same seeds (it was
    $211,000), and $2.65M behind over six seasons, with the lender
    ending 6% of its runs. Restless nights still fall by 27% or more
    and tense nights by 42% or more. The balanced manager's own
    numbers on easy did not move.
    Hard: guests stay home 2.8 times as steeply for a price past what
    the fair is worth, where it was 2.1. First season against the
    manager's own price, run-down fair and today's: a tenth over loses
    $8,000 and $26,000 (it gained $40,000 and $51,000), a quarter over
    loses $248,000 and $260,000, half over loses $881,000 and $1.47M.
    One 50 cent step over the worth still gains. 2.7 would have left a
    tenth over at a loss of $1,000 at the run-down fair.
    Standard did not move: 3,600 of 3,600 runs are the same.
    Seen. At today's fair on hard the lender now ends 66.3% of the
    balanced manager's runs (64.1% that morning), because the manager's
    $13.50 there is 20 cents past the grace. On easy at the run-down
    fair, half the night officers still earns $55,000 more in the first
    season than the manager's own number.
127. **A quick Motion button where Settings starts closed, and the
    overnight order (December 30).** The designer's "Yes and yes" at 19:54:
    keep a quick Motion button in the header on phones and small
    windows, and leave half the night officers on easy as it is.
    On a phone, a touch screen or a small window the Settings panel
    starts closed, so the header carries one Motion button there. It is
    the same choice as the row in Settings: one press, one word kept
    under the same name, and both places lit together. On a wide screen
    with Settings open the header is as it was. Once shown, the button
    stays for the whole visit.
    At 20:04 the designer said pull request 4 could be merged, which was done,
    and asked for the three remaining parts of Milestone 3 to be built
    overnight without waiting for him: the Calendar tab, the Comfort
    tab, and a panel for every stand during the day. That work goes on
    in pull request 5, which is his to merge. Choices made overnight
    are marked "my call" in the items that follow, for him to reverse.
128. **A panel for every food stand during the day (December 30,
    overnight).** The third of the three parts the designer asked for at 20:04.
    A Stands button on the bar opens a list of the food stands, by
    name, by lowest mood or by most sold today. Picking one shows what
    the simulation has on it: grade, kind of lot and the rate it pays;
    its sales and the fair's share for the hour, the day and the
    season; the line for its kind of food; its mood, what weighs on it
    with a hint where the game offers something; and how likely it is
    back next season.
    Seen while building. The simulation counts food by kind and splits
    it over the stands by one rule, so each stand's sales are that
    split, and they add up to the season's books. The line is the one
    for all stands of that kind. The mood is a whole day's: it changes
    at closing, and there is none on day 1 until then. A break-in shows
    only from the morning that found it.
    Left out, because the simulation does not have it: pressing or
    marking a stand on the map (a stand has a kind of lot and no place,
    so stands go by what they sell with a number, such as Fries 2),
    game stalls, and which stand an opening-week fault shut. Find a
    place now finds the drawn food and game stands by their signs.
    My call, the designer can reverse: the mood words are Ready to leave, Very
    unhappy, Unhappy and Settled, on the simulation's own bands, so
    that every stand the Vendors tab counts as unhappy reads as some
    kind of unhappy here. The first draft said Uneasy for 65 to 86.
    Open for the designer: whether each stand should get a place on the map.
129. **The Calendar tab, part one: theme days, food deal days and the
    closing show (December 30, overnight).** The first of the three
    parts the designer asked for at 20:04. A fifth tab on the planning page.
    The twelve days show what is on each and the guests the forecast
    seasons had. A day takes one of nine theme cards, each told by the
    simulation's own numbers. Food deal days are picked by day, with a
    price from $2 to $5 in half dollars. The closing show is none,
    fireworks ($12,000 a night) or drones ($30,000), with the traffic
    crew at none, half or full ($2,500 a night).
    The calendar rides in the address in up to five short parts:
    `a6f-e29-ff4b` is Family Discount Day on day 6, deals on days 2 and
    9, and fireworks on days 4 and 11. The manager's own writes
    nothing. The season page and the day reports say what was on.
    Seen while building. The manager's own calendar is empty for all
    five managers: no theme, no deal day, no show. At the run-down fair
    on standard, a family day, two deal days and fireworks on both
    Saturdays forecast about 12,000 more visitors and about $20,000
    more before the loan payment, with the six-season money the same.
    Most theme days alone lose money in their first season; deal days
    earn, since the stands carry their cost. A second run of the same
    card brings 60% of the first.
    My calls, the designer can reverse: the card "Senior Day with a free
    morning" is left out, since the simulation keeps it for an
    experiment; picking a show starts it on both Saturdays; with "Close
    at 10 PM" on, the tab says no show runs.
    Open for the designer: whether theme days should lose money in season one,
    and whether the managers should run a calendar of their own.
130. **The closing show in the sky (December 30, overnight).** My
    call, the designer can reverse: the show a player books on the Calendar tab
    is now drawn on the grounds. On a night with a show that goes up,
    the sky shows it for the show's hour, 10 PM to 11 PM: fireworks that
    rise, open and fade one after another, with a soft glow on the
    ground, or a drone show that lifts off, holds a star, a wheel, an
    ear of corn and a tent in turn, and comes down.
    The art bible's rule on gentle light is held by numbers and tests:
    a burst rises over 1.1 seconds and falls over 2.7, new bursts are at
    least 1.15 seconds apart at every clock speed, a burst changes by at
    most 3% between two pictures a sixtieth of a second apart, and the
    whole screen brightens by under 2%. With Motion off the show is a
    still picture. Nothing shows before its hour. A show the weather
    called off is not drawn, and the hour's news says why. The same
    address shows the same show. A night without one costs nothing:
    two draw calls for fireworks, one for drones, none otherwise.
    Left out: sound, and any glow under the drones.
    Seen, for a later simulation job: if a crowd panic or closing every
    zone shuts the grounds before 10 PM, the simulation still books the
    show as gone up. The grounds draw nothing then, and a test holds
    that, but the day report would still say it went up.
131. **The Calendar tab, part two: the concert bill and the parade
    (December 30, overnight).** The rest of the Calendar tab the designer asked
    for at 20:04.
    Concerts. The manager's nights show as the sizes they are (a small,
    a mid-size or a big act, or a dark night) until the player presses
    "Book the acts yourself". In the simulation a bill stands for all
    twelve nights, so booking starts from the acts nearest the
    manager's sizes, night for night, and the screen says so. Each
    night then takes one of the roster's 24 acts and a ticket price,
    in steps of $1, $2 or $5 by the act's level, down to free and up to
    one and a half times the top of what its fans take as fair. For
    each act the tab gives its tickets on that night, ticket income,
    booking price, what it adds at the gate and inside the fair, and
    what the night comes to against a dark hall, from the forecast's
    other seasons. A ticket includes admission, and the hall has 10,200
    seats.
    Acts go by their parody names where they have one and by their
    invented names where not, as the designer asked on December 27. One line of
    src/plan/plan.json (`actNames`) switches to invented names only.
    The parade. None, morning, afternoon (2 PM, the default) or dusk, on
    the days picked, with up to six floats. A parade costs $9,000 a
    day, and a sponsor pays $1,250 a parade day for each float.
    Both ride in the address: `l` and the bill night by night, `o` and
    the parade. `l0` is no concerts and `od04` a dusk parade on day 4.
    Seen while building. In a first season every act is paid in full at
    the fair. From the second season half the booking price is paid the
    winter before, and an act the fair has no money for then is dropped
    and its night is dark. The manager's sizes need no deposit. A
    headliner loses money on its own night even with the hall full:
    the top act on the second Saturday came to about $73,000 less than
    a dark hall. Floats only bring money, so six are always best. A
    dusk parade plays slightly busier in the evening, so the screen
    says busier.
    My calls, the designer can reverse: tickets step by the act's level;
    picking a parade starts it on both Saturdays with six floats; the
    Prices tab's "what the gate is worth" now follows the bill.
    Open for the designer: whether a headliner should lose money when it fills
    the hall, whether the manager's concerts should need deposits as a
    player's do, and whether floats should cost something.
132. **Every food stand on its own lot, with a statement for each
    (December 30 and 31, overnight).** The designer's answer of 21:46 on
    December 30, to "Should each stand get a real place on the map, so
    you can press it?": "Yes, could we see sales of each vendor and
    game booth - p and l statement."
    The stands drawn on the grounds are now the fair's own. The map has
    134 food lots in the three kinds the simulation uses: 40 on the
    best rows, 80 in the back rows and 14 in the halls. Today's fair
    fills them all. The run-down fair has 67 stands, and its other lots
    are drawn empty. Each stand gets a lot of its kind, the look of its
    grade, and a name and sign from the names file that sells what it
    sells, all drawn from the fair's seed, with no two stands of the
    same food side by side where that can be helped. Pressing a stand
    opens its panel, a drag does not, and the picked stand has a still
    outline. A hall lists the stands inside it.
    The statement. A stand's panel has a profit and loss sheet by the
    simulation's own rule: sales, the fair's share, what is left, food
    and supplies, fixed costs, lodging or its hookup fee, what it takes
    home, what it needs to come back, and the difference. Sales, the
    share and supplies are counted by the hour. Fixed costs, lodging
    and what it needs are for the whole season, and the simulation
    takes them off in full from the first day, so the sheet has two
    columns: so far, and the season at this pace. "The books" lists
    every stand with totals that match the fair's own food sales and
    share.
    Seen while building. The names file runs short for some foods and
    grades: 20 of the run-down fair's 67 stands and 35 of today's 134
    keep a plain name such as Pizza 1 and a plain sign. The simulation
    draws the zone of a break-in and the stand broken into separately,
    so the zone on the season page can differ from the stand's lot. On
    the grounds the morning news now names the stand and leaves the
    zone out.
    My calls, the designer can reverse: in "The books" a stand's take-home is
    the one at this pace, since so far every stand has paid a season's
    fixed costs out of a few days' sales and would read as a loss; the
    panel says "grade 3 of 4" for a stand's grade.
    Not done yet: game stalls have no books, because the simulation has
    no games. They can be pressed and say so. Rules for them are the
    next simulation job. The fair's own stands are not on the map.
    Also here: every test now has thirty seconds, where it had five.
    Many play whole days and seasons and ran just past five whenever
    several jobs shared the machine.
    Open for the designer: more names for the foods and grades that run short.
133. **The Comfort tab: cooling stations and restrooms (December 30
    and 31, overnight).** The second of the three parts the designer asked for
    at 20:04. A sixth tab on the planning page.
    Cooling stations are set by zone, up to two, to run on hot days
    only or every day. A station costs $6,000 to set up for the season
    and $2,000 for each day it runs. On a hot day it takes about 85% of
    the heat off up to 7,000 guests in its zone, and the guests it
    serves buy about 7% fewer drinks. On any other day it does nothing.
    Portable restroom units are rented by zone for the season at $600,
    or $950 for the accessible unit that at least one in twenty has to
    be. The tab shows the buildings each zone has open and the waits
    the forecast's seasons had there on weekdays and weekend days.
    Restroom attendants are set for weekdays and for weekend days, at
    $90 a day each.
    The plan rides in the address: `i` stations by zone, `j` every day
    or hot days only, `u` units by zone, `q` attendants.
    Seen while building. The manager's own comfort plan is not empty:
    at the run-down fair one station each on Food Row and the Midway on
    hot days and 30 attendants, and at today's fair a station in every
    zone but the Concert Hall. The simulation counts no restrooms and
    no shade at today's fair, so the tab offers only cooling there and
    says so. A second station in a zone does almost nothing.
    My calls, the designer can reverse: up to two stations and sixty units a
    zone, and thirty attendants more or fewer; on a phone the six tabs
    wrap into two rows of three.
    Left out: the trolley, which has no part in the simulation. Park
    and ride stays on the Prices tab.
    Left for later: the chairlift's crew and ticket prices, the dairy
    counter, and in winter reopening restroom buildings and planting
    shade trees.
    Open for the designer: whether restrooms and shade should count at today's
    fair too.
134. **The books of every food stand on the season page (December 31,
    overnight).** The designer asked on December 30 to "see sales of each
    vendor and game booth", with a profit and loss statement. Item 132
    put that on the grounds, a day at a time. This puts the whole
    season on the season page, so no day has to be played to read it.
    A part named "The stands this season" sits under the season's
    income and costs. It is shut until it is opened, and its code and
    figures are fetched only then, so the page opens and runs a season
    as fast as before.
    One row for each stand: what it sells, its grade, its lot, sales,
    the fair's share, what it takes home, what it needs to come back,
    the difference, its mood, how likely it is back next season, and
    the largest thing that weighs on it. Any column sorts the table.
    Pressing a row opens the stand's statement for the season, what
    the fair has from it, every cause with its points, any night it
    was broken into, and a link that opens the last day on the grounds
    with the view on the stand. The totals are the season's own food
    lines to the cent, at both fairs and on all three levels.
    Nothing here is a projection. The simulation has settled every day
    of the season, so "takes home" is the real figure, unlike the
    grounds' "at this pace" column of item 132.
    My calls, the designer can reverse: the part itself, which he did not ask
    for by name; a narrow window shows four columns (stand, sales, the
    fair's share, difference) and the rest in the opened row; where a
    stand's own books take away more than any named cause, the row
    says so; a break-in names the stand, as the grounds do, while the
    season's day list names only a zone.
    Known and left: opening the part fetches about 560 KB once, most
    of it drawing code the stand modules share with the grounds page.
    The link shows the stand but cannot open its panel. The fair's own
    stands have one line together, as the simulation counts them. The
    game stalls have a line saying they have no books yet.
135. **The season page's link opens the stand's panel (December 31,
    overnight).** A small follow-up to item 134, where "See it on the
    grounds" moved the view to the stand but left the player to find
    it by eye and press it.
    The grounds page's address can now name one food stand, with the
    key `stand` and the stand's number. The page opens with that stand
    picked exactly as "Find a place" picks it: marked on the map, in
    view from the first picture with no flight, its name in the search
    box, and the Stands panel open on its statement. A stand inside a
    hall opens the same way, with the hall marked.
    The key is read once. It comes off the address on arrival, as
    `run=1` does, so a reload or a saved address does not bring the
    panel back after the player has put it away. A stand the day does
    not have, or text that is no stand, is passed over and also taken
    off. The key holds a stand and nothing else.
    On a morning with news a wide screen shows both panels. A phone
    shows the stand, with the news one press away under "This hour".
    The news keeps its own rule and setting.
    My call, the designer can reverse: doing this at all, and the choices above.
    Also held by a test now: finding a stand by name shuts an open
    zone panel, which the page did already but nothing checked.
136. **Theme days that pay their way, and managers with a calendar
    (December 30 and 31, overnight).** The designer was asked two things on
    December 30 and answered: should the manager run a calendar of
    its own, "yes"; is it right that most theme days lose money in
    season one, "No, especially for easy and medium mode. Hard mode
    maybe". Both are one new rule of the game, `calendar`, in
    `design/balance/addendum-13-calendar.md`. It is off in every
    older run, and every older table is byte for byte the same.
    The cards. On easy and standard a card on its best weekday no
    longer costs its first season more than $2,000 at either fair:
    36 of 36 cases, where 14 were. Most cards cut the ticket less
    and bring the guests they always did, because a guest who pays
    little also costs money to host. Senior Day stays free and
    brings more paying company. Kids Day and Veterans and Military
    Day cost less to put on. A card's extra guests come for the
    card, so a Saturday brings no more of them than a Tuesday, and
    past six theme days in a season each brings a little fewer.
    Hard keeps every card as it was, through one level number.
    The calendars. Balanced: five cheap theme days, food deals on
    both Thursdays, fireworks on both Fridays and Saturdays.
    Cautious: three cards and one deal day. Greedy: a food deal
    every day. No security: the balanced one. The default settings
    have none. The balanced manager's first season on standard goes
    from $128,000 to $158,000 at the run-down fair and from
    $1,055,000 to $1,225,000 at today's. On hard at the run-down
    fair 22.8% of runs are lost, where 23.6% were.
    The game. The Calendar tab and every sentence about a card read
    the card this fair plays. The tab opens with the manager's own
    calendar, and a new button clears themes, deals and shows. An
    address without calendar letters now means the manager's own
    calendar, so older addresses play differently; a cleared one is
    written in full. The house rules line has a sentence for the
    rule. Tests that held a figure of a manager's season as a
    written number hold it against the simulation's own figure now.
    Also fixed: somebody coming into view in a moving line was
    drawn on top of people still waiting.
    Missed aims and open for the designer. Easy at today's fair gained
    $196,000 in season one, where the aim was at most $100,000,
    mostly from the two food deal days. On hard a price a tenth
    over the worth no longer loses money in season one, which he
    had decided it should (items on overcharging); 2.9 for 2.8 in
    hard's stay-home number brings it back and is his to decide.
    On hard the next fair is reached in 59% of runs, where it was
    39%. In the forecast's twelve fairs a price a quarter over at
    the run-down fair now ends six seasons about $150,000 ahead,
    while 200 seeds still show a loss of $0.51M (it was $1.02M).
    Senior Day still loses about $176,000 over six seasons at the
    run-down fair. The shows cost the run-down fair about $15,000
    in season one and pay over six.
    Left out: a cleared plan lists the days it clears, so changing
    manager on the season page can bring back that manager's themes
    on other days.
137. **Game stalls with books of their own (December 31, overnight
    and morning).** The designer asked on December 30 to "see sales of each
    vendor and game booth - p and l statement". Food stands had
    that since item 132. The page drew game stalls, but the
    simulation had none, so they needed rules first:
    `design/balance/addendum-14-games.md`, a new rule of the game
    named `games`, off in every older run, with every older table
    byte for byte the same.
    The rules. The carnival runs the stalls under its contract and
    the player decides nothing about them yet. Guests in a stall's
    zone want to play, teens the most and seniors the least, more
    in the evening, half as much in rain, not in a storm or after
    closing. What they want is split over the stalls of the zone by
    kind. A full stall loses the rest. Out of a stall's sales come
    prizes, crew and the fair's share, 35% as for rides, and the
    carnival keeps what is left. It is new spending and changes no
    mood, no evening and nothing else.
    The stalls. Today's fair has the 13 the page drew. The run-down
    fair's smaller carnival has 6, and the others are bare ground.
    Eight kinds with their own price, places, round, prizes and
    crew. Every number is my proposal and the designer's to change.
    The size, first season, balanced manager on standard, 1,000
    seeds: the fair's share is $13,800 at the run-down fair and
    $49,400 at today's, inside the $10,000 to $15,000 and $45,000
    to $60,000 I proposed. That is about 3 plays for every 100
    guests at today's fair.
    The page. A stall can be pressed or found by name. Its panel
    has what a play costs, how the hour stands, plays and sales
    this hour and today, plays lost while it was full, and a profit
    and loss statement. "The books" lists the stalls under the food
    stands. The season page has their whole season, and a row's
    link opens the grounds on the stall (address key `stall`). The
    totals are the day's and the season's games line to the cent.
    The income lists name the fair's share and the house rules have
    a sentence for the rule.
    Also fixed, behind the same rule: a closing show was booked as
    gone up when the crowd had been sent home or every zone was
    closed before its hour. It is called off now, at the cost of a
    show called off for rain.
    What moved. The older level goals were measured again with the
    stalls on: the same 35 of 41 are hit. Hard got a little easier:
    the lender ends 20.4% of the balanced manager's runs at the
    run-down fair, where it was 22.8%; the goal is 20% to 30%.
    Open for the designer. Whether this is the right size, or the stalls
    should look busier in their books. Whether hard should be
    brought back up. Two stalls of the same game in one zone always
    have identical books, because plays are split by kind. Two
    stalls cost the carnival a little. Whether the player should
    get a say over stalls, and whether guests should like them.
    Known and left: on a phone the season page is 7 pixels too wide
    from the food table.
138. **More invented names for food stands (December 31).** The designer was
    asked in the morning report whether he wanted more invented names
    for the stands that still read "Pizza 1", and answered "Yes".
    Counted over 80 seeds, both fairs and all three levels, 28 foods
    and grades ran short in a first season, by 55 names in all. 111
    names were written, the shortfall and two to spare for each: 32
    for pop-ups, 33 for plain trailers, 34 for polished trailers and
    12 for signature stands. The file has 290 now, and no stand of a
    first season is called by its food and a number.
    The names keep the file's own rules: invented, warm and short, no
    real company, brand, school, team, band, show, character or
    person, a sign of at most 16 characters, none twice. I read all
    111 and replaced three that sat too near a real brand or real
    restaurants. A name this plain can still be the name of a small
    business somewhere: as with the first 179, none is cleared, and
    all of them stay in one data file that can be swapped.
    Each sign is tied to the picture of its food, and the map's list
    of signs was made again.
139. **Game stalls that get full, and differ by where they stand
    (December 31).** The designer was asked in the morning report whether the
    game booths were the right size, since stalls were almost never
    full, and answered "they should get full probably". Asked whether
    two stalls of the same game should sell differently, he answered
    "They could get different sales, maybe placement if they're
    getting more foot traffic past them." Addendum 15 builds both
    into the rule the game already plays by for its stalls.
    About two and a half times as many guests want to play, more of
    them in the evening, and most rounds take longer, so a stall fills
    up when the grounds are busy. Every stall has a number for the foot
    traffic past it, from 0.55 to 1.25, worked out from the map: how
    far it stands from the main walk, whether a row of food stands
    hides it, how near a wristband hut is, and how big the ride beside
    it is. A test fails if the map and the numbers stop agreeing. Half
    of the guests who find a stall full try one other stall of the
    same zone that has room, and the rest walk on.
    Measured over 1,000 seeds with the balanced manager on standard:
    at today's fair a stall is full in a quarter of its open hours and
    at the run-down fair in a tenth. On a Saturday evening at today's
    fair about eleven of the thirteen stalls are full, and on a Tuesday
    morning none. The two balloon stalls of the Midway sell 18% apart.
    The fair's share of game sales in a first season is about $37,800
    at the run-down fair, where it was $13,800, and $111,900 at
    today's, where it was $49,400.
    With the stalls' rule off every older run is the same, on every
    level. The overseer broke the rule in ten places: nine were
    noticed by a test, and the tenth was the share who try another
    stall, a design number that the tests follow.
    One older goal turned: on hard at the run-down fair the lender now
    ends 17.1% of runs within ten seasons, under the 20% to 30% the designer
    asked for, because the fair has more money. The levels are tuned
    again in a later job, as planned.
    The long test of the goals now runs in parts 1, 2a, 2b, 3 and 4,
    so that no part meets the two-hour limit of the machine.
    The page needs no change: its stall panels and books read the new
    figures by themselves. Showing a stall's foot traffic on its panel
    is left for a small page job.

140. **Progress that was lost, as built on December 31:** three ways to lose
    it are gone, after the designer's "Yes to all". (a) Going back closes
    items 95 and 99: starting a day again, or picking an earlier one, drops
    the orders of that day alone. Those of every other day stay, and going on
    to a later day drops nothing. Later orders for the To fix list go only
    when the day itself had some, because they name a place on a list that
    is another list then. Both buttons say so, and the space bar no longer
    starts a finished day again. (b) The Back button keeps the plan, the
    inspection and the orders of the same season. For that the address of
    the season is kept for as long as the tab is open, which the designer
    allowed. A link, a typed address and a reload still play exactly what
    they say. (c) Where the 3D view cannot start, the day still runs and the
    page says so. The exact checks of the simulation against older code now
    hold on any computer: they compare one number with a small margin, not a
    hash of every digit (sim/src/runners/fingerprint.ts).

141. **The first page, as built on December 31:** the designer chose the
    map's dark and gold look, with the fair's gate at night behind it. The
    picture is the game's own map at 9 PM on the second Saturday, wide and
    tall, so it is made in code like the rest. One main button, "Open the
    gates", leads to the map, and says "Back to the grounds" once orders
    were given there. Beside it is "Plan before opening". Under "More
    choices" are the manager, the ride inspection, the seed and the people
    test. "Run the whole season" is a quiet link that says what it does. The
    page tells what each fair opens with. The report has the same look.

142. **Restrooms and shade at today's fair, in the game (January 1, 2027):**
    the designer said yes to both after the fair was corrected for the 46
    attendants and the shade it already had. The Comfort tab offers units
    and attendants there as at the run-down fair, counted from the
    manager's own: 45 units, 46 attendants on weekdays and 55 at weekends
    for the balanced one. A player can now go 60 attendants under or over
    the manager, and not 30, so that the 46 can all be let go. Their pay is
    in the books under Restrooms, so "Everyone else" on the Staff tab is 46
    people fewer. The balanced manager's first season on standard is 4.1%
    down against the fair without the rule, and no older goal turned. This
    closes the open question of item 133.
143. **Foot traffic on a game stall's panel (January 1, 2027):** the panel
    says how many more or fewer guests walk past the stall than past a
    usual one, from the same number that decides its sales. It also tells
    the plays that went on to another stall while this one was full, and
    those that came here from a full one. The season page says the same
    under each stall. "Plays lost" are now told as what they are: those
    that were not played at another stall either.
144. **Three small repairs (January 1, 2027):** the morning after a serious
    ride accident tells of it and no longer calls the night quiet. A
    reload of the grounds page goes back to the start of the hour on the
    clock, and not to 9:00. The build works in a folder with a space in
    its name. Still open: on the day after an accident the map shows the
    rides turning, although they bring in nothing.
145. **Scenery for both fairs, graphics pass 1 (January 1, 2027):** the
    ground is worn, with cracks, patches and, at the run-down fair,
    potholes. Tables, benches, bins, planters, weeds and litter stand
    where nobody walks, and the crowd walks round them. Lamps carry
    strings of bulbs, pennants and flags. An open lot has an outline and a
    lettered board, rides stand on pads, and the big roofs have seams,
    lights and vents. Medium leaves out the small things, and Low all but
    the lamp planters. The grounds open 0.8 to 0.9 seconds later than
    before. Close up at today's fair a picture takes up to 85 draw calls
    against a limit of 70; it was 71 to 78 before. Left: faded paint and
    brighter nights for passes 2 and 3, drawn sign art, and ticket booths
    and fences on the midway, which is still plainer than the approved
    style test.
146. **Overcharging and hard bite again (Addendum 17, January 1, 2027):** a
    gate price a quarter over what the run-down fair is worth now ends six
    seasons about $1.06M behind on standard. On hard a price a tenth over
    loses $8,000 to $12,000 in the first season, the loan costs 14% and
    not 12%, and rides are down more often. With the balanced manager the
    lender ends 25.6% of runs on hard at the run-down fair (17.1% before)
    and 61.4% at today's (48.7%), and the run-down fair reaches the next
    one in 44.0% of runs. Easy is the same to the cent, and standard
    without overcharging stays as it was. The Prices tab still says that
    a high price may not pay this year on hard only. Goal 151, hard
    against standard, is missed now: five times as many lost runs, where
    it asks for two to four. Open for the designer: that goal, and hard
    for a cautious manager, who loses 60.5% of runs at the run-down fair.
147. **Light and surfaces, graphics pass 2 (January 1, 2027):** the run-down
    fair has faded paint and rusty roofs. Grass, paving, walls and roofs
    have a grain, lamps are warmer, and wet ground is dark and shines. A
    sky made in code lights the scene, shadows get softer the further they
    fall, and things stand in a soft shade. Six switches under "Light and
    surfaces" in Settings turn the parts on and off. Low looks and costs as
    before, and the grounds open a little sooner than after pass 1. Known:
    the first press of a switch holds the picture for about 1.5 seconds,
    and close up at today's fair a picture still takes up to 84 draw calls
    against a limit of 70.
148. **Ride fences and ticket booths (January 1, 2027):** every ride of the
    three ride areas has a low fence, with a green-posted way in and a
    red-posted way out. About a dozen ticket booths stand between the
    rides, lit inside after dark, with benches, tables and flowers near by.
    The crowd knows all of it as solid, and riders use the openings. The
    numbers of the simulation are the same. The lines drawn at the rides
    are about 7% shorter, since riders now walk out. The booths have no
    line of their own. Next: more to see on the open ground between the
    rides, which is still bare beside the approved style test.
149. **The midway filled (January 1, 2027):** the open ground between the
    rides has game tents, trees in round planters, rounds of grass,
    strings of bulbs and paved paths: 79 tents and 50 trees at today's
    fair, and about half the groups, faded and with bulbs out, at the
    run-down one. It is scenery only, with nothing to press and no sales.
    No ride, stall, path or place moved, every walk is at least six metres
    wide, and the numbers of the simulation are the same. Medium shows the
    strings too, which the art bible leaves to High. The Zones list no
    longer slides under the top bar when "Light and surfaces" is open.
    Still looser than the approved style test: closer would need narrower
    walks or rides moved.
150. **The designer's answers on hard and the strings (January 1, 2027):**
    hard stays as it is for a cautious manager. Hard is meant to end about
    five times as many runs as standard, four to six, which is goal 200
    and takes the place of 151. Medium keeps the strings of bulbs. The
    Settings panel no longer moves when the numbers under it change.
151. **Lawns, seats and cooling spots on the midway (January 1, 2027):** the
    designer still found the midway spaced out and asked for tables,
    benches, more grass and spots for cooling stations. Today's fair has
    large lawns, 100 picnic tables and benches round the lawns, and 66
    game tents, down from 79. Guests sit at the tables, on a dry day only.
    Each of the two ride zones has two cooling spots. A misting tent
    stands there when the plan has a station in that zone, with mist while
    it runs, by the simulation's own rule. Without one the spot is a small
    rest place. Walks between the groups may be four metres wide. The
    longest way to a place is up to 87 m longer. The run-down fair has
    about half, dry and patchy. No number of the simulation changed. The
    stations of the other zones are not drawn yet.
152. **Effects, graphics pass 3 (January 1, 2027):** smoke and steam over
    food stands that sell in that hour, dust on dry dirt, confetti in the
    parade's hour, a soft glow on bulbs and signs, and beams under lamps,
    through trees at low sun and on stages. Each has a switch in Settings.
    A new top level, Ultra, adds reflections, shade in corners, light in
    the haze and motion blur, and nobody starts on it. A light switch now
    holds the picture for under 0.2 seconds. Known: close up at today's
    fair a picture on High takes up to 91 draw calls against a limit of
    70, and the parade has no floats or marchers.
153. **The fair pulled closer together (January 2, 2027):** the designer
    wants the game to look like the original style test. The map kept the
    distances of a real site, so most of the picture was bare ground. The
    build step now shrinks the distances to about 70 percent
    (`tools/map/closer.json`). Stands, rides and people keep their size,
    and halls shrink less than the ground. The source map is unchanged,
    and nothing on it is lost. The food street and the gate have lawns,
    trees, tables and strings of bulbs. The midway has 52 game tents, 66
    before, on a third less ground. Foot traffic past the game stalls is
    measured on the source map, so no number of the simulation changed.
154. **Stand fronts (January 2, 2027):** every food stand shows its name
    to the camera at all four turns, with the food it sells painted on
    it. From grade 3 a large food stands on the roof. A closed stand has
    its shutter down and its lights off. At night an open stand has lit
    boards and a warm pool of light before it, and lamps reach 12 m, 15
    before. Game stalls have their names on all sides. Trees are rounder
    up close on High.
155. **A crowd, grass and strings like the style test's (January 2, 2027):**
    High draws up to 12,000 guests, 6,000 before, and Top and Ultra
    13,500. At the busiest hour about 1,000 are in view on the food
    street. Small days stay emptier in the same proportion, and Low and
    Medium are unchanged. Lawns are part of the ground picture, with
    frayed edges and worn tracks. 51 more strings of bulbs hang over the
    food street and the gate from High up. Known: guests bunch more at
    12,000 than the old limit for 6,000 allowed, at the same walking pace
    and without jams. The gate takes up to 8 more draw calls.
156. **The night of the style test (January 2, 2027):** the ground between
    the lamps is dark, and light lies in warm pools before stands, under
    lamps and round each ride, where the midway had a pink wash. Every
    kind of ride has rows of bulbs, with gaps and dead ones at the
    run-down fair. They drift slowly and stand still with Motion off. The
    funhouse has a striped roof and painted sides. Known: the walks of
    the midway and the plaza inside the gate are dark, and Low takes 1.4
    percent more graphics time on the midway at night.
157. **The first look (January 2, 2027):** the map opens with the gate low
    in the picture and the fair behind it, and Home goes there. The car
    parks fill with cars and buses by the day's crowd, from 6 percent for
    the crews. The gate's picture stays up while the map loads. The walks
    of the midway and the plaza have lamps, a third of them out at the
    run-down fair, and Low shows lawns. Known: loading takes as long as
    before, and the ground behind the gate is mostly lawn and trees.
158. **The parade (January 2, 2027):** the plan's parade goes down the food
    street in its hour, with a banner, flags, a band of 20 and exactly
    the floats of the plan, of six designs. Guests clear the brick and
    some watch. The confetti goes with it. Nothing feeds back into the
    simulation. Known: it goes about 5 metres a second, since it has the
    whole street to cover in its hour, so feet slide a little up close.

**Guessed numbers that need real figures.** Any of these, from the fair
or a public records request, improves the model right away.

| Number | Current guess | Why it matters |
|---|---|---|
| On-site parking | 16,200 spaces, used 1.9 times a day | Caps every good Saturday |
| Officer cost | $66 an hour, all in | Sets the price of a safe night |
| Bus cost | $20,500 per lot per day | Decides whether park and ride pays |
| Ohio's midway share | 35% of ride sales | $1,155,197 a season |
| Teen share of the crowd | 14%, with 55% unsupervised after 18:00 | The main driver of night tension |
| Sponsorship income | $500,000 a season | Sets the scale of every deal |
| Crowd on each special day | Senior Day draws 9.5% more | Sizes every theme card |

---

## 9. Appendix

### Balance targets

142 of 145 checks hit. Sim: `targets.csv`. All 132 targets up to Addendum 6 hit. Addendum 7 added 13 checks for
balance fixes that are built but switched off, and three of those miss: 74b, 74c and
75a. They are written up in `design/balance/fix-pick-list.md`. The simulation has 284
tests: 281 pass and 3 mark those known misses.

**What a hit means.** The design team set every target, and the model was tuned to
meet it. A hit shows the game can behave as designed. It does not show that it
matches a real fair. Most of the newer numbers are design choices with no published
anchor, and the newer systems were tuned mostly one at a time. Ride capacities,
warning thresholds and booking prices are design choices with no published figures
behind them.

**Targets 1 to 14:** 34 checks, `today`, newer systems neutral.

| Id | Target | Goal | Measured |
|---|---|---|---|
| 1a | Season attendance | 1,000,000 to 1,050,000 | 1,026,874 |
| 1b | Fine Saturday | 115,000 to 125,000 | 119,828 |
| 1c | Lots fill | Most fine Saturdays, no weekdays | 64.3%, 0.0% |
| 2a | Food spend per head | $8.50 to $9.50 | $9.09 |
| 2b | Midway spend per head | $3.00 to $3.50 | $3.21 |
| 2c | Gate yield per head | $6.50 to $8.00 | $7.35 |
| 3a | Baseline net before loan | $0.30M to $0.60M | $0.53M |
| 3b | Losing seasons | 20% to 35% | 21.6% |
| 4a | Best five-season commission | 15% to 20% | 17.5% |
| 4b | 25% and up earns less than the peak | Lower | 25%: -$1.88M; 30%: -$10.15M |
| 4c | 10% earns less, lifts reputation | Against 15% | -$1.10M; +0.018 |
| 4d | Iconic left at 30%, two winters | At most 7 of 14 | 1.2 |
| 5a | No night officers, Saturday serious | At least 60% | 62.1% |
| 5b | No night officers, Tuesday serious | At most 20% | 18.5% |
| 5c | Sensible cover, Saturday serious | At most 8% | 0.0% |
| 5d | Same, share of expenses | 4% to 7% | 4.9% |
| 6 | One bus lot | Pays Friday to Sunday only | Yes; Saturday $16,865 |
| 7a | Mid act, Tuesday | Near even on tickets, positive overall | $1,431; $26,702 |
| 7b | Top act | Loses on tickets, needs a slow day | -$34,991; Tuesday $10,022; Saturday -$32,338 |
| 8a | Balanced pays off by year 5 | At least 70% | 75.9% |
| 8b | Baseline misses a payment | At least 40% | 58.8% |
| 8c | Greedy fired by year 4 | At least 60% | 100.0% |
| 8d | No security worse than balanced | Much lower payoff | 1.0% against 75.9% |
| 9a | Chaperone rule, fewer unsupervised teens | 55% to 65% | 59.5% |
| 9b | Same, evening crowd lost | 3% to 6% | 4.7% |
| 9c | Same, income and tension | Modest cost, clear drop | 1.3% of income; peak 95 to 45 |
| 10a | Hot day, drinks per head | Up 25% to 40% | 32.3% |
| 10b | Hot day, all food per head | -2% to 8% | 1.6% |
| 10c | Hot day, attendance | Down about 13% | -10.0% and -15.6% |
| 11 | Rain: outdoor, indoor, rides | Down 25% or more, up, sharply down | -35.1%, 40.5%, -56.8% |
| 12a | Meal windows, share of meals | At least 45% | Tuesday 56.2%, Saturday 52.3% |
| 12b | Meals lost to lines | 5% to 10% Saturday, near none weekday | 6.6%, 0.3% |
| 13 | Two cooling stations | Pay when hot, not when mild | $3,257 hot Saturday; -$5,000 mild |
| 14 | Too few hookups | Clearly fewer big vendors return | 40: 80.5%; 90: 96.5% |

**Targets 15 to 44:** 62 checks. A sample is below; the rest are in the file. 15, 25
and 34 confirm that nothing earlier moved.

| Id | Target | Goal | Measured |
|---|---|---|---|
| 16a, 16b | Run-down season one | 55% to 70% of today's crowd; net -$0.20M to $0.30M | 56.7%; $0.16M |
| 17a | Balanced at 90% of today by season 8 | At least 60% | 68.4% |
| 18a | Run-down: balanced pays off by season 6 | At least 65% | 85.0% |
| 33a, 33b | Show night, serious incident | At least 5 points worse with no officers; at most 8% with the weighted plan | 83.7% against 62.1%; 3.0% |
| 37a, 37b | Real 2026 calendar | Visitors up 2% to 6%; net within $200,000 | 2.5%; -$119,929 |
| 44 | Veterans and Military Day, no officers | Risk 10% to 25% lower | Sunday -22.3%, Saturday -15.3% |

**Targets 45 to 58:** 24 checks. A sample.

| Id | Target | Goal | Measured |
|---|---|---|---|
| 45 | Stepped against whole days | Every value equal | 0 differ over 3,600 days |
| 47b | Ride sales lost to lines | Fine Saturday 3% to 8%, Tuesday under 1% | 7.2%, 0.0% |
| 50 | Lowest mood band leaves more | At least 3 times the highest | 91.8% against 3.1% |
| 51a | 25% commission, warning by day 4 | At least 90% of runs | 93.7% |
| 57a | Balanced bill, five-season net | Beats all-local and star-heavy | $3.36M against $0.94M and $1.92M |
| 58 | Headliner with Grandstand Field | At least one profits on tickets | $176,856 |

**Targets 59 to 70:** 12 checks.

| Id | Target | Goal | Measured |
|---|---|---|---|
| 59 | Every Addendum 6 part off | All earlier targets pass | 120 of 120 pass |
| 60 | Every part on: stepped against whole days, and the books | Every field equal, money conserves | 0 differ over 1,800 days; 0 of 300 seasons out of balance |
| 61 | Restrooms in today, all open, no portable units | Tuesday no wait over 2 minutes; Saturday longest 5 to 15 in Food Row or Midway, lines cost 0.5 to 2.0 points | Tue 1.9 minutes, Sat 13.5 in Food Row, 1.88 points |
| 62 | Run-down restrooms, fine Saturday | Closed cost 3 points or more; portable units cut lines 80% and leave 0.5 points of condition; reopening removes 80% of both | Closed 3.29 points; portable units cut lines 91.0%, condition 0.97; reopening cuts lines 88.5%, condition 84.2% |
| 63 | Reopen in the first winter against renting every year | Higher five-season net | $1.83M against $1.57M |
| 64 | No restroom attendants, fine Saturday | At least 1.5 points worse than a full crew, half in between | None 4.33, half 3.83, full 1.87 points |
| 65 | Chairlift crews of 3 and 5 | Saturday 3 loses 15% or more and 5 nets more; Tuesday 3 loses under 2% and nets more | Sat 22.6% lost, $27,135 against $34,720; Tue 0.0%, $21,432 against $20,844 |
| 66 | Best one-way chairlift price, fine Saturday | $4 to $7 | $5 ($34,720) |
| 67 | A new butter theme | Attendance up 0.3% to 1.5%; every year beats every other year beats never | +0.7%; $2.90M, $2.75M, $2.41M |
| 68 | The dairy counter | Hot Saturday sells 1.5 times a mild one; positive net on all four days at market; at 40% nearby drink stands lose 2% or more | 1.60 times; $944, $3,493, $8,102, $1,190; -24.8%, -16.8%, -3.4%, -20.6% |
| 69 | Shade on a heat wave Saturday | Shade 5% to 20% fewer heat exits, stations more, both more than either and less than the sum; resting guests spend less | Shade 9.6%, stations 73.5%, both 74.0%; $2.32 an hour resting against $4.20 |
| 70 | Shade trees in Food Row against none | Behind through season three, ahead by season eight | Season 3 -$14,126; season 8 $22,569 |

### What the simulation does not cover

- **Lines' side effects.** People in line spend as before. A guest who gives up is
  a lost sale, even with a wristband already paid for.
- **Refunds for an early close** on a concert night, and any fee or delay for
  officers called in late.
- **Acts together with other new tools.** A headliner with park and ride or the
  weighted officer plan: not measured.
- **The newer systems tuned together.** The only combined runs are the managers with
  deal days, shows and cards.
- **The real layout.** It still uses six invented zones.
- **Senior Day's extras.** Ohio's health screenings and free tribute concert are left
  out.
- **Chairlift and carousel ticket income,** and a season-long lift from headliners.
- **Storm protection, the board's targets,** light-everything and call-deputies
  night responses, and booking rides one at a time.
- **Every paragraph marked Proposed,** unless it says otherwise.

### Tunables that matter most

All live in `sim/src/tunables.ts`. Every one is a design choice except overhead,
which is derived from Ohio's FY2024 agency payroll, and the $3 deal price, which is
Ohio's own.

| Setting | Value | Note |
|---|---|---|
| Base daily draw | 70,300 | Fitted to the season total |
| Gate price curve, linear and squared | 0.26, 0.46 | |
| On-site spaces, times used | 16,200, 1.9 | Real figure unknown |
| Reputation per satisfaction point | 0.014 | Sets how fast greed is punished |
| Satisfaction that holds reputation | 73.4 | Fitted to the default fair |
| Iconic vendor's needed take-home | 12.5% of normal sales | Sets where they walk |
| Fee change passed to menu prices | 0.55 | |
| Units lost per 1% menu price rise | 1.75% | |
| Teen tension rate | 111 | |
| Officers per 1,000 guests, full cover | 3.2 | |
| Reputation lost per fight, per panic | 0.015, 0.06 | |
| Starting cash | $600,000 | |
| Year-round overhead | $6,790,000 | Derived |
| Offseason rentals, net | $2,200,000 | |
| Lot repair: back, hall, prime | $4,000, $6,000, $8,000 | |
| Yearly chance to climb from grade 1, 2, 3 | 0.8, 0.85, 0.95 | After two good seasons |
| Crowd lost per unit below the reputation floor | 1.25 | The added stay-away rule |
| Saturation share, every hall category | 20% | One number for all |
| Default deal price | $3 | Ohio, 2026 |
| Extra chance to quit per deal day past two: grade 3, 4 | 1.2%, 2.2% | |
| Extra visits taken from other days | 30% | |
