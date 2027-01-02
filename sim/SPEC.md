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

## Addendum 2: run-down start, vendor grades, variety, exhibit halls, state-run stands (December 27)

Approved by the designer. Everything already built stays. All numbers here are design choices unless a research file gives an anchor. Real anchors for this addendum are in `docs/research/Top state fairs rides and vendors.md` and `docs/research/notes/fairs/ohio_north_carolina.md`.

### B1. Two starting states

- Add a start setting with two values. `today` is the fair as now modeled and stays the calibration reference: every existing target must still pass in it, with the new systems at neutral defaults. `rundown` becomes the game's default start.
- `rundown`: the fair has been neglected. Reputation starts at its floor. Only about half the food lots are usable; the rest are closed until repaired, each for a repair cost. Food vendors are mostly grade 1 and 2 (see B2), with no signature stands. The carnival is a budget outfit with fewer, older rides. One exhibit hall is open at half its booths. Landmarks are present but tired and give a smaller bonus until restored. Crowds, revenue and running costs are all smaller, and costs grow as buildings and lots reopen.
- The loan story is unchanged: about $2.0M already spent on basic repairs, five yearly payments.
- Growth comes from reputation, reopening lots and buildings (capital projects cheaper than parcels), better vendors arriving and existing ones upgrading, a better carnival contract as attendance grows, and landmark restoration.
- The real 2026 fair is the goal state. A sensible manager should reach it in roughly eight to ten seasons, not sooner.

### B2. Vendor grades

- Every food vendor has a visible grade from 1 to 4: 1 pop-up (tent, hand-painted sign), 2 plain trailer, 3 polished trailer, 4 signature stand. Map the existing tiers onto it: local is grade 2, established is grade 3, iconic is grade 4. Grade 1 is new.
- Grade 1: lowest throughput and price power, adds little to the food offer, accepts almost any terms, needs no hookup. Too many of them cap the food bonus and add a small "looks shabby" penalty.
- A vendor that earns well for two seasons running moves up one grade. Applicant grades depend on reputation, the sales a stand can expect, commission and hookups. High commission slows the climb.

### B3. Food and ride variety

- Each food vendor sells one item type from a list of about twenty, each mapped to the existing three categories. Vendors of the same item share that item's demand with a falling return for each duplicate. The number of distinct items raises the food offer bonus. An item new this year gets a bump that fades.
- Rides have a class (thrill, family, kiddie), a model and an age. Guest types prefer different classes. A second copy of a model draws less, age lowers draw, a new ride gets a fading bump. The player shapes the lineup's mix within the carnival contract.
- Real anchor: Ohio's 2026 midway list names 55 rides, tagged 22 thrill, 12 family, 14 kiddie and 7 untagged.

### B4. Exhibit halls

- Indoor merchandise booths get a category from about ten: home improvement, insurance and financial, outreach (churches, causes, political parties), cookware demos, cleaning products, as-seen-on-TV gadgets, bulk candy, crafts and local makers, health and massage, public agencies and schools.
- Each category has: the rent it will pay, guest appeal, how pushy it is, how long it holds people indoors, and a saturation share. Past that share of a hall, each extra booth of the category adds annoyance. The rule is the same for every category.
- Add an exhibit hall line to satisfaction, weighted by how much of the crowd is indoors, so it matters most in rain.
- The player chooses the mix from applicants and sets rent. Hard-sell categories pay the most and please guests the least.
- Real anchor: about 300 exhibitors in Ohio's marketplace building, indoor booths $900 to $1,500 (2026).

### B5. State-run stands

- The fair can run a few food stands itself, featuring local products. It takes all the sales and pays stock, labor and setup. The player sets the price level.
- Effects: a satisfaction bonus for local products, no churn, and real downside risk on slow days. Priced well under the market, they take sales and mood from nearby private vendors selling the same category.
- Real anchors: Ohio's Agriculture Center opened in 2026 with a Taste of Ohio Cafe and a 12.5% rate for its vendors. New York's 25 cent milk bar poured nearly 300,000 cups and its $1 potato booth sold 50,711 in 2026.

### B6. Sponsorships

- Replace the flat sponsorship line with deals signed in winter for one to three years. Sponsorable assets: naming rights for the midway, the chairlift, the concert hall, stages, gates and the kids' area; a sponsor for each day; category exclusives such as an official soft drink; and booth-plus-banner packages.
- An asset's value scales with the crowd that passes it and with reputation. Sponsors watch attendance, satisfaction and bad press. A serious incident at or near a sponsored asset, or a fall in reputation, lowers renewal odds and the next offer. Longer deals pay less per year but hold through a bad season.
- Trade-offs: an exclusive drink deal pays well but limits what drink vendors may sell, which lowers their mood and drink variety. Selling too large a share of the assets trims the landmark bonus slightly.
- In `rundown` few sponsors are interested and offers are small. They grow with attendance and reputation.
- Keep the `today` total at about the current $500,000 with default deals, so earlier targets are unaffected. Ohio's own sponsorship income is unpublished.
- Real anchors: Iowa reported $1.8M of sponsorship in FY2025. Ohio's named assets in 2026 include a lottery-sponsored chairlift and a soft-drink-sponsored midway.

### Extra experiments

17. `rundown` start: season one profit and loss, and attendance, vendor grades, open lots and cash by year for each manager bot over ten seasons.
18. Loan outcomes by bot in `rundown`.
19. Grade climb: share of stands at each grade by year, at 12.5%, 15%, 17.5%, 20% and 25% commission.
20. Variety: the same stand count with a varied list against a duplicated list.
21. Ride lineup: mix matched to the crowd against a mismatched mix, and duplicates against distinct rides.
22. Exhibit halls: highest-rent mix, guest-pleasing mix and a balanced mix, on fine and rain days and over five seasons. Also one category pushed past its saturation share.
23. State-run stands: 0, 2 and 4 stands at market price and at a low price, on a slow day and a busy day, with the effect on private vendors.
24. Sponsorships: income by attendance and reputation, the effect of a serious incident on next year's deals, one-year against three-year deals across a bad season, and an exclusive drink deal with its effect on drink vendors.

### Extra targets

15. Regression: all earlier targets still pass in `today`.
16. `rundown` season one for the do-nothing manager: attendance 55% to 70% of today's, net before the loan between -$0.2M and +$0.3M.
17. Arc: `balanced` reaches at least 90% of today's attendance by season eight in at least 60% of runs. `baseline` stays under 80% in at least 80% of runs.
18. Loan in `rundown`: `balanced` pays off by season six in at least 65% of runs. `baseline` misses a payment in at least 60%. `greedy` is fired by season four in at least 60%.
19. Grades: in season one at least 60% of stands are grade 1. Under `balanced`, by season six at most 20% are grade 1 and at least eight stands are grade 4. At 25% commission the climb is clearly slower.
20. Variety: the varied list beats the duplicated one by 5% to 15% in food spend per head, and in satisfaction.
21. Rides: the matched lineup beats the mismatched one by 10% to 25% in ride spend per head. Duplicates earn clearly less than distinct rides.
22. Halls: the highest-rent mix earns the most rent in season one and less five-season net than the balanced mix. A category past its saturation share costs at least 3 satisfaction points on a rain day.
23. State-run: at market price a stand beats the commission from a private stand in the same lot on a busy day and falls short on a slow day. At a low price it loses money directly and lifts satisfaction. Four low-priced stands lower the private vendor return rate.
24. Sponsorships: in `today` with default deals the total is $0.45M to $0.55M. In `rundown` season one it is under 35% of that. A season with a serious incident lowers the next year's sponsorship by 10% to 30%. An exclusive drink deal raises sponsorship income and lowers the drink vendor return rate by a visible margin.

Extend the manager bots so each has a sensible policy for the new choices. As before, if two targets fight, say which gave way and why.

## Addendum 3: food deal day and closing show (December 27)

Approved by the designer. Build this after Addendum 2 is complete and its tests pass. Everything already built stays. Both systems are off by default (no deal days, no show), so every earlier result is unchanged. All numbers here are design choices unless an anchor is given.

### C1. Food deal day

- A third promotion beside the senior day and the free morning. Before the season the player picks which days are deal days and one deal price from $2 to $5 (default $3). On a deal day every food vendor must sell a smaller portion of one of its items at that price.
- Guests: attendance rises on the day, most for the price-sensitive groups. Guests buy more food items but smaller ones, so purchases per head rise and the average sale falls. Trying more stands raises the food offer bonus, scaled by the number of distinct item types on the grounds (B3), so a varied fair gains more from a deal day than a duplicated one.
- Stands: more purchases load every stand at the rushes (A2). A fair short on stands loses part of the gain to queues.
- Full days: when parking or the grounds are already at their cap, the deal mostly replaces full-price sales.
- Vendors carry the cost. Deal portions have a thinner margin, so a vendor's take-home on a deal day is lower per dollar sold. The number of deal days and how low the price is feed the winter decision. Grade 1 and 2 stands get the most from the extra passing trade, grade 4 stands the least. A couple of deal days are tolerated. Many are not.
- The fair gives up nothing at the gate, so its own result on a slow weekday should be positive. The trade-off is vendor goodwill, not day profit.
- Real anchor: Ohio 2026 ran "$3 Thursdays" on both Thursdays (July 30 and August 6). The vendor manual requires every food vendor to offer a $3 item. The published list has 64 vendors and 102 items, mostly small or sample portions, with one vendor at $5. No sales figures are published. Roster: `docs/research/rosters/ohio_food_vendors.csv`.

### C2. Closing show

- The player can book a show for the end of the night: fireworks or a drone show, on no nights, on Fridays and Saturdays, or every night. Default start 22:00, about 15 minutes, inside the existing last hour.
- Starting costs to tune from: fireworks $12,000 a night, drone show $30,000 a night. No real cost anchor has been found, so mark both clearly as design choices.
- Staying: a share of the guests who would have left in the three hours before the show stay for it, which adds evening food, drink and ride sales. Evening arrivals rise a little on show nights, more on Friday and Saturday. The pull fades somewhat when the show runs every night.
- Satisfaction: guests on the grounds at show time get a bonus as its own capped line item.
- Exit surge: everyone leaves at once. Queues at the parking exits and the park and ride buses become a satisfaction penalty as its own line item. Parking and traffic staff shrink it. With lean staffing a good part of the show bonus is lost.
- Night: more guests stay late, unsupervised teens included, and the crowd bunches in the viewing zones. Tension pressure in the last hours rises on show nights. With coverage that is manageable. Without security a show night must be worse than the same night with no show.
- Weather: rain or a storm cancels the show and half the cost is still owed. A drone show has a small extra chance of a wind cancellation. Guests who stayed for a cancelled show take a small penalty.
- Fireworks are loud: a small complaint count from livestock exhibitors and neighbours through the existing complaint channel. A drone show has no noise, costs more, and can carry a sponsor (a new sponsorable asset under B6 that offsets part of its cost).
- Real anchors: the 2026 Ohio daily schedule has no fireworks, drone show or other nightly closing event. Last stage sets ran to about 20:00 to 20:30, gates closed at 21:00 and rides ran to 23:00. Texas 2026 ran a nightly parade and light show with fireworks. New York 2026 had closing-night fireworks. No published figure for the effect on guests was found.

### Extra experiments

25. Deal day: a normal-weather Thursday and Saturday at $2, $3, $4 and $5: visitors, food purchases per head, food spend per head, sales lost to queues, satisfaction, vendor take-home for the day by grade, change in the fair's day profit.
26. Deal days per season: 0, 2, 4, 8 and 12 days at $3: season net, vendor return rate by grade, five-season net.
27. Deal day and variety: the same deal day with the varied item list and with the duplicated list.
28. Closing show, one night: none, fireworks and drone show on a Tuesday and a Saturday, with lean and with full exit staffing: stay length, sales after 19:00, the show and exit-queue satisfaction lines, change in day profit.
29. Closing show schedule: none, Fridays and Saturdays, every night: season attendance, net, satisfaction, and reputation after five seasons.
30. Closing show and night trouble: chance of a serious incident on a Saturday with and without a show, at zero officers and under the weighted security plan.
31. Closing show and weather: share of booked shows cancelled, and cost lost, across seasons.

### Extra targets

25. Regression: with no deal days and no show, all earlier targets pass unchanged.
26. Deal day on a Thursday at $3: visitors up 6% to 12%, food purchases per head up at least 15%, food spend per head within 8% of a normal Thursday, satisfaction up, and the fair's day profit up.
27. Deal day on a Saturday at $3: the fair's gain is under a third of the Thursday gain, or negative.
28. Deal days per season: two days beat none and beat twelve on five-season net. From about four days up, the return rate of grade 3 and 4 vendors falls by a visible margin.
29. Variety: the deal day's satisfaction gain with the varied list is clearly larger than with the duplicated list.
30. Fireworks on a Saturday with full exit staffing: average stay up 10 to 25 minutes, sales after 19:00 up 5% to 12%, satisfaction up 1 to 3 points net, and the day profit up after the show's cost. With lean exit staffing the satisfaction gain is under half of that.
31. Fireworks on a Tuesday at the starting cost do not pay for themselves on the day.
32. Schedule: Fridays and Saturdays beat both none and every night on season net. Every night gives the highest season satisfaction of the three.
33. Night: with zero officers a Saturday show night has a serious incident chance at least 5 points above the same Saturday with no show. Under the weighted plan it stays at or under 8%.

Give each manager bot a sensible policy: `baseline` uses neither, `balanced` runs two deal Thursdays and books fireworks on Fridays and Saturdays once it can afford them and has night coverage, `greedy` runs deal days every day. Not simulated, noted for the event deck: a vendor asking for an exception to the deal price.

## Addendum 4: themed days (December 27)

Approved by the designer. Build this after Addendum 3 is complete and its tests pass. Everything already built stays. With no cards on the calendar every earlier result is unchanged. All numbers here are design choices unless an anchor is given.

### D1. Theme cards

- Before the season the player may give each day one theme card. A day can also be a food deal day (C1) and carry a day sponsor (B6). Those stack with the card. The existing senior day and free morning become cards.
- Each card is data, not code: who qualifies and what they pay, the hours it applies, a setup cost, how it shifts the crowd mix and arrival times, and its goodwill.
- The cards:
  - **Senior Day.** Seniors free. Earlier arrivals, more time indoors and in the halls, low ride spend, more heat risk.
  - **Family Discount Day.** Lower adult price, children 12 and under free, a cheaper ride wristband until 17:00. More families, more ride purchases, a heavy load on kiddie rides, earlier departures.
  - **Veterans and Military Day.** Free with ID for a small eligible share; the rest of their party pays. Small crowd effect, strong goodwill. Calmer nights (designer's addition): more adults in the evening crowd lowers the unsupervised teen share, and a visible uniformed presence (displays, an honor guard) adds a small, capped drop in evening tension in every zone. It is a help, not a substitute for security, and it works through presence only: these guests never act as staff.
  - **College Student Day.** Reduced price with a student ID. More young adults, later arrivals, higher evening food and beer sales, more late pressure on tension.
  - **Kids Day.** Cheap kiddie rides at midday. More families with small children. Its value depends on the kiddie ride count and the height limits in B3.
  - **Sensory Friendly Morning.** Rides run without lights and sound until 14:00. A small audience, a small cost, goodwill. Thrill riders spend a little less that morning.
  - **Charity Drive Day.** Bring a donation and the second ticket is free. More visitors, lower gate yield, goodwill.
  - **Cause Day.** An awareness day with agency booths and no discount. Almost no cost, a small goodwill effect, no crowd effect.
  - **Free Morning** (existing). Eligible groups free until noon.

### D2. Rules

- Shifted visits: part of a discount day's extra crowd would have come on another day. Take a share of the gain from the other days of the season.
- Placement: discounts work on days with spare capacity. On a day already at its parking or grounds cap they replace full-price guests.
- Repeats: a second use of the same card in a season draws less, and the goodwill from themed days has a season cap.
- Knock-ons run through systems already built: cooling stations and heat events (A3), exhibit halls (B4), ride classes and height limits (B3), meal rushes (A2), beer sales and night tension.
- Real anchor: Ohio 2026 named 10 of its 12 days. Opening Day, Wednesday: $2 rides at kids' attractions, 11:00 to 14:00. Thursday: Sensory Friendly Morning (quieter rides 9:00 to 14:00), a kids' day and a $3 Thursday. Friday and both Saturdays: cause or sponsor days with no discount. First Sunday: Veterans and Military Day, free with ID. Monday: Family Discount Day, $10 adults, children 12 and under free, $20 wristbands until 17:00. Tuesday: Senior Day, free senior ticket, health screenings and a free tribute concert. Second Thursday: College Student Day, $10 with ID, and a $3 Thursday. Second Friday: a charity drive with a buy-one-get-one ticket. No attendance figures by day are published. Notes: `docs/research/notes/design/ohio_daily_events_2026.md`.

### Extra experiments

32. Each card alone on a normal-weather Tuesday and Saturday: visitors, crowd mix by group, gate yield per head, food and ride spend per head, satisfaction, change in day profit, and visitors taken from other days.
33. Calendars over a season in `today`: none, the real 2026 calendar, a discount card on every day, and the `balanced` bot's own pick: attendance, gate yield, net, satisfaction, reputation after five seasons, five-season net.
34. Placement: Family Discount Day on the Monday against the first Saturday.
35. Knock-ons: Senior Day on a hot day with 0 and 2 cooling stations; College Student Day evening sales and late tension with zero officers and under the weighted plan; Kids Day with a lineup rich in kiddie rides and one poor in them; Veterans and Military Day evening tension and serious incident chance with zero officers, on a Sunday and a Saturday, against the same day with no card.
36. Repeats: the same card once, twice and four times in a season.

### Extra targets

34. Regression: with no cards, all earlier targets pass unchanged.
35. Every discount card on a Tuesday raises visitors by 3% to 12% and lowers gate yield per head. Family Discount Day raises the family share by at least 5 points and ride purchases per head.
36. Shifted visits: 20% to 40% of a discount day's extra visitors come from other days.
37. The real 2026 calendar against none: season attendance up 2% to 6%, satisfaction up, year-one net within $200,000 either way, reputation after five seasons higher, five-season net not lower.
38. A discount card on every day: gate yield per head down at least 15% and season net at least $300,000 below the real calendar.
39. Placement: the Monday family day beats the Saturday one on day profit.
40. College Student Day raises sales after 19:00 and beer sales, and raises late tension by a visible margin with zero officers. Under the weighted plan the serious incident chance moves by at most 2 points.
41. Senior Day on a hot day has more heat events than a normal hot day with no cooling stations, and about the normal number with two.
42. Kids Day with few kiddie rides gains under half of what it gains with a rich lineup.
43. Repeats: the second use of a card in a season draws at most 70% of the first.
44. Veterans and Military Day with zero officers: the serious incident chance that night is 10% to 25% lower than on the same day with no card (relative, not points). It never replaces coverage: an unpatrolled Saturday with the card stays above 45%.

Bots: `baseline` uses no cards, `cautious` uses Senior Day and Family Discount Day on weekdays, `balanced` runs a calendar close to the real one, `greedy` uses none.

## Addendum 5: hourly steps, ride lines and vendor mood (December 27)

Approved by the designer. Three parts, built in this order. Everything already built stays. All numbers here are design choices unless an anchor is given.

### E1. Hourly steps

- The game needs to pause between hours so the player can respond at night. Today `simulateDay` runs all 14 hours in one call.
- Split the day into three public calls: begin a day, advance one hour, finish the day. The whole-day call stays and is built on them.
- The day's state between hours must be a plain value that can be saved and restored, with no hidden state and no dependence on wall-clock time. The random stream must be consumed in the same order either way.
- Between hours the caller may change only what the game will let a player change mid-day: officers by zone, staff moved between departments, buses, opening a cool room, closing a zone or the fair early. Changing nothing must give exactly the whole-day result.
- This part changes no behavior and no result.

### E2. Ride capacity and lines

- Every ride gets an hourly capacity (riders an hour), set by its class and kind, in the ride data file. A broken-down ride has none until it is fixed.
- Turn ride spending into ride attempts by guest group and hour, using each group's class preferences and the minimum and maximum heights already in the model. Wristband holders attempt more rides than guests paying by the ride.
- When attempts on a class and height band exceed its capacity in an hour, a line forms. Guests wait up to a tolerance, then give up. That is lost ride sales and a new capped satisfaction line for ride lines, beside the existing one for food lines.
- Family Discount Day (cheap wristbands until 17:00) and Kids Day (cheap kiddie rides at midday) push extra attempts onto the rides small children can use, in those hours.
- Player levers already in the model apply: lineup mix, the size of the carnival contract, maintenance level.
- Follow the pattern of the other newer systems: off in the legacy `today` runs so files 01 to 16 do not move, on where the newer systems are on.
- Real anchors: in 2022 rides cost $1 a credit with at least 3 credits a ride, and a wristband was $30. In 2026 the wristband was $38. Ride capacities are not published.

### E3. Vendor mood during the season

- Each food vendor gets a mood value that is updated every day of the fair. It compares what the vendor is taking home so far with what it needs, and it names its causes: commission, deal days, a cheap fair-run stand nearby, no hookup, long lines at its counter, slow days from weather.
- Mood is a readout. It must not change any outcome. The winter decision keeps its current rule. Mood exists so the player can see the winter decision coming.
- Warnings: when the share of unhappy vendors in a grade passes a threshold, raise a warning that names the grade and the top two causes. Warnings come in order: a note, then a letter from a named group of vendors, then a public complaint.
- Give the `balanced` bot a simple reaction for next season (drop a deal day, or lower commission one step) so the value of a warning can be measured. Keep that bot variant separate so earlier loan results stay comparable.

### Extra experiments

37. Stepped against whole days: at least 200 seeds across weather, both starts and several settings, compared field by field.
38. Ride lines by day: sales lost to lines and the longest wait by class, on a normal Tuesday and a fine Saturday, for Ohio's real lineup, a kiddie-poor lineup and the run-down fair's old rides.
39. Ride lines on theme days: Family Discount Day on a Monday and Kids Day, with the real lineup and with eight more kiddie rides.
40. Vendor mood: season-end mood against the winter decision, by grade, at 15%, 20% and 25% commission and with 0, 2 and 12 deal days.
41. Warnings: the day each warning first fires in those same settings, and the five-season net of the `balanced` variant that reacts to warnings against the one that does not.

### Extra targets

45. Stepped and whole days match exactly on every field, for every seed tested.
46. Regression: with ride lines off and mood ignored, every earlier target passes and every earlier result file is unchanged. Turning mood on changes no result file.
47. Ride lines in `today` with the newer systems on: ride spend per head stays between $3.00 and $3.50. A fine Saturday loses 3% to 8% of ride sales to lines. A normal Tuesday loses under 1%.
48. Family Discount Day on a Monday at least doubles the longest wait on rides for small children against a normal Monday. Kids Day does the same at midday. Eight more kiddie rides cut the sales lost on those days by at least half.
49. The run-down fair's old rides, at a crowd of 75% of today's on a fine Saturday, lose at least 10% of ride sales to lines.
50. Mood predicts the winter decision: vendors in the lowest mood band leave at least three times as often as those in the highest.
51. Warnings: at 25% commission a warning fires by day 4 of season one in at least 90% of runs. At 15% with two deal days one fires in at most 10% of runs. With twelve deal days one fires by day 6 in at least 90% of runs.
52. Every warning names two causes, and the first cause matches the setting that was changed in at least 80% of the runs in target 51.

### E4. Concert acts with booking prices (designer's addition, built last)

- Replace the three concert tiers with a roster of about 24 acts held as data. The simulation knows an act only by an id. Display names live in a separate names file.
- Each act has: a level (`local`, `regional`, `national`, `headliner`), an audience (`kids and families`, `teens and young adults`, `adults`, `older adults`), a draw (expected ticket demand at a reference price on a reference night), a booking price, and a ticket price band its fans will bear.
- Booking price rises faster than draw, so a star costs more for each seat it fills. The fair hopes to recoup the booking price from ticket sales plus what ticket holders and their friends spend inside.
- The player books acts in winter for named nights, pays half the booking price then and the rest at the fair, and sets the ticket price inside or outside the band. A show can also be free with admission.
- Ticket demand is draw times the night of the week, reputation, weather and the price response, capped by the seats in the hall (10,200 in Ohio's concert hall; the Grandstand Field parcel adds more). A ticket still includes admission.
- A big name on the bill lifts interest in the whole fair a little, scaled by its draw. Keep this small and mark it as a design choice.
- An act shifts the age mix of that evening's crowd through its audience. That feeds the existing systems for food, beer, rides and the night. Hard rule: an act's effect on the night comes only from crowd size and age mix. No kind of music carries a trouble value of its own.
- Keep the old three tiers as three reference acts with their old numbers in the legacy runs, so earlier files do not move.
- Real anchors: Ohio's 2022 bill had six named acts and its 2026 schedule ten ticketed concerts. Nearly 54,000 tickets sold over ten concerts in 2022. Iowa's grandstand took in $8.33 million against $7.97 million in costs (FY2025). What Ohio pays its acts is not published.

### More experiments

42. Act table: every act on a Tuesday and on a packed Saturday at its best price: tickets sold, ticket profit after the booking price, and total effect on the day.
43. Ticket price curve for one `regional` act and one `headliner`.
44. A season's bill: all `local`, a balanced bill and a star-heavy bill: attendance, season net, the low point of winter cash after deposits, five-season net.
45. Grandstand Field: the best `headliner` with and without the parcel.

### More targets

53. Regression: the legacy three-tier results are unchanged.
54. Every act has a best ticket price inside its band. Pricing 50% above the top of the band lowers ticket income.
55. Booking price for each expected ticket rises from `local` to `headliner`.
56. At its best price a `headliner` has a positive total effect on a weekday with spare parking and a negative one on a packed Saturday in the current hall.
57. The balanced bill beats both the all-`local` bill and the star-heavy bill on five-season net. The star-heavy bill has the highest attendance and the lowest winter cash.
58. With Grandstand Field, at least one `headliner` turns a ticket profit on its own.

As before, if two targets fight, say which gave way and why.

## Addendum 6: restrooms, chairlift crews, the butter display, the dairy counter and shade (December 27)

Approved by the designer on December 27 from photos and notes of the real grounds. Five parts, built in this order. Everything already built stays. All numbers here are design choices unless an anchor is given. Tune them to the targets.

Follow the pattern of the other newer systems: each part is off in the legacy `today` runs and in every earlier experiment, so files 01 to 45 do not move, and on where the newer systems are on. Each part must work the same in stepped and whole-day runs.

### F1. Restrooms

- Guests need restrooms. Each guest group has a visit rate for each hour on the grounds. Small children and older adults go more often. The rate rises in the hour after each meal rush and with beer sales in the evening.
- The grounds have permanent restroom buildings, held as data by zone. Ohio's 2026 map marks 23: Gate Plaza 3, Food Row 0, Midway 0, Kiddieland and Park 3, Barns and Exhibits 15, Concert Hall 2. Each building has a number of fixtures and each fixture serves a set number of visits an hour.
- The fair can also rent portable units, by zone, for the season. A portable unit is one fixture. At least one portable unit in twenty in each zone must be an accessible unit, which costs more. The model enforces this.
- When visits in a zone and hour exceed its capacity, the overflow walks to the neighboring zones and uses their spare capacity, with the walk counted as waiting. What is still unserved waits in line. Guests wait up to a tolerance, then some leave the fair early.
- Two new capped satisfaction lines: restroom lines (from minutes waited) and restroom condition. Condition falls with every visit and is restored by attendants, a new staff line paid by the day. Portable units count against condition by their share of all visits, however clean they are. Families weigh both lines more.
- In `rundown`, 8 of the 23 buildings are closed: 5 in Barns and Exhibits, 1 in Gate Plaza, 1 in Kiddieland and Park, 1 in Concert Hall. Each can be reopened in winter for a repair price. The fair may also build a new restroom building in any zone, at a much higher price, up to two a zone.
- The player decides: repairs and new buildings in winter, portable units by zone before the season, attendants by day.
- Real anchors: 23 restroom locations on Ohio's 2026 map. The Access Board's guide to the ADA standards says at least 5% of the single-user portable units in each cluster must be accessible. Visit rates, fixture counts and prices are not published and are design choices.

### F2. Chairlift crews

- The chairlift becomes a ride the fair runs, apart from the carnival contract and the wristband. It sells one-way and round-trip tickets at prices the player sets.
- It has an hourly capacity each way. Chairs do not stop, so capacity depends on how fast riders are seated, which depends on the crew at each of its two stations.
- A full crew is five at each station. Each attendant short of five lowers that station's capacity. With fewer than two at either station the chairlift cannot run that hour. Crew is set by the day and paid by the hour, and may be changed between hours.
- Demand for a ride scales with the crowd on the grounds, the weather (none in a storm), the ticket price and the landmark's condition. Before the `chairlift` project is done in `rundown`, capacity and demand are both lower.
- Demand above capacity forms a line. Use the line rules of E2: guests wait up to a tolerance and then give up. That is lost ticket sales, and it adds to the existing ride line item in satisfaction.
- Real anchors: the fair calls it a half-mile ride with stations in Kiddieland and near the Cardinal Gate. In 2026 a one-way ticket was $5 and a round trip $8, sold apart from the wristband, and it ran 9:00 to 22:00. In 2024 a one-way ticket was $3. It opened in 1969. Its hourly capacity and ridership are not published.

### F3. The butter display

- Each winter the player commissions the butter display for the coming fair: keep last year's theme, or pay more for a new one. The cow and calf are in it every year.
- A new theme gives a small lift in interest that is strongest on opening day and fades over the first days, and a small addition to the landmark bonus for the whole fair. A theme kept for a second year gives neither. From the third year in a row the landmark bonus for the display is trimmed.
- The lift scales with the display's condition. Before the `dairy` project is done in `rundown`, it is halved.
- Add one sponsorable asset to B6: presenter of the butter display. Its value follows the crowd through Barns and Exhibits and the landmark's condition. Selling it counts toward the share of assets sold, like any other.
- Real anchor: the real display changes its theme every year, and its wall names a presenting group. What the display costs is not published.

### F4. The dairy counter

- One fair-run stand has a fixed place: a counter inside the dairy building, beside the butter display, selling ice cream and milk. It follows the B5 rules for fair-run stands and is counted apart from the stands the player places.
- It is indoors, in Barns and Exhibits, in the drinks and frozen category. Rain does not hurt it. A hot day lifts it by the A1 rule.
- Its customers come from the people who visit the butter display, so its demand follows the landmark's draw and condition, not the passing crowd in the zone. A new butter theme lifts it for the same days.
- It is closed in `rundown` until the `dairy` project is done.
- The player decides: open or closed, and its price level.
- Real anchors: the real dairy building sells ice cream and milk beside the display (designer's note). New York's 25 cent milk bar poured nearly 300,000 cups in 2026.

### F5. Shade

- Every outdoor zone gets a shade value from 0 to 1 and a number of shaded places to rest. Kiddieland and Park, which holds the nature park, has by far the most of both.
- In the hot hours of a hot day, a share of the guests in outdoor zones move to shaded places, up to the number of places. For those guests the heat penalty and the heat-driven early exits are reduced, as with a cooling station, at no running cost.
- The trade-off: resting guests are away from the stands and spend less in that hour. A cooling station keeps people near the stands. The two overlap, so together they help less than their sum.
- Before the `park` project is done in `rundown`, the park's shaded places are halved.
- A new winter purchase: plant shade trees in one outdoor zone. It costs money at once, adds nothing in the first season, and then adds a little shade and a few places each season for several seasons.
- Real anchor: none. The designer's photos show the real nature park in deep shade with long benches facing a pond.

### Extra experiments

46. Restrooms by day in `today` with the newer systems on, all 23 buildings open and no portable units: longest wait by zone and hour, and both restroom lines, on a normal Tuesday and a fine Saturday.
47. Restrooms in `rundown` season one on a fine Saturday: with the 8 buildings closed and no portable units, with enough portable units to clear the lines, and with the buildings reopened. Then the five-season net of renting every year against repairing in the first winter.
48. Attendants: restroom condition on a fine Saturday with none, half and a full complement.
49. Chairlift crews: riders, ticket sales lost to the line and the chairlift's net for the day at crews of 2, 3, 4 and 5 a station, on a normal Tuesday and a fine Saturday.
50. Chairlift price: the one-way price from $2 to $10 on a fine Saturday with full crews.
51. Butter display over five seasons: a new theme every year, every other year, and never.
52. Dairy counter: sales and net on a mild Tuesday, a mild Saturday, a hot Saturday and a rain day, at market price and at 40% of market price, with the effect on drink and frozen vendors in Barns and Exhibits.
53. Shade on a heat wave Saturday: no relief, shade only, cooling stations only, and both. Heat penalty, early exits and spend per head.
54. Shade trees: planted in the first winter in Food Row, against not planting, over ten seasons on the normal weather mix.

### Extra targets

59. Regression: with every Addendum 6 part off, every earlier target passes and every earlier result file is unchanged.
60. Stepped and whole days match exactly with every Addendum 6 part on, for every seed tested. Money still conserves.
61. Restrooms in `today`, all buildings open, no portable units: no wait over 2 minutes in any zone on a normal Tuesday. On a fine Saturday the longest wait is between 5 and 15 minutes, it falls in Food Row or Midway, and the restroom lines item costs between 0.5 and 2.0 points.
62. Restrooms in `rundown` on a fine Saturday: with the 8 buildings closed and no portable units the two restroom lines together cost at least 3 points. Enough portable units to clear the lines cut the lines item by at least 80% and leave a condition cost of at least 0.5 points. Reopening the buildings removes at least 80% of both.
63. Reopening the closed buildings in the first winter beats renting enough portable units every year on five-season net.
64. With no attendants on a fine Saturday the condition item costs at least 1.5 points more than with a full complement. Half lands in between.
65. Chairlift crews: on a fine Saturday a crew of 3 a station loses at least 15% of ticket sales to the line against a crew of 5, and 5 gives the higher net. On a normal Tuesday a crew of 3 loses under 2%, and 3 gives the higher net.
66. Chairlift price: net for the day peaks at a one-way price between $4 and $7.
67. A new butter theme lifts season attendance by between 0.3% and 1.5% against keeping last year's. A new theme every year beats never changing on five-season net, and every other year lands in between.
68. The dairy counter sells at least 1.5 times as much on a hot Saturday as on a mild Saturday. At market price its net is positive on all four day types in `today`. At 40% of market price it lowers the take of drink and frozen vendors in its zone by at least 2%.
69. Shade on a heat wave Saturday: shade alone cuts heat-driven early exits by between 5% and 20%. Cooling stations in every zone cut them by more. Both together beat either one and are less than the sum of the two. Spend per head among resting guests is lower in the hours they rest.
70. Shade trees are behind on net through season three and ahead by season eight.

As before, if two targets fight, say which gave way and why.

## Addendum 7: balance fixes as switches (December 27)

An independent balance review, `design/balance/balance-audit.md`, found that single days and seasons hold up and the ten-season game does not. The designer's instruction: build every fix, each as its own switch, then he picks. So nothing here becomes the default. Read the audit in full before building. Its section "Top five fixes, ready to build" gives exact changes and tests for H1 to H5, and its prototype is `/home/claude/checks/balance/proto.patch`, written against an older commit.

Rules for the whole addendum:

- Every switch is off by default. With all of them off, every earlier result file is unchanged and every earlier target passes.
- Each switch works alone and with any others.
- Build in the order below. H0 to H5 and the pick list must be finished. H6 to H9 are built as far as time allows. Say what was not built.

### H0. Crash: no gate staff on a storm day (a bug, not a switch)

- Audit finding 6. With zero gate staff on a storm day, satisfaction becomes "not a number" and the next season's money breaks.
- Fix it outright: count no gate line when nobody arrives, and guard every division by a staff level.
- If holding staff levels at a small minimum would move any earlier result file, do not do that. Keep only the guards.
- Add a test that sweeps every staff level to zero on every weather type and checks that every number in the result is finite.

### H1. Running cost curve (`balance.costCurve`)

Audit fix 1. Straight-line crowd cost with no cap, and a smaller site cost for lots and landmarks, so that repairs and growth pay at every size.

### H2. A limit on signature stands (`balance.signatureLimit`)

Audit fix 2. At most 20 grade 4 stands, and a commission floor of 10%, so that the lowest commission stops winning every long run.

### H3. Storm clause on the loan (`balance.stormClause`)

Audit fix 3. One delayed payment per loan after a season with at least three storm days, so that the loan tests the player more than the weather.

### H4. The chaperone rule needs officers (`balance.chaperoneNeedsOfficers`)

Audit fix 4, at 35 officers per 100,000 visitors wanted, not 60. The rule works only as far as officers are there to check. It stays about unsupervised groups only.

### H5. Rent over market leaves booths empty (`balance.rentVacancy`)

Audit fix 5. The same number for every booth category.

### H6. Readouts that explain (`balance.readouts`, changes no outcome)

Audit finding 9. Two readouts, built like vendor mood: they must not change any result.

- Security coverage by zone and hour, with the point past which more officers add nothing.
- Before a season, a warning when the plan as set would not cover the loan payment in a poor-weather season.

### H7. The best hall mix follows the crowd (`balance.hallsByCrowd`)

Audit finding 7. A booth category's appeal varies with the crowd's mix of guest groups and with rain, so the best mix differs from fair to fair. The 20% saturation rule stays the same number for every category.

### H8. The major carnival has a price (`balance.carnivalGuarantee`)

Audit finding 8. Asking for a larger carnival contract costs a yearly guarantee, and a signed contract can be lost after a poor season. Report, but do not change, the two switches the audit found to be free.

### H9. Cooling stations serve a limited crowd (`balance.coolingCapacity`)

Audit finding 10. Each station serves a set number of guests an hour and needs staff. Past that its effect thins out, so a large zone on a hot day wants more than one and a small one does not.

### The pick list

Write `design/balance/fix-pick-list.md` for the designer. One section for each switch, in plain words:

- What it changes, in one or two sentences a player would understand.
- Before and after, from paired seeds: ten-season net and the share of runs fired for the careless, balanced and greedy managers at the run-down fair, and ten-season net at the mature fair.
- What it costs or breaks: every earlier target that fails with this switch on, with the old and new value.
- A row for all of H1 to H5 on together, and one for every switch on together.
- A recommendation: take it, take it with a change, or leave it, and why.

### Extra experiments

55. Each switch alone, H1 to H5 together, and all together: the numbers the pick list needs.
56. Visitor value: what one more visitor is worth at seven crowd sizes from 0.6 to 1.2 of today's, with `balance.costCurve` off and on.
57. Commission from 8% to 25% over ten seasons at the mature fair, with `balance.signatureLimit` off and on.
58. Loan firings by the number of storm days in seasons one and two, with `balance.stormClause` off and on.
59. Officers from none to double with the chaperone rule on, with `balance.chaperoneNeedsOfficers` off and on.
60. Booth rent from 0.8 to 1.6 of market, with `balance.rentVacancy` off and on.

### Extra targets

71. Regression: with every switch off, every earlier target passes and every earlier result file is unchanged.
72. No result holds a value that is not finite, for any staff level, on any weather type.
73. With `balance.costCurve` on, each added visitor is worth between $0.50 and $4 at all seven sizes, and making every repair in the first winter beats making none by at least $3M over ten seasons.
74. With `balance.signatureLimit` on, there are never more than 20 grade 4 stands, and with `balance.costCurve` on as well the ten-season net at 10%, 12.5%, 15% and 17.5% stays within 10% of the best of them.
75. With `balance.stormClause` on, the balanced manager is fired in at most 8% of runs and the greedy manager is still fired in every run by season 10.
76. With `balance.chaperoneNeedsOfficers` on, no officers with the rule gives the same tension as no officers without it, and that plan is fired at least twice as often as the normal plan.
77. With `balance.rentVacancy` on, no rent from 0.8 to 1.6 of market beats market rent by more than $0.05M over six seasons.
78. With `balance.readouts` on, no result file changes.

Targets 73 to 77 are measured with the named switch on. They do not have to hold with it off. If a switch makes an earlier target fail, do not retune to hide it. Record it in the pick list.

## Addendum 8: things to buy, giving back, and the next fair (December 28)

The rules and starting numbers are in `../design/balance/addendum-8-things-to-buy.md`. This section says how the simulation reads them. Everything is a choice of the manager. **With nothing bought or pledged every earlier file must come out byte for byte the same.**

### I1. The next fair
On closing day, after the loan payment, the run notes whether the loan is cleared, the name is at 0.95 or better (1.10 until December 28, 2026) and $5.0 million is in the bank. A manager who asks for it then pays the $5.0 million, once. Nothing carries over. The run notes the season and goes on at Ohio.

### I2. Projects
Bought after repairs and before land. A project opens after its winters of building. Each season that follows such a winter has 2% fewer visitors, however many projects are being built. The glasshouse has no such loss. Upkeep starts on opening.

### I3. Pledges
Paid in the season's costs. The lift is full while paid, half in the first season after, then gone. The community day works a year late, and so does its fade. The supervised evening program scales how fast tension builds in its zone and nothing else. It must not read or change who the guests are.

### I4. The parade
One hour, on the days listed. A storm at that hour calls it off, and the crew is still paid. Watchers stand on the route and buy nothing extra.

### I5 to I7. Rides, buses, rentals and insurance
As in the addendum. Rentals need three repaired halls. Insurance counts any storm on a Saturday or Sunday, three at most.

### Extra experiments
66 the next fair, 67 projects, 68 pledges, 69 the parade, 70 where the money goes, 71 rides and buses, 72 rentals, 73 insurance, 74 the evening program. Projects, pledges and parades are measured one at a time at the balanced manager's own fair after ten seasons, on paired seeds.

### Extra targets
79 nothing bought changes nothing. 80 the builder with fixes 1 to 5 can pay for the next fair in a median of 9 to 11 seasons. 81 no single purchase pays back in under four seasons. 82 the giver ends with a higher name than the builder. 83 a 2 p.m. parade nets more than the other two hours. 84 the evening program lowers incidents in its zone and raises them nowhere. 85 rides pay back in 8 to 12 seasons, and buses pay back at all. 86 every project pays back within 30 seasons. 87 and 88 the two sentences of section 10. A miss is reported and not tuned away.

## Addendum 9: opening Wednesday as a shakedown day (December 28)

The rules are in `../design/balance/addendum-9-shakedown-wednesday.md`. This section says how the simulation reads them. One switch, `balance.shakedown`, off by default and on in the game through `GAME_RULES` since the opening Wednesday screen was built. **With it off every earlier file must come out byte for byte the same,** but for the tables that depend on `later.unlock.name`.

### J1. The day
Demand on day 0 is multiplied by the opening crowd in place of the old 1.10, and so is the concert hall. A straight line between names of 0.80 and 1.20, flat beyond them. Every visit that the old opening day would have had and this one does not have, times `crowd.back`, is spread over days 1 to 11 in proportion to their usual draw. It is counted in ordinary weather, and then meets the weather and the parking of the day it lands on. People who would have come only for the concert are counted and come as ordinary guests. The tickets missing from the hall stay unsold.

### J2. The faults
Drawn from the seed and the year alone, so no plan changes them. The count follows the share of the fair that is open. What is new rolls once each and adds a fault of its own kind. Each fault shows itself at its hour and costs nothing before. If the grounds have closed by then it shows the next day.

### J3. The crews
Whole hours. A crew takes one fault of its trade and stays with it unless the player puts another first. A fault stops costing the hour after its last hour of work. No crew works on a fault that has not shown itself or been found on Tuesday, and none from Friday to Sunday.

Three faults cost money of their own while they are open. Card readers: `unpaid` guests an hour get in without paying, so gate income falls. A dry restroom: `portables` dollars an hour. A no-show: `cover` dollars an hour for agency workers, less when staff have been moved in to fill the gap, and nothing for a gap the player made himself. The last two are on the shakedown cost line. The first two double over the weekend with everything else.

### J4. Friday
Anything open at 9:00 on day 2 costs double until 9:00 on day 5. Half a point each on Saturday and Sunday. An empty list gives a point on both and 0.005 on the name in winter. Each night from Wednesday to Saturday an open fault may set off one more of its kind.

### J5. Tuesday
The walk-through needs season two. The ride inspection is open to all and signs off every ride before 9:00.

### J6. The fault list: what a screen can read and order
All of it is in `src/core/shakedown.ts`, with the shapes in `src/core/types.ts`. Nothing here changes the day it is given.

**Reading: `faultBoard(day, orders?)`** takes the day's state and gives a `FaultBoard`, or null while the switch is off. With `orders` it shows how things would stand once they are given, so a screen can show an order before it takes hold.

| Field | What it is |
|---|---|
| `day`, `hour` | the next hour to play, 0 is 9:00 |
| `faults` | one `FaultView` for each fault the player may know of, in the order they turned up, the finished ones too |
| `crews` | one `CrewView` for each crew: `trade`, `crew` (its number in the trade, from 0) and `fault`, the id it works on in the coming hour, or null |
| `weekend` | true from Friday to Sunday: no crew works and everything open costs double |
| `clean` | whether the list was empty on Friday at 9:00, null before then |
| `overtime` | `price`, `hours`, `can` (Wednesday, before closing), `booked`, `paid`. It is paid after the gates close, and only if something known is still open |
| `callIn` | `price` for one no-show, and `can`, the ids it can still be paid for |
| `walk`, `inspection` | `price`, `booked`. `can` is always false once a day is open |
| `spent` | dollars this season: `overtime`, `callIn`, `walk`, `inspection`, `cover` (agency workers), `portables` |

A `FaultView` has:

| Field | What it is |
|---|---|
| `id`, `kind`, `from` | `kind` is ride, late, check, noshow, water, readers or generator. `from` is the fault that set it off. Do not print an id: a gap in the numbers would give away that more is coming |
| `zone`, `where` | the zone, 0 to 5, null for a no-show. `where` runs from 0 to 1 and stays the same, so a screen can use it to pick one ride, stand or gate. The simulation knows how many are shut and not which ones |
| `dept` | the department that is short, for a no-show |
| `showed`, `early` | when guests met it, null while only the Tuesday walk or the inspection has found it, and whether it was found that way |
| `state` | `waiting`, `working` (a crew is on it in the coming hour), `called` (bonus paid, people come an hour later), `alone` (ends by itself), `done` |
| `trade`, `work` | who can fix it and the crew hours still to go |
| `done` | the day and hour it was gone or will be gone. Worked out by playing the crews on with the real rules, over nights, overtime and the weekend. It holds until something new turns up, an order changes or staff move |
| `cost`, `lately` | dollars so far and in the last hour. Exact for a no-show and a dry restroom, close for card readers, an estimate for rides and stands. Points off the score are not in it: each open fault takes `weekend.points` off on Saturday and Sunday |

A fault that has not turned up is in none of this. The screen should read `faultBoard` and never `now.shake`.

**Orders between hours: `advanceHour(day, { faults })`** with a `FaultOrders`. Each takes hold in the hour that is played. Ids of faults nobody knows of are passed over.

| Order | What it does |
|---|---|
| `first: ids` | the whole order in which crews take the faults. The rest follow in the order they showed. It holds until changed, over nights too |
| `send: ids` | these go to the front of the present order, so the next crew of the right trade leaves what it is doing. Work done on the other fault is kept |
| `callIn: ids` | pays the bonus. The people are there an hour later |
| `overtime: true` or `false` | books it for tonight, or not after all |

With no order crews take the faults in the order they showed and nothing extra is paid.

**Before the season: `openingOffers(state, plan)`** gives `walk` and `inspection` with `price`, `can` and `booked`. Book them as `walk` and `inspection` in `Policy.shakedown` before `beginSeason`. The walk needs season two, so a game that plays only season one can offer the inspection alone.

**Playing it again: `Policy.shakedown.orders`** is a list of `{ day, hour, ...FaultOrders }`. Each is carried out at the top of its hour. A season played by hand is the same, hour for hour, as one played headless with its orders written down. The list carries over from Wednesday to Thursday and Friday, so a game that plays earlier days through again before it opens a later one has to write the orders of those days down here, or the crews will have done something else.

**Afterwards:** `DayResult.shakedown` has `shown`, `fixed`, `open`, `cost` (paid that day, overtime included) and `faults`, what each one cost that day as `{ id, kind, cost }`. The season's `costs.shakedown` holds everything paid, the walk and the inspection too.

### Extra experiments
75 opening Wednesday, 76 the list and the weekend, 77 what the extras are worth, 78 each kind of fault, 79 ten seasons with the loan, 80 other numbers.

### Extra targets
89 the switch off changes nothing. 90 to 94 are the addendum's table. 94 asks for Thursday night since December 28, on the simulation's advice. 95 the first payment is missed at most 10 points more often. 96 the walk-through is worth its price. 97 the walk-through and the inspection do not make each other pointless.

## Addendum 10: a ticket priced over what the fair is worth (December 29)

The designer's decision and the reasons are in `../design/balance/addendum-10-overcharging.md`. This section says how the simulation does it. One switch, `balance.overcharge`, off by default and on in the game through `GAME_RULES` since December 29, 2026. It is in `ALL_SWITCHES` and not in the nine `SWITCHES`, so it has to be named. The tables play it off and on over `RULES_BEFORE_OVERCHARGE`, the game's rules as they were before it. **With it off every earlier file must come out byte for byte the same.** The rule is in `src/core/overcharge.ts`, the numbers in `overcharge` in `src/tunables.ts`.

### K1. How far over
`worth` is `fairGatePrice`: what guests think an adult ticket is worth, from the food, the shows and how fresh the fair is.

    over = max(0, price - worth - grace) / worth

`grace` is $0.30. A price rounded to 50 cents can be 25 cents off, so a manager who asks what the fair is worth never meets the rule. Only what lies past the grace counts, so there is no cliff.

### K2. Right away
Each group of guests is multiplied by one more factor each day, after the ordinary price factor:

    doubt = clamp((trusted - name) / (trusted - reputation.min), 0, 1)
    factor = exp(-sensitivity x steeper x doubt x over)

`sensitivity` is `segments.priceSensitivity`, as in the ordinary curve. `steeper` is 0.203, on top of `demand.gateLinear` (0.26) and `demand.gateQuad` (0.46, squared). `trusted` is 0.95. At a name of 0.80 the factor is whole, at 0.95 and over there is none. The day's own worth is used, so on a food deal day it is that day's.

### K3. Later
In winter, where `unheld` is the name as it would be without its floor:

    taken = reputation.adjust x reputation.perPoint x min(price slope x over, price cap)
    swallowed = min(taken, max(0, reputation.min - unheld))
    grudge = grudge x kept + overcharge.grudge x swallowed

The slope and cap are those of the price line in the score (`satisfaction.price`, 38 and 14). `over` is the season's, with the ordinary market. So only the price can start a grudge, only at a fair whose name is on its floor, and only for the part that the name could not show. `kept` is 0.7. The next season's draw is multiplied by `1 - grudge`, beside `1 - shunned`, on both starts.

`shunned` is as it was. It answers to every poor season and halves each winter.

### K4. What can be read
`SeasonResult.overcharge` has `price`, `worth` and `over`, and is left out when the price is within the grace. `FairState.grudge` is left out while there is none.

### Tunables

| Name | Value | What it is |
|---|---|---|
| `overcharge.grace` | 0.3 | dollars over the worth that nobody minds |
| `overcharge.steeper` | 0.203 | extra slope of the price curve past the grace |
| `overcharge.trusted` | 0.95 | name at which guests forgive an overpriced ticket for the season |
| `overcharge.grudge` | 0.04 | crowd lost for each unit of the name that the floor swallowed |
| `overcharge.kept` | 0.7 | how much of a grudge is left a year later |

All five are design choices of the addendum.

### Extra experiments
81 one price held for six seasons, at both fairs, 82 other ways to charge too much and the seasons one by one, 83 the honest managers, 84 the greedy manager. `node src/runners/addendum10.ts` runs only these and puts them into `results/`.

### Extra targets
"Held" is the first season's price kept for six seasons, with the manager moving everything else, as in the game's forecast. 98 the honest managers come out the same, at each fair. All of 99 to 101 are at the run-down fair, against the manager's own price unless said, and were corrected once after the first numbers came out too hard:

- 99 a quarter over, held, still gains in the first season, at most a third of what it does with the rule off.
- 100a over six seasons it ends $0.5M to $1.5M lower. 100b the lender ends at most 10 points more runs. 100c one season a quarter over and then his own prices costs $0.1M to $0.5M over six. 100d the lender ends at most 5 points more of those. 100e 10% over, held, costs $0 to $0.5M over six. 100f half over is worse than a quarter over, in the first season and over six.
- 101a at 50 cents over his price the rule takes at most $25,000 in the first season. 101b 50 cents over his price every season is at most $0.3M worse over six. 101c his first price plus 50 cents, held, is at most $0.3M worse than his first price held. 101d what the rule takes grows with the overcharge.

102 a quarter under is unchanged to the dollar. 103 at today's fair a quarter over is no gentler than before, and 50 cents over costs little. The prices are always played at 1,000 seeds or more in a proper run: a run that the lender ends early moves a six-season mean a long way.

## Addendum 11: the nights after closing, and the rules about teens (December 29)

The designer's words and the reasons are in `../design/balance/addendum-11-nights.md`. This section says how the simulation does it. One switch, `balance.nights`, off by default and on in the game through `GAME_RULES` since December 29, 2026. It is in `ALL_SWITCHES` and not in the nine `SWITCHES`, so it has to be named. The tables play it off and on over `RULES_BEFORE_NIGHTS`, the game's seven rules as they were before it. **With it off every earlier file must come out byte for byte the same,** and the two new settings in the policy do nothing. The rules are in `src/core/nights.ts`, the numbers in `nights` in `src/tunables.ts`.

### L1. The watch
For each zone, over the five hours from 18:00:

    need = mean over the hours of guests / 1000 x security.needPerThousand
    have = mean over the hours of min(that hour's need, officers there)
    missing = 1 - have / need

Officers moved during the evening count from the hour they move. An hour with more officers than it needs does not make up for one with too few. An hour in which the grounds are closed needs none. A zone with nobody in it all evening counts as one that needs one officer and has none.

### L2. The chance
For each zone, each of the twelve nights:

    restless = clamp((the zone's highest tension - calm) / (tension.red - calm), 0, 1)
    short = need x (least + (1 - least) x missing ^ thin)
    chance = 1 - exp(-rate x short x (1 + restless weight x restless) x (1 - lights) x (1 - cameras) x (1 - quiet))

Lights and cameras are there only when the policy has them, and `quiet` only on a night with a curfew, see L8. `need` follows the crowd, so a bigger fair has more to lose. `thin` is 3: the first officers missing cost little and the last ones a lot, with no step anywhere.

### L3. The draw
One stream, `overnight`, keyed by the seed, the year and the day. Every zone takes four numbers whatever happens: whether, what kind, which one, how much. So no plan changes anybody else's luck. A night brings at most `most` things (2). If more zones come up, the ones whose number lay furthest under their chance are kept. More officers never bring more finds.

### L4. What is found
| Kind | How often | What the fair pays | What else |
|---|---|---|---|
| `stand` | 40% | half of what the stand lost, $7,000 to $19,000 | The stand is one of the zone's own kind, outdoors or in a hall. Its chance of leaving in the winter rises by `stand.leave` (15 points) each time. `vendorMoods` shows it at once: `mood` is lower by as much and `broken` says how many points |
| `damage` | 35% | a repair bill, $12,000 to $34,000 | On the Midway a ride and elsewhere a restroom goes on the fault list in the morning, see L5 |
| `mess` | 25% | $4,000 for cleaners | Four hours of work at a normal crew, from 9:00. Until it is cleared a tenth of the cleaners are on it and each guest there scores 4 points less, on the `litter` line. What is left over waits for the next day |

A zone with no stand has a mess in its place. All payments are on the `incidents` cost line and in the contribution of the day whose night it was. After the last day the bills still come, and nothing waits for a crew.

### L5. Damage on the fault list
It uses the list of Addendum 9 as it is: a ride waits for the inspector's crew (5 hours) and a restroom for maintenance (5 hours, with portable units by the hour). It shows from 9:00 and is marked `overnight`.

- **After opening week** the same list goes on. Crews work every day from Monday, the second weekend too, and nothing costs double then.
- **On the first weekend** nobody can work on it, so it costs double and waits for Monday, like the rest of the list.
- **It never spoils a clean list.** The count on Friday morning leaves it out. While it is open on Saturday or Sunday it takes the usual half point.
- **It sets nothing off,** and damage found on Monday morning waits for a crew that day.
- **Food Row has no restroom,** and other zones may have none open. Then there is only the bill. The same goes for a fair with `shakedown` off.
- **`faultBoard` works on every day.** What nobody will finish while the fair is on has day 12 as its `done`.

### L6. When each rule about teens holds
`Policy.chaperoneHour` is the hour from which `Policy.chaperone` holds, and `Policy.curfew` the hour from which no teen is on the grounds. Both take 9, 11 or 12, for 18:00, 20:00 and 21:00. Anything else is an error. Left out, the chaperone rule starts at 18:00 as it always did, and there is no curfew.

The two never start together. With the curfew at or before the chaperone rule's hour only the curfew is left, and the other costs nothing. With the curfew later each holds for its own part of the evening. `teenHours(policy)` tells which hours really hold.

### L7. The chaperone rule from a later hour
The same sums as at 18:00, from its hour on: at that hour the groups without an adult who do not come back with one go home, and 1% of families. After it as many fewer arrive. Before it nothing is different. The price at the gates ($45,000) and the complaints (9 for every 10,000 evening guests) count by the share of the five evening hours it holds: all, three fifths, two fifths. How far it works still depends on the officers on duty (`chaperoneNeedsOfficers`).

### L8. The curfew
`e` is how far there are officers at the gates to ask, the same number as for the chaperone rule.

- From its hour a share `e` of all teens goes home, and as many fewer arrive.
- In the two hours before, `late` x `e` of the teens on their way do not come.
- From two hours before, `away` x `e` of the families on their way do not come, and at the hour `leave` x `e` of those on the grounds go home with their teens.
- `tickets` x `e` x its share of the evening of the teens' concert tickets are not sold.
- The teen evening event works until the hour and does nothing after it. It is still paid for.
- $55,000 at the gates and 15 complaints for every 10,000 evening guests, both by its share of the evening. The fair's name loses `name` each season it is set.

- **The night after it is quieter** (December 30, 2026). Fewer people are left on the grounds at closing, so each zone's chance of a find in L2 is lower by `quiet` = `curfew.quiet` x `e`: 95% from 6 PM, 90% from 8 PM and 85% from 9 PM when it is enforced in full. If the grounds had closed by the curfew's hour, `quiet` is 0. The chaperone rule takes nothing off by itself.

With no officers `e` is 0. Then it only costs.

### L9. What can be read
| Where | What |
|---|---|
| `DayResult.overnight` | `chance` that anything would be found that night, `cover` (share of the needed officers who were there), `short` and `finds`. `short` lists every zone with `have` under `need` in L1, in order, as `{ zone, share }`, where `share` is `missing`: over 0, and 1 with no officers. It is there whether or not anything was found, it is empty when every zone had its full cover, and a zone with nobody in it is not on it. A share can be very small, so a screen should set its own least. Each find has `zone`, `kind`, `cost`, and `stand` (an id), or `what` and `where`. Nothing says who did it, because the simulation does not know |
| `SeasonResult.nights` | `nights` with something found, `cost`, and all `finds` with their day |
| `VendorSettlement.broken`, `VendorMood.broken` | how often a stand was broken into, and the points it lost for it |
| `WinterReport.brokenLeft` | stands that left and would have stayed otherwise |
| `Fault.overnight`, `FaultView.overnight` | marks damage on the fault list |
| `DayState.now.watch`, `now.mess`, `inputs.teens` | the evening's watch so far, the mess that is left, and the two rules as they play out that evening |

All of it is left out while the switch is off. `watch` and `mess` are plain data and survive a save.

### Tunables

| Name | Value | What it is |
|---|---|---|
| `nights.rate` | 0.043 | chance for each officer a zone was short of, on a calm evening |
| `nights.thin` | 3 | power of the share of officers missing |
| `nights.least` | 0.01 | part of the chance that full cover leaves |
| `nights.calm`, `nights.restless` | 20, 0.5 | tension up to which an evening adds nothing, and what a red one adds |
| `nights.lights`, `nights.cameras` | 0.4, 0.65 | share of the chance each takes off |
| `nights.most` | 2 | most things found on one morning |
| `nights.kinds` | 0.4, 0.35, 0.25 | stand, damage, mess |
| `nights.stand` | $14,000 to $38,000, 0.5, 0.15 | what the stand lost, the fair's share, added chance of leaving |
| `nights.damage` | $12,000 to $34,000 | repair bill |
| `nights.mess` | $4,000, 4 hours, 0.1, 4 points | cleaners' pay, work, share of the crew, points off |
| `nights.hours` | 9, 11, 12 | hours a rule about teens can start |
| `nights.curfew` | $55,000, 2 hours, 0.25, 0.03, 0.03, 0.25, 15, 0.002 | price at the gates, hours before it, teens who do not come late, families who stay away, families who leave, tickets not sold, complaints, name |
| `nights.curfew.quiet` | 0.95, 0.9, 0.85 | share of the chance of a find that a curfew from 6, 8 or 9 PM takes off the night after it |

All are design choices of the addendum.

### Extra experiments
85 night officers with lights and cameras at both fairs, 86 what the mornings find, 87 the chaperone hours and the curfew, 88 what a night costs as officers thin out, 89 the managers when nobody changes anything. `node src/runners/addendum11.ts` runs only these and puts them into `results/`. Run it after `addendum10.ts`, never before.

### Extra targets
A share of the officers is the first season's number held for six seasons, with the manager moving the rest, as in the game's forecast. 104 the balanced manager's own security at the run-down fair: a find on at most 2 nights and at most $40,000 in the first season, and at most $0.3M over six. 105 half his night officers end $0 to $1.0M under his own. 106 none is clearly worse than half. 107 lights alone and cameras alone earn back their price in a season with half the officers. 108 at today's fair his own security costs at most $60,000 a season, and half is no gentler than before. 109 the chaperone hours come out in order. 110 the curfew at 9 PM is calmer than an adult from 9 PM and costs more. 111 the curfew at 9 PM over six seasons, restated on December 30, 2026: 111a loses at least $0.5M with his own officers, 111b comes out within $0.25M of even with half of them, 111c changes nothing but its price with none, 111d pays at today's fair with half of them, and 111e half the officers with a curfew stay below his own plan without one. 112 what thin cover costs grows without a cliff.

## Addendum 12: three difficulty levels (December 30)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-12-levels.md`. This section says how the simulation does it. A fair is started on `easy`, `standard` or `hard` and keeps the level for its whole run. **A level changes numbers and no rule.** All of them are in `levels` in `src/tunables.ts`, and `src/core/levels.ts` reads them. **On standard every earlier file must come out byte for byte the same.** The tables play the levels over `RULES_BEFORE_LEVELS`, the game's eight rules as they were when this was measured. Later the same day easy got calmer evenings and fewer breakdowns, and hard got `stayHome`, so that overcharging loses money there in the first season. That afternoon `unrest` on easy went from 0.8 to 0.85 and `stayHome` on hard from 2.1 to 2.8, and the tables are those of the levels as they are now.

### M1. How a level reaches the simulation
`newFair` takes the level as its seventh argument. It is optional, and left out it is standard. The state holds it in `FairState.level`, which is left out on standard, and `winter` and `collectLoan` carry it along. `levelOf(state)` gives its numbers, and any other name is an error. Every function that takes a level has standard as its default, so older callers need no change. A day keeps the numbers in `DayState.inputs.level`, left out on standard, so a saved day plays on as it was.

`FairState.levelOnly` (the eighth argument) names the only numbers of the level that act. It is for tables 91, 95 and 96, and the game never sets it.

### M2. What each number does
Every number changes one that was there before. On standard it adds nothing or multiplies by one.

| Number | What it does |
|---|---|
| `moreMisses` | added to `loan.missesAllowed`. A miss that is forgiven is a restructure like the first: the shortfall and a tenth more go into the loan |
| `interest` | added to `loan.rate`, everywhere the rate is used: the yearly payment, the balance, a restructure, a payment put off by the storm clause, and `loanWarning`. `loanRate(state)` gives the sum |
| `unrest` | multiplies all that adds to a zone's tension in an evening hour. What calms it does not change, and neither does the tension at 18:00 |
| `breakdowns` | multiplies the share of the time that rides are down: ride sales, breakdowns on the ride lines and the points for it |
| `repairHours` | multiplies the crew hours of every fault of opening week, of the faults it sets off, and of damage found in the morning, rounded to whole hours. Which faults turn up, and when, does not change |
| `repairBill` | multiplies the bill for damage found in the morning. A stand's loss and a mess cost what they did |
| `finds` | multiplies `nights.rate`, the chance of a find after closing |
| `room` | dollars added to `overcharge.grace` |
| `trusted` | added to `overcharge.trusted` in K2 |
| `stayHome` | multiplies `overcharge.steeper` in K2: how steeply guests stay home for a price past the grace. The grace, the points off for the price and the grudge do not change, so a price within the grace costs nothing on any level |

The luck is the same on every level: weather, faults, the draws of the night. So on a harder level the same evening brings what it would have brought, and perhaps more. Starting cash is the same.

### M3. The levels

| | easy | standard | hard |
|---|---|---|---|
| `moreMisses` | 1 | 0 | 0 |
| `interest` | 0 | 0 | 0.04 |
| `unrest` | 0.85 | 1 | 1.3 |
| `breakdowns` | 0.75 | 1 | 1.4 |
| `repairHours` | 1 | 1 | 1.2 |
| `repairBill` | 1 | 1 | 1.5 |
| `finds` | 0.5 | 1 | 1.5 |
| `room` | 0.7 | 0 | 0 |
| `trusted` | 0 | 0 | 0.35 |
| `stayHome` | 1 | 1 | 2.8 |

All are design choices of the addendum. The game plays some of them differently since Addendum 17, see section R.

### Extra experiments
90 the five managers on every level at both fairs, 91 each part of a level by itself, 92 what a careless plan costs in a first season, 93 what goes wrong in one, 94 the evenings and the rides in one, 95 one admission price held for six seasons on hard, with `stayHome` and without it, 96 what `stayHome` does to each manager on hard. `node src/runners/addendum12.ts` runs only these and puts them into `results/`. Run it after `addendum11.ts`, never before.

### Extra targets
113 to 121 are the brief's L1 to L9, for the balanced manager at the run-down fair unless said. 113 standard named changes nothing. 114 easy is kinder than standard and standard than hard for every manager at both fairs, in money over six seasons, in how often the lender ends the run, and in the first season's money. 115 on easy the lender ends at most half as many runs, and at most two thirds as many for the default settings. 116 easy is still a game. 117 on hard the lender ends two to four times as many runs, and at most 35%. 118 on hard the loan is paid by season six in at least 40% of runs, and the next fair is reached at least a third as often as on standard. 119 no part of hard makes up over half of that. 120 the first payment on hard is not missed in at least 85% of runs. 121 today's fair, with no goal.

122 to 131 came later the same day. E1 to E4 are about easy: 122 a fifth fewer nights with a restless or a tense zone, and rides down for the level's share less. 123 easy is still a game. 124 the earlier goals for the order of the levels hold. 125 today's fair, with no goal. H1 to H6 are about hard: 126 a quarter over the worth loses $50,000 to $300,000 in the first season at today's fair. 127 it does not gain at the run-down fair. 128 one 50 cent step costs under $40,000. 129 the loss grows with the price. 130 the greedy manager, with no goal. 131 nothing moves for a manager whose price never passes the grace.

132 to 134 came that afternoon. On easy, on the same seeds: 132 the first season with no security ends at most $25,000 above the balanced manager's, and 133 it ends at least $2.0M under him over six seasons and is ended more often. On hard: 134 a price a tenth over the worth loses at least $5,000 in the first season at both fairs.

They are ranges to steer by and not caps.

## Addendum 13: theme days that pay their way, and managers with a calendar (December 30)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-13-calendar.md`. This section says how the simulation does it. One switch, `balance.calendar`, does both parts. It is off in the simulation and part of `GAME_RULES`. **With it off every earlier file must come out byte for byte the same,** and the tables of this addendum play it off and on over `RULES_BEFORE_CALENDAR`, the game's eight rules as they were. Its name is `CALENDAR_RULE` in `src/core/balance.ts` and is not in the type `BalanceSwitch` yet, because the game keeps a sentence for every name in that type.

### N1. The cards
`themes.now` in `src/tunables.ts` has what takes the place of a card's older numbers in `themes.cards`. Those stay as they were.

| Card | Number | Before | With the rule |
|---|---|---|---|
| Family Discount Day | `pays`: families, adults, seniors, teens | 0.7, 0.88, 0.95, 0.92 | 0.9, 0.95, 0.98, 0.97 |
| Senior Day | `bring.per`, paying guests for each extra senior | 0.25 | 1.5 |
| Kids Day | `cost` | $6,000 | $1,000 |
| Veterans and Military Day | `cost` | $5,000 | $2,000 |
| | `pays` | 0.98, 0.93, 0.9, 1 | 0.99, 0.95, 0.92, 1 |
| Charity Drive Day | `pays` | 0.87, 0.87, 0.9, 0.88 | 0.91, 0.91, 0.93, 0.92 |
| Free Morning | `morning.free`, share of the morning's guests let in free | 0.35, `promotions.freeMorningEligible` | 0.23 |
| Cause Day | `lift`, every group | 0 | 0.003 |

College Student Day and Sensory Friendly Morning have no number here. The points a card gives, who gets in free, the hours, the rides and what a card does to the evening do not change.

Three things about the extra guests hold for every card while the rule is on:
- **They come for the card, and not because the day is big.** The share is of a weekday's crowd: it is divided by the day's own `demand.dayOfWeek`, 1 on Monday to Thursday, 1.25 on Friday, 1.55 on Saturday and 1.35 on Sunday.
- **Past `themes.now.freshDays` themed days in a season (6) each brings fewer:** `(freshDays / days) ** fade`, with `fade` 0.1. The points do not thin for it. They have their cap.
- **The new guests of a free morning thin like those of any other card,** when it is used again, on a big day and when the lots fill. Before they did not.

`cardOf(id, rules)` gives a card and `themeFor(policy, day, rules)` the theme of a day. `rules` is `cardRules(state)`. Left out, a card has its older numbers. A day finds them in its own `DayInputs`.

### N2. The levels
`themes` in `levels` says how much of N1 a level gets, from 0 for none of it to 1 for all. It is 1 on easy and standard and 0 on hard, so a theme day on hard is what it was before. Between the two each number, and each of the three things above, goes that part of the way.

### N3. The managers
`CALENDARS` in `src/bots.ts` has a calendar for the balanced, the cautious and the greedy manager. The manager with no security has the balanced one's, and the default settings have none. A manager in `BOTS` puts it into his policy every season while the rule is on, and changes nothing else for it. So a policy with `calendar` all null, `dealDays` empty and `show` none plays the seasons of before.

| | Themes | Food deals | Closing show |
|---|---|---|---|
| balanced, no security | Thu 2 Sensory Friendly Morning, Mon 6 College Student Day, Tue 7 Veterans and Military Day, Wed 8 Kids Day, Thu 9 Cause Day | both Thursdays | fireworks on both Fridays and Saturdays |
| cautious | Thu 2 Sensory Friendly Morning, Mon 6 Cause Day, Tue 7 Veterans and Military Day | the second Thursday | none |
| greedy | none | every day | none |

`EVENT_BOTS`, `THEME_BOTS` and the sets built on them keep the calendars they had.

### Extra experiments
97 the numbers of the cards and what each does to a first season, 98 each card on every weekday and on the second Saturday, 99 a second run and calendars with one to twelve cards, 100 each card alone for six seasons, 101 calendars for the balanced manager, 102 to 108 the tables 90 to 96 again with the rule on. `node src/runners/addendum13.ts` runs only these and puts them into `results/`. Run it after `addendum12.ts`, never before.

### Extra targets
135 to 138 are the brief's A1 to A4, 139 to 141 its B1 to B3, and 142 and 143 the two warnings of B4. 144 to 171 are targets 113 to 134 measured again with the rule on, one for each. The older rows stay.

## Addendum 14: game stalls with books of their own (December 31)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-14-games.md`. This section says how the simulation does it. One switch, `balance.games`, off in the simulation and part of `GAME_RULES`. **With it off every earlier file must come out byte for byte the same,** and the tables of this addendum play it off and on over `RULES_BEFORE_GAMES`, the game's nine rules as they were. Its name is `GAMES_RULE` in `src/core/balance.ts` and is not in the type `BalanceSwitch` yet, for the reason that `calendar` was not. The code is in `src/core/games.ts` and the numbers are in `games` in `src/tunables.ts`. **Every number is a design choice, overseer's proposal of December 30.**

### O1. The stalls
`games.areas` has the stalls of the biggest carnival by ride area, in the order in which the page draws them. A carnival brings `max(1, round(rides / 55 x stalls in the list))` of each list, from the front.

| Carnival | Rides | midway-main (zone 2) | midway-small (zone 2) | little-acorn-land (zone 3) | In all |
|---|---|---|---|---|---|
| budget | 26 | 3 | 1 | 2 | 6 |
| regional | 40 | 4 | 2 | 3 | 9 |
| major | 55 | 6 | 3 | 4 | 13 |

A `GameStall` has its `kind`, its ride `area`, its `number` in that area from 1, the `zone`, and an `id` such as midway-main-1.

### O2. Plays
**Addendum 15 added the foot traffic to this formula, lets some guests who find a stall full try another, and set the numbers anew. See P1 to P3.**

For each hour, stall and guest segment:

    want = guests of the segment in the zone x rate[segment] x byHour[hour] x byWeather[weather]
           x pull[kind][segment] / (the pulls of all of today's stalls in that zone, for that segment)

- Guests who rest in the shade do not play, as they do not ride. In the hour of a closing show `want` is times `show.showSpend`, as for rides.
- A stall takes at most `places x 60 / minutes` plays an hour. What is over is lost. There are no lines.
- Nothing is played while a storm closes the grounds, in a closed zone, after the grounds close, or on the day after a ride accident, when the carnival stays shut.
- With fewer stalls than today's fair has, guests play less in all. A stall that is missing does not send its players to the others.

### O3. Money
`sales = plays x price`, `prizes = sales x prizes[kind]`, `crew = hours staffed x crew[kind] x staff.wage`, `fairShare = sales x midway.fairShare`, and `keeps`, the carnival's, is what is left and may be below zero. A crew is paid for every hour in which its zone is open, a storm among them. Plays and dollars are not rounded.

`revenue.games` is the sum of `fairShare`. It is new income: no ride, stand, guest, score or evening knows of the stalls.

### O4. The books
`DayResult.games` has a `StallDay` for every stall and `SeasonResult.games` a `StallSeason`, both in the order of `gameStalls(state)`. `stallsSoFar(day)` reads a day in progress, `stallHour(stall, hour)` one hour of a day, and `stallSeason(days)` any number of days.

### O5. A show after the grounds have closed
With the rule on, a closing show that is still booked is called off when the grounds close before its hour or every zone is closed, whatever did it. The day then says `cancelled` and pays `show.cancelShare` of the show and the whole traffic crew, as for rain. Without the rule only an earlier closing hour set by the player does that.

### Extra experiments
109 the kinds, 110 the stalls of each carnival, 111 all stalls in a first season, 112 by kind, 113 by stall, 114 by hour, 115 shows called off because the crowd was sent home, 116 the goals of Addenda 12 and 13 again with the rule on. `node src/runners/addendum14.ts` runs only these and puts them into `results/`. Run it after `addendum13.ts`, never before.

### Extra targets
172 to 175 are the brief's G1 to G4. G5 is table 116 and has no rows in `targets.csv`, so that the long test of the goals does not play them once more.

## Addendum 15: game stalls that get full, and differ by where they stand (December 31)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-15-stalls-full.md`. There is no new switch: this changes the numbers of `balance.games`, which is on in the game, and adds two things to it. With the switch off nothing has moved. A first season differs in the stalls, their line and the totals that hold it, and in nothing else. The code is in `src/core/games.ts` and the numbers are in `games` in `src/tunables.ts`.

### P1. Foot traffic
`games.traffic` has a number for each of the 13 stalls by `id`, 1 for a usual one. A stall's wish to play is that of O2 times its traffic:

    want[segment] = guests x rate x byHour x byWeather x pull[kind][segment] x traffic[stall]
                    / (the pulls of all of today's stalls in that zone, for that segment)

The traffic is not in the lower half. So a stall that moves to a busier place gains players, and the others keep theirs.

The numbers come from the map. `node src/runners/foot_traffic.ts` reads the page's own layout and prints, for each stall,

    traffic = 1 x 0.5^((metres to the middle of the main walk - 10) / 15), halved behind a row of food stands
            + 0.5 x 0.5^(metres to the nearest wristband hut / 40)
            + 0.5 x (radius of a ride / radius of the biggest) x 0.5^(metres to the edge of that ride / 20), for the ride that gives the most

rounded to 0.05. A food stand hides a stall when it is within 10 m of the straight line from the walk to the stall. The weights are `PASSING` in that file. A test fails when the map and the numbers no longer agree. The simulation itself never reads the map.

### P2. Guests who find a stall full
1. Every stall takes its own guests first, up to `places x 60 / minutes` plays.
2. Of those it turns away, `games.tryNext` (half) try one other stall of the same zone that still has room. By segment, they are split by pull x traffic, as everybody is.
3. If that stall fills up, the ones over its room walk on. Nobody tries a third.

`lost` is what is left: plays wanted at a full stall and played nowhere. A stall that these guests fill up counts as full for the hour.

### P3. The numbers
The rates, the evening hours of `byHour`, the minutes a round of every kind, the places of two and the pull of two are new. Prices, prizes, crews and the fair's share are not. Table 117 has them before and now. The water race and the pony dash keep 10 and 7 places, which the page draws as lanes.

### P4. The books
Every field is as it was. New: `traffic` on a `GameStall`, and `wentOn` and `cameOver` beside `lost` on a `StallDay`, a `StallSeason`, in `byHour` and in `stallHour`. `wentOn` is plays wanted here and played at another stall. `cameOver` is plays here by guests who found another stall full, and is part of `plays`. In a zone the two add up to the same in every hour, and plays wanted at a stall by those who came to it first are `plays + lost + wentOn - cameOver`.

### Extra experiments
117 the kinds before and now, 118 the foot traffic from the map, 119 a fair's stalls before and now, 120 how each kind fills, 121 every stall, 122 full stalls by the hour on Saturdays and the Tuesday, 123 two of a kind in one zone, 124 two of a kind anywhere, 125 sales of every stall before and now, 126 the goals of table 116 again. `node src/runners/addendum15.ts` runs only these and puts them into `results/`. Run it after `addendum14.ts`, never before.

### Extra targets
176 to 185 are the brief's F1 to F7, and part 4 of the long test of the goals. F8 is table 126 and has no rows in `targets.csv`. Rows 172a, 172b and 172d, the sizes that Addendum 14 asked for, are missed on purpose and are listed in `KNOWN_MISSES`: 182a, 182b and 177a take their place.

## Addendum 16: restrooms and shade that count at today's fair (December 31)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-16-todays-grounds.md`. This section says how the simulation does it. One switch, `balance.todaysGrounds`, off in the simulation and part of `GAME_RULES`. **With it off every earlier file must come out byte for byte the same,** and the tables of this addendum play it off and on over `RULES_BEFORE_TODAYS_GROUNDS`, the game's ten rules as they were. Its name is `TODAYS_GROUNDS_RULE` in `src/core/balance.ts`. The numbers are in `todaysGrounds` in `src/tunables.ts`. **Every one is a design choice.**

### Q1. The rule
`todaysGrounds(state)` in `src/core/grounds.ts` says whether it acts: the fair started as `today` and the switch is on. Then `newFair` switches on the parts in `todaysGrounds.parts`, restrooms and shade, whatever `grounds` asks for, and shuts the buildings in `todaysGrounds.shut`, of which there are none. The other three parts follow `grounds` as before. At a fair that started as `rundown` the switch does nothing, because both parts count there already.

**Nothing is paid for twice.** Today's fair was tuned to real figures before the two parts counted, so it had its attendants and its shade already. The designer decided on December 31, 2026 to correct it for that first. With the switch on, the wages of `todaysGrounds.onPayroll` attendants, a full crew of 46 every day, come off the line `wages` of the season, whoever works in the restrooms now, and the line `restrooms` has what the player pays. And every day's score starts `todaysGrounds.startsAt` points higher, 1.2, which is what the new lines and the shade take from the balanced manager's first season on standard.

From there on F1 and F5 hold as they stand: the same visits, lines, walks, patience, attendants, units and rents, and the same shade, seeking and resting. No number of theirs is another one. So:

- the two satisfaction lines `restroomLines` and `restroomCondition` are there, and can only take points off;
- attendants and units are on the cost line `restrooms`, and the usual full crew of the default settings is paid now;
- a restroom without water (N in Addendum 9) and one damaged overnight (Addendum 11) take a building away there too, until they are fixed;
- trees can be planted in winter.

### Q2. What the fair has
23 buildings of 23, by zone 3, 0, 0, 3, 15 and 2. A building has no state of its own from season to season: each starts the day clean. The shade is `shade.value` and `shade.places` as they are. With its park project done the park has all 4,500 places, where the run-down fair has 2,250.

### Q3. The managers
`todaysGrounds.plans` has `units` by zone, `attendants` in people for Monday to Friday and for weekends, the zones to plant with `trees`, and a `reserve`. A policy keeps attendants as a share of a full crew, so they are divided by `restroomPlan(state, policy).complement`, 46 here.

| Manager | Units | Attendants, weekdays and weekends | Trees |
|---|---|---|---|
| balanced, and no security | 0, 20, 20, 5, 0, 0 | 46 and 55 | Food Row, Gate Plaza, Midway, one a winter |
| cautious | 0, 5, 5, 0, 0, 0 | 46 and 46 | none |
| greedy | none | none | none |
| default settings | none | 46 and 46, as before | none |

A zone is planted when `cash - shade.trees.price >= reserve + loan payment`. Everywhere else, and without the switch, the managers do what they always did.

### Extra experiments
127 what the fair has by zone, 128 the plans, 129 a first season with the rule and without it, 130 what each part costs, 131 the waits, 132 a hot Saturday with the shade and without it, 133 the managers, 134 six seasons, 135 the plans that were weighed, 136 the goals of Addenda 12 and 13 that speak of today's fair again. `node src/runners/addendum16.ts` runs only these and puts them into `results/`. Run it after `addendum14.ts`, never before.

### Extra targets
186 to 192 are the brief's T1 to T6. T7 is table 136 and has no rows in `targets.csv`. The goals are part 5 of the long test. Part 4 is kept for Addendum 15.

## Addendum 17: overcharging and hard that bite again (January 1)

The designer's words, the measurements and the reasons are in `../design/balance/addendum-17-hard-again.md`. This section says how the simulation does it. One switch, `balance.levelsAgain`, off in the simulation and part of `GAME_RULES`. **With it off every earlier file must come out byte for byte the same,** and the tables of this addendum play it off and on over `RULES_BEFORE_LEVELS_AGAIN`, the game's rules as they were. Its name is `LEVELS_AGAIN_RULE` in `src/core/balance.ts` and is not in the type `BalanceSwitch` yet, because the game keeps a sentence for every name in that type.

### R1. The rule
There is no new rule of the fair. `levelOf(state)` reads the numbers of section M. With the switch on, those named in `levelsAgain` in `src/tunables.ts` stand in for the ones in `levels`:

| Level | Number | In `levels` | In `levelsAgain` |
|---|---|---|---|
| standard | `stayHome` | 1 | 1.2 |
| hard | `stayHome` | 2.8 | 2.9 |
| hard | `interest` | 0.04 | 0.06 |
| hard | `breakdowns` | 1.4 | 1.8 |

Easy has none. So on standard the extra slope of K2 is `overcharge.steeper x 1.2`, the lender asks 14% a year on hard, and rides there are down 1.8 times as much of the time as on standard.

`newFair` reads the numbers before the fair is made, so the first loan payment is drawn up with the new interest. A fair that an experiment plays with only some numbers of a level (`levelOnly`) takes the rest from standard as it is under the same switch.

### R2. Who meets it
- An honest manager at the run-down fair on standard never passes the grace of K1, so nothing of his moves.
- At today's fair on standard the rule of K2 acts only when the name is under `overcharge.trusted`. The balanced manager holds a price 50 cents over the worth there, so a few of his runs move by next to nothing.
- On hard every run moves, through the loan and the rides.

### Extra experiments
137 the numbers, 138 the managers over ten seasons, 139 overcharging at the run-down fair on standard, on the twelve forecast fairs and on more seeds, 140 overcharging on hard in a first season, 141 the goals of Addenda 12 and 13 again. `node src/runners/addendum17.ts` runs only these and puts them into `results/`, in pieces that its first lines explain. Run it after `addendum16.ts`, never before.

### Extra targets
193 is the forecast and the loss of about $1.0M, 194 a tenth over on hard, 195 how hard hard is, 196 to 198 what stays as it was, 199 the older runs, 200 hard against standard, which takes the place of 117 and 151: the designer set it to about five times on January 1, 2027. Table 141 has no rows in `targets.csv`. The goals are part 6 of the long test.
