# Ohio State Fair and North Carolina State Fair: attractions, rides and vendors (2026 season)

Companion data files in this folder (all have a header row):
- `ohio_rides.csv` (64 rows: 55 Talley rides on the 2026 list, plus permanent rides and paid attractions)
- `ohio_food_vendors.csv` (77 rows: the 64-vendor 2026 $3 Thursday roster plus food hall, Taste of Ohio Cafe and new-food vendors)
- `ohio_new_foods_2026.csv` (29 items with vendor)
- `north_carolina_rides.csv` (31 rows, partial: fixed rides plus every midway ride named in public sources)
- `north_carolina_food_vendors.csv` (108 rows: 50 vendors on the 2026 new-food map, 34 Got to Be NC Pavilion vendors, icons, departures, 2025 extras)
- `north_carolina_new_foods_2026.csv` (76 item names from the official 2026 list)

Method note: the fair sites could only be read through a fetch tool that returns a model-written reading of each page, not raw HTML. Rosters below were transcribed from those readings. Spot-check names against the listed URLs before they ship as game data.

## Ohio State Fair: basic facts

### Takeaway
The 171st Ohio State Fair ran 12 days (July 29 to Aug. 9, 2026) on the 360-acre Ohio Expo Center in Columbus and set an attendance record of 1,025,190, the first fair on the fully rebuilt grounds. Gate admission was $13 adult, parking $10, and a ride-all-day wristband $38.

### Cited Findings
- Venue: Ohio Expo Center and State Fairgrounds, 717 E. 17th Ave., Columbus, OH 43211 - [Talley Amusements event page](https://talleyamusements.com/event/2026-ohio-state-fair/)
- Grounds: 360 acres; the site has hosted the fair since 1886 and started at just over 100 acres - [Ohio Expo Center Expo 2050 page](https://ohioexpocenter.com/expo2050); [Official history](https://www.ohiostatefair.com/p/about-us/our-history)
- 2026 dates: July 29 to Aug. 9, 2026, 12 days, billed as the 171st fair - [Ideastream](https://www.ideastream.org/2025-08-06/attendance-off-slightly-at-2025-ohio-state-fair-but-sales-of-champions-was-up-big); [WVXU](https://www.wvxu.org/2026-07-30/dewine-eats-rides-his-way-through-final-ohio-state-fair-as-governor)
- 2027 dates: July 28 to Aug. 8, 2027 - [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold)
- Attendance 2026: 1,025,190, up 5.8% on 2025 and 2% over the old record - [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold); [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/08/13/ohio-state-fair-sees-recording-breaking-results-for-2026)
- Attendance 2025: 969,082. Attendance 2024: 988,859. The second Saturday of 2025 set a one-day record of more than 150,000 - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- Attendance 2023: 1,006,228 (the record until 2026) - [Ideastream](https://www.ideastream.org/2025-08-06/attendance-off-slightly-at-2025-ohio-state-fair-but-sales-of-champions-was-up-big)
- Older attendance for balancing: 2015: 982,305; 2016: 921,214; 2017: 801,031; 2018: 908,306; old single-day record 115,288 (July 28, 2013) - [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)
- 2026 spending records: midway more than $3.3 million (up 8.4%) and concessions $9.2 million (up 12.6%) - [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/08/13/ohio-state-fair-sees-recording-breaking-results-for-2026)
- Ticket buyers came from all 50 states and 23 other countries - [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold)
- 2026 gate admission: adults 13 to 59 $13; youth 6 to 12 $10; seniors 60+ $10; 5 and under free; veterans, military and first responders free with ID. Advance: $9 single, $24 three-day, $84 twelve-day - [Official pricing and hours](https://www.ohiostatefair.com/p/visit/pricing-hours)
- 2025 gate admission for comparison: $12 adult, $10 youth and senior; wristband $37 - [Yahoo/Dispatch 2025 guide](https://www.yahoo.com/news/articles/2025-ohio-state-fair-kicks-125742171.html)
- Parking: $10 in the main lots north of the Cardinal Gate - [Official pricing and hours](https://www.ohiostatefair.com/p/visit/pricing-hours)
- Hours: gates open 7 a.m.; most vendors and activities run 10 a.m. to 9 p.m. weekdays and 9 a.m. to 9 p.m. weekends; guests must exit by 11 p.m.; midway runs 11 a.m. to 11 p.m. weekdays and 10 a.m. to 11 p.m. weekends - [Official pricing and hours](https://www.ohiostatefair.com/p/visit/pricing-hours)
- About 80% of fairgoers enter through the north (Cardinal) gate, rebuilt in 2025 with a security screening canopy and permanent ticket booths; an abandoned armory became an 850-space lot in 2024 - [Ohio Expo Center Expo 2050 page](https://ohioexpocenter.com/expo2050)
- The $460 million Expo 2050 rebuild finished for 2026: two new buildings, four renovated, new Town Square, carousel, gate and underground utilities - [WOSU](https://www.wosu.org/2026-07-22/460m-overhaul-of-ohio-state-fair-is-finished-in-time-for-2026)

### Inferences
- 2026 is the right baseline year for the Ohio map: it is the first season with the finished layout (Ohio Showcase Building, Ohio Agriculture Center, Town Square, carousel), and the 2024 and 2025 seasons were distorted by construction fencing.
- Per-capita spend in 2026 works out to roughly $9 in concessions and $3.20 on the midway per visitor ($9.2M and $3.3M over 1,025,190 visits). These are derived, not published.

### Gaps
- An ABC6 headline in search results says the fair drew "1.2 million visitors." Every other source, including the fair's own vendor page, gives 1,025,190. I did not open the ABC6 story; treat 1.2 million as an error or rounding.
- Daily attendance for 2026 was not found.

## Ohio State Fair: signature attractions and traditions

### Takeaway
Ohio's fixed icons are the butter cow (since 1903), the half-mile SkyGlider (1969), Smokey Bear and the 8-acre Natural Resources Park, the All-Ohio State Fair Band and Youth Choir, and the Sale of Champions. In 2026 they were joined by a permanent hand-carved carousel, the Ohio Showcase Building, the Ohio Agriculture Center and a new Town Square. The Giant Slide (opened 1969) does not appear in any 2026 official source I could read.

### Cited Findings
Butter cow and Dairy Building
- First butter cow and calf shown in 1903, sculpted by A.T. Shelton and Company; a new cow, calf and a themed "mystery" sculpture are made each year - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- More than 2,200 pounds of butter a year, layered over wood and steel frames; the display cooler is held at 45 F in the middle of the Dairy Building - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- Sculpting time: about 400 hours for 2026 (365 in the cooler) on one part of the page, "upwards of 500 hours" on another; the 2018 display took 500 hours - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow); [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)
- About 500,000 people a year visit the Dairy Building; presented by the American Dairy Association Mideast - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- 2026 display: America 250 theme, with the cow and calf in butter hard hats beside three life-size butter construction workers, a nod to the rebuild - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- Past themes include Neil Armstrong, John Glenn, Jack Nicklaus, Dave Thomas, Darth Vader, Furby, Mr. Monopoly, the Liberty Bell, the Apollo 11 landing and A Christmas Story - [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- The Dairy Products Building (built 1925) was renovated for 2026 with air conditioning, public restrooms and the kitchen and butter cooler moved inside - [Ohio Expo Center Expo 2050 page](https://ohioexpocenter.com/expo2050); [Official butter cow page](https://www.ohiostatefair.com/p/entertainment/butter-cow)
- A public naming contest for the butter cow dates to the 1980s and was revived in 2014 - [Columbus Navigator](https://www.columbusnavigator.com/?p=6498)

Ohio Lottery SkyGlider
- A chairlift sky ride about half a mile long; first section built 1969, extended to 11th Avenue in 1984 - [Official rides page](https://ohiostatefair.com/p/visit/rides); [Official history](https://www.ohiostatefair.com/p/about-us/our-history)
- 2026 price $5 one-way, $8 round trip; runs 9 a.m. to 10 p.m.; boards in Kiddieland or near the Cardinal Gate; not covered by the midway wristband - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- Refurbished in 2019 with new chairs, a new braking system and permanent fencing at both ends - [Coasterpedia](https://coasterpedia.net/wiki/Sky_Glider_(Ohio_Expo_Center_&_State_Fairgrounds))
- More than 60,000 SkyGlider rides were recorded in 2025 - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)

Giant Slide
- Opened in 1969, the same year as the SkyGlider - [Official history](https://www.ohiostatefair.com/p/about-us/our-history)
- 144 feet long; riders climb 105 steps and come down on a burlap sack - [10TV (undated guide)](https://10tv.com/article/news/local/ohio-state-fair-rides-attractions/530-c7a61512-e642-475d-b62b-6ac4a5633b65); [Columbus Navigator](https://www.columbusnavigator.com/?p=6498)

Smokey Bear and Natural Resources Park
- A 14-foot animatronic Smokey (unveiled 2015) greets children by first name; Smokey has been at the fair since 1959; the fair calls him one of only two talking Smokey Bears in the country - [Official Smokey Bear page](https://www.ohiostatefair.com/p/entertainment/smokey-bear); [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- The ODNR Natural Resources Park covers 8 acres at the southeast corner, open 10 a.m. to 7 p.m., with a free kids' fishing pond (14 and under), kayak pond (50 in minimum, 300 lb maximum), archery, butterfly house, geological walk with a life-size Dunkleosteus ("The Dunk"), camping village, tall grass prairie, accessible playground and an amphitheater with free music and the lumberjack show - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- New in 2026 in the park: an aviary alongside the butterfly house - [Axios Columbus](https://www.axios.com/local/columbus/2026/07/27/ohio-state-fair-2026-guide-tickets-schedule)

All-Ohio State Fair Band and Youth Choir
- Band formed 1925 (centennial era), choir founded 1963; members are high school students from more than 125 schools - [Official band and choir page](https://ohiostatefair.com/p/get-involved/band--choir)
- About 200 musicians and about 200 singers - [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)
- The choir sings six to eight concerts a day and marches between sites; the band plays more than 65 pieces and ends each concert with "The Stars and Stripes Forever" - [Official band and choir page](https://ohiostatefair.com/p/get-involved/band--choir)
- Performance count: "nearly 200 performances" in 12 days on one page, "close to 90 concerts" on another - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions); [Official band and choir page](https://ohiostatefair.com/p/get-involved/band--choir)
- Free joint concert in the WCOL Celeste Center, Sunday Aug. 2, 2026, 1 p.m. - [Official free live music page](https://www.ohiostatefair.com/p/entertainment/free-live-music)

Sale of Champions
- Livestock auction first held in 1968 ($22,674); 2013 record $344,950 - [Official history](https://www.ohiostatefair.com/p/about-us/our-history)
- 2026: $396,500 total, with $267,500 going to the Virgil L. Strickler Youth Reserve Program - [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold)
- 2025: $498,000, against just over $260,000 in 2024 - [Ideastream](https://www.ideastream.org/2025-08-06/attendance-off-slightly-at-2025-ohio-state-fair-but-sales-of-champions-was-up-big)
- Held in the WCOL Celeste Center on the final Sunday at 1 p.m., free with admission - [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/03/03/ohio-state-fair-announces-additional-concerts)

New for 2026 (permanent)
- Ohio Children's Carousel: 32 hand-carved animals or chariots by Carousels and Carvings of Marion, with an accessible chariot and toddler seat; $3 per rider; 9 a.m. to 9 p.m. - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- Carousel figures include farm animals, two cardinals, the butter cow, the state fossil fish, a monarch, a bison and the governor's dog; about 26,000 rides were given in 2026 - [WVXU](https://www.wvxu.org/2026-07-30/dewine-eats-rides-his-way-through-final-ohio-state-fair-as-governor); [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold)
- Ohio Showcase Building: round glass building in the center of the grounds with a food hall (4,868 sq ft, six Ohio restaurants), a free "Shaping Ohio" exhibit with a 360-degree film and a full-size 1905 Wright Flyer III replica, and an upstairs room with a balcony - [Ohio Expo Center Expo 2050 page](https://ohioexpocenter.com/expo2050); [Official food hall announcement](https://www.ohiostatefair.com/p/about-us/news/ohio-showcase-building)
- The Showcase film runs 14 minutes and is narrated by Archie Griffin - [Axios Columbus](https://www.axios.com/local/columbus/2026/08/03/ohio-state-fair-new-buildings)
- Ohio Agriculture Center: 177,491 sq ft with a 100,760 sq ft hall; during the fair it holds the Taste of Ohio Cafe, the OVMA Animal Life and Learning Center (hatching chicks, cow milking 10 a.m. to 3 p.m.), the seven-zone imAGine Ag exhibit and the Ohio Proud Showcase - [Ohio Expo Center Expo 2050 page](https://ohioexpocenter.com/expo2050); [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Town Square: amphitheater, a play zone with slides built into the hillside and musical play equipment, and the Glacial Misting Park cooling area - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)

Other fixed places, shows and traditions
- The Barnyard: free petting zoo (more than 50 animals, including zebras and kangaroos, 10 a.m. to 10 p.m.) and pig races four to five times a day - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Lausche Youth Exploration Space: Tiny Town play village and the Monster Mural paint wall (Ohio Soybean Council) - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Cox Fine Arts Center: fine arts show and daily glassblowing, 1 to 7 p.m. - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Ohio History Center and Ohio Village sit next door, are included with admission, and are linked by a free shuttle from Kasich Hall - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- WCOL Celeste Center is the paid concert hall (opened 1991 on the old grandstand site). 2026 lineup: Styx with Don Felder (July 29), Blippi (July 30), S.O.S. Band and Dazz Band (July 31), Alison Krauss and Union Station (Aug. 1), Sammy Kershaw (Aug. 2), for KING + COUNTRY (Aug. 3), Nelly (Aug. 4), "Weird Al" Yankovic (Aug. 5), Bailey Zimmerman (Aug. 7), Gin Blossoms and Blues Traveler with Spin Doctors (Aug. 8) - [Official history](https://www.ohiostatefair.com/p/about-us/our-history); [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/03/03/ohio-state-fair-announces-additional-concerts)
- Advance concert tickets include fair admission - [Official concerts page](https://www.ohiostatefair.com/p/entertainment/concerts1)
- Livestock and show buildings on the 2026 map: Taft Coliseum (livestock shows and rodeo), Cooper Arena, Voinovich Livestock Center, O'Neill Swine Building, Gilligan Complex, Brown Sheep Building, Rabbit and Poultry Pavilion, Denny Hales Arena - [2026 fair map PDF](https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf)
- Map districts: Main Street, Livestock, Midway, Cardinal, Carousel, Town Square, Natural Resources Park, Central Park and Village. Stages: Cardinal Stage, Gazebo Stage, Town Square Amphitheater, ODNR Amphitheater - [2026 fair map PDF](https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf)
- Gates: Cardinal Gate (north), OHIO Gate on 11th Avenue (built 1966, rebuilt 2002), 17th Avenue Gate (east) - [2026 fair map PDF](https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf); [Official history](https://www.ohiostatefair.com/p/about-us/our-history)
- Recurring promotions: $3 Thursdays (every food vendor sells one small item for $3) and a sensory-friendly midway morning with lights and sound off - [Official food page](https://www.ohiostatefair.com/p/visit/food); [Official pricing and hours](https://www.ohiostatefair.com/p/visit/pricing-hours)
- Paid extras in 2026: camel rides $10, Beat the Bar hang challenge $10, Dueling Axes $10 for 10 throws, Walk on Water bubbles $12 - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Junior Fair (formed 1929) has more than 17,000 youth participants; competitions drew 42,769 entries in 2018 - [Wikipedia](https://en.wikipedia.org/wiki/Ohio_State_Fair); [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)

### Inferences
- The fixed-attraction set for the Ohio map should be built from the 2026 layout: Dairy Building with butter cow, SkyGlider line from Kiddieland to the Cardinal Gate, Natural Resources Park in the southeast corner, carousel near the south (OHIO) gate, Showcase Building in the center, Agriculture Center, Town Square, Celeste Center, livestock complex.
- The carousel and SkyGlider are fair-owned, separately ticketed rides (they do not accept the midway's Magic Money), which makes them natural "fair keeps 100%" income lines in the game.

### Gaps
- Giant Slide status in 2026 is unconfirmed. It is absent from the 2026 official rides page and from the text of the 2026 map, and no 2025 or 2026 news story I read mentions it. I found no source saying it was removed either. Its height, price and owner were not found. Confirm before making it a fixed attraction.
- Carousel price conflict: the official page says $3 per rider; one Axios story calls it free to ride.
- Dates for added butter sculptures conflict (1930s on the official history page, 1960s on Wikipedia).
- SkyGlider manufacturer, chair count and exact length in feet were not found. Celeste Center capacity was not found.
- The 2026 free stage schedule (Cardinal Stage, Gazebo Stage, strolling acts, parade) was no longer online; the entertainers page now shows a 2027 application form.

## Ohio State Fair: rides

### Takeaway
Talley Amusements (Texas, at Ohio since 2019) runs the Mountain Dew Midway and Kiddieland with "more than 60" rides; its 2026 Ohio page lists 55 by name with height limits, all in `ohio_rides.csv`. Fair-owned permanent rides are the SkyGlider and the new carousel. Rides are cashless: $38 wristband or tickets, three or more per ride.

### Cited Findings
- Operator: Talley Amusements, a fourth-generation family company from Texas that brings and runs all midway and Kiddieland rides; at the Ohio State Fair since 2019 - [Farm and Dairy](https://www.farmanddairy.com/?p=878396); [CarnivalWarehouse (2024)](https://carnivalwarehouse.com/newsserver/adam-heffron-takes-ohio-state-fair-s-helm-as-fair-implements-ambitious-renovation-project-1708905600)
- Ride count: "more than 60" on the official 2026 page; 65 in 2025 (31 on the main midway, 34 in Kiddieland) - [Official rides page](https://ohiostatefair.com/p/visit/rides); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- Talley's 2026 Ohio event page names 55 rides with height limits: Alien Abduction, Bear Affair, Big Kahuna, Bumper Boats, Century Wheel, Choo Choo Express, Defender, Downdraft, Dragons, Dune Buggy Jump, El Paso Train, Farm Tractors, Fast Trax Slide, Flying Elephants, Fun Slide, Gators, Groovy Bus, Hard Rock, Haunted House, Helicopters, Helix 360, Iron Dragon Coaster, Jukebox Fun House, Jumping Cycles, Jumping Jumbos, Kite Flyer, Mega Drop, Metro Maze, Monkey Maze, Monster Trucks, Orbitor, Orient Express, Quadzilla, Ring of Fire, Rock N Cars, Scorpion, Ships Ahoy, Skyliner, Spider, Spinout, Storm, Tea Cups, Thunder Fest, Tilt-A-Whirl, Tornado, Twister, Wacky Dog, Wacky Shack, Wave Swinger, Wet Boats, Windjammer, Winky the Whale, Zero Gravity, Zipper, Zumur - [Talley Amusements event page](https://talleyamusements.com/event/2026-ohio-state-fair/)
- Talley's own catalog tags each ride Thrill, Family or Kiddie (60 rides over four pages); those tags are in the CSV. Seven rides on the Ohio list are not in the catalog pages (Flying Elephants, Kite Flyer, Ring of Fire, Spinout, Storm, Windjammer, Winky the Whale) - [Talley ride catalog](https://talleyamusements.com/attraction-type/rides/)
- Height limits run from 32 in (Winky the Whale, Quadzilla with an adult) to 55 in (Defender) and 54 in (Mega Drop); several kiddie rides cap riders at 48 or 54 in - [Talley Amusements event page](https://talleyamusements.com/event/2026-ohio-state-fair/)
- Dark ride and funhouses on the list: Haunted House, Jukebox Fun House, Wacky Shack, Metro Maze, Monkey Maze. Coaster: Iron Dragon Coaster - [Talley Amusements event page](https://talleyamusements.com/event/2026-ohio-state-fair/)
- Top-grossing rides in 2025: Lamberink Giant Wheel, Fast Trax Slide, and Thunder Fest (a re-themed Wisdom Himalaya) - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- New in 2025: electric Bumper Boats on a 75-foot pool and the Scorpion (refurbished Tivoli; three arms of seven cars) - [Farm and Dairy](https://www.farmanddairy.com/?p=878396); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- Mega Drop was built in Italy for Talley and delivered by barge more than 20 years ago - [Farm and Dairy](https://www.farmanddairy.com/?p=878396)
- Kiddieland has mini coasters, a kiddie carousel and bumper boats - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- Pricing 2026: ride-all-day wristband $38 ($33 advance through July 28); single tickets sold on site, with every ride taking three or more - [Official pricing and hours](https://www.ohiostatefair.com/p/visit/pricing-hours)
- All rides and games are cashless on reloadable RFID "Magic Money" wristbands loaded at midway kiosks; the SkyGlider and carousel do not take Magic Money or the wristband - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- Midway revenue: more than $3.3 million in 2026; more than $3 million in 2025 - [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/08/13/ohio-state-fair-sees-recording-breaking-results-for-2026); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- Permanent, fair-owned rides: Ohio Lottery SkyGlider ($5 or $8) and Ohio Children's Carousel ($3) - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- Independent paid attraction in 2025: the Sling Shot (Hot Shot Thrill Rides), launching riders from 145-foot towers to about 200 feet - [Yahoo/Dispatch 2025 guide](https://www.yahoo.com/news/articles/2025-ohio-state-fair-kicks-125742171.html)
- State inspection: the Ohio Department of Agriculture inspects rides from setup through operation - [Farm and Dairy](https://www.farmanddairy.com/?p=878396)
- Historical price points: in 2019 the wristband was $25, tickets $1 each, the SkyGlider $3 one-way, and the fair had about 80 rides (about 40 midway, about 30 Kiddieland) - [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf); [10TV (undated guide)](https://10tv.com/article/news/local/ohio-state-fair-rides-attractions/530-c7a61512-e642-475d-b62b-6ac4a5633b65)

### Inferences
- The gap between "more than 60" and the 55 named rides probably reflects late additions or rides listed under a different name (the Giant Wheel, a top grosser in 2025, is in Talley's catalog but not on the 2026 list as retrieved).
- Applying Talley's tags to the 2026 list gives 22 thrill, 12 family, 14 kiddie and 7 untagged rides (most of the untagged look like small rides by name), a usable mix ratio for the game's ride catalog.

### Gaps
- No public source lists which rides were new for 2026.
- Per-ride ticket counts and the price of a single ticket in 2026 are not published online (only "three or more tickets").
- Manufacturer and model are sourced for only a handful of rides. Talley has a page per ride at https://talleyamusements.com/attraction/[ride-name]/ that may hold more.
- The Talley height PDF linked from the fair site is dated 2019.

## Ohio State Fair: food and drink vendors

### Takeaway
Ohio does not publish a web food finder; the complete food map lives only in the fair's mobile app. The best public roster is the official 2026 $3 Thursday list, which names 64 food vendors (every food contractor must take part), captured with extras in `ohio_food_vendors.csv`. The fair counted 134 food locations in 2025 and $9.2 million in concession sales in 2026.

### Cited Findings
- Counts: 134 food vendor locations in 2025; "about 350 vendors" selling concessions in another 2025 report; 195 food vendors in the 2019 media guide - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800); [Ideastream](https://www.ideastream.org/2025-08-06/attendance-off-slightly-at-2025-ohio-state-fair-but-sales-of-champions-was-up-big); [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)
- 2026 added more than 15 new vendors and more than 25 new items - [ABC6](https://abc6onyourside.com/news/local/columbus-ohio-state-fair-adds-new-vendors-25-new-foods-for-2026-run-catfish-on-a-stick-corn-dog-cream-puff-float-pork-belly-cone)
- The official food page names no vendors and points to the app for the full food location map - [Official food page](https://www.ohiostatefair.com/p/visit/food)
- 2026 $3 Thursday roster, 64 vendors (July 30 and Aug. 6): A & M Concessions, American Dairy Association, Backdraft Brews & Bites, Bailey Concessions, Berry Barn, Concessions by Cox, Dauby's Concessions, Der Dutchman Restaurant, Doogs Concessions, Dre's Place BBQ, Eaton Concessions, Foegen Concessions, Fork'et Me Not, Fresh Fruit Candy, Freund Family Foods, Fun Time Foods, GH Concessions, Glass City Pizzeria, Harvell Concessions, Hickory Tree Turkey BBQ, J and Y Sales, Jenks Concessions, Jim's Concessions, Jonathan and Kristen Baker, Kama'aina Grill, Keich Enterprises, Kernel Dave's Kettle Corn, Kolar Concessions, Lads Management, Maggie's Concessions, Marlow's Cheesesteaks, Martin's Fine Foods, Miller & Company Concessions, Molnar Concessions, Mr. Pork Belly, Natale's NY Style Pizza, Neffy's Concessions, North American Food Service, North Coast Concessions, Ohio Cattlemen's Association, Ohio Dots, Ohio Poultry Association, Old Time Concessions, Pickle Barrel Sirloin Tips, Polar Bear Concessions, Prowant Specialty Company, Russo Sausage, Rutana Concessions, Schmidt's of German Village, Spazz Dog Concessions, Staci's Sales, Sweet Shop, TDB Concessions, The Apple Cart, The Cheesecake Girl, The Cookie Jar, The Hangry Chicken, The Lewis Restaurant Group, The Nut Shack, Top Notch Concessions, Tracey Company, W.E. Enterprises, Whole World Inc./Dor-Lo Pizza, Wild Bill's Curly Fries - [Official $3 Thursdays page](https://www.ohiostatefair.com/p/visit/food/3-thursdays)
- Every food contractor must offer at least one $3 item on those Thursdays; drink-only stands are exempt, so the list misses beverage-only vendors - [Vendor manual (2026)](https://ohiostatefair.s3.amazonaws.com/rental/rental_manual.pdf)
- Ohio Showcase Building Food Hall (new 2026, 10 a.m. to 9 p.m., air-conditioned seating): Cheesecake Girl, Daisy's Fish Shack, Glass City Pizzeria, Marlow's Cheesesteaks, Schmidt's Sausage Haus, Sweet Carrot - [Official food hall announcement](https://www.ohiostatefair.com/p/about-us/news/ohio-showcase-building)
- Taste of Ohio Cafe (in the Ohio Agriculture Center), run by commodity groups: American Dairy Association Mideast (ice cream, milkshakes, Swiss cheese sandwiches), Ohio Cattlemen's Association (rib eye sandwiches, burgers), Ohio Pork Council (pork loin sandwiches, pork chop on a stick, barbecue pork), Ohio Poultry Association (breakfast from 8 a.m., chicken sandwiches, soup, deviled eggs), Ohio Sheep Improvement Association (lamb sandwiches, gyros); Ohio beer and wine also served - [Official Taste of Ohio article](https://www.ohiostatefair.com/p/about-us/news/taste-of-ohio-article)
- Other food zones on the 2026 map: WNCI Food Highway, Ohio Food Court, Schmidt's 1886 Restaurant, Bojangles, Machinery Social Hall (Ohio beer and wine), and a food court inside the Bricker MarketPlace (Mexican, Polish, Greek, Chinese, American, Italian) - [2026 fair map PDF](https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf); [Official shopping page](https://www.ohiostatefair.com/p/visit/shopping)
- 2026 new foods (29, with vendors, in `ohio_new_foods_2026.csv`): Biscoff Cookie Butter Frozen Cheesecake, Blueberry Pie Bingsu, Caribbean Jerk Cheesesteak, Catfish on a Stick, Churro Korean Corn Dog, Cracker Jack Sundae, Deep Fried Birria Taco, Dill Pickle Cashews and Pistachios, Dirty Lemonade, Dirty Sodas and Dirty Alanis, Dubai Chocolate Covered Strawberries, Fluffer Nutter Funnel Cake, Freedom Fries, Fresh Dipped Ice Cream Bar, Hot Blue Taki Fries, Inside Out Buckeye, Lemonade Floats, Matcha Lemonade, Nitro Frozen Lemonade, Nutella Pocket, Pick Me Hot Chicken Pizza, Pork Belly in a Cone, Root Beer Cream Puff, Spam Musubi, Star-Berry Cobbler Funnel Cake, Tanghulu, Tex-Mex Float, Mystery Flavor Deviled Eggs, Star Spangled Swirl - [Axios Columbus](https://www.axios.com/local/columbus/2026/07/13/2026-ohio-state-fair-new-foods-schmidts-cream-puff); [Columbus Navigator](https://www.columbusnavigator.com/?p=77682)
- Iconic stands: Schmidt's is described as the fair's longest-running vendor and has made a fair-exclusive cream puff flavor four years running (Root Beer in 2026, Caramel Apple in 2025); New Tea Blend has sold Jumbo Iced Tea since 1982 - [ABC6](https://abc6onyourside.com/news/local/columbus-ohio-state-fair-adds-new-vendors-25-new-foods-for-2026-run-catfish-on-a-stick-corn-dog-cream-puff-float-pork-belly-cone); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- 2026 unit sales at fair-contracted concessions: lemonades 93,677; fries 62,116; foods on a stick 46,631; deviled eggs 36,747; ice creams (American Dairy Association Mideast) 36,622; corn dogs 29,834; funnel cakes 18,940; bourbon chicken 13,788; cream puffs 9,949; turkey legs 9,273; mini donuts 8,281 - [WYSU](https://wysu.org/ohio-news/2026-08-13/ohio-state-fair-reports-3-3m-from-midway-games-26-000-carousel-rides-and-36-747-deviled-eggs-sold)
- 2025 unit sales: lemonades 90,146; fries 55,806; foods on sticks 53,030; corn dogs 28,699; funnel cakes 22,897. 2018: fries 197,801; pizza slices 142,026; corn dogs 98,370 - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800); [2019 media guide](https://ohiostatefair.s3.amazonaws.com/marketing/2019/media_guide.pdf)
- Concession gross: $9.2 million in 2026; more than $8.4 million in 2025 - [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/08/13/ohio-state-fair-sees-recording-breaking-results-for-2026); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/hey-ohio-2025-fair-sustains-growth-while-following-the-master-plan-1757980800)
- Prices found: $3 Thursday items; wine slushies $12 - [Official food page](https://www.ohiostatefair.com/p/visit/food); [Axios Columbus](https://www.axios.com/local/columbus/2026/08/03/ohio-state-fair-new-buildings)
- Fair's cut of food sales (2026 manual): outdoor concessions 15% of gross, MarketPlace food court 17.5%, Showcase food hall 22%, Agriculture Center food hall 12.5%; outdoor food stands also pay a $50 per linear foot deposit and an $11 per linear foot ground service fee - [Vendor manual (2026)](https://ohiostatefair.s3.amazonaws.com/rental/rental_manual.pdf); [Official vendors page](https://www.ohiostatefair.com/p/get-involved/vendors)
- Vendor rules useful for game logic: posted prices must include tax and card fees, menus and prices are locked from July 1 and cannot change mid-fair, no product exclusivity is granted, and ice (Home City Ice) and bottled water (Pepsi) come from contracted suppliers - [Vendor manual (2026)](https://ohiostatefair.s3.amazonaws.com/rental/rental_manual.pdf)

### Inferences
- The 64 names plus food hall and Taste of Ohio tenants cover most food operators. Many operators run several stands, which reconciles 64 or so operators with 134 food locations.
- The unit-sales table gives demand ratios for the game's food catalog (lemonade outsells fries about 3 to 2, and funnel cakes about 5 to 1).

### Gaps
- No stand-by-stand location list is public outside the app (https://onelink.to/nqaekt). Locations in the CSV are known only for food hall and Taste of Ohio tenants.
- No food contest or "best new food" winner for 2026 was found.
- Typical menu prices for staples (corn dog, lemonade, fries) were not found for 2026.
- The 134 (locations) and about 350 (vendors) figures conflict and may count different things; the fair has not published a 2026 food vendor count.

## Ohio State Fair: commercial and merchandise vendors

### Takeaway
The fair says it has about 300 commercial exhibitors, mostly in the 152,000 sq ft Bricker MarketPlace and the Fair Flea Market, but it publishes no exhibitor directory. Named sellers are limited to the Ohio Proud store, fair and ODNR gift shops and a few specialty food sellers.

### Cited Findings
- About 300 commercial exhibitors, housed in the Bricker MarketPlace Building and the Fair Flea Market - [Official shopping page](https://www.ohiostatefair.com/p/visit/shopping)
- Categories: kitchen wares, cleaning supplies, clothing, jewelry, antiques, collectibles, "as seen on TV" gadgets, home improvement, outdoor goods - [Official shopping page](https://www.ohiostatefair.com/p/visit/shopping)
- The MarketPlace is about 152,000 sq ft, air-conditioned, on the food highway across from the Celeste Center, open 10 a.m. to 9 p.m.; the fair also has more than 400,000 sq ft of outdoor exhibit space - [Official vendors page](https://www.ohiostatefair.com/p/get-involved/vendors)
- 2026 MarketPlace booth rents: 10x10 $900 (corner $1,000), 16x10 $1,400 (corner $1,500), bulk space $4.50 per sq ft; outdoor non-food exhibitors pay $130 per front foot plus $8 per foot ground service - [Official vendors page](https://www.ohiostatefair.com/p/get-involved/vendors)
- Selection: returning exhibitors usually get priority; new ones are judged on product uniqueness, booth design, experience and fit - [Official vendors page](https://www.ohiostatefair.com/p/get-involved/vendors)
- Ohio Proud Showcase (Ohio Agriculture Center): 60 Ohio Proud member businesses sold more than 200 products through a dedicated store in 2026; sales rose from $5,565 to $38,995; about 100,000 visitors; more than 30 cooking demos - [Spectrum News 1](https://spectrumnews1.com/oh/columbus/news/2026/09/01/oda-reports-rise-in-sales-for-ohio-proud-showcase)
- Other named shops: Ohio State Fair Merchandise, ODNR State Fair Gift Shop - [2026 fair map PDF](https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf)
- State agency booths take part in a Children's Passport stamp hunt run by the Ohio Department of Children and Youth - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)
- Attractions (non-food, non-ride) pay the fair 20% of gross; games, shows and novelty stands need a $70 state concession license each - [Vendor manual (2026)](https://ohiostatefair.s3.amazonaws.com/rental/rental_manual.pdf)

### Inferences
- With no public directory, the game's Ohio commercial vendor catalog will have to be generic by category (the nine categories above) rather than named businesses, unless names are pulled from the app.

### Gaps
- No list of the roughly 300 exhibitors is public; I could not build the requested 20 to 30 name sample from reliable sources.
- The MarketPlace floor plan shows booth numbers but no exhibitor names; a total booth count could not be read from it.
- Names of the 60 Ohio Proud businesses at the 2026 showcase were not published in the coverage found.

## North Carolina State Fair: basic facts

### Takeaway
The 158th N.C. State Fair ran 11 days (Oct. 15 to 25, 2026) on 344 acres in Raleigh and drew 910,584, down from 946,811 in 2025 and 998,926 in 2024, with one rainy Saturday accounting for the whole drop. Gate admission was $13 adult, parking is free, and unlimited-ride wristbands were $30 in advance or $40 at the fair.

### Cited Findings
- Venue: N.C. State Fairgrounds, 4285 Trinity Road, Raleigh; 344 acres - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- 2026 dates: Thursday Oct. 15 to Sunday Oct. 25 (11 days); 158th fair; 2027 dates Oct. 14 to 24 - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/); [NCDA&CS press release, Oct. 14, 2026](https://www.ncagr.gov/news/press-releases/2026/10/14/2026-nc-state-fair-opening-ceremony-friday-11-am-new-food-hall); [NCDA&CS press release, Oct. 26, 2026](https://www.ncagr.gov/news/press-releases/2026/10/26/2026-nc-state-fair-finishes-strong-run)
- Attendance 2026: 910,584 - [NCDA&CS press release, Oct. 26, 2026](https://www.ncagr.gov/news/press-releases/2026/10/26/2026-nc-state-fair-finishes-strong-run)
- Attendance 2025: 946,811. Busiest 2026 day: Saturday Oct. 24 with 120,837. Rain day: Saturday Oct. 17 with 68,229, against 105,030 on the matching Saturday in 2025 - [Carolina Journal](https://www.carolinajournal.com/nc-state-fair-draws-more-than-910k-visitors/)
- Attendance 2024: 998,926, sixth largest ever; Senior Day record 85,738 - [NCDA&CS press release, Oct. 28, 2024](https://www.ncagr.gov/news/press-releases/2024/10/28/nc-state-fair-wraps-successful-2024-run-close-1-million-visitors)
- Attendance 2023: 926,425 (press release title) - [NCDA&CS press release, Oct. 23, 2023](https://www.ncagr.gov/news/press-releases/2023/10/23/926425-people-attended-2023-nc-state-fair)
- All-time record: 1,091,887 in 2010 - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)
- Hours 2026: opening Thursday noon to 11 p.m.; Fridays and Saturdays 9 a.m. to 11:30 p.m.; other days 9 a.m. to 11 p.m.; midway opens 10 a.m. - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/)
- Gate admission 2026: adults 13 to 64 $13, children 6 to 12 $7, 5 and under free; advance $10 adult, $5 child and 65+; military $8; groups of 40 or more $8 each - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/); [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)
- Bundles: Dizzy Pass $38 (admission plus wristband), State Fair Flyer package $17, Kegs & Corks $17, Sippin' Spirits $23, rodeo package $18 - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/)
- Parking: free on State Fair and Carter-Finley Stadium property, with free park-and-ride shuttles from the Bandwidth Dogwood Lot - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/)
- Special days: College Day ($8 students), Sensory Day (lights and music off 9 a.m. to 1 p.m.), Senior Citizens' Day (65+ free), Military Appreciation Day (free plus three guests; 8,427 attended), Hunger Relief Day (six cans for free entry; 203,783 lb collected) - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/); [NCDA&CS press release, Oct. 26, 2026](https://www.ncagr.gov/news/press-releases/2026/10/26/2026-nc-state-fair-finishes-strong-run)
- Weekday Lunch Pass: adults leave a $20 cash deposit at Gate 9 or Gate 1 at 11:30 a.m. and get it all back if they exit by 1:30 p.m. - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/)
- Security: two checkpoints at each gate; clear bags move faster; outside food and drink allowed; alcohol, weapons and pets barred - [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)
- The fair is self-supporting and receives no state operating money - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)

### Inferences
- Weather risk is large and concentrated: one wet Saturday cost about 36,800 visits, almost exactly the full-year decline of 36,227. Good input for a weather event in the game.
- Free parking is a real design difference from Ohio ($10) and removes one revenue line on this map.

### Gaps
- Senior (65+) gate price at the door was not stated in the sources read.
- Full daily attendance for 2026 was not found (only the best and worst days).

## North Carolina State Fair: signature attractions and traditions

### Takeaway
North Carolina's fixed icons are Dorton Arena, the Village of Yesteryear (75th year in 2026), Heritage Circle with its working tobacco barn and grist mill, the State Fair Flyer chairlift, nightly 9:45 p.m. fireworks, the Folk Festival and free Homegrown Music stages. New for 2026 were the 230-foot America 250 Wheel and the $25 million Midway Event Center food hall.

### Cited Findings
Landmarks and buildings
- J.S. Dorton Arena: 7,500 seats, finished in 1953 as a livestock judging pavilion, on the National Register since 1972; its 75th anniversary falls in 2027 - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair); [NCDA&CS press release, Oct. 26, 2026](https://www.ncagr.gov/news/press-releases/2026/10/26/2026-nc-state-fair-finishes-strong-run)
- Village of Yesteryear: more than 75 artists and crafters demonstrating and selling heritage crafts in the Holshouser Building, 10 a.m. to 10 p.m.; 75th anniversary in 2026; the building was remodeled with air conditioning and a new roof - [Official Village of Yesteryear page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/village-of-yesteryear); [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and)
- Heritage Circle (9 a.m. to 9:45 p.m.): flue-cured tobacco barn filled on the first Friday and wood-fired for seven days, Heritage Forge with a double forge, Old Grist Mill with hush puppy samples, 1850s Bowles House, one-room schoolhouse from Lizard Lick, Dent Cabin, Tobacco Pavilion, a church run by Campers on Mission, a Cider House run by Bright Branch Farms, and a Bluegrass Stage; events include a tobacco stringing contest and a mock tobacco auction - [Official Heritage Circle page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/exhibits-education/heritage-circle)
- The Tobacco Barn and the Field of Dreams exhibit both marked 20 years in 2024 - [NCDA&CS press release, Oct. 28, 2024](https://www.ncagr.gov/news/press-releases/2024/10/28/nc-state-fair-wraps-successful-2024-run-close-1-million-visitors)
- Midway Event Center (Food Hall): 32,000 sq ft food hall and meeting building north of Dorton Arena, opened Oct. 16, 2026 with five fair-time food vendors; the first new fairgrounds building since 2006; reported cost $25 million - [NCDA&CS press release, Oct. 14, 2026](https://www.ncagr.gov/news/press-releases/2026/10/14/2026-nc-state-fair-opening-ceremony-friday-11-am-new-food-hall); [ABC11](https://abc11.com/post/north-carolina-state-fair-2026-opens-new-foods-food-hall-vendors-opt/19941434/)
- It replaced "restaurant row," a seven-space block building near Dorton Arena that housed church and civic dining halls - [Yahoo/News & Observer](https://ca.news.yahoo.com/nc-state-fair-elimination-restaurant-154244828.html)
- Other buildings on the 2026 map: Jim Graham Building (100,000 sq ft, livestock), Kerr Scott Building (art and photography), Agri Supply Expo Center (horticulture, bees and honey, State Fair Ark), Commercial and Education Buildings, Martin Building, Hunt Horse Complex (30 acres), Grandstand, Flower and Garden Show in a new log-covered building - [2026 grounds map](https://www.ncagr.gov/divisions/nc-state-fair/grounds-map/open); [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)
- The fairgrounds reach 100 years at this site in 2028 - [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and)

Fixed rides
- State Fair Flyer: chairlift introduced in 2016 with 126 seats on more than 1,400 feet of cable, about 40 feet up at 2 mph - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)
- America 250 Wheel (new 2026): 230 feet, 45 six-seat gondolas each themed to a U.S. president, about 700,000 lb, 14-mile views, 10 to 12 minute ride, south of Dorton Arena; billed as the largest portable observation wheel in the world - [Official America 250 Wheel page](https://www.ncagr.gov/divisions/nc-state-fair/big-wheel); [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and)
- Casey's Big Slide: giant slide on the 2026 map and ticket page; a 210-foot "State Fair Slide" was added in 2024 - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway); [NCDA&CS press release, Oct. 8, 2024](https://www.ncagr.gov/news/press-releases/2024/10/08/nc-state-fair-adds-new-entertainment-and-rides-marks-return-popular-acrobatic-act-and-park-and-ride)

Shows, music and traditions
- Fireworks nightly at 9:45 p.m. over the Heritage Circle pond - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/)
- Folk Festival: held since 1948, more than 1,500 dancers and musicians a year compete for the Bascom Lamar Lunsford Trophy - [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)
- Homegrown Music Fest: more than 60 sets by North Carolina acts over 11 days on the Waterfall Stage and the Heritage Circle Bluegrass and Folk Stage - [Official Homegrown Music Fest page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/homegrown-music-fest)
- Grandstand shows ($10, up to 2,500 seats): United Pullers of the Carolinas tractor pull (four sessions) and Motorsports Mayhem with monster trucks, quad racing and demolition derby (three sessions) - [Official grandstand shows page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/grandstand-shows)
- Free grounds acts in 2026: Americana 250 Band Organ, Marc Dobson the One-Man Band, Southland Dairy Mobile Milking Classroom, The Red Trouser Show, The Birdman bird show, Conjurer Fortune Machine, Andy Rotz Wild West Show, Cast in Bronze (35-bell carillon), The Strolling Piano, Casey's Clubhouse with mascot Casey Cardinal - [Official free grounds entertainment page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/free-grounds-entertainment)
- New nightly patriotic light show near Kiddieland in Cotton Park, hourly from 6 to 11 p.m. - [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and)
- Exhibits: Antique Farm Machinery, Field of Dreams, Flower and Garden Show (with Butterfly Barn and pumpkin carving), Mobile Dairy Classroom, N.C. Forest Service, Soil and Water Conservation, State Fair Ark, Farm Family of the Day - [Official exhibits page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/exhibits-education)
- Got to Be NC Agriculture Pavilion on the Dorton Arena main floor (34 North Carolina food companies plus a cooking stage), N.C. Public House, N.C. Stillhouse (opened 2024 by Gate 7) and a Wine, Cider and Mead Garden - [Official Got to Be NC Pavilion page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/got-be-nc-pavilion); [2026 grounds map](https://www.ncagr.gov/divisions/nc-state-fair/grounds-map/open)
- Competitions: more than 24,000 general and livestock entries in 2026; country ham competition returned after 27 years; giant pumpkin record 2,244.5 lb (2025) - [NCDA&CS press release, Oct. 26, 2026](https://www.ncagr.gov/news/press-releases/2026/10/26/2026-nc-state-fair-finishes-strong-run); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- Junior Livestock Sale of Champions: record $234,000 in 2026, $214,830 in 2025, $213,000 in 2024 - [Carolina Journal](https://www.carolinajournal.com/nc-state-fair-draws-more-than-910k-visitors/); [NCDA&CS press release, Oct. 28, 2024](https://www.ncagr.gov/news/press-releases/2024/10/28/nc-state-fair-wraps-successful-2024-run-close-1-million-visitors)

### Inferences
- "Casey's Big Slide" is very likely the 210-foot State Fair Slide from 2024 under a mascot name; no source states this outright.
- The fair leans on heritage content (crafts, tobacco, folk music) rather than big-ticket concerts, a different flavor from Ohio's Celeste Center model. In 2026 the Dorton Arena floor held the Got to Be NC Pavilion, and no paid concert series appears in any 2026 source read.

### Gaps
- Homegrown Music Fest size conflicts across sources (60+ sets in 2026; "over 40 performers" in 2024; "more than 100 concerts" on Wikipedia). The 2026 lineup is published only as images.
- Founding year of the Village of Yesteryear is inferred from the 75th anniversary (1951); the official page gives no year.
- No published height for Casey's Big Slide beyond the 210-foot length figure.

## North Carolina State Fair: rides

### Takeaway
Powers Great American Midways runs the carnival with about 90 to 92 rides across several midways, supplemented by Wade Shows coasters and one independent funhouse. No public page lists the rides by name; the roster link on the fair site points to a Powers page that showed no 2026 list. The partial roster (31 rows, mixed years) is in `north_carolina_rides.csv`.

### Cited Findings
- Operator: Powers Great American Midways (Les "Corky" Powers), midway contract holder since 2004 per Wikipedia; Wade Shows adds traveling coasters, food trailers and games; a single funhouse comes from an independent - [CarnivalWarehouse (Powers profile, March 2026)](https://carnivalwarehouse.com/newsserver/a-new-midway-balance-powers-great-american-transitions-it-s-route-while-revitalizing-family-kingdom-1772582400); [Wikipedia](https://en.wikipedia.org/wiki/North_Carolina_State_Fair)
- Ride count: about 92 at the N.C. State Fair (Powers runs 40 to 42 at its other dates); "more than 90" in 2026 news; 89 or 90 in 2025 - [CarnivalWarehouse (Powers profile, March 2026)](https://carnivalwarehouse.com/newsserver/a-new-midway-balance-powers-great-american-transitions-it-s-route-while-revitalizing-family-kingdom-1772582400); [ABC11](https://abc11.com/post/north-carolina-state-fair-2026-opens-new-foods-food-hall-vendors-opt/19941434/); [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- Layout: described as four or five midways, with about 30 carnival food vendors and 15 game operators inside the midway operation - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- Kiddieland (in Cotton Park) has about 25 rides and about 4 games; children's rides need 36 in; most kids' rides cost 2 to 4 tickets - [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)
- New in 2026: Twin Twister (Sartori, double Ali Baba style, two platforms on back-to-back arms), Casino (Kolmax Plus, Crazy Dance style, roulette-wheel theme) and the America 250 Wheel - [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and); [CarnivalWarehouse (Powers profile, March 2026)](https://carnivalwarehouse.com/newsserver/a-new-midway-balance-powers-great-american-transitions-it-s-route-while-revitalizing-family-kingdom-1772582400)
- New in 2025: Colossus (KMG giant pendulum), The Flip Side (Technical Park Loop Fighter) and Kamikaze; the same release names a "trifecta of pendulum rides," the Crazy Mouse coaster, the Scrambler and the Flying Bob - [NCDA&CS press release, Sept. 25, 2025](https://www.ncagr.gov/news/press-releases/2025/09/25/2025-nc-state-fair-will-feature-blend-time-honored-favorites-new-acts-foods-and-rides)
- New in 2024: State Fair Slide (210 ft) and Candyland Adventure Funhouse - [NCDA&CS press release, Oct. 8, 2024](https://www.ncagr.gov/news/press-releases/2024/10/08/nc-state-fair-adds-new-entertainment-and-rides-marks-return-popular-acrobatic-act-and-park-and-ride)
- New in 2023: Venetian Carousel (two tiers), Tesla AC, Techno Jump, Wipeout. New in 2022: Air Maxx, Crazy Cabs, Techno Jump, Wave Swinger 2, Wipeout - [AOL/News & Observer 2023](https://aol.com/details-4-rides-coming-nc-201301265.html); [AOL/News & Observer 2022](https://www.aol.com/ready-spin-5-rides-coming-093000860.html)
- Powers rides with makers on a fan wiki: Casino (Kolmax-Plus), Cliff Hanger (Battech), Dodgem (Kolmax-Plus), Downdraft (Battech), Flying Bobs (Chance), Inferno (Larson Super Loop), Sizzler (Wisdom Scrambler), Techno Jump (Sartori), Tesla AC (Tivoli Orbiter), Twin Twister (Sartori), Vertigo (A.R.M. Star Flyer), Wave Swinger (Zierer), Wipeout (SBF Visa) - [Coasterpedia](https://coasterpedia.net/wiki/Powers_Great_American_Midways)
- Powers lists a 103-foot Dutch Wheel (Lamberink) and the Wave Swinger among its "super spectaculars"; its spectaculars take 6 to 8 tickets with 48 to 55 in minimums - [Powers Great American Midways](https://powersgreatamericanmidways.com/spectacular-rides.htm)
- Ride pricing 2026: ride card $10 for 18 credits in advance or $1 per credit at the fair; unlimited wristband $30 advance, $40 at the fair; $2 RFID fee on new cards and wristbands - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway)
- Most midway rides cost five or six tickets (2023); spinning thrill rides were 4 to 6 tickets with 48 in minimums (2022) - [AOL/News & Observer 2023](https://aol.com/details-4-rides-coming-nc-201301265.html); [AOL/News & Observer 2022](https://www.aol.com/ready-spin-5-rides-coming-093000860.html)
- Separately ticketed, not on the wristband: State Fair Flyer ($7 one-way or $10 round trip advance; $8 or $11 at the fair), America 250 Wheel ($6 advance, $7 at the fair), Casey's Big Slide - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway)
- The America 250 Wheel replaced the SkyGazer, a 155-foot wheel that cost $6 or $7 - [ABC11 guide](https://abc11.com/post/nc-state-fair-2026-guide-tickets-new-foods-rides-parking-special-event-days/19927979/); [AOL/News & Observer 2023](https://aol.com/details-4-rides-coming-nc-201301265.html)
- Children under 40 in ride free on slides and carousels with a paying adult; games are cash only - [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)
- Ride ticket plazas sit near Gates 7, 8 and 9 and in front of Dorton Arena - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway)
- Wind and concert traffic cost the 2025 midway about one full day of business - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- Coming in 2027: The Phoenix (Technical Park, 20 riders, 78 feet, 55 in minimum) - [CarnivalWarehouse (Powers profile, March 2026)](https://carnivalwarehouse.com/newsserver/a-new-midway-balance-powers-great-american-transitions-it-s-route-while-revitalizing-family-kingdom-1772582400)

### Inferences
- Roughly 25 of the 90 or so rides are Kiddieland rides, leaving about 65 family, major and spectacular rides spread over the other midways.
- Colossus, Air Maxx and other pieces now listed at Powers' Family Kingdom park in Myrtle Beach may still appear at Raleigh, since Powers moves 13 Family Kingdom rides to its fairs after Labor Day. Their 2026 presence is unconfirmed.

### Gaps
- No full by-name ride list for 2026 (or any recent year) is public. The official Food and Ride Finder is an Esri map whose ride layer did not load in a cloud browser, and the Powers Raleigh page showed 2024 dates and no ride names. Only about 28 midway rides are named across all sources, out of about 90.
- Height rule conflict for the America 250 Wheel: the wheel page says 32 in with a companion or 42 in alone; the midway page shows "10 years old and/or 48 inches, no dual riders," which may belong to Casey's Big Slide.
- Casey's Big Slide price is unclear ($6 and $7 on one official page; grouped with the Flyer at $7 to $11 on another).
- SkyGazer height conflicts (155 ft in news, 150 ft on Wikipedia). Ride gross is not published.
- The 2004 start date for Powers comes only from Wikipedia.

## North Carolina State Fair: food and drink vendors

### Takeaway
The fair had 204 food vendors in 2025 and promoted more than 80 new foods in 2026, the year it switched food vendors from a flat $180 per linear foot to 15% of sales and lost Al's French Fries after nearly 70 years. The full vendor roster sits in an interactive Esri finder that could not be scraped; the notes capture the 50 new-food vendors, 76 new item names, 34 Got to Be NC vendors and the best-known stands.

### Cited Findings
- 204 food vendors in 2025; top seller named was a Jerk Pork Belly Bao; staples are funnel cakes, turkey legs and corn dogs - [CarnivalWarehouse](https://carnivalwarehouse.com/newsserver/wind-traffic-up-economy-down-how-north-carolina-state-fair-weathered-2025-1774224000)
- 2026: more than 80 new food items; trends named were Biscoff, Hawaiian rolls and international flavors - [NCDA&CS press release, Sept. 24, 2026](https://www.ncagr.gov/news/press-releases/2026/09/24/230-foot-tall-ferris-wheel-two-new-thrill-rides-new-entertainment-plus-country-ham-competitions-and)
- The official 2026 new foods page lists 76 item names in text (18 sweet, 46 savory, 12 drinks) without vendors; all are in `north_carolina_new_foods_2026.csv`. Examples: Cheerwine Fried Corn Ribs, Carolina Yam n Ham Biscuit, Pickle Cheesecake, Jerk Lobster Roll, Dubai Burger, Fried Oxtail, Tiramisu Pizza Cone, Deep Fried Kunafa Crunch, Campfire S'mores Dirty Soda - [Official 2026 new foods page](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/whats-new-in-2026)
- The official 2026 new-food map names 50 vendors: Angel Sweets, Another Food Truck, Arepa Loca, Barb Wilson Enterprises II, Bright Branch Farms Cider House, Brody's Mac & Cheese, Bulkogi Korean BBQ, Chef's D'Lites, Chester's Gators & Taters, Chick-N-Que, Ragin' Cajun, Coffee Cake Guy, Cool Runnings Jamaican, Cravv Enterprises, D&J Concessions, Davis Concessions (Mr. Pickle), Dr. Vegetable, Kora & Mila's Cookie Dough, Fat Boys BBQ, Fluffy's Donuts, Fontana Foods, Goldenkdog, Granny's Country Kitchen, Heritage Concessions (Quench), Hot Chix Hotcakes & Chicken, Iron Kitchen Holdings, Kono Pizza, Kreyol Flavors, Lawrence & Perry Barbeque, Lee's Kitchen, Magdalena's Chimney Cakes, Merrill Holdings, Mike Nice Empanadas, Moose Juice Slush, Old Style Foods, OMC! Oh My Churro, Party in a Pita, Pickle Bun, Pioneer Wagon, Red Carpet Amusements, Richies Cheese Curd Tacos, Rudys, Taco Neza, The Cheese Curd Shack, The Candi Queen, The Original Minneapple Pie, Tiki Tea, Tropical Delights, Urban Olive Mediterranean, Waypoint Oyster Bar - [Official 2026 new-food map](https://www.ncagr.gov/divisions/nc-state-fair/new-fair-foods-map/open)
- A secondary site pairs some 2026 items with vendors (for example Pickle Cheesecake at Mr. Pickle, Jerk Lobster Roll at Cool Runnings Jamaican, Crispy Shawarma Crunch at Urban Olive, Little Haiti Plantain Boats at Kreyol Flavors, Cider Donut Delight at Bright Branch Farms). It is an aggregator, so these pairings are marked low confidence in the CSV - [LegalUnitedStates](https://legalunitedstates.com/nc-state-fair-food-map-2026/)
- Fee model: from 2026 food vendors pay the fair 15% of sales in place of a flat $180 per linear foot; the fair manager said the percentage model follows industry practice - [ABC11](https://abc11.com/post/als-french-fries-ends-70-year-run-nc-state-fair/19753057/)
- Departures over the change: Al's French Fries ended a nearly 70-year run, and Oak City Fish and Chips said it would not attend - [ABC11](https://abc11.com/post/north-carolina-state-fair-2026-opens-new-foods-food-hall-vendors-opt/19941434/)
- Food hall tenants: five fair-time vendors in 2026; The Yard Milkshake Bar (six specialty shakes) is the only one named in coverage found - [NCDA&CS press release, Oct. 14, 2026](https://www.ncagr.gov/news/press-releases/2026/10/14/2026-nc-state-fair-opening-ceremony-friday-11-am-new-food-hall); [ABC11](https://abc11.com/post/north-carolina-state-fair-2026-opens-new-foods-food-hall-vendors-opt/19941434/)
- Long-running stands: Deep River Kettle Korn (12th year in 2026); N.C. State's Howling Cow ice cream, sold by the Food Science Club since 1978, with waits of up to 30 minutes; Hunnicutt's (family at the fair since the late 1930s) and the Apex Lions Club dining hall, both displaced when restaurant row closed - [ABC11](https://abc11.com/post/north-carolina-state-fair-2026-opens-new-foods-food-hall-vendors-opt/19941434/); [INDY Week](https://indyweek.com/food-and-drink/favorite-foods-n-c-state-fair-history-ice-cream-ham-biscuits/); [Yahoo/News & Observer](https://ca.news.yahoo.com/nc-state-fair-elimination-restaurant-154244828.html)
- The fair's oldest vendor, First United Methodist Church of Cary (ham biscuits, at the fair since 1916, about 100 volunteers a day), left for lack of volunteers - [Yahoo/News & Observer](https://www.yahoo.com/news/sad-decision-nc-state-fair-185554433.html)
- Heritage Circle food: hush puppies from the Old Grist Mill, cider from Bright Branch Farms, homemade ice cream, seafood and country cooking - [Official Heritage Circle page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/exhibits-education/heritage-circle)
- Got to Be NC Pavilion (Dorton Arena main floor), 34 vendors in 2026: 4 Fosters Slushies, America's Best Nut Company, Baste Sauces & Seasonings, Black Cap Ginger Brew, Bob's Smokin' Southern BBQ, Bruster's Real Ice Cream, Cary Caramel Company, Cheerwine, Coddle Creek Farms, Fuquay Spice & Tea, Gammie's Jams & More, Graham's Goods, Grandpa's Recipes, Hellfire Farms, Hinnant Family Vineyards, Jabba's Creations, James Creek Cider House, Larger Than Lemons, Lizzee's Apple, Mayo Mills, Nancy Jo's Homemade, NC Bee Exchange, North Carolina Fudge, Raleigh Popsicle Company, Ran-Lew Dairy Milk Company, Rock of Ages Winery, Romesburg Family Farm, Spicer Sauces, Stardust Cellars, The Candy Coop at Frady Farms, The Country Squire Winery & Inn, Tidewater Grain Company, Tire Swing Pecans, Wilders - [Official Got to Be NC Pavilion page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/got-be-nc-pavilion)
- Alcohol is sold only in set venues: N.C. Public House (beer and wine), N.C. Stillhouse (cocktails, $15 each with a two-drink limit in 2024) and the Wine, Cider and Mead Garden - [Official fair foods page](https://www.ncagr.gov/divisions/nc-state-fair/fair-foods); [NCDA&CS press release, Oct. 8, 2024](https://www.ncagr.gov/news/press-releases/2024/10/08/nc-state-fair-adds-new-entertainment-and-rides-marks-return-popular-acrobatic-act-and-park-and-ride)
- 2025 new-food vendors for reference (26 named, in the CSV), including Cowgirl Bites at Fat Boys BBQ and Deep Fried Lamb Chops at Lawrence & Perry Barbeque - [ABC11 2025](https://abc11.com/post/2025-nc-state-fair-food-options-include-88-new-items/17917216/)
- Outside food and drink may be brought in - [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)

### Inferences
- The 2026 switch from flat rent to 15% of sales, and the vendor exits it triggered, is a ready-made model for the game's commission slider: raising the cut drives away long-tenured, low-margin stands.
- North Carolina's 15% matches Ohio's 15% outdoor concession rate, so 15% looks like the industry default to anchor the game on.

### Gaps
- The complete 2026 food vendor list (about 200 stands with locations) exists only inside the Food and Ride Finder map at https://www.ncmhtd.com/foodandridefinder/, which would not render its vendor layer in a cloud browser. It will need a manual pull from a normal browser, ideally at fair time.
- Official vendor-to-item pairings for the 2026 new foods are on a map image only; the text gives items and vendors as two separate lists.
- No 2026 food vendor count, food gross, typical menu prices or new-food contest winner was found. The four other food hall tenants were not named in sources read.
- Whether Howling Cow, Hunnicutt's and the Apex Lions Club traded in 2026 is unconfirmed.

## North Carolina State Fair: commercial and merchandise vendors

### Takeaway
Commercial sellers are spread over the Scott, Commercial, Education and Graham buildings, the outdoor MarketPlace tent, the Got to Be NC Pavilion and the Village of Yesteryear. The fair's shopping page listed every section as "Coming Soon" in December 2026, so no full directory or total count is public; the only complete named list is the 34 Got to Be NC vendors.

### Cited Findings
- Shopping sections: Scott Building, Commercial Building, Graham Building, Outdoor Vendors, The Market Place Tent, Got to Be NC Pavilion, Village of Yesteryear, all showing "Coming Soon" with no vendor names - [Official shopping booths page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths)
- The 2026 map's commercial vendor key: Commercial and Education Buildings, Got to Be NC Agriculture Pavilion, Graham Building, Scott Building, The MarketPlace, Village of Yesteryear - [2026 grounds map](https://www.ncagr.gov/divisions/nc-state-fair/grounds-map/open)
- 2026 indoor booth rates (10x8 or 10x10, 11 days), per square foot: novelty and jewelry $14 in all buildings; exhibits $12 (Scott), $11 (Education/Expo), $10 (Jim Graham); packaged food sales without cooking $12 (Scott) or $11 (Education/Expo); corner premium $300; power $130 for 20 amps or $200 for 50 amps; applications due July 1 - [2026 inside vendor space application](https://www.ncagr.gov/ncsf-inside-vendor-space-application/open)
- Village of Yesteryear: more than 75 artists and crafters selling handmade work at many price points (weaving, pottery, wooden bowls, split-oak baskets, beadwork, stone carving, dolls); crafter list is kept at villageofyesteryear.org - [Official Village of Yesteryear page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/village-of-yesteryear)
- Got to Be NC Pavilion: 34 North Carolina food and drink brands on the Dorton Arena main floor in 2026 (about 40 in 2025), free to enter, 9 a.m. to 9:45 p.m. - [Official Got to Be NC Pavilion page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/got-be-nc-pavilion); [NCDA&CS press release, Sept. 25, 2025](https://www.ncagr.gov/news/press-releases/2025/09/25/2025-nc-state-fair-will-feature-blend-time-honored-favorites-new-acts-foods-and-rides)
- Carden Farms sells hand-carved wooden animals and metal folk art from the one-room schoolhouse in Heritage Circle - [Official Heritage Circle page](https://www.ncagr.gov/divisions/nc-state-fair/amusements-entertainment/exhibits-education/heritage-circle)
- Mobility Concepts LLC rents wheelchairs, scooters, wagons and strollers near Gates 1, 7, 8, 9 and 10; a paid inner tram stops at Gate 1, Dorton Arena, Gate 8 and Gate 10 - [Official FAQ](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/insider-tips-faqs)

### Inferences
- Commercial vendors pay flat per-square-foot rent while food vendors now pay a percentage, so the game can model two different fee systems on the same map.
- Representative sample for the game: the 34 Got to Be NC brands, the Village of Yesteryear craft categories, and the three indoor rate classes (novelty and jewelry, exhibits, packaged food).

### Gaps
- No total count of commercial vendors and no named list for the Scott, Commercial, Education or Graham buildings is public off-season. The lists appear on the shopping page close to fair time.
- Village of Yesteryear crafter names were not pulled (external site not read).

## Official list URLs for both fairs

### Takeaway
Ohio publishes prose pages and a PDF map but keeps its food and vendor finder inside a mobile app; North Carolina publishes an interactive Esri finder plus map PDFs. The operator pages are the only by-name ride lists.

### Cited Findings
Ohio State Fair
- Ride page (permanent rides, midway overview): https://ohiostatefair.com/p/visit/rides - [Official rides page](https://ohiostatefair.com/p/visit/rides)
- By-name 2026 ride list with height limits: https://talleyamusements.com/event/2026-ohio-state-fair/ - [Talley Amusements event page](https://talleyamusements.com/event/2026-ohio-state-fair/)
- Talley ride catalog with Thrill, Family, Kiddie tags (four pages): https://talleyamusements.com/attraction-type/rides/ - [Talley ride catalog](https://talleyamusements.com/attraction-type/rides/)
- Food page: https://www.ohiostatefair.com/p/visit/food and the app with the full food map: https://onelink.to/nqaekt - [Official food page](https://www.ohiostatefair.com/p/visit/food)
- $3 Thursday vendor roster (best public food vendor list): https://www.ohiostatefair.com/p/visit/food/3-thursdays - [Official $3 Thursdays page](https://www.ohiostatefair.com/p/visit/food/3-thursdays)
- Shopping page: https://www.ohiostatefair.com/p/visit/shopping - [Official shopping page](https://www.ohiostatefair.com/p/visit/shopping)
- Vendor information, fees and floor plans: https://www.ohiostatefair.com/p/get-involved/vendors ; manual https://ohiostatefair.s3.amazonaws.com/rental/rental_manual.pdf ; MarketPlace floor plan https://ohiostatefair.s3.amazonaws.com/rental/marketplace_floorplan.pdf - [Official vendors page](https://www.ohiostatefair.com/p/get-involved/vendors)
- 2026 map PDF: https://ohiostatefair.s3.us-east-1.amazonaws.com/marketing/map.pdf (map page https://www.ohiostatefair.com/p/visit/map) - [Official map page](https://www.ohiostatefair.com/p/visit/map)
- Attractions list: https://www.ohiostatefair.com/p/entertainment/attractions ; pricing and hours: https://www.ohiostatefair.com/p/visit/pricing-hours - [Official attractions page](https://www.ohiostatefair.com/p/entertainment/attractions)

North Carolina State Fair
- Food and Ride Finder (interactive map with Rides, Vendors, New Foods and Sponsors layers): https://www.ncmhtd.com/foodandridefinder/ - [Official 2026 new foods page](https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/whats-new-in-2026)
- Carnival midway page (prices, fixed rides): https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway)
- Operator's Raleigh ride page (linked by the fair for height rules and photos): https://powersgreatamericanmidways.com/events/event-raleigh.htm - [Official midway page](https://www.ncagr.gov/divisions/nc-state-fair/attractions/nc-state-fair-carnival-midway)
- 2026 new foods list: https://www.ncagr.gov/divisions/nc-state-fair/plan-your-visit/whats-new-in-2026 ; new foods map: https://www.ncagr.gov/divisions/nc-state-fair/new-fair-foods-map/open ; fair foods hub: https://www.ncagr.gov/divisions/nc-state-fair/fair-foods - [Official fair foods page](https://www.ncagr.gov/divisions/nc-state-fair/fair-foods)
- Shopping and vendor directory hub: https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths ; Got to Be NC Pavilion list: https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/got-be-nc-pavilion ; Village of Yesteryear: https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths/village-of-yesteryear - [Official shopping booths page](https://www.ncagr.gov/divisions/nc-state-fair/shopping-booths)
- 2026 grounds map: https://www.ncagr.gov/divisions/nc-state-fair/grounds-map/open - [2026 grounds map](https://www.ncagr.gov/divisions/nc-state-fair/grounds-map/open)
- Amusements hub (grandstand, music, free acts, exhibits): https://www.ncagr.gov/divisions/nc-state-fair/nc-state-fair-amusements-entertainment - [Official amusements hub](https://www.ncagr.gov/divisions/nc-state-fair/nc-state-fair-amusements-entertainment)

### Inferences
- Both fairs take their public lists down or blank them after the season (Ohio pages already point to 2027; North Carolina's shopping lists say "Coming Soon"). The cleanest pull of full rosters will be in the weeks around each fair: late July for Ohio, early October for North Carolina.

### Gaps
- The Ohio app's food map and the North Carolina finder's data layers were not readable with the tools available in this session. Direct downloads from the fair sites were blocked by the session's network settings, and the cloud browser showed the North Carolina finder with an empty map.
