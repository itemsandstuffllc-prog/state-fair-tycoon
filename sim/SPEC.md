# State Fair Tycoon balance simulation v0: Ohio

Owner of this spec: the project lead (design). Builder: implement it as written, calibrate it, and report honestly where a target cannot be met.

## Purpose

A headless, deterministic simulation of one state fair's economy, used to (1) produce the balance tables for the concept doc and (2) become the simulation core of the game later. No graphics. The game it serves: fixed map with lots, day by day with a night phase, crowd math by hour and guest type, a startup loan, buyable land parcels, and a player who controls parking, pricing, vendor commission, staff, vendor and ride mix, and security.

## Hard rules

- TypeScript, Node 22. Pure functions over plain data. Seeded RNG (no Math.random). No runtime dependencies. Dev dependencies (typescript, tsx or similar) are fine.
- Keep the simulation core free of any I/O so it can run in a browser later. Runners and report scripts live apart from the core.
- Every constant lives in `src/tunables.ts` with a comment that says either the real-world anchor (with the source name) or "design choice".
- Write everything from scratch. Do not copy code or number tables from OpenRCT2 (GPL v3). Borrowing the shape of a mechanic is fine.
- Money must conserve: guest spend at vendors = vendor take + fair commission. Add an invariant test.
- Plain writing in README and REPORT, no em dashes.

## Read first

- `docs/research/State Fair Tycoon design research.md` (design recommendations and numbers table)
- `docs/concept/Design decisions.md` (what is decided vs proposed)
- `docs/research/notes/design/ohio_state_fair_fact_file.md`
- `docs/research/notes/design/state_fair_business_and_operations.md`
- Skim only: `openrct2_systems.md` in the same folder, for mechanic shapes.
- Optional flavor: `docs/research/rosters/ohio_rides.csv` and `ohio_food_vendors.csv`.

## Time and space

- A season is 12 days, Wednesday to the second Sunday. A run is up to 8 seasons with an offseason step between them.
- A day is 14 hourly steps, 9:00 to 23:00. Day phase is 9:00 to 18:00. Night phase is 18:00 to 23:00.
- Six zones: Gate Plaza, Food Row, Midway, Kiddieland and Park, Barns and Exhibits, Concert Hall. Each has a comfort capacity, a lighting level, a cleanliness level, and security hours assigned per phase.
- Guest segments: families, adults, seniors, teens. Each has a share of the crowd, an arrival curve by hour, a stay length, spend per head on food and rides, a price sensitivity and satisfaction weights. Teens have an "unsupervised in the evening" share. Segment numbers are design choices; make the evening mix shift toward teens and adults.

## Demand

Daily demand = base draw x day-of-week x weather x reputation x price factor x promotion factor x novelty x construction penalty, plus concert ticket holders, capped by access capacity.

- Day of week (start values): Mon to Thu 1.00, Fri 1.25, Sat 1.55, Sun 1.35, opening day x1.10. Anchor: Minnesota's 2026 dailies (Saturday about 1.8x midweek) softened toward Ohio's record day being about 1.4x its average day.
- Weather, drawn per day: hot (90F or more) cuts attendance about 13% and raises drink sales (anchor: Minnesota 1994 to 2024); light rain cuts about 5% (anchor: Ohio 2022); a storm removes hours or most of a day (anchors: Indiana 2026, Wisconsin 2025); a fine day adds a little. Probabilities are a design choice for central Ohio in late July and early August.
- Reputation is 0.8 to 1.2, carried between seasons, moved by last season's satisfaction and by incidents.
- Price factor: gate price is judged against the fair's value (attractions, food variety, shows). Tune so a 25% gate increase costs roughly 8% to 10% of attendance. Anchor: Texas fell 15% in 2025 with pricing among the causes.
- Access capacity: a share of guests arrive by car at about 2.8 per car. On-site spaces times turnover cap drivers. Each park-and-ride lot adds capacity for a daily bus cost and takes a small satisfaction toll for the ride. Parking price nudges demand and earns revenue. On-site capacity is unknown in the research, so it is a design choice; pick it so the cap binds on good Saturdays and not on weekdays.
- Calibration target: with default settings the season mean is 1.00M to 1.05M visitors (anchor: 1,025,190 in 2026) and a fine Saturday reaches 115k to 125k (anchor: record 119,660).

## Money

Revenue lines: gate, parking, food commission, flat booth rent from merchandise vendors, midway share, concert tickets, sponsorship, offseason rentals, camping (parcel).

Cost lines: seasonal wages, security, sanitation, entertainment (free stages and booked acts), park-and-ride buses, utilities and maintenance (fixed plus per visitor), marketing, insurance, year-round overhead, agriculture premiums, incident repairs and refunds, parcel upkeep, loan payment.

Anchors for defaults:

- Gate $13 adult, $10 youth and senior, $9 advance, free under 5, parking $10, ride wristband $38 (Ohio 2026). Effective gate yield should land near $6.50 to $8 per head after discounts and free entries (Iowa's audit shows about $10 a head on a $16 gate).
- Food spend about $9 per head and midway spend about $3.20 per head (Ohio 2026: $9.2M concessions, $3.3M midway).
- Food commission 15% outdoors, with 12.5% to 22% in indoor halls (Ohio 2026 vendor manual). Merchandise pays flat rent ($130 per front foot outdoors, $900 to $1,500 per indoor booth).
- Midway under one carnival contract: fair keeps 35% of ride gross (anchor: Orange County Fair contract; Ohio's own share is unpublished, so this is a stand-in).
- Seasonal wage $11.30 an hour, about 800 seasonal staff (Ohio 2026). Public safety about 5% to 6% of expenses (Iowa FY2025: $2.6M).
- Concert hall seats 10,200. A concert ticket includes fair admission. Concerts roughly break even on their own (Iowa grandstand: $8.33M in, $7.97M out).
- The real fair is near break-even: about $10.5M to $11.6M of receipts in FY2024 and a small loss. Parking was free that year.

Calibration target: the do-nothing default manager nets about +$0.3M to +$0.6M a season before loan service, with a losing season in roughly 20% to 35% of runs, driven by weather.

## Vendors (the core system)

- Food lots are fixed in number at the start and grow with parcels. A vendor pool has three tiers: small local stands (low throughput, high novelty), established operators (high throughput), and iconic stands (draw guests on their own, picky about terms).
- Vendor economics: before commission, a typical food vendor keeps about 35% of gross after food cost, labor and other costs, so at a 15% commission its margin is about 20% (anchor: Minnesota vendor interviews, about 2018).
- When commission rises, vendors pass part of it into menu prices, which cuts units sold and guest satisfaction.
- Each winter every vendor compares last season's take-home with its own reservation level and decides to return, counter-offer, or leave. Return rates are very high when terms are unchanged (anchor: Indiana, over 95%). Applicant count and quality depend on reputation and on the commission rate (anchor: North Carolina's 2026 move to 15% of sales lost a 70-year vendor).
- Commission can differ by lot quality (prime frontage versus back row), following Ohio's real spread.

## Satisfaction

A 0 to 100 score built as a starting value minus capped penalties and plus capped bonuses, with every line item reported: crowding, gate and food queues, litter, heat without relief, prices against value, incidents seen; landmarks, shows, new foods, cleanliness. Staff levels (gate, sanitation, maintenance) feed the penalties. Ride reliability falls with wear and is restored by inspections; a breakdown costs sales, a ride accident is rare and costs reputation.

## Night tension

Each zone has a tension value from 0 to 100, updated hourly from 18:00.

- Up: share of unsupervised teens times crowd density, litter, poor lighting, long lines, heat carried from the day, late beer sales, low satisfaction.
- Down: security hours in the zone, lighting, cameras, a late supervised activity for teens, an early close.
- Thresholds: 40 amber, 70 red. Warnings come in order. A red zone without coverage rolls for an incident: vandalism (repair cost), a brawl (zone or midway closes early, refunds, reputation loss), or a rare panic (large reputation loss).
- Policy ladder set in the offseason: bag checks and metal detectors (cost, slower entry), a chaperone rule after 18:00 (cuts unsupervised teens sharply, trims evening attendance a few percent, causes complaints), an earlier close.

## Loan, years and land

- Start: a loan of about $2.0M at about 8%, repaid in five yearly payments collected after closing day, and a small cash balance. A first missed payment forces a restructure at a penalty (or the sale of a parcel). A second miss ends the run.
- Offseason: vendors decide, reputation updates, parcels can be bought, capital projects complete. Construction lowers next season's attendance slightly and pays back after (anchor: Ohio dipped about 2% in each rebuild year, then rose 5.8%).
- Eight named parcels, each with a price, yearly upkeep and one clear effect (more parking, a campground with its own income, a second midway, a grandstand, more food frontage, a shuttle lot, and so on). Prices and effects are design choices.

## Manager bots

Scripted players used to test the loop: `baseline` (never changes defaults), `cautious`, `balanced` (sensible adjustments, pays for security on busy nights, reinvests), `greedy` (commission 30%, gate up 30%, no security), `no_security` (balanced but with zero security).

## Experiments to run and tabulate

Use at least 1,000 seeds where a distribution is reported.

1. Baseline season profit and loss, mean and P10 to P90, every revenue and cost line, per-visitor figures beside the real anchors.
2. Attendance by day for a typical season and the spread by weather.
3. Commission curve at 10, 12.5, 15, 17.5, 20, 22.5, 25 and 30%: commission income, vendors kept, vendor quality, food spend per head, satisfaction, and the fair's five-season total.
4. Gate price curve and parking price curve.
5. Park and ride: value of 0, 1 and 2 lots by day of week.
6. Security: chance of each incident type per night by officers per zone, for a quiet Tuesday and a packed Saturday; expected incident cost against security spend.
7. Policy ladder: effect of each policy on tension, evening attendance, revenue and complaints.
8. Promotions: a senior day and a free weekday morning.
9. Concert tiers: ticket profit alone versus total effect on the day.
10. Weather sensitivity: season outcome distribution and chance of a losing year.
11. Loan runs: for each bot, chance of payoff by year, chance of a missed payment, chance of being fired, cash by year.
12. Parcel table: cost, upkeep, added yearly profit, payback years.

## Targets the tuned model should hit

1. Attendance and peak day as stated under Demand.
2. Food spend $8.50 to $9.50 per head, midway $3.00 to $3.50, effective gate yield $6.50 to $8.
3. Baseline net and loss-year rate as stated under Money.
4. Commission: the fair's five-season total peaks somewhere from 15% to 20%. At 25% and above it is lower than at the peak because vendors leave and guests spend less. At 10% the fair leaves money on the table but reputation improves. At 30%, at least half of the iconic vendors are gone within two winters.
5. Night: with no security a packed Saturday has at least a 60% chance of a serious incident and a quiet Tuesday at most 20%. With sensible coverage a Saturday is at most 8%. Sensible coverage costs about 4% to 7% of season expenses.
6. Park and ride: one lot pays on Friday to Sunday and loses money Monday to Thursday at default prices.
7. Concerts: a mid-tier act is near break-even on tickets and positive once in-fair spending is counted. A top act loses on tickets and is only worth it on a day with spare capacity.
8. Loan: `balanced` pays off by year 5 in at least 70% of runs. `baseline` misses at least one payment in at least 40% of runs. `greedy` is fired by year 4 in at least 60% of runs. `no_security` does clearly worse than `balanced`.
9. Chaperone rule: cuts unsupervised teens in the evening by about 60%, total evening attendance by 3% to 6%, with a modest net cost in revenue and a clear drop in tension.

If two targets fight each other, do not force it. Say which one gave way and why.

## Deliverables

All under `sim/`:

- `src/` with the core, `src/tunables.ts`, the bots and the experiment runners; a `package.json` with `npm test` and `npm run experiments`.
- `results/` with one CSV per experiment.
- `results/REPORT.md`: each experiment as a short table, the final tunables that matter, a targets table (hit, missed, by how much), what felt wrong or arbitrary, and the three changes you would make next.
- `README.md`: how to run it and how the core is organized.
- Tests: same seed gives the same result; money conserves; no negative crowds or cash-flow sign errors; each target check is a test that reports rather than hides a miss.

## Addendum 1: designer additions (December 27)

Four additions from the designer. Fold them into the model above. All numbers here are design choices unless a research file gives an anchor.

### A1. Weather changes what sells and where people go

- Give food vendors a category: drinks and frozen, meals, snacks and sweets. Give every food lot and every zone an indoor or outdoor flag (Barns and Exhibits and the Concert Hall are indoor; an indoor food hall exists inside Barns and Exhibits).
- Hot day: drink and frozen sales per head rise, heavy meals dip a little, guests drift toward shade, indoor zones and the evening, and stays get shorter unless there is relief (see A3).
- Rain: a share of each outdoor zone's crowd moves into indoor zones. Indoor vendors and exhibits gain, outdoor stands lose, and rides lose most. Storms close rides. Rain gear sells.
- Shape only, as a precedent: RollerCoaster Tycoon values items differently when hot or cold and sells umbrellas at any price in rain.

### A2. Lunch and dinner rushes

- Meal demand follows an hourly curve with a lunch peak around 11:30 to 13:30 and a dinner peak around 17:30 to 19:30. Snacks and drinks are flatter.
- Each stand has an hourly throughput. Demand above throughput becomes queue time, then lost sales and a satisfaction penalty. This makes stand count, stand mix and vendor tier matter at the peaks.

### A3. Cooling stations

- A placeable facility (misting tent, water refill, or opening an air-conditioned building as a cool room) with a setup cost and a daily running cost, assigned to a zone.
- Effect: reduces the heat penalty on satisfaction and the heat-driven early exits, so guests stay and spend longer on hot days. Also lowers the chance of a heat illness event.
- Trade-off: free water trims bottled drink sales a little in that zone, which nearby drink vendors notice.

### A4. Vendor RV parking

- Traveling vendors live on site in RVs during the fair. The fair has a vendor lot with a set number of RV hookups. The designer notes the real Ohio fair has vendor RV parking.
- Established and iconic vendors need a hookup to accept a spot. Too few hookups lowers their return rate and the quality of applicants. The fair may charge a hookup fee.
- The vendor lot uses land that could be guest parking, so its size is a trade-off. An expanded "vendor village" can be one of the eight parcels.

### Extra experiments

13. Sales mix by weather: fine, hot, rain and storm days, split by category and by indoor versus outdoor, plus ride sales.
14. Meal rushes: the hourly sales curve, and sales lost to queues by stand count on a weekday and on a Saturday.
15. Cooling stations: 0, 2 and 4 stations on hot days and mild days: stay length, spend per head, satisfaction, heat events, and net result after running cost and lost drink sales.
16. RV hookups: vendor return rate and applicant quality by number of hookups, and the effect of a hookup fee.

### Extra targets

10. Hot day: drink and frozen sales per head up 25% to 40% against a fine day, total food spend per head about flat to slightly up, attendance down about 13%.
11. Rain day: outdoor stand sales down at least 25%, indoor sales per stand up, rides down sharply.
12. Rushes: the lunch and dinner windows together carry at least 45% of meal sales. With the default stand count, 5% to 10% of meal sales are lost to queues on a Saturday and almost none on a weekday.
13. Cooling stations pay for themselves on hot, busy days and do not on mild days.
14. With too few hookups, the return rate of established and iconic vendors falls by a clearly visible margin.
