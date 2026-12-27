# Ohio State Fair daily programming, 2026 (July 29 to August 9)

Checked December 27, 2026. All facts are 2026 unless marked. Data file: `ohio_daily_events_2026.csv` (1,817 rows).

## Sources

1. 2026 Daily Schedules PDF, linked from the events page: https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/web_dailyschedules.pdf
2. Events page, Past Events view: https://www.ohiostatefair.com/events
3. Special days: https://ohiostatefair.com/p/visit/special-days
4. Attractions: https://www.ohiostatefair.com/p/entertainment/attractions
5. Hours and prices: https://www.ohiostatefair.com/p/visit/pricing-hours
6. Free live music: https://www.ohiostatefair.com/p/entertainment/free-live-music
7. 2026 results (WYSU, Aug 13): https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold

## Coverage and accuracy

- All 12 days were read from the PDF. A page-reading tool (a small model) transcribed it day by day, and I encoded the result into the CSV by hand.
- The events page loaded August 5 to 9 only (Friday showed 112 entries, Saturday 125, Sunday 107). I spot-checked sheep barn, beef arena, stage music and contest entries against it. This was not a line-by-line check. July 29 to August 4 rest on the PDF alone.
- The CSV is complete enough for design work. Check any single row against the PDF before quoting it.
- A row is one listing on one date at one start time. All-day exhibits, booths, rides and roaming acts each count once per day, so the CSV holds more rows than the events page.
- Categories are my own grouping, not the site's filters. "ticketed" means an extra concert or rodeo ticket. "paid" means a ride, food or shopping purchase.
- Known gaps: August 6 camel rides, shuttle and museum truck rows are missing. August 7 has no camel ride or shuttle row. Ride hours for August 1, 6 and 9 (Kiddieland and Midway) come from the hours page. Four Voinovich entries the transcription put on August 6 were August 5 repeats and are left out. ASL-interpreted markers were not captured. The flag raising is labeled daily but rows exist only for July 29 and August 9.

## Event kinds and counts

| Kind | Typical day (median) | Range | Rows, 12 days | Distinct names |
|---|---|---|---|---|
| Stage and roaming entertainment | 28 | 27 to 30 | 336 | 27 |
| Free music, band and choir | 22 | 15 to 28 | 260 | 41 |
| Exhibits and displays | 18 | 17 to 18 | 215 | 19 |
| Livestock and equine competition | 13 | 4 to 20 | 148 | 127 |
| Animal shows and attractions | 12 | 10 to 15 | 146 | 14 |
| Hands-on activities | 11 | 10 to 11 | 130 | 11 |
| Education and agency booths | 10 | 7 to 13 | 115 | 51 |
| Sponsor and vendor booths | 9 | 7 to 12 | 108 | 22 |
| Demonstrations | 5 | 2 to 7 | 63 | 9 |
| Food and drink | 5 | 5 | 60 | 5 |
| Services (shuttles, first aid, quiet room) | 5 | 4 to 6 | 59 | 6 |
| Rides (areas, not individual rides) | 4 | 4 | 48 | 4 |
| Ceremony and civic | 4 | 2 to 6 | 41 | 18 |
| Public contests and judging | 3 | 1 to 6 | 39 | 33 |
| Shopping | 3 | 3 to 4 | 37 | 4 |
| Headline concerts | 1 | 0 to 2 | 12 | 12 |

About 150 rows a day (133 to 168). Only 11 rows are ticketed and 154 are paid. The rest come with admission.

## Real examples

| Kind | Name | Days | Time | Where | Cost |
|---|---|---|---|---|---|
| Animal | Pig Races | Daily | 11:30, 1:30, 3:30, 5:30; also 7:30 on Aug 1, 2, 8 | The Barnyard | Free |
| Animal | Petting Zoo | Daily | 10 a.m. to 10 p.m. | The Barnyard | Free |
| Animal | The Paul Bunyan Lumberjack Show (a performance, grouped here by venue) | Daily | Noon, 2, plus a late show on most days | Natural Resources Park | Free |
| Animal | K-9s for Conservation | Most days | Late morning or 1 p.m. | Natural Resources Park | Free |
| Stage | Hilarious Hypnotist - Ron Diamond | Daily | Usually 6 and 8:30 | Cardinal Stage | Free |
| Stage | Comedy Farm Magic Review | Daily | 12:30, 2:30, 4:30 | Town Square Amphitheater Stage | Free |
| Stage | Cup Guy - Comedy Stunts | Daily | Early afternoon, twice (once Aug 9) | WorkIt Health Gazebo Stage | Free |
| Roaming | Amazing Giants, Rock-It the Robot, Zoltar, George Washington | Daily | No set time | Roaming | Free |
| Music | Salsa Steel | Daily | 11:30, 1:30, 3:30 | Town Square | Free |
| Music | BOOM! Percussion Hype Group | Daily | 5:30, 7, 8:30 | Town Square | Free |
| Band and choir | All-Ohio State Fair Band, All-Ohio State Fair Youth Choir | Daily | Short sets that move around the grounds | Stages, lawns, gates, midway | Free |
| Concert | Styx with Don Felder | Jul 29 | 7 p.m. | WCOL Celeste Center | Ticket |
| Concert | "Weird Al" Yankovic | Aug 5 | 7 p.m. | WCOL Celeste Center | Ticket |
| Concert | Tusk (Fleetwood Mac tribute) | Aug 6 | 7 p.m. | WCOL Celeste Center | Free |
| Demonstration | Glassblowing | Daily | 1 to 7 p.m. | Outside Cox Fine Arts Center | Free |
| Demonstration | Sheep Shearing Demonstration | Several days | Usually 1 p.m. | Brown Sheep Building | Free |
| Demonstration | Agriculture & Cooking Demonstration | Daily | Two or three afternoon slots | Ohio Agriculture Center | Free |
| Exhibit | Butter cow, calf and sculptures | Daily | 9 to 9 (to 6 on Aug 9) | Dairy Building | Free |
| Hands-on | Milk-a-Cow | Daily | 10 to 4 | OVMA Animal Life & Learning Center | Free |
| Hands-on | Agri-Golf | Daily | 11 to 7 | Machinery Social Hall | Free |
| Livestock | Junior Market Lamb Show | Jul 29 | 8 a.m. | Brown Sheep Building | Free |
| Livestock | Beef - Ronald McDonald House Charity Celebrity Steer Show | Aug 5 | 4 p.m. | Voinovich Livestock & Trade Center | Free |
| Ride | Ohio Lottery SkyGlider, Ohio Children's Carousel | Daily | 9 a.m. to 9 or 10 p.m. | Own sites | Paid |

Headline lineup: Styx (Jul 29), Be Like Blippi Tour (30), S.O.S. Band / Dazz Band (31), Alison Krauss & Union Station (Aug 1), Sammy Kershaw (2), for KING + COUNTRY (3), Nelly (4, plus a free tribute at 1 p.m.), "Weird Al" (5), Tusk (6), Bailey Zimmerman (7), Blues Traveler / Gin Blossoms with Spin Doctors (8). August 9 has the free band and choir show and the Sale of Champions instead.

## Repeating and one-off events

**Repeats daily:** pig races, petting zoo, lumberjack show, band and choir, Town Square's three acts (nine sets in a fixed rotation), gazebo comedy and music, Cardinal Stage hypnotist and juggler, roaming acts, butter cow, glassblowing, Milk-a-Cow, Kids Hobby Horse Races, Pledge of Allegiance (10:30), rides and shopping. 71 names appear on all 12 days.

**Rotates in blocks:** acts change partway through the fair. Spoon Man and Ran'D Shine play early days, John Higby and Jason D'Vaude later ones. Machinery Social Hall bands change about every three days. Livestock moves through species by day.

**Happens once:**
- Fair Opening Ceremony and Ohio Showcase Building Grand Opening (Jul 29, 10 a.m.)
- Sale of Champions Livestock Auction (Aug 9, 1 p.m.)
- Youth Arts Award Ceremony (Aug 9, 4 p.m.)
- Rough E Rodeo (Aug 8, 6 p.m., ticket)
- Most contests, breed shows and headline concerts

Note a conflict: the attractions page gives weekday pig races as 12:30, 2:30, 4:30 and 6:30. The daily schedule and events page show 11:30 to 5:30. I used the daily schedule.

## Evening and closing time

**I found no fireworks, drone show, parade or other nightly closing event at the 2026 Ohio State Fair.** The words firework, drone, parade, laser, pyrotechnic, closing and finale do not appear in the daily schedule PDF. The attractions, special days and history pages and the news stories I read mention none. I did not read the 2025 schedule, so I cannot speak for earlier years beyond saying my searches turned up nothing.

How a day actually ends:
- Last stage sets start around 8 to 8:30 p.m. (gazebo act 8:00, hypnotist and BOOM! 8:30).
- A headline concert starts 6:30 to 7:30 on most nights.
- Gates close at 9 p.m. Rides run to 11 p.m. ([hours page](https://www.ohiostatefair.com/p/visit/pricing-hours)).
- On August 9 gates close at 6 p.m. and rides at 9 p.m.

At other fairs:
- State Fair of Texas, 2026: a nightly Starlight Parade at 7:15 and Illumination Sensation at 7:30, both with fireworks, plus a three-night drone show ([D Magazine](https://www.dmagazine.com/arts-entertainment/2026/09/state-fair-of-texas-free-shows-attractions/)).
- New York State Fair: closing-night fireworks on September 7, 2026 at about 8 p.m. ([event page](https://nysfair.ny.gov/event/closing-night-fireworks/)).
- Nebraska State Fair: a free fireworks and drone show around 10 p.m. after the concert. The page showed 2027 dates and a placeholder event date ([event page](https://www.statefair.org/events/category/series/stars-and-stripes-fireworks-and-drone-show/grounds-wide/)).
- Iowa State Fair, 2025: drone shows after grandstand concerts on consecutive nights ([Iowa PBS](https://www.iowapbs.org/shows/fair/clip/13099/drones-light-night-iowa-state-fair)).

## Contests involving the public

| Contest | Day and time | Where |
|---|---|---|
| Tablescaping | Jul 29, 10 to noon | Kasich Hall |
| Cookie Competition | Jul 29 and Aug 3, 2 to 4 | Kasich Hall |
| Cake Competition | Jul 30, 11 | Kasich Hall |
| Pie Competition | Jul 31, 11 (pie crust demo at 2) | Kasich Hall |
| Plein Air Painting | Jul 29 to 31, 10 to 5 | Cox Fine Arts Center |
| Live Mural Competition | Jul 31; awards Aug 2 | Cox Fine Arts Center |
| Baton Competition | Aug 2, 10 | Kasich Hall |
| Ohio Pork Council Rib-Off | Aug 4, 11:30 | Central Park |
| Free Corn Eating Competition | Aug 6, noon | Kasich Hall |
| Rabbit Costume Contest | Aug 6, 3 | Rabbit & Poultry Pavilion |
| Llama and Alpaca Costume Contest | Jul 29, 6 | Taft Coliseum |
| AmeriCheer Competition | Aug 8, 10:30 to 3 | Kasich Hall |
| Chili Cook-Off | Aug 8, 11 to 5 | Kasich Hall |

Also: 4-H judging every day, livestock shows most days, and People's Choice voting for Fine Arts, Creative Arts and Youth Arts that any visitor can join. I saw no general talent show. I did not check entry rules or fees.

## Special days

From the [special days page](https://ohiostatefair.com/p/visit/special-days):

| Date | Day | Offer |
|---|---|---|
| Jul 29 | Opening Day | $2 rides at participating kids' attractions, 11 to 2; live TV |
| Jul 30 | Sensory Friendly Morning, WOSU Kids Day, $3 Thursday | Quieter rides 9 to 2; kids' characters; $3 small menu items |
| Jul 31 | Mental Health Day | State behavioral health resources |
| Aug 1 | Molina Healthcare Day | Health coverage information and giveaways |
| Aug 2 | Veterans & Military Day | Free admission with ID |
| Aug 3 | Family Discount Day | $10 adults, kids 12 and under free, $20 wristbands until 5 |
| Aug 4 | Senior Day | Free senior ticket, health screenings, free tribute concert |
| Aug 6 | College Student Day, $3 Thursday | $10 admission with student ID |
| Aug 7 | Telhio and Ronald McDonald House Charities Day | Donate household items for a buy-one-get-one ticket |
| Aug 8 | Donate Life Ohio Day | Donor information; no discount listed |

The schedule PDF appears to label August 5 as Senior Day too. The special days page says August 4, which I used.

Standard 2026 gate prices: adults $13, youth and seniors $10, age 5 and under free, parking $10, ride wristband $38.

## Busiest hours and venues

Counting the 838 rows with a start time and no long all-day span:

| Hour | Starts | Hour | Starts |
|---|---|---|---|
| 8 a.m. | 23 | 2 p.m. | 90 |
| 9 a.m. | 48 | 3 p.m. | 87 |
| 10 a.m. | 50 | 4 p.m. | 56 |
| 11 a.m. | 84 | 5 p.m. | 74 |
| Noon | 68 | 6 p.m. | 65 |
| 1 p.m. | **101** | 7 p.m. | 55 |
| | | 8 p.m. | 36 |

Peak is 1 to 3 p.m. Mornings belong to livestock. This counts scheduled starts, not crowd size.

Busiest venues by timed rows: WorkIt Health Gazebo Stage (126), Town Square Amphitheater Stage (108), Natural Resources Park (105), Cardinal Stage (100), The Barnyard (51), Brown Sheep Building (47), Ohio Agriculture Center (39), Taft Coliseum (38).

## 2026 results, for tuning

[WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold) reported 1,025,190 visitors (up 5.8%), more than $3.3 million in midway revenue, $9.2 million in concessions and $396,500 at the Sale of Champions.

## My proposals for the game (not facts)

Costs and effects below are relative design values, not real fair figures.

### Event slots by type

| Card | Player schedules | Cost | Draws | Crowd effect |
|---|---|---|---|---|
| Stage act | Stage, 30-minute sets, how many per day | Low | Adults, families | Holds people near food; a gap empties the area |
| Roaming act | How many on the grounds | Low | Everyone | Moves to long lines and lowers wait anger |
| Animal show | Fixed times in the barn or park | Medium | Kids, families | Pulse of arrivals 15 minutes early |
| Livestock show | Species by day | Medium, needs barns and cleanup | Exhibitor families, morning | Brings guests before the midway matters |
| Contest | Day, hall, prize money | Prize plus judge | Entrants and their friends | One-day spike, local news reputation |
| Hands-on and exhibits | Placed once | Upkeep | Families | Cool indoor buildings soak up crowds on hot days |
| Sponsor booth | Sell the space | Pays you | Little | Too many lowers satisfaction |
| Concert | One act a night, ticket price | High fee | Act's fan group | Fills the arena, then dumps a crowd at once |

### Best five ideas

1. **Stagger the clock.** The real fair offsets its stages (pig races on the half hour, Town Square rotating three acts). Let the player drag set times on a timeline. Overlaps split audiences; good offsets pull crowds past vendors.
2. **Themed day cards.** Pick one per day, each with a price change and a crowd mix: Family Discount, Senior, Veterans, $3 Thursday, Sensory Friendly Morning. Cheap days raise attendance and lower gate income.
3. **A day with a shape.** Livestock at opening, shows peaking early afternoon, concert at 7, rides late. Guests leave when nothing interests them, so the player covers the dead spots.
4. **Buy a closing show.** See below.
5. **The finale auction.** Sale of Champions on the last day: livestock you supported all week sells to sponsors, with the total driven by your sponsor relations. It gives the season a payoff and sends money to youth exhibitors, which boosts reputation.

### Would fireworks raise satisfaction?

As a game rule, yes. I found no real data either way, and the Ohio fair had no nightly show in what I read, so this is a design choice.

- **Effect:** a satisfaction bonus for every guest still on site at show time, plus better next-day word of mouth.
- **Draw:** guests stay later and buy one more meal or ride.
- **Cost:** a high fee per night, more security and cleanup, and a mass exit that jams gates and parking.
- **Risk:** rain or high wind cancels it, and a cancelled advertised show costs more goodwill than no show. Noise upsets livestock, which lowers exhibitor happiness unless the launch site is far from barns.
- **Choices:** none, weekends only, nightly, or a drone show (higher price, no noise penalty, sponsor logos for income).
- **Balance:** shrink the bonus if it runs every night, and time it against the 9 p.m. gate close so it competes with late ride sales.
