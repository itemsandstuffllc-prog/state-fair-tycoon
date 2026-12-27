# State Fair Tycoon: Concept

A management game where you run a state fair: twelve days a summer, a winter
to plan the next one, and a board that wants to know how it went. You set the
gate price, sign the vendors, book the acts, staff the grounds and get
everyone home safely at night. Ohio is the first fair.

**State Fair Tycoon** is a working name. The game ships for desktop browsers
first. A desktop app follows only if a browser cannot carry the load, and
phones come later. The view is overhead 3D that turns in 90 degree steps, with
clean models, marquee signs with bulbs, awnings, soft light and plain
mannequin guests.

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
| Sim | From the balance simulation, 1,000 seeds, or 400 to 600 for some longer tests. The CSV is named above each table and sits in `state-fair-tycoon/sim/results/` with `REPORT.md` |
| Real, with a year | From `State Fair Tycoon design research.md`, `Top state fairs rides and vendors.md` or the research notes behind them |
| Design choice | A value we picked, listed in `sim/src/tunables.ts`. Change it freely |
| **Proposed** | Not decided by Alex yet |

"Net" is before the loan payment.
Multi-season price tables change one setting and hold it, with no loan.

---

## 1. The game

**The yearly loop**

| Phase | What happens |
|---|---|
| Winter | Vendors return, counter or leave. Plan the season, buy land, meet the board |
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
| Winter only | Commission, vendor list, RV hookups and fee, concerts, midway deal, parcels, night rules |
| Before opening | Gate and parking price, promotion days, staff levels, security plan, cooling stations |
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
  optional endless play. Reason: a fixed end gives savings a purpose. The
  simulation has only run to eight seasons, so ten needs its own test.
- **Proposed: the career ladder.** A good review leads to an offer from a
  bigger fair. Reason: it leads into the later fairs.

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

Comfort, lighting and officers are design choices from `tunables.ts`.

| Zone | Setting | Comfort capacity | Lighting (0 to 1) | Default night officers |
|---|---|---|---|---|
| Gate Plaza | Outdoor | 5,600 | 0.85 | 12 |
| Food Row | Outdoor | 8,600 | 0.75 | 15 |
| Midway | Outdoor | 8,800 | 0.70 | 26 |
| Kiddieland and Park | Outdoor | 6,800 | 0.55 | 8 |
| Barns and Exhibits | Indoor | 11,500 | 0.70 | 9 |
| Concert Hall | Indoor | 6,500 | 0.80 | 12 |

The real site is 360 acres. Building positions still need tracing from its map.

### Fixed landmarks

Players cannot move or sell these.

| Landmark | Real facts | Status |
|---|---|---|
| Butter cow, Dairy Building | Shown since 1903; more than 2,200 lb of butter; about 500,000 visitors a year | Confirmed |
| SkyGlider | Half-mile ride from 1969; $5 one way, $8 round trip (2026) | **A chairlift, not a gondola.** Owner needs checking |
| Smokey Bear, Natural Resources Park | At the fair since 1959; 14 feet tall; 8-acre park | Confirmed |
| Carousel, Town Square | New in 2026; 32 figures; $3; about 26,000 rides | Confirmed |
| Celeste Center | 10,200 seats, indoor | Confirmed |
| Giant Slide | Opened in 1969 | **Unconfirmed for 2026.** Missing from the ride page and map text. No source says it was removed |

In the sim, landmarks add a flat 7 satisfaction points. Chairlift and carousel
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

### Eight parcels

Land is sold in winter as whole named parcels. Names are placeholders. Prices
and effects are design choices, except the Armory Lot's 850 spaces, copied from
a real lot Ohio already opened in 2024.

Sim: `12_parcels.csv`, 600 seeds, five open seasons. Profit is after upkeep.

| Parcel | What it opens | Price | Upkeep | Build | Added profit a year | Payback |
|---|---|---|---|---|---|---|
| South Midway | More rides and room, busier nights | $1,600,000 | $90,000 | 1 yr | $524,984 | 4.0 yrs |
| Velma Food Frontage | 16 prime food lots | $900,000 | $40,000 | 1 yr | $273,662 | 4.3 yrs |
| Discovery Farm | Family draw, happier guests | $1,100,000 | $60,000 | 1 yr | $330,561 | 4.3 yrs |
| Korbel Campground | Camping income | $1,350,000 | $45,000 | 1 yr | $343,940 | 4.9 yrs |
| Grandstand Field | Bigger concert crowds | $2,400,000 | $120,000 | 1 yr | $486,214 | 5.9 yrs |
| North Shuttle Lot | Cheaper, larger park and ride | $260,000 | $12,000 | None | $29,116 | 8.9 yrs |
| Vendor Village | 40 more RV hookups, better applicants | $350,000 | $14,000 | None | $36,900 | 9.5 yrs |
| Armory Lot | More on-site parking | $180,000 | $6,000 | None | $9,038 | 19.9 yrs |

All eight cost $8.14 million by addition. A sensible scripted manager ends an
eight-season run with 2.6 parcels on average, so land stays a choice.

**Proposed: retune the Armory Lot and Vendor Village so every parcel pays back
in under ten years.** Reason: a parcel that cannot pay back within a run is a
trap. Vendor Village already passes at 9.5 years, but only just.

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

### 3.2 Gate price and promotions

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

**Promotions**, normal-weather Tuesday, sim: `08_promotions.csv`.

| Day | Visitors | Food and rides per head | Satisfaction | Change in day profit |
|---|---|---|---|---|
| Normal | 76,595 | $13.09 | 76.5 | $0 |
| Senior day, seniors free | 83,850 | $12.52 | 77.9 | -$33,995 |
| Free morning, 9:00 to 12:00 | 83,021 | $13.28 | 77.7 | -$10,054 |
| Both | 91,010 | $12.69 | 76.9 | -$59,777 |

Promotions buy goodwill and attendance, not profit. The free morning covers
eligible groups only, 35% of morning visitors. Letting everyone in free lost
about $145,000 in one day in an early test.

**Player decides:** gate price, promotion type and day.

**Real anchors, 2026.** $13 adult, $10 youth and senior, $9 advance, and a free
Senior Day for guests 60 and over. No morning-only free entry turned up at any
fair.

### 3.3 Vendors and commission

**Rule (the core system).** Food vendors pay a share of sales. Merchandise pays flat rent. Each
winter a vendor compares last season's take-home with what it needs, then
returns, asks for better terms or leaves. A higher rate also pushes up menu
prices, which cuts sales and mood.

| Tier | Opening count | Character |
|---|---|---|
| Local | 50 | Low volume, new foods |
| Established | 70 | High volume, reliable, needs an RV hookup |
| Iconic | 14 | Draws guests by itself, picky about terms, needs a hookup |

Tier counts are design choices. Sim: `03_commission.csv`, each rate held for
five seasons.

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
  Over ten seasons the best rate may be lower. Not tested.
- **It is partly built in.** New iconic stands ignore any fair above 17.5%,
  which is a design choice.

**Player decides:** the rate, any premium for prime lots, which counter-offers
to accept, and whom to sign from the applicant list. The slider runs from 10%
to 30%.

- **Proposed: tolerance scales with a stand's sales**, so a bigger fair can
  charge more. Reason: 25% ruins the Ohio model, yet Texas charges at least
  that. In 2025 Texas grossed $48.5 million across 251 food and drink
  locations, about $193,000 each by division. Ohio's 134 took about $63,000
  each.
- **Proposed: keep the delay, but show it coming.** Vendor mood is visible all
  season, and the applicant list shrinks on screen as you move the slider.
  Reason: the trap should be a choice, not a surprise.
- **Proposed: greed stays harsh but is warned.** The order is vendor mood, then
  board letters, then falling reputation. Reason: the greedy manager is fired by
  year four in every run, and players need to see why.

**Real anchors.** In 2026 Ohio took 15% outdoors and 12.5% to 22% in its food
halls. North Carolina moved from footage rent to 15% in 2026, and a vendor of
nearly 70 years left. Minnesota operators described keeping about 20% at a 15%
fee (about 2018). Over 95% of Indiana's vendors return each year.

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

### 3.8 Rides and the midway contract

**Rule.** The fair does not own most rides. A carnival brings them and pays a
share. Rides wear, inspections restore them, a breakdown costs sales, and a
serious accident is rare but costs reputation. Age, wear and duplicates should
all lower a ride's draw.

| Sim result, default season | Value |
|---|---|
| Guest ride spending | $3,300,564, or $3.21 a head |
| Fair's 35% share | $1,155,197 |
| Share, bad season to good (P10 to P90) | $916,336 to $1,353,254 |

**Proposed: the midway is one winter choice.** Reason: it is a clear decision
with two different kinds of work. Ohio starts with one carnival, as in real
life.

| | One carnival under contract | Rides booked one at a time |
|---|---|---|
| Income | A share of ride sales, possibly a guarantee | A share from each owner, more upside |
| Work | Adjust the lineup | Choose, place and renew every ride |
| Risk | One partner to lose | Gaps in the lineup |
| Simulated? | Yes | **No. Needs a model and a test** |

**Player decides:** the deal, wristband price, maintenance level and, later, a
touring headliner ride.

**Real anchors.** Talley Amusements runs Ohio's midway: more than 60 rides by
the fair's count, 55 named on Talley's 2026 list, and a $38 wristband. Ohio's
share is unpublished, so 35% is borrowed from a contract in Orange County,
California. Texas, Minnesota, Iowa and Wisconsin run independent midways.

### 3.9 Concerts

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

A mid act beats a top act every day tested. A star on a packed Saturday pushes
out paying guests who cannot park. Past ten ticketed nights, shows split the same audience.

**Proposed: give headliners a purpose.** A top act should lift reputation and
press for the season, and sell more seats once Grandstand Field is built.
Reason: as modeled, the top tier never beats a mid act, so booking a star is
always a mistake. Not simulated yet (question 15).

**Player decides:** act tier for each night and which nights stay dark.

**Real anchors.** Ohio's advance concert tickets include admission. In 2022 it
had nearly 54,000 ticket buyers over ten concerts. Iowa's grandstand earned $8.33
million against $7.97 million in costs (FY2025). What Ohio pays its acts was not
found, so the act costs are design choices.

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
close early. The live responses are proposed and not in the sim.

**Real anchors.** Ohio already screens every guest and, since 2024, requires
under-18s to have a chaperone of 21 or older after 6 p.m. No reported teen-driven
closure turned up at the State Fair itself. Both rules start switched off so the
player can choose them. After a rough final night in 2026, Wisconsin announced a
chaperone age of 25 after 5 p.m. The odds above are tuned to our targets, not to
any incident record.

### 3.12 The loan, the board and land

**Rule.** The run opens with a $2.0 million loan at 8%, already spent on
start-up costs, and $600,000 in cash. All are design choices.

- **Payment:** five equal yearly payments of about $501,000, calculated from
  those terms. An average default season nets $528,227, so it barely covers one.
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

**Proposed: start with five invented cards** from the research idea bank. None
is a claim about a real fair. Reason: each year gets its own story.

- **Butter sculptor's choice.** Pick the theme beside the cow. A good pick lifts
  the Dairy Building.
- **One more hour.** Keep the midway open for extra sales while tension climbs.
- **Rumor meter.** A false scare spreads until you make a clear announcement.
- **Closing-night table.** Hand out rebates, bonuses and invitations to return.
- **Food of the year.** Feature one wild new item as a deal and a risk.

---

## 4. A season in numbers

### The default season

Every setting left alone. Sim: `01_baseline_pnl.csv`.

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

### Five managers

Scripted players ran the fair for up to eight seasons. Sim: `11a_loans.csv` and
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
no file access, no runtime dependencies. It has 43 passing tests, 9 of the core
and 34 balance targets. The same seed and choices always give the same fair. It
becomes the game core.

| Layer | Choice | Notes |
|---|---|---|
| Core | TypeScript, already built | No knowledge of graphics |
| Renderer | three.js | Reads results and draws them. Decides nothing |
| Interface | **Proposed:** HTML panels over the 3D view | Sharp text, easier to reuse on phones |
| Hosting | Static site on Cloudflare Pages | No game server |
| Phones | **Proposed:** Capacitor wrapper | Same bundle, all files inside the app |

**One change the core needs.** `simulateDay` runs all 14 hours in one call. That
is fine for daily play and replays. Live responses at night need the day split
into hourly steps the interface can pause between. Do this early, with a test
that stepped and whole days match.

**The camera**

- Overhead 3D with four headings, 90 degrees apart. No free 360.
- Buildings need four finished sides, but never a view from ground level.
- **Proposed:** marquee signs stay readable from all four headings, by facing
  the camera or repeating on each side. Settle this in the style test.

**Performance is unknown.** A 3D test scene with a built-in frame rate benchmark
is being made. Its results are pending. They decide the visible guest count and
whether a desktop app is needed.

**Saving.** A save holds the seed, the player's choices and the fair's state,
written at the end of each day. Safari can erase a site's saved data after seven
days of browser use without a visit, so export and import of a save file belong
in the first playable build.

**Repository.** `itemsandstuffllc-prog/state-fair-tycoon`, created from the
Claude Code Game Studios template. Its hooks stay off until these changes from
`Game Studios template review.md` are made:

1. Turn off the update check, the one hook that uses the network.
2. Remove the Notification hook.
3. Make hooks prefer the project folder over the current folder.
4. Remove the grants in three skills that let any shell command run unprompted.
5. Remove the pytest and `get_yaml_key` rules.
6. Remove `validate-write.sh`, or accept its warnings.
7. Delete `CODEOWNERS` and `FUNDING.yml`.

Keep game data in `assets/data/`, because the template's commit check only reads
JSON there. Compare the GitHub copy with the reviewed one first; the review could
not confirm they match.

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
| Food stands and booths | One stand kit: a few bodies, awnings, counters and roof signs. Color, sign text and a food prop make each vendor different, and a rename needs no new model |
| Rides | Built from shared simple parts: towers, arms, wheels, cars, bulbs. Motion does most of the work |
| Guests | One plain mannequin body in a few sizes and flat colors |
| Landmarks | Custom models, one at a time. This is where the art hours go |
| Night | The same models with lit bulbs and signs, not a second set |

---

## 7. Build phases

No calendar dates until phase 1 gives a basis for them.

| Phase | What gets built | Exit test |
|---|---|---|
| **0. Research and simulation** (done) | Reports, rosters, balance model | 34 of 34 balance targets hit; 43 tests pass |
| **1. 3D style test and art rules** | Test scene, stand kit, one ride, one landmark, day and night, four headings | Benchmark results recorded on Alex's desktop. Browser or desktop app decided. Alex approves the look. Art rules on one page |
| **2. A playable Ohio season** | Twelve days on the real map, prices, vendors, staff, security, daily report, save export | A default season in the game matches the headless core exactly for the same seed. A new player can say why attendance moved, from the report alone |
| **3. The multi-year loop** | Winter, contracts, loan, board, parcels, storm protection, warnings | A ten-season run finishes. All 34 targets are rerun and any change is explained. No tester is fired without having seen a warning |
| **4. Content and polish** | Event deck, sound, full rosters, relaxed setting, endless play | Strangers finish year one without help. The legal read is done and every name is cleared or swapped |
| **5. Phones** | Portrait layout, touch, store builds | Saves survive a restart and an app update. Google's 12-tester run is complete |

**Order inside phase 3.** Add storm protection and sales-based tolerance to the
simulation first, rerun the tables, then build the screens. Expect the loan
results in section 4 to move.

Other fairs come after phase 4. **Proposed:** make Texas the second. Its coupons,
many ride owners and 24-day run would test the data format hardest.

---

## 8. Open questions for Alex

One line each. The default applies if you skip it.

1. **Giant Slide:** include it, leave it out, or ask the fair? Default: leave it
   out until confirmed.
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
7. **Run length:** ten seasons, or eight, which is already tested? Default: ten.
8. **Being fired:** any second miss, as simulated, or only two misses in a row?
   Default: any second miss.
9. **Midway:** one carnival to start, with ride-by-ride booking later? Default:
   yes.
10. **Game price:** pay once with paid fair packs? Default: yes.
11. **Park and ride, detectors and chaperone rule:** Ohio already has all three.
    Start them off so the player chooses? Default: off.
12. **Armory Lot:** cheaper, bigger, or replaced? Ohio already opened the real
    one. Default: replaced.
13. **Performance target:** which computer and what frame rate count as a pass?
    No default. Needed for phase 1.
14. **Board areas:** four, or add agriculture and neighbors? Default: four.
15. **Headliners:** should a top act earn a reputation bump so it is worth
    booking? As modeled a mid act always does better. Default: yes.

**Guessed numbers that need real figures.** Any of these, from the fair
or a public records request, improves the model right away.

| Number | Current guess | Why it matters |
|---|---|---|
| On-site parking | 16,200 spaces, used 1.9 times a day | Caps every good Saturday |
| Officer cost | $66 an hour, all in | Sets the price of a safe night |
| Bus cost | $20,500 per lot per day | Decides whether park and ride pays |
| Ohio's midway share | 35% of ride sales | $1,155,197 a season |
| Teen share of the crowd | 14%, with 55% unsupervised after 18:00 | The main driver of night tension |

---

## 9. Appendix

### Balance targets

34 of 34 hit. Sim: `targets.csv`.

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

### Tunables that matter most

All live in `sim/src/tunables.ts`. Every one is a design choice except overhead,
which is derived from Ohio's FY2024 agency payroll.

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
