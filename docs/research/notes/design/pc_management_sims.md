# PC and console management sims: mechanic catalog for State Fair Tycoon

How to read these notes. Each key question has four parts: Takeaway, Cited Findings, Inferences, Gaps. Cited Findings carry labels (A1, B3 and so on) and stick to what the source says. The borrow / adapt / avoid verdict and the fit for a fixed-map, day-by-day fair are in Inferences under the same label, because they are my judgment and not sourced fact. Source caveats: several pages were read through stored copies, TV Tropes and Steam player guides are community sources, and the Prison Architect 2 riot material comes from a developer post about a game that is still unreleased. Research date: 27 December 2026.

## 1. Theme park and attraction sims: core loops, goals, loans, guest feedback

### Takeaway
The genre has two camps. Scenario games with real money pressure and readable guest feedback (RollerCoaster Tycoon, Theme Park, Parkitect) are still praised, while the modern creative-tool games (Planet Coaster 2, Jurassic World Evolution, Planet Zoo) keep drawing the same two complaints: the management layer is either too shallow or too fiddly. A fixed-map fair should copy the first camp: dated objectives, price ceilings tied to attraction quality, and guest thoughts as the tuning signal.

### Cited Findings
- A1. RollerCoaster Tycoon (1999) ships 21 scenarios, 81 with both expansions. Beating one unlocks the next, and clearing all 21 opens Mega Park, whose only goal is to have fun and which starts the player on a $50,000 loan. [Wikipedia: RollerCoaster Tycoon](https://en.wikipedia.org/wiki/RollerCoaster_Tycoon_(video_game))
- A2. Every RCT scenario pairs an objective with an optional deadline, and scenario authors add constraints such as no landscaping, heavy starting debt, a height cap, or cheap land paired with high loan interest. The loan limit and interest rate are shown to the player per scenario. [RCT Wiki: General Scenario Guide](https://rct.fandom.com/wiki/General_Scenario_Guide)
- A3. Players list undisclosed scenario handicaps among RCT's most annoying features: some parks silently cap natural arrivals at 1,000 guests unless big coasters go up, apply a hidden -100 park rating penalty, or ban advertising without saying so in the objectives. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- A4. RCT pricing has a discoverable ceiling. A tracked ride can charge up to about its excitement rating, older rides need cuts, and a guest thinking the ride is very good value is the cue to raise the price. Guest starting cash varies by $30 inside a scenario (for example $60 to $80), so the gate fee has to leave spending money. [RCT Wiki: Hints and Tips](https://rct.fandom.com/wiki/Hints_and_Tips)
- A5. RCT2 only lets a park charge at the gate or per ride, not both, and players resent the lost income. OpenRCT2 restores charging for both but lowers what guests will pay per ride. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- A6. RCT community rules of thumb: keep queues under roughly 8 to 10 minutes, an entertainer buys about one extra minute of queue patience (roughly 10:59 to 11:59), toilets priced at $0.20 cover their cost, and a new toilet is due once about 50 guests are thinking about needing one. [RCT Wiki: Hints and Tips](https://rct.fandom.com/wiki/Hints_and_Tips); [RCT Wiki: General Scenario Guide](https://rct.fandom.com/wiki/General_Scenario_Guide)
- A7. RCT ad campaigns lift guest numbers for a limited time and are mostly used late in a scenario to hit a target. Park awards work both ways: good ones pull guests in, bad ones push them away. [RCT Wiki: Hints and Tips](https://rct.fandom.com/wiki/Hints_and_Tips)
- A8. RCT has four staff roles on flat monthly wages with no traits: handyman $35 (RCT1) / $50 (RCT2), mechanic $55 / $80, security guard $45 / $60, entertainer $40 / $55. [RCT Wiki: Guests and Staff](https://rct.fandom.com/wiki/Guests_and_Staff)
- A9. Long-running RCT complaints center on agents, not economics: guests get lost, get stranded and miserable when their cash runs out (RCT2 added ATMs), sometimes leave right after entering, and staff wander into queues or ignore patrol limits. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- A10. RCT was the best-selling PC game of 1999 in the US (719,535 units that year) and passed four million copies by July 2002. Reviewers praised how easy it was to enjoy immediately, and criticized the capped game speed and the cash cost of terrain changes. [Wikipedia: RollerCoaster Tycoon](https://en.wikipedia.org/wiki/RollerCoaster_Tycoon_(video_game))
- A11. Theme Park (Bullfrog, 1994): the goal is to build up park value and cash, auction the park, and buy a plot in another part of the world, where plots differ in economy, weather, terrain and land value. A complexity setting runs from sandbox up to a full mode that adds research, negotiations, stock ordering and shares. Wages and supplier prices are settled in negotiations, and a failed negotiation means a strike or a lost shipment. Product recipes can be tuned (sugar in ice cream), neglected rides explode, and bankruptcy ends the game. [Wikiwand: Theme Park](https://www.wikiwand.com/en/Theme_Park_(video_game)); [TV Tropes: Theme Park](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/ThemePark)
- A12. Parkitect (1.0 on 29 November 2018, consoles 3 July 2024) is set apart by staff buildings, resource depots and hidden staff-only areas, plus a campaign on a branching map. The developers say a theme park game needs a meaningful difference from its predecessors, that they wanted decorations to matter mechanically (line of sight that hides workers from guests grew out of that), and that a tutorial and campaign were among the most requested features. The campaign reached 26 scenarios. PC Metacritic is 83. [Wikipedia: Parkitect](https://en.wikipedia.org/wiki/Parkitect); [Texel Raptor: Seven years of Parkitect](https://www.texelraptor.com/blog/seven-years-of-parkitect)
- A13. Planet Coaster 2 (6 November 2024) scored 76 on PC Metacritic, with Eurogamer at 2/5 and IGN at 8/10. PC Gamer (80) found the management averse to friction: problems have one-step fixes such as hiring more mechanics, and money is about how fast you earn, not whether you lose. Rock Paper Shotgun attacked fiddly busywork and a poor interface, and launch-day players called it half-finished with weak UI and buggy guest AI. Its water parks add utility chains: pools need pumps and filters, guests need changing rooms, and lifeguards are advised. [Wikipedia: Planet Coaster 2](https://en.wikipedia.org/wiki/Planet_Coaster_2); [PC Gamer: Planet Coaster 2 review](https://www.pcgamer.com/games/sim/planet-coaster-2-review)
- A14. Park Beyond (Limbic / Bandai Namco, 16 June 2023) frames its campaign around pitch meetings where the player explains park plans to a board, advisors who push conflicting proposals, social trends to track, and an "amazement" resource from physics-defying rides that unlocks research. PC and PS5 reviews were mixed or average. [Wikipedia: Park Beyond](https://en.wikipedia.org/wiki/Park_Beyond)
- A15. Zoo Tycoon (2001 onward): revenue rises with animal and visitor happiness, modes are training, scenario, challenge and freestyle, and escaped animals can kill visitors. [Wikipedia: Zoo Tycoon](https://en.wikipedia.org/wiki/Zoo_Tycoon)
- A16. Planet Zoo (2019) adds an online franchise mode with a shared economy, a second currency (conservation credits, earned through conservation play and spent on animals), and a player-to-player animal market. It scored 81 on Metacritic and sold over a million copies in six months, but reviewers flagged a steep learning curve and guest, staff and welfare systems that pile up into micromanagement. [Wikipedia: Planet Zoo](https://en.wikipedia.org/wiki/Planet_Zoo)
- A17. Planet Zoo 2 released 13 October 2026 with aquatic and flying species and wildlife reserves alongside commercial zoos. OpenCritic shows an 82 average, 88% recommended, 42 critic reviews. PC Gamer gave 60, saying the animals do not make up for fiddly micromanagement. [OpenCritic: Planet Zoo 2](https://opencritic.com/game/20786/view); [Wikipedia: Planet Zoo 2](https://en.wikipedia.org/wiki/Planet_Zoo_2)
- A18. Jurassic World Evolution (2018): three divisions (Science, Entertainment, Security) hand out contracts for reputation and rewards, a neglected division sabotages the park, and island star ratings unlock the next island. Reviews called the management shallow, the contracts repetitive and arbitrary, and compared waiting for cash with no time acceleration to a mobile game. PC Metacritic is 69. [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution)
- A19. Jurassic World Evolution 3 (21 October 2025): one review scored it 7.5 and judged it a must for dinosaur fans but not for players who want deep economics, calling the campaign an overly long tutorial. Maintenance of facilities and fences can now be automated. TechRadar's busywork complaint is about conflicting species comfort needs that force repeated repainting of enclosures. [Gamepressure: JWE3 review](https://www.gamepressure.com/editorials/reviews/jurassic-world-evolution-3-review-essential-for-dinosaur-fans-lac/z17a9); [TechRadar: JWE3 review](https://www.techradar.com/gaming/jurassic-world-evolution-3-review)
- A20. Thrillville (Frontier, 2006, PS2 / PSP / Xbox): five parks with three themed sections each, missions in five categories (upkeep, build, games, business, guests), playable minigames that earn money, and talking to guests to befriend them. Metacritic sits at 69 to 72, and one newspaper review called it dull. [Wikipedia: Thrillville](https://en.wikipedia.org/wiki/Thrillville)

### Inferences
- A1 / A2 scenario ladder with stated loan terms: BORROW. Fit: each of the ten state fairs is a scenario card with its own loan cap, interest rate, fair length and house rules, and each fair-year has a dated target that lands on closing day.
- A3 hidden handicaps: AVOID. Fit: print every modifier on the fair's scenario card (attendance cap, ad restrictions, weather odds). Crowd math makes this easy to expose.
- A4 quality-linked price ceiling plus guest thoughts: BORROW. Fit: crowd math computes a willingness-to-pay ceiling per attraction and guest type, and the visible sample guests say "great value" or "too pricey" so the player finds the ceiling by reading people, not a spreadsheet. Wallet size per guest type caps total daily spend, so gate price and in-park spend trade off.
- A5 forced either / or pricing: AVOID the hard lock, ADAPT the OpenRCT2 version. Fit: allow gate, parking, per-ride tickets and wristbands together, with each one eating into the same wallet.
- A6 queue patience and facility triggers: ADAPT. Fit: per-hour crowd math with a patience threshold per guest type, and alerts when a set share of the crowd shares a complaint.
- A7 marketing and awards: BORROW. Fit: pre-fair ad buys set opening-day turnout, and end-of-fair awards (cleanest grounds, best food) carry into next year's base attendance.
- A8 flat role wages: ADAPT. Fit: daily wages by role for seasonal hires, with traits added from section 4.
- A9 agent pathing: AVOID. Fit: crowd math removes the lost-guest problem. Keep the one useful idea: guests who run out of cash leave, so ATMs are an amenity with fee income.
- A11 Theme Park negotiations, recipe tweaks, sell and move on: ADAPT. Fit: negotiate once per offseason (union wages, supplier and midway contracts) and never mid-day. Recipe sliders only apply to stands the fair runs itself. Selling up maps to moving from Ohio to the next state fair with a reputation carried over.
- A12 Parkitect backstage logistics and decoration with teeth: ADAPT lightly. Fit: no hauler simulation, but lots have service access and restocking happens in the night phase. Zone ambience (shade, benches, flowers, cleanliness) should change dwell time and spend, not just look nice.
- A13 one-lever fixes and utility chains: AVOID one-lever fixes, ADAPT utilities. Fit: each lot has power and water hookup limits, which is true to real fairgrounds and makes lot choice a decision.
- A14 pitch meetings and conflicting advisors: ADAPT. Fit: a yearly pitch to the Fair Board where the player picks one of two or three plans, with advisors arguing for each.
- A15 to A17 zoo welfare and second currency: ADAPT, AVOID the micromanagement. Fit: livestock barns as light exhibits (heat, water, bedding) and a second currency for the agricultural mission (ribbons or prestige) that cash cannot buy.
- A18 / A19 stakeholder divisions and contracts: ADAPT, with care. Fit: three or four stakeholder groups issue seasonal requests and a neglected group causes trouble. Avoid arbitrary repeating contracts, and never make the player wait for cash without fast-forward. Day-by-day play already solves the waiting problem.
- A20 minigames: AVOID as required content. Fit: optional at most.

### Gaps
- Not verified this session, from memory only: RCT1's standard objective format (a guest count and park rating by October of a set year), the March to October park year, loan increments, and Theme Park's fries-salt and drink-ice sliders. The OpenRCT2 researcher should confirm.
- Planet Coaster 1, RollerCoaster Tycoon 3 and Theme Park World were not researched in detail. No sourced findings on their campaign or loan design.
- No sales figures found for Planet Coaster 2, Parkitect or JWE3.
- The Parkitect GDC interview exists only as video, so the developers' detailed reasoning on logistics was not captured. [Game Developer listing](https://gamedeveloper.com/design/watch-i-parkitect-s-i-developers-explain-the-design-of-their-theme-park-sim)

## 2. Landlord and tenant sims: tenant mix, rent or commission, satisfaction, churn

### Takeaway
No PC or console game found treats a percentage commission from tenant sales as its main economy. The closest model is Airport CEO, where each shop contract pays rent, a per-sale commission and a sales-target bonus or penalty. Project Highrise and SimTower supply the adjacency, retention and reputation rules. This is the widest open space in the survey and maps straight onto the vendor commission system.

### Cited Findings
- B1. Airport CEO shop flow: research franchises, zone a room, read the available contracts and their stipulations (room area, number of shelves, cashier counters), build to spec, then sign. Income has three parts: rent per unit of space per hour, a commission on each sale, and a bonus when the sales target is met, with a penalty when it is missed. The franchise supplies its own staff. Contract supply is limited while airport reputation is low. Passengers who want to shop and cannot lose satisfaction, and happy passengers spend more. [Airport CEO Wiki: Shopping](https://airportceo.fandom.com/wiki/Shopping); [Airport CEO wiki.gg: Franchises](https://airportceo.wiki.gg/wiki/Franchises)
- B2. Project Highrise, per a 2017 player guide (partly from the author's memory): tenants come in tiers with different tolerance for nuisance. Restaurants make noise and smell, entry-level offices and cheap apartments ignore both, upper tiers dislike both, and the top tier also dislikes crowded floors. Each unit has its own rent slider, dropping a tenant to 75% rent can stop a move-out, tenants turn unhappy when the building's influence falls under their requirement, and lost tenants cost reputation that recovers slowly. The guide treats three loans as the limit and says Buzz costs climb steeply. [Steam guide: Project Highrise](https://steamcommunity.com/sharedfiles/filedetails/?id=866875907)
- B3. The same guide documents an exploit: because money settles at day end, players push rent to 200% just before midnight and reset it after. It also notes the global rent sliders lock for 48 hours once used. [Steam guide: Project Highrise](https://steamcommunity.com/sharedfiles/filedetails/?id=866875907)
- B4. Project Highrise scored 73 on PC Metacritic. IGN liked how quickly a self-sustaining building comes together, and the main criticism was lack of personality, with rooms too alike for large towers to stay interesting. [Wikipedia: Project Highrise](https://en.wikipedia.org/wiki/Project_Highrise)
- B5. SimTower mixes offices, condos, hotel rooms, restaurants and shops. Tenants stay content through services (medical, parking, recycling, housekeeping) and fast elevators. The tower climbs from one to five stars by adding tenants, and a VIP visit that goes well can advance the star level. Critics faulted slow game speed, thin documentation and the lack of scenarios. [Wikipedia: SimTower](https://en.wikipedia.org/wiki/SimTower)
- B6. The Tenants (2021 early access coverage): tenants message the landlord about problems, can fall behind on rent and ask for time, and may decline to renew when a lease runs out. Background checks unlock later and show history, past landlord comments and debt. Better-furnished units pull higher-paying tenants. [PC Gamer: The Tenants](https://www.pcgamer.com/roaches-and-low-profits-drove-me-to-be-a-slumlord-in-this-real-estate-sim)
- B7. Another Brick in the Mall (1.0 on 30 April 2020) is not a landlord game: the player owns and staffs every shop. Common complaints are shallow strategy, tedious shelf and staff handling, and an economy where money piles up or costs spiral. Furious customers damage reputation, and there is an event calendar. [VaporLens: Another Brick in the Mall](https://vaporlens.app/app/521150/another_brick_in_the_mall.md)
- B8. Festival Tycoon uses sponsors as a quasi-tenant: they fund the production, carry their own requirements, and can run into money trouble between festivals. [Steam: Festival Tycoon](https://store.steampowered.com/app/1326270/Festival_Tycoon/); [StackUp review](https://www.stackup.org/post/review-festival-tycoon)

### Inferences
- B1 three-part contract (rent + commission + target bonus or penalty): BORROW as the base vendor contract. Fit: each vendor offer card shows booth fee, commission percent, a sales guarantee and lot requirements (frontage, power, water). The player picks which offers to accept per lot in the offseason. A fair's own twist: the player sets the commission rate, and vendors accept, counter or walk based on last year's take-home.
- B1 reputation gates contract supply: BORROW. Fit: better fair reputation brings bigger-name vendors and a longer waitlist, which is what gives the player leverage to raise commission.
- B2 nuisance and adjacency tiers: BORROW. Fit: fixed lots make adjacency readable. Fryers and generators annoy the craft barn, a beer garden next to the kiddie zone upsets families, two lemonade stands side by side split sales.
- B2 retention discount: ADAPT. Fit: at the end of each fair, unhappy vendors signal they will not return, and the player can offer a lower rate or a better lot to keep them. Churn then happens once a year at renewal, which suits the annual loop.
- B3 settlement-timing exploit: AVOID. Fit: lock contract terms for the whole fair once the gates open, and settle commission on reported sales, not on a slider read at midnight.
- B4 sameness: AVOID. Fit: vendors need names, signature items and personalities so the grounds do not blur together.
- B5 star rating with an inspection visit: ADAPT. Fit: a judged visit (state inspector, governor, press) partway through the fair that can lift the fair's tier.
- B6 screening and late payers: ADAPT. Fit: vendor applications show track record (health violations, past no-shows, sales history). Some vendors underreport sales, which makes audits a staff job.
- B7 owning every shop: AVOID as the default. Fit: keep a small number of fair-run stands for players who want direct control, and let tenants carry the rest.

### Gaps
- No source found with Project Highrise's exact rent formula, move-out thresholds, or how its contracts and Las Vegas DLC work. The guide used is a player write-up, not official documentation.
- SimAirport, Mall Tycoon, Capitalism Lab retail and shopping-center sims were not sourced. I found no evidence either way on whether any of them model percentage rent.
- Airport CEO's actual rent, commission and contract-length numbers are not on the pages read.
- No game found models vendors underreporting sales, vendor waitlists, exclusivity clauses or a midway operator contract. Treat those as original design, not borrowed.

## 3. Event and festival sims, and direct competitors

### Takeaway
The niche exists but is thin and mostly small indie work. Festival Tycoon is the best-known and sits at 74% positive on a small review count. The only games that touch fairs directly are an old budget carnival title (Ride! Carnival Tycoon, 2007), a 2008 casual game (County Fair), and two unreleased cozy or regional projects (Seavale Fair, Feste Feiern). None found models a US state fair with vendor commission, agriculture, night security and a yearly loop.

### Cited Findings
- C1. Festival Tycoon (Johannes Gäbler, early access 27 September 2021, full release 4 May 2022) splits play into a build mode and a live mode. Steam shows Mostly Positive, 74% of 209 reviews. Modes are career, sandbox and extreme, with themes such as Halloween and Oktoberfest. [Steam: Festival Tycoon](https://store.steampowered.com/app/1326270/Festival_Tycoon/)
- C2. Festival Tycoon loop per a 7.9/10 review written in early access: lay out the grounds, sign sponsors and bands that each have requirements, then sell early-bird tickets and watch how fast they move to find the right price. During the show, medics, security and janitors handle incidents, and a social feed reports attendee opinion. A profit report follows. Between festivals, sponsors can hit trouble and bands gain or lose fame, changing their fees. Small venues are free and the reviewer found a run of small festivals more profitable than jumping to large ones. Complaints: staff are hard to pick out in the crowd, trash builds up, and there were pathing and stuck-task bugs. [StackUp review](https://www.stackup.org/post/review-festival-tycoon)
- C3. Ride! Carnival Tycoon (Gabriel Entertainment / Cosmi Valusoft, 2 July 2007) is a traveling carnival game whose career climbs from small local fairs toward the State Fair. It lists 25 rides, 21 locations, 12 food and drink stands, 10 games and 4 attractions, and lets the player run several carnivals at once. Steam reviews are Mixed, 50% of 42. [Steam: Ride! Carnival Tycoon](https://store.steampowered.com/app/12560)
- C4. County Fair (Tikgames, reviewed December 2008, 80/100): the player runs a chain of county fairs to stave off foreclosure, must earn a minimum income by the end of each fair, and can chase extra goals for an expert rating. Staff are mechanics, health workers, janitors and security. Content covers midway games, food stands, shows (including monster trucks), about three dozen rides, a generator for power, and radio, TV and newspaper ads. Criticisms: no fast-forward while waiting on money goals, and broken rides or messes are hard to spot when zoomed out. [Gamezebo: County Fair review](https://www.gamezebo.com/reviews/county-fair-review/)
- C5. SoundFest: Music Festival Manager (sunsixEstudios) released 28 May 2026 with stage and booth layout, artist scheduling where timing and genre mix drive attendance, sponsor negotiation and scenario plus sandbox modes. It had only 6 user reviews when checked. [Steam: SoundFest](https://store.steampowered.com/app/4619060/)
- C6. A Festival Management Roguelite (Berries Studios, no date): each run gives a random site and small budget, the lineup of bands, vendors, crew and perks is drafted, and after a profitable festival the player either cashes out for permanent unlocks or gambles on a bigger one. At settlement the player decides which bands get paid, and stiffing a big act costs reputation. [Steam: A Festival Management Roguelite](https://store.steampowered.com/app/5026870/)
- C7. Feste Feiern: German Festival Tycoon (Jodelsoft, planned Q1 2027) covers a funfair, Christmas market, wine festival, flea market and more, each with its own stalls, season and money model. Guests have budgets and needs and pick queues by price, wait and mood. Planned features include festival days with an evening rush and a cash-up, and reputation that grows attendance. [Steam: Feste Feiern](https://store.steampowered.com/app/5288880)
- C8. Seavale Fair (Akin Games, no date) is a cozy seaside fair rebuild: start with one hotdog stand, add stalls and rides, set prices, hire sellers, cleaners and entertainers with quirks, review end-of-day results, then spend on upgrades. It has optional minigames, weather (rain, wind, heatwaves, snow), a day and night cycle, and no game over. [Steam: Seavale Fair](https://store.steampowered.com/app/3080120/)
- C9. Circus Electrique (Zen Studios, 6 September 2022, 74% of 262 reviews) is a tactics RPG, not a management sim. Its relevant idea: show income depends on performer skill, chemistry between performers, and a morale stat called Devotion. [Steam: Circus Electrique](https://store.steampowered.com/app/1666250/Circus_Electrique)

### Inferences
- Competitor read: no direct competitor found. Ride! Carnival Tycoon is 19 years old and poorly reviewed, County Fair is a 2008 casual title, Seavale Fair is cozy with no fail state, and Feste Feiern is German town festivals. The music festival games overlap on vendors, staff and crowd incidents but not on agriculture, commission, parking or the annual public-institution angle. The name and theme look open on PC, with the caveat that searches were limited to Steam and general web results.
- C2 early-bird price discovery: BORROW. Fit: advance ticket sales in the weeks before opening tell the player whether the gate price is right, and they bring cash in before the fair, which helps with the loan.
- C2 sponsors and acts with requirements, fame drift between events: BORROW. Fit: grandstand concert acts and sponsors have riders (stage size, power, exclusivity), and their fee changes year to year.
- C2 trash and staff visibility complaints: AVOID. Fit: staff appear as zone coverage bars, not individuals to find in a crowd.
- C3 career ladder to the State Fair: ADAPT. Fit: our ladder is across ten real state fairs rather than up to one.
- C4 minimum income per fair plus expert goals: BORROW. Fit: a must-hit number for the year (loan payment) and optional stretch goals for stars.
- C4 no fast-forward: AVOID. Fit: day-by-day steps are the fast-forward.
- C6 cash out or gamble, and the settlement choice: ADAPT. Fit: a closing-night settlement screen where the player decides refunds, vendor rebates and bonuses with reputation consequences. Push-your-luck fits optional late-night hours.
- C7 evening rush and cash-up: BORROW. Fit: this is exactly the day, evening, night, report rhythm already chosen.
- C8 no game over: AVOID for the main mode. Players in section 11 ask for the risk of losing. Offer a relaxed mode instead.
- C9 chemistry and morale driving show income: ADAPT. Fit: act and vendor combinations with synergy bonuses.

### Gaps
- Festival Tycoon's vendor handling is not described in the sources read. The Steam page does not mention vendors by name.
- No sales data for any game in this section.
- Roblox, mobile and Facebook-era fair games were out of scope and not searched. The mobile researcher should check for state fair themed titles.
- I did not find a released PC management game set at a named real US state fair. This is an absence in search results, not proof.

## 4. Staff systems, humor and tone, term structures (Two Point series, Prison Architect, Big Ambitions and others)

### Takeaway
The staff systems players enjoy use a few roles, traits that carry a tradeoff, training as an investment, and morale with a visible breaking point. Two Point's humor comes from named, punny content and a running radio and tannoy voice. Two Point Campus proves a break between terms works as the planning window. The repeated criticism of the Two Point games is that they are too forgiving and poor at explaining why numbers fall.

### Cited Findings
- D1. Two Point Hospital: four staff roles (doctors, nurses, janitors, assistants), all able to earn qualifications, with personalities and specializations that change performance. Unhappy staff may quit, and room prestige feeds happiness. One star on a hospital unlocks the next, with two and three stars from extra objectives that the player can return for. Kudosh, earned from challenges, unlocks items. PC Metacritic 83, one million PC units sold. Criticisms: repetition, uneven mission balance, and no sandbox or room copy and paste at launch. [Wikipedia: Two Point Hospital](https://en.wikipedia.org/wiki/Two_Point_Hospital)
- D2. Two Point Hospital's humor rests on a radio DJ, public address announcements and joke illnesses the developers built from puns. [Wikipedia: Two Point Hospital](https://en.wikipedia.org/wiki/Two_Point_Hospital)
- D3. Two Point Campus uses the summer break as the planning window: with school out, the player adds courses, builds their rooms and prepares for opening day. Each campus has required targets that unlock the next, and small pop-up objectives vary the year. Students need a balance of study and fun, and the player runs clubs, parties and pastoral care. One review scored it 8.5/10 and listed some fiddliness as its main con. [GameWatcher: Two Point Campus review](https://www.gamewatcher.com/reviews/two-point-campus-review/13343)
- D4. Two Point Museum (2025, PC Gamer 85): staff are hired on qualifications plus traits that cut both ways, for example an expert who analyzes exhibits 50% faster but is dull enough to hurt guided tours. Training adds qualifications, and some expeditions demand specific ones. Staff roles are experts, janitors, assistants and security guards. Exhibit Buzz depends on novelty and decoration, and income is tickets plus donations. The campaign rotates between five museums, with each return bringing new challenges. [PC Gamer: Two Point Museum review](https://www.pcgamer.com/games/sim/two-point-museum-review); [TechRadar: Two Point Museum review](https://www.techradar.com/gaming/two-point-museum-review)
- D5. Two Point Museum criticisms: the game seldom explains why money or guest happiness is dropping, the rating panel is vague, the announcer repeats lines too often, management is forgiving to the point of little challenge, and packing exhibits densely pays better than designing well. [PC Gamer: Two Point Museum review](https://www.pcgamer.com/games/sim/two-point-museum-review); [TechRadar: Two Point Museum review](https://www.techradar.com/gaming/two-point-museum-review)
- D6. Prison Architect staff morale drops after a staff death, an injury, a pay cut or unmet staff needs. At 0% most staff walk out until they get a raise, and with failure conditions on, a long strike can end the game. [Prison Architect Wiki: Needs](https://prison-architect.fandom.com/wiki/Needs)
- D7. Big Ambitions measures employee skill as a percentage. A manual training session adds 10 points, an HR manager can train staff up to 100% while they keep working, and one HR plan covered 50 employees. Candidates arrive with demands (an office phone, a water cooler, no weekends, salary floor), a headhunter can auto-replace people who quit or retire, and copying a schedule across the week can break hour limits. [Whisper of the House: Big Ambitions HR guide](https://www.whisperofthehouse.com/big-ambitions/employees-hr-guide)
- D8. Motorsport Manager driver traits ripple through the team: a selfish driver lowers everyone's happiness, a nice one lifts the teammate, mechanic and chairman, and firing anyone triggers a reaction. [TV Tropes: Motorsport Manager](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/MotorsportManager)
- D9. Let's Build a Zoo's lead developer draws its dark humor from real zoo anecdotes (the lost dog that can be returned or dressed as a lion comes from a real case) and rejects a strict good versus evil meter, letting players mix saintly and diabolical choices. [Game Rant: Let's Build a Zoo interview](https://gamerant.com/lets-build-a-zoo-interview-dark-humor-moral-choice-systems-anecdotes/)
- D10. Game Dev Tycoon starts the player alone in a garage in the early 1980s, then moves through bigger offices, hired staff, an R&D lab and a hardware lab. Metacritic: PC 68, iOS 89, Switch 81. [Wikipedia: Game Dev Tycoon](https://en.wikipedia.org/wiki/Game_Dev_Tycoon)

### Inferences
- D1 / D4 few roles, traits with tradeoffs, training: BORROW. Fit: five or six roles (gate and parking, grounds crew, ride and electrical maintenance, security, medics, guest services). Seasonal hires come from an applicant pool each spring with one upside and one downside trait. Returning staff keep their training, which gives the yearly loop continuity.
- D3 break as planning window: BORROW. Fit: the offseason is where layout, contracts and hiring happen, and the fair itself is mostly watching and reacting.
- D5 unexplained drops: AVOID. Fit: the end-of-day report must attribute every change (attendance down 8%: rain 5, gate price 2, bad press 1).
- D5 dense packing wins: AVOID. Fit: fixed lots and adjacency penalties stop "cram everything in" from being the best play.
- D6 morale with a strike threshold: ADAPT. Fit: seasonal crews on a 12-day fair with heat and long shifts. Morale falls with overtime, heat and incidents, and at a threshold a crew calls off for a day. Telegraph it with a visible meter.
- D7 candidate demands and auto-replacement: ADAPT lightly. Fit: one demand per hire (no night shifts, wants a golf cart). Skip hourly scheduling. Use day and night shift only.
- D8 traits that affect coworkers: ADAPT. Fit: crew chiefs with traits that buff or drag their zone.
- D2 / D9 humor from named, real-flavored content: BORROW. Fit: a fair PA announcer, a local radio voice, deep-fried food names, pun-heavy vendor names and incident cards based on real fair stories. Keep the announcer line pool large (D5 complaint about repeats).
- D10 garage-to-campus growth: ADAPT. Fit: visible upgrades to the fair office and gate as the organization grows.

### Gaps
- Two Point Campus course points, year-end grading and staff details were not in the review read. The NME developer interview failed to load.
- No wage numbers found for Two Point or Big Ambitions staff.
- Software Inc and Prison Architect 1's staff hiring model were not sourced.
- Game Dev Tycoon's timeline length, review-score logic and bank bailout are not on the page read (from memory the game runs about 30 to 35 in-game years and scores each release against the player's own past best, unverified).

## 5. Seasonal and annual loops, board objectives, getting fired

### Takeaway
Yearly loops stay fresh when three things change between cycles: the targets (negotiated up or down with an owner), the cast (staff, acts and partners whose value drifts), and the rules (votes or policies that take effect next season). Boards work best when the player chooses how ambitious to be, more ambition brings more budget, and repeated misses, not one bad year, get them fired.

### Cited Findings
- E1. Motorsport Manager: at season start the player picks a target from options the chairman frames around past results, and in create-a-team mode promising a higher finish brings more money. Repeated misses, overspending and poor decisions lower his approval until one more failure means dismissal. [TV Tropes: Motorsport Manager](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/MotorsportManager)
- E2. Motorsport Manager's governing body votes on rule changes several times a year, and changes apply the following season. Proposing one normally costs $1 million. Between seasons the player commits to suppliers for next year's car and cannot back out once started. [TV Tropes: Motorsport Manager](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/MotorsportManager)
- E3. Football Manager shows board and supporter confidence as bars across five areas (competition results, finances, individual matches, transfer dealings, player performance) plus a summary. The manager can request more time, funds or facility upgrades, and can escalate a refusal into an ultimatum that stakes the job. Pestering the board after a refusal raises the risk of dismissal. [FM Scout: Confidence](https://www.fmscout.com/confidence.htm)
- E4. Football Manager boards set two layers of expectation (described for FM2014): short-term season targets negotiated in the first board meeting, and a long-term club philosophy such as developing youth or signing high-profile players that constrains decisions across the whole tenure. Strong results buy tolerance for missing a philosophy item, and fans and media can sway the board. [Passion4FM: board expectations](https://www.passion4fm.com/football-philosophies-board-expectations/)
- E5. Stardew Valley runs four 28-day seasons with a daily energy bar and long-term Community Center bundles that unlock new areas. Critics credit the loop with making each day feel distinct, and it had sold over 50 million copies by February 2026. [Wikipedia: Stardew Valley](https://en.wikipedia.org/wiki/Stardew_Valley)
- E6. Transport Tycoon keeps long runs moving through aging: vehicles get less reliable and costlier to maintain until replaced, and new models appear over the decades. [Wikipedia: Transport Tycoon](https://en.wikipedia.org/wiki/Transport_Tycoon)
- E7. A tycoon forum thread proposes a board that decides each year whether the manager keeps the job and sets short and long-term goals, plus shareholders expecting growth. The poster notes Railroad Tycoon 3's version failed because the board was always satisfied. [Automation forum thread](https://discourse.automationgame.com/t/common-problem-of-nearly-all-business-tycoon-games/2919)
- E8. Festival Tycoon changes the board between events: sponsors can hit financial trouble and bands rise or fall in fame, which moves their booking cost. [StackUp review](https://www.stackup.org/post/review-festival-tycoon)
- E9. Two Point Museum has the player rotate between museums and return to earlier ones for new challenges, and JWE3's campaign runs concurrent maps under one growing reputation. [PC Gamer: Two Point Museum review](https://www.pcgamer.com/games/sim/two-point-museum-review); [TechRadar: JWE3 review](https://www.techradar.com/gaming/jurassic-world-evolution-3-review)

### Inferences
- E1 choose your own target, ambition buys budget: BORROW. Fit: each winter the Fair Board offers three attendance and surplus targets. The bolder pledge unlocks a bigger capital budget or better loan terms. Two missed years in a row puts the job at risk.
- E2 rule votes that land next season: ADAPT. Fit: the board or state legislature passes one policy per offseason (alcohol hours, minimum wage, a youth curfew ordinance, a new health code) and the player can lobby. This is cheap content that changes the puzzle yearly.
- E2 locked pre-season commitments: BORROW. Fit: contracts signed in the offseason (midway operator, headline acts, vendors) are binding once the fair opens.
- E3 confidence broken out by area: BORROW. Fit: a board confidence panel with bars for finances, attendance, safety, agricultural mission and community relations. The player sees which bar is sinking before any warning arrives.
- E3 requests and ultimatums: ADAPT. Fit: the player can ask the board for a capital grant, a land purchase or a loan extension, with a cooldown and a confidence cost on refusal.
- E4 long-term philosophy: BORROW. Fit: each state fair has a standing identity (agriculture first, family friendly, biggest concerts, cheapest gate) that scores every year and differs per fair, so Ohio and Texas play differently.
- E5 fixed calendar with dated events: BORROW. Fit: the fair's own schedule (opening day, senior day, kids day, livestock sale, closing fireworks) gives each day a different crowd mix.
- E6 aging: ADAPT. Fit: rides, pavilions and restrooms age year to year and lose appeal, so there is always something to replace and novelty has to be bought.
- E7 always-satisfied board: AVOID. Fit: targets scale off the player's own last result.
- E8 drift between events: BORROW. Fit: offseason news changes act fees, vendor fortunes and sponsor budgets.
- E9 rotating between sites: ADAPT. Fit: once several fairs are unlocked, the player can return to an earlier fair with harder goals rather than abandoning it.

### Gaps
- The official Football Manager manual page did not load, so current Club Vision details (objective importance levels, five-year plan, grading) are unverified. The Passion4FM source describes FM2014.
- No source read covers how sports sims handle the offseason cast refresh (drafts, youth intake, transfer windows) in detail.
- No farming-sim source was found on Stardew's festivals or its year-three evaluation. The Wikipedia page does not cover them.
- Game Dev Tycoon's use of console generations as a pacing clock was not confirmed.

## 6. Loans, debt and bankruptcy as the opening goal, and what replaces the loan

### Takeaway
A debt deadline is a proven opening hook: Recettear built a whole game on it and sold over half a million copies. The danger is what comes after: once the loan is gone, money piles up and the game goes flat. The games that handle it switch the goal (endless or survival modes, score, stars) or keep adding sinks whose cost rises with success.

### Cited Findings
- F1. OpenTTD difficulty presets set the maximum starting loan at £300,000 (easy), £150,000 (medium) or £100,000 (hard), with a custom range up to £500,000, and yearly interest of 2%, 3% or 4%. Interest is paid each year and does not reduce principal, and the loan ceiling creeps up with game time. [OpenTTD Wiki: Difficulty settings (archive)](https://wiki.openttd.org/en/Archive/Manual/Settings/Difficulty)
- F2. Transport Tycoon opens with the player borrowing to build, the stated aim is the most profit over the game, and play can continue past the end date with scoring switched off. [Wikipedia: Transport Tycoon](https://en.wikipedia.org/wiki/Transport_Tycoon)
- F3. RCT community advice: at interest of 10% or more, repay quickly or save before borrowing, and treat monthly interest above about $120 as the signal to pay down. [RCT Wiki: Hints and Tips](https://rct.fandom.com/wiki/Hints_and_Tips)
- F4. Recettear: the whole campaign is repaying 820,000 pix within one month of daily play. Missing the deadline ends the run, and the player restarts keeping merchant level and items but not money. Clearing the debt unlocks New Game+, an endless mode with no debt, and survival modes with ever-growing weekly payments. Sales passed 500,000 on Steam by July 2017, and Metacritic is 82. [Wikipedia: Recettear](https://en.wikipedia.org/wiki/Recettear:_An_Item_Shop%27s_Tale)
- F5. County Fair frames each fair as a foreclosure fight: a minimum income is due by the end of the fair. [Gamezebo: County Fair review](https://www.gamezebo.com/reviews/county-fair-review/)
- F6. SimCity fail states are debt-driven: in the original, missing a year-end loan payment removes the mayor, and in SimCity 2000, 3000 and 4 staying in the red too long does. SimCity 2000's finance advisor pushes bonds whenever rates are low regardless of whether cash flow can carry them. [TV Tropes: SimCity](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/SimCity)
- F7. Theme Park ends in bankruptcy if the money runs out, and its positive goal is selling the park at auction to fund a move. [Wikiwand: Theme Park](https://www.wikiwand.com/en/Theme_Park_(video_game)); [TV Tropes: Theme Park](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/ThemePark)
- F8. Players on a tycoon developer forum name surplus cash as the genre's common late-game problem. One reply argues the surplus is a symptom of too few good ways to spend, and suggests research whose cost rises steeply the further ahead the player pushes. [Automation forum thread](https://discourse.automationgame.com/t/common-problem-of-nearly-all-business-tycoon-games/2919)
- F9. Cities: Skylines II added land upkeep specifically because the late game was not challenging enough: upkeep is a share of each tile's purchase cost that rises from 5% to 25% as more tiles are owned. [Paradox: Tile upkeep explained](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/tile-upkeep-explained)
- F10. Jurassic World Evolution was criticized because players had to sit and wait for cash with no way to speed time. [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution)

### Inferences
- F1 difficulty as loan size and rate: BORROW. Fit: easy, standard and hard starts differ only in loan cap and interest, which is simple to explain and tune.
- F1 interest-only with separate principal: ADAPT. Fit: with one fair per year, use an annual payment due after closing day. A loan schedule of three to five fair-years gives the opening arc.
- F4 hard deadline with a soft restart: ADAPT. Fit: missing the payment does not have to end the save. The board can restructure once (higher rate, a board seat for the bank, a forced sale of a land parcel), and a second miss ends the run with some unlocks kept.
- F4 post-debt modes: BORROW. Fit: after payoff, open endless play plus a hard mode where the state cuts its subsidy every year.
- F2 / F7 goal swap after payoff: BORROW. Fit: the goal shifts from survive to grow: attendance records, a capital campaign for a landmark building, then buying into the next state fair.
- F6 advisor pushing debt: ADAPT. Fit: a banker advisor who always recommends borrowing is a good comic voice as long as the player learns to weigh it.
- F8 / F9 rising sinks: BORROW. Fit: land upkeep, aging infrastructure, bigger acts and board-mandated community projects all scale with success, so cash never sits idle.
- F10 waiting for cash: AVOID. Fit: money arrives in daily lumps during the fair and in decisions during the offseason. No idle timers.

### Gaps
- OpenTTD's bankruptcy rule (how many quarters in the red before a company is closed or sold) is not on the page read.
- Capitalism Lab loan and credit mechanics were not retrieved. Search results did not surface a usable page.
- No source found for RCT's "repay loan and reach park value" objective type or loan increments. From memory these exist in RCT2 scenarios, unverified.
- No designer interview found that discusses loan payoff as a deliberate first-act goal.

## 7. Land expansion and unlocks

### Takeaway
Buyable land works when the price reflects what the parcel contains, when owning more costs more to hold, and when the purchase changes what the player can do rather than just adding room. The disliked versions are ones with unexplained gaps or caps tied to buggy side systems.

### Cited Findings
- G1. Cities: Skylines II starts every city with 9 tiles that carry no upkeep. A tile's price depends on what is in it (buildable land, resources), and water-heavy tiles are cheapest. Upkeep on purchased tiles is a percentage of purchase cost that climbs from 5% to 25% as the count grows and applies to every tile already owned. The developers added it to force a choice about whether to expand, not just where, and report mixed player feedback. [Paradox: Tile upkeep explained](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/tile-upkeep-explained)
- G2. RCT players complain about buyable areas where a few tiles lack the for-sale flag, leaving holes that can never be built on. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- G3. RCT scenario authors use land price as a difficulty lever, for example cheap land combined with high loan interest. [RCT Wiki: General Scenario Guide](https://rct.fandom.com/wiki/General_Scenario_Guide)
- G4. Two Point Hospital lets the player expand a hospital into adjoining plots. [Wikipedia: Two Point Hospital](https://en.wikipedia.org/wiki/Two_Point_Hospital)
- G5. Theme Park treats expansion as relocation: sell the park, then buy a plot elsewhere with different economy, weather, terrain and land value. [Wikiwand: Theme Park](https://www.wikiwand.com/en/Theme_Park_(video_game))
- G6. Jurassic World Evolution gates new islands behind star ratings, and reviewers criticized the islands as small. [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution)
- G7. RollerCoaster Tycoon World tied raising the guest cap to influencer objectives, and bugs could leave the cap stuck, which players hated. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- G8. Festival Tycoon makes the small venue free and charges for bigger ones, and a reviewer found repeating small events more profitable before stepping up. [StackUp review](https://www.stackup.org/post/review-festival-tycoon)

### Inferences
- G1 content-based price and holding cost: BORROW. Fit: each locked parcel has a card listing lot count, hookups, road frontage and neighbors. Price reflects that, and each parcel adds yearly upkeep (mowing, lighting, security coverage). With maybe 6 to 10 parcels per fair, a rising upkeep rate keeps "buy everything" from being automatic.
- G1 buy during the offseason only: inference from the annual loop. Fit: land deals close in winter, so the purchase is a headline decision once a year.
- G2 holes: AVOID. Fit: parcels are whole, named and hand-drawn on the fixed map.
- G3 land price as scenario lever: BORROW. Fit: a land-locked urban fair has few expensive parcels, a rural fair has many cheap ones.
- G4 adjacent plots: BORROW. Fit: parcels unlock outward from the core, and some carry a purpose (a second parking field, a campground, a grandstand site) so buying one opens a new system rather than more of the same.
- G5 relocation: ADAPT. Fit: moving to the next state fair is the big unlock, and the old fair stays playable.
- G6 small maps behind star gates: ADAPT. Fit: gate parcels behind both cash and a fair-tier or board approval, and make sure late parcels are large enough to matter.
- G7 caps tied to side systems: AVOID. Fit: any attendance cap must come from something the player can see and fix (parking spaces, gate lanes, fire-code capacity).
- G8 free small tier: ADAPT. Fit: year one uses only the core grounds, which keeps the first fair readable.

### Gaps
- No prices or pacing data found for RCT land or construction rights, Two Point plot purchases, or Planet Zoo. The OpenRCT2 researcher may have the RCT numbers.
- Cities: Skylines II's exact upkeep curve between 5% and 25% is shown only as a graph.
- No source found on how players feel about Two Point's plot pricing.

## 8. Security, crime and incidents (maps to night disorder)

### Takeaway
The incident systems players accept share one shape: a visible pressure meter fed by neglect, clear warnings before the break, a small set of response tools, and a cause the player can trace back to their own choices. The ones players dislike are guard-density chores (RCT) and incidents that repeat with nothing new to decide (Jurassic World Evolution).

### Cited Findings
- H1. Prison Architect's developer describes riots in the sequel as the product of long neglect, not chance. Unmet needs raise each inmate's Frustration, with food and sleep counting fastest, and failed parole and punishment add more. When the average gets very high, ordinary outbursts become a riot. [Paradox: PA2 feature highlight, riots](https://www.paradoxinteractive.com/games/prison-architect-2/news/feature-highlight-riots)
- H2. The same post lists the warnings: a Frustration bar that nearly fills, staff alerts, tenser music, and an overlay coloring inmates green to red so the player can find hot spots first. [Paradox: PA2 feature highlight, riots](https://www.paradoxinteractive.com/games/prison-architect-2/news/feature-highlight-riots)
- H3. During a riot, inmates only take over areas with no security staff present, and a progress bar fills faster as more of the prison falls. Responses are pause and assess, send non-rioters to cells, lock all doors (which can trap staff), and call riot squads early. Riot failure can be turned off for newcomers. [Paradox: PA2 feature highlight, riots](https://www.paradoxinteractive.com/games/prison-architect-2/news/feature-highlight-riots)
- H4. Prison Architect 2 is still unreleased: it was delayed indefinitely in August 2024, changed developers, ran closed betas in January and April 2026, and now lists a first-half 2027 window. [Wikipedia: Prison Architect 2](https://en.wikipedia.org/wiki/Prison_Architect_2)
- H5. In the first Prison Architect, reports color-code needs from green to red, and long-unmet needs lead to fights, attacks on staff, escape attempts or joining a riot. [Prison Architect Wiki: Needs](https://prison-architect.fandom.com/wiki/Needs)
- H6. RCT vandalism is tied to litter and vomit on nearby paths. Vandals show a red face and smash benches, lamps and bins, and a security guard only protects path items close to him. Community advice is one guard per 3 or 4 path tiles. [RCT Wiki: Guests and Staff](https://rct.fandom.com/wiki/Guests_and_Staff); [RCT Wiki: Hints and Tips](https://rct.fandom.com/wiki/Hints_and_Tips)
- H7. Players rank RCT security guards among the series' annoying mechanics because their range is so small that many are needed, and keeping guests happy and paths clean prevents vandalism better anyway. [TV Tropes: RCT Scrappy Mechanic](https://tvtropes.org/pmwiki/pmwiki.php/ScrappyMechanic/RollerCoasterTycoon)
- H8. Theme Park: unhappy visitors can bring thugs who pop balloons, steal food and beat up entertainers, and too few guards means crime. [Wikiwand: Theme Park](https://www.wikiwand.com/en/Theme_Park_(video_game))
- H9. Jurassic World Evolution: a division left at low reputation sabotages the park (a power cut that frees dinosaurs, or an introduced disease). The player can build shelters, backup power and storm warning centers, and responds with ranger and capture teams. Reviewers found breakouts and disasters repetitive. [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution)
- H10. Jurassic World Evolution 3 automates the response: cameras spot an escapee and send a helicopter. One reviewer notes a dinosaur keeps escaping until its needs are met, and chose to handle captures by hand for fun. [Gamepressure: JWE3 review](https://www.gamepressure.com/editorials/reviews/jurassic-world-evolution-3-review-essential-for-dinosaur-fans-lac/z17a9); [TechRadar: JWE3 review](https://www.techradar.com/gaming/jurassic-world-evolution-3-review)
- H11. SimCity ties incidents to coverage and policy: in SimCity 4 fires start where fire coverage is thin and most random disasters were removed in favor of player-triggered ones, legalizing gambling adds money but raises crime by 20%, and overfunding police makes citizens complain of oppression. [TV Tropes: SimCity](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/SimCity)
- H12. SimTower's bomb threat is a decision event: pay the ransom or have security search for the bomb before it goes off. [Wikipedia: SimTower](https://en.wikipedia.org/wiki/SimTower)
- H13. Supermarket Simulator lets the player deter shoplifters with cameras, alarm sensors or guards. It holds 92% positive across 34,812 Steam reviews. [Steam: Supermarket Simulator](https://store.steampowered.com/app/2670630/Supermarket_Simulator/)
- H14. Zoo Tycoon's escaped animals can kill visitors, while Planet Zoo's predators cannot attack guests. [Wikipedia: Zoo Tycoon](https://en.wikipedia.org/wiki/Zoo_Tycoon); [Wikipedia: Planet Zoo](https://en.wikipedia.org/wiki/Planet_Zoo)

### Inferences
- H1 to H3 pressure meter, layered warnings, zone capture, small toolset: BORROW as the template for night disorder. Fit: an evening "tension" meter per zone, fed by things the player controls (unsupervised teen share of the crowd after dark, dead-lit areas, long lines, alcohol hours, heat, closed rides, earlier incidents) and lowered by security coverage, lighting, staffed activities and policies. Warnings arrive in order: sample guests' comments, a security chief note, a zone turning amber then red on the map. If a zone goes red with no coverage, a takeover event starts and spreads to adjacent uncovered zones.
- H3 response tools: ADAPT. Fit: night-phase choices such as close the midway early, move officers between zones, call sheriff's deputies (costly, hurts next-day press), turn on all lights, or announce closing. Each has a price.
- H3 optional failure: BORROW. Fit: a setting to soften or disable takeovers for relaxed play.
- H6 / H7 guard-per-tile chores: AVOID. Fit: security is bought as zone coverage per shift, not as individuals with tiny radii. Root-cause prevention (cleanliness, lighting, crowd happiness) should beat raw headcount, as RCT players already believe.
- H8 unhappy crowds attract troublemakers: BORROW. Fit: disorder risk rises with the day's dissatisfaction, linking day play to night risk.
- H9 neglected stakeholder sabotage: ADAPT with caution. Fit: a snubbed group can cause trouble (vendor walkout, neighbor complaints to the city), but sign-post it. Avoid repeating the same incident with nothing new to decide.
- H10 automation: ADAPT. Fit: late-game upgrades (camera network, command post) auto-resolve small incidents so only large ones need the player.
- H11 coverage and policy tradeoffs: BORROW. Fit: longer beer hours raise revenue and risk, and heavy-handed security lowers family and teen satisfaction. Over-policing must have a cost, or max security is the only answer.
- H12 decision events: BORROW. Fit: a few high-stakes night cards with two or three options.
- H13 layered deterrents: BORROW. Fit: cameras, lighting, fencing and guards as stacking investments with different upfront and running costs.
- H14 lethality choice: follow Planet Zoo. Fit: disorder costs money, reputation, injuries and press. Keep it non-graphic and avoid tying it to any real demographic beyond "unsupervised teens", which is the designer's stated theme.

### Gaps
- The Prison Architect 2 riot design is from a 2024 developer post on an unreleased game, so the shipped version may differ. Prison Architect 1's own riot and danger rules were not found on the page read.
- No source found on how SimCity or Tropico compute crime numerically.
- No game found that models a nighttime youth crowd problem, curfews or chaperone policies. This appears to be new ground.
- Two Point Museum's thief and vandal mechanics were only mentioned in passing in the reviews read.

## 9. Random events, decision cards and advisors

### Takeaway
Events feel fair when the deck is filtered by the current state, when active storylines crowd out filler, when the player chooses the timing of big policy moves, and when the game does not moralize. They feel unfair when the cause is hidden or when advisors nag about things the player cannot act on.

### Cited Findings
- I1. Reigns draws each card from a "bag" rebuilt after every decision: cards that do not fit the current state are removed, recently played cards are removed, and the rest are weighted by size. An active event such as a war adds about ten heavily weighted cards that crowd out generic ones until it ends. The game started with about 50 cards and tracks four meters (church, people, army, money). [Game Developer: Reigns deep dive](https://gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-)
- I2. The Reigns designer's lessons: players invent links between unrelated cards, so build on that. Once players learn some cards react to earlier choices, every card feels like it might matter. Early tests showed the bare loop held attention for about ten minutes, so longer hooks were needed. [Game Developer: Reigns deep dive](https://gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-)
- I3. Frostpunk's laws first appeared as pop-up reactions to events, which the team found gave no agency. They changed it so the player decides when to pass a law, and ordered each law tree so every step goes slightly further than the last. The game withholds judgment on purpose. [PC Gamer: Frostpunk developers interview](https://www.pcgamer.com/frostpunk-developers-on-hope-misery-and-the-ultimately-terrifying-book-of-laws)
- I4. Frostpunk's two society meters came from different places: discontent from citizens' unmet needs, hope from research on what keeps survivors going. [PC Gamer: Frostpunk developers interview](https://www.pcgamer.com/frostpunk-developers-on-hope-misery-and-the-ultimately-terrifying-book-of-laws)
- I5. Tropico 6 factions each have liked and disliked edicts, constitution options and buildings, and each has a named ultimatum with a concrete penalty. Examples: the Capitalists trigger a financial crisis that halves export prices and doubles costs, the Communists call a strike that spares only fire stations and the military, and the Militarists stage a coup. [Game Rant: Tropico 6 factions](https://gamerant.com/tropico-6-every-faction-explained-guide/)
- I6. Tropico 7 (Gaming Minds / Kalypso, date not given in the dev log) builds on a political matrix that places citizens, factions and the player. Edicts can only be enacted near the player's own position, and meeting a faction's demands earns a deal that allows one edict from that faction's side. [Kalypso: Tropico 7 dev log 1](https://www.kalypsomedia.com/post/tropico-7-dev-log-1-part-1)
- I7. SimCity advisors argue for their own department rather than the whole city (the manual for SimCity 3000 says they may have agendas), SimCity 4 adds petitioners with demands, and players complain when advisors nag about options that do not exist. Disasters can be switched off in SimCity 2000. [TV Tropes: SimCity](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/SimCity)
- I8. Motorsport Manager's dilemmas offer several options that each hurt someone: a mechanic caught leaking data can be fired (short-staffed), fined (upsets him and the chairman) or ignored (badly upsets the chairman). [TV Tropes: Motorsport Manager](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/MotorsportManager)
- I9. Two Point Hospital epidemics give a limited vaccine supply and a reputation penalty if any infected patient is missed. [Wikipedia: Two Point Hospital](https://en.wikipedia.org/wiki/Two_Point_Hospital)
- I10. Jurassic World Evolution's division contracts were called arbitrary and repetitive by reviewers. [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution)

### Inferences
- I1 state-filtered weighted deck: BORROW. Fit: one event card per fair day and a few per offseason month, drawn from a deck filtered by weather, day of the fair, which vendors and acts are on site, and tension. A heat wave or a food-safety scare adds its own heavy cards for a few days.
- I2 memory: BORROW. Fit: cards that reference earlier choices ("the funnel cake vendor you kept last year is back with a complaint") make a yearly loop feel personal.
- I3 player-timed policy book: BORROW. Fit: a Fair Policy book with short escalating tracks (security: bag checks, then a youth chaperone rule, then an evening curfew; alcohol: hours and zones; pricing: discount days). Passing one has a cooldown and a visible tradeoff. Policies are set in the offseason or once per fair day.
- I3 no moralizing: BORROW. Fit: report consequences in numbers and press quotes, and let the player decide what kind of fair they run.
- I4 paired meters: ADAPT. Fit: guest happiness (today) and community goodwill (long-term) as two separate gauges.
- I5 factions with named ultimatums: ADAPT. Fit: five or six fair stakeholders (agricultural societies and 4-H, vendors' association, midway operator, neighbors, sheriff, sponsors). Each has a specific, stated threat when ignored. Keep it lighter than Tropico.
- I6 deals unlock off-limits policies: ADAPT. Fit: doing a favor for a stakeholder earns a one-time pass (the sheriff backs a later closing time).
- I7 biased advisors: BORROW the bias, AVOID the nagging. Fit: three or four advisors with clear agendas (treasurer, operations chief, ag director, security chief) who only speak when the player can act on it.
- I7 disaster toggle: BORROW. Fit: an option to reduce random events.
- I8 every option costs someone: BORROW. Fit: this is the right shape for vendor disputes and staff incidents.
- I9 limited-resource emergency: ADAPT. Fit: a food-borne illness scare with a limited number of inspections to spend that day.
- I10 arbitrary contracts: AVOID. Fit: requests must follow from the stakeholder's stated interest.

### Gaps
- The Reigns article does not discuss previewing consequences. From memory the game shows which meters a choice will affect but not the direction or size, unverified.
- Frostpunk cooldown lengths and Tropico election math were not in the sources read.
- No GDC talk on event fairness was retrieved in full. The Reigns GDC Vault talk exists but was not read.

## 10. Day and night or phase-based time, speed controls, end-of-day reports

### Takeaway
Plan-then-run is well established in event sims (Festival Tycoon's create and live modes, Two Point Campus's summer). Day-ending tallies are common in small recent titles. The clearest lesson is negative: lack of speed control or forced waiting is one of the most repeated complaints across three decades of the genre.

### Cited Findings
- J1. Festival Tycoon separates a create mode for designing the grounds from a live mode for running the event, and ends each festival with a profit report. [Steam: Festival Tycoon](https://store.steampowered.com/app/1326270/Festival_Tycoon/); [StackUp review](https://www.stackup.org/post/review-festival-tycoon)
- J2. Two Point Campus gives the player the summer to plan before students arrive. [GameWatcher: Two Point Campus review](https://www.gamewatcher.com/reviews/two-point-campus-review/13343)
- J3. Recettear runs on a daily cycle split into fixed periods, and opening the shop, adventuring or visiting town each use up time, so the day is a budget. [Wikipedia: Recettear](https://en.wikipedia.org/wiki/Recettear:_An_Item_Shop%27s_Tale)
- J4. Dungeon Tycoon (2024) runs in day shifts that close with a profit tally, and Tavern Keeper (2025) narrates chance-driven events during service, per a June 2026 roundup of current tycoon games. [DualShockers roundup](https://www.dualshockers.com/management-games-that-prove-tycoon-games-havent-gone-anywhere/)
- J5. Seavale Fair plans an end-of-day results screen followed by spending on upgrades, with day and night cycles and weather. Feste Feiern plans festival days with an evening rush and a cash-up. [Steam: Seavale Fair](https://store.steampowered.com/app/3080120/); [Steam: Feste Feiern](https://store.steampowered.com/app/5288880)
- J6. Speed complaints recur: GameSpot found RCT's game speed limiting, reviewers disliked that Jurassic World Evolution could not be sped up, County Fair's reviewer wanted fast-forward while waiting on money goals, and SimTower was criticized as slow. [Wikipedia: RollerCoaster Tycoon](https://en.wikipedia.org/wiki/RollerCoaster_Tycoon_(video_game)); [Wikipedia: Jurassic World Evolution](https://en.wikipedia.org/wiki/Jurassic_World_Evolution); [Gamezebo: County Fair review](https://www.gamezebo.com/reviews/county-fair-review/); [Wikipedia: SimTower](https://en.wikipedia.org/wiki/SimTower)
- J7. High speed has its own risk: in SimCity, running fast with disasters on can let one fire destroy a city before the player reacts. [TV Tropes: SimCity](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/SimCity)
- J8. Prison Architect 2's riot guidance starts with pausing to assess. [Paradox: PA2 feature highlight, riots](https://www.paradoxinteractive.com/games/prison-architect-2/news/feature-highlight-riots)
- J9. In Project Highrise, money changes only post at day end, which is what makes the midnight rent trick possible. [Steam guide: Project Highrise](https://steamcommunity.com/sharedfiles/filedetails/?id=866875907)
- J10. Festival Tycoon runs a live social feed of attendee opinion during the event. [StackUp review](https://www.stackup.org/post/review-festival-tycoon)
- J11. A Festival Management Roguelite turns settlement into a decision: the player picks which bands get paid. [Steam: A Festival Management Roguelite](https://store.steampowered.com/app/5026870/)
- J12. Stardew Valley's day starts with a full energy bar that drains with each task, and critics credit that structure with making days feel distinct. [Wikipedia: Stardew Valley](https://en.wikipedia.org/wiki/Stardew_Valley)

### Inferences
- J1 / J2 plan phase then run phase: BORROW. Fit: offseason = plan (months as a handful of turns), fair = run (one turn per day, with morning setup, day, evening and night segments).
- J3 / J12 the day as a budget: ADAPT. Fit: give the manager a few "attention" actions per day segment (walk a zone, meet a vendor, handle an incident in person). That makes each day a set of choices rather than a spectator replay.
- J4 / J5 end-of-day tally: BORROW. Fit: a nightly report with gate, parking, commission by vendor, wages, incidents, weather and a short list of guest quotes, plus the reason for each change. Follow with a short morning briefing for the next day's forecast and schedule.
- J6 speed control: BORROW. Fit: each day segment should resolve in under a minute at default speed, with a skip-to-next-decision button, and auto-pause on any event that needs a choice (also answers J7 and J8).
- J9 day-end settlement exploit: AVOID. Fit: lock prices per segment and log mid-day changes so the report shows them.
- J10 live feed: BORROW. Fit: a ticker of sample guest comments during the day is cheap and fits "crowd math plus visible sample".
- J11 settlement as a decision: ADAPT. Fit: on closing night, choose rebates, bonuses and who gets invited back.

### Gaps
- Supermarket Simulator's end-of-day flow is not described on its store page, so it is not cited here.
- No source found on ideal day length or session length for day-by-day management games.
- Dungeon Tycoon and Tavern Keeper are cited from a one-line roundup description only.

## 11. What makes a management sim satisfying over the long run versus tedious

### Takeaway
Players and designers agree on the failure modes: a solved economy where one fix always works, surplus cash with nothing worth buying, busywork that passes for depth, and feedback that does not explain itself. What works is systems that swing and interact, scenarios with a real chance of losing, transparent numbers, and friction that comes from decisions rather than chores.

### Cited Findings
- K1. A lead designer writing for Game Developer argues that tycoon play goes stale because a solution found once keeps working, buildings barely affect each other (a police station that trims crime by 15%), and players steady every falling number by adding one more building until everything sits near perfect. He says hovering between 50% and 80% is dull and that swings are what create interest. [Game Developer: mediocre depth in management games](https://www.gamedeveloper.com/design/what-should-we-do-with-mediocre-gameplay-depth-in-management-games-)
- K2. His remedies: cut any parameter that cannot produce an interesting situation, use chain reactions and multipliers instead of small additions, prefer mechanics specific to the setting over generic needs like food and water, design backward from the moment you want players to experience, make early failure pay something back, and reward unconventional play. He holds up RimWorld as the model. [Game Developer: mediocre depth in management games](https://www.gamedeveloper.com/design/what-should-we-do-with-mediocre-gameplay-depth-in-management-games-)
- K3. Another Game Developer piece says friction in a management game should come from mechanics, strategy and puzzle-solving, never from repetitive tasks or mindless bottlenecks, and advises mapping every system's dependencies and doing the throughput math before building. [Game Developer: making a management simulator](https://www.gamedeveloper.com/design/what-developers-need-to-know-about-making-a-management-simulator)
- K4. In a tycoon community thread started by a developer, players praise scenarios with rising difficulty, real economic consequences, the risk of losing, and transparent systems they can learn and optimize. They dislike economies that are just flavor (Planet Coaster is called a design tool with a park attached), sandbox play with no fail state, hard modes that only slow progress, overwhelming complexity, and busywork such as hand-building queue lines. [r/tycoon thread mirror](https://reddit.birdcat.cafe/r/tycoon/comments/18yfowu/best_improvements_to_tycoon_games_and_what_do_you)
- K5. The same thread includes a dislike of timed pressure that removes choice (Ixion and Frostpunk are named) and of samey scenarios in Two Point Hospital. [r/tycoon thread mirror](https://reddit.birdcat.cafe/r/tycoon/comments/18yfowu/best_improvements_to_tycoon_games_and_what_do_you)
- K6. On a tycoon developer forum, one side blames late-game boredom on too much money and proposes boards and shareholders, and the other says surplus cash signals missing ways to spend it. [Automation forum thread](https://discourse.automationgame.com/t/common-problem-of-nearly-all-business-tycoon-games/2919)
- K7. Colossal Order said Cities: Skylines II lacked challenge late in a city's life, which is why tile upkeep was added, and that player reaction to the added cost was split. [Paradox: Tile upkeep explained](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/tile-upkeep-explained)
- K8. Parkitect's developers found that player input during early access shaped the game more than expected, and that a tutorial and campaign were what players asked for most. [Texel Raptor: Seven years of Parkitect](https://www.texelraptor.com/blog/seven-years-of-parkitect)
- K9. Critics hit Planet Zoo for the opposite problem from Planet Coaster: guest, staff and welfare systems that add up to overwhelming micromanagement, with GameSpot likening it to spreadsheet work. [Wikipedia: Planet Zoo](https://en.wikipedia.org/wiki/Planet_Zoo)
- K10. Two Point Museum reviewers wanted clearer cause and effect: the game often does not say why money or happiness is falling. [PC Gamer: Two Point Museum review](https://www.pcgamer.com/games/sim/two-point-museum-review)
- K11. RCT's praise at launch was for being easy to enjoy straight away, and Two Point Hospital's launch complaints included missing convenience features (no sandbox, no room copy and paste). [Wikipedia: RollerCoaster Tycoon](https://en.wikipedia.org/wiki/RollerCoaster_Tycoon_(video_game)); [Wikipedia: Two Point Hospital](https://en.wikipedia.org/wiki/Two_Point_Hospital)

### Inferences
- K1 / K2 swings and chain reactions: BORROW as a design rule. Fit: fair days should differ a lot. Weather, day-of-week, headline acts and incidents should multiply each other (hot Saturday plus a sold-out concert plus short-staffed gates is a crisis, a rainy Tuesday is a loss to contain).
- K2 setting-specific mechanics: BORROW. Fit: spend the design budget on commission, lot adjacency, the calendar, livestock and night tension, and keep generic needs (hunger, thirst, toilets) as simple crowd math.
- K2 design backward from moments: BORROW. Fit: list the stories the designer wants players to tell (the teen takeover, the rained-out concert, the vendor revolt, the record Saturday) and make sure a system exists to produce each.
- K3 decisions over chores: BORROW. Fit: no per-guest or per-staff clicking. The player's inputs are contracts, prices, policies, zone staffing and event responses.
- K4 risk of losing and transparency: BORROW. Fit: the loan gives the fail state, and the nightly report gives the transparency.
- K5 time pressure that removes choice: AVOID. Fit: the fair's fixed length is pressure enough. Avoid real-time countdowns within a day.
- K6 / K7 late-game sinks: BORROW. See section 6.
- K8 tutorial and campaign: BORROW. Fit: year one at the Ohio State Fair is the tutorial, with systems switched on one fair-year at a time.
- K9 / K10 depth without fiddliness, and explained feedback: BORROW as a test. For each system ask: does it create a decision, and can the report explain its effect in one line? If not, cut it.
- K11 convenience features: BORROW. Fit: copy last year's setup as the starting point for the new year, so returning players only change what they want to.

### Gaps
- No full GDC talk or first-party postmortem on long-run retention in management sims was retrieved. The two Game Developer pieces are opinion essays, one by a working designer and one by a blogger building his first game.
- The community thread is a small sample from a mirror site, not a survey.
- No playtime or retention data found for any game in this survey.

## 12. Gaps and opportunities: what no surveyed game does that a state fair makes possible

### Takeaway
The survey found no game combining a tenant-commission economy, a fixed annual calendar, a public-mission stakeholder layer and a distinct night risk phase. Those four are where a state fair setting gives original design room, and each has a proven partial model to lean on.

### Cited Findings
- L1. The nearest tenant-revenue model found is Airport CEO's rent plus per-sale commission plus sales-target bonus. No surveyed game lets the player set a commission rate that tenants react to. [Airport CEO Wiki: Shopping](https://airportceo.fandom.com/wiki/Shopping)
- L2. The fair-themed games found are a 2007 traveling carnival title with 50% positive reviews, a 2008 casual game, and unreleased cozy or regional projects. [Steam: Ride! Carnival Tycoon](https://store.steampowered.com/app/12560); [Gamezebo: County Fair review](https://www.gamezebo.com/reviews/county-fair-review/); [Steam: Seavale Fair](https://store.steampowered.com/app/3080120/); [Steam: Feste Feiern](https://store.steampowered.com/app/5288880)
- L3. Planet Zoo's conservation credits show a second, mission-based currency can sit beside cash in a commercial sim. [Wikipedia: Planet Zoo](https://en.wikipedia.org/wiki/Planet_Zoo)
- L4. Designers who have written on the genre recommend setting-specific mechanics over generic ones and designing backward from desired moments. [Game Developer: mediocre depth in management games](https://www.gamedeveloper.com/design/what-should-we-do-with-mediocre-gameplay-depth-in-management-games-)
- L5. Festival Tycoon's early-bird sales as price discovery and a roguelite's cash-out-or-gamble choice show two small mechanics in the events niche that have no equivalent in theme park sims. [StackUp review](https://www.stackup.org/post/review-festival-tycoon); [Steam: A Festival Management Roguelite](https://store.steampowered.com/app/5026870/)
- L6. Recent releases confirm the genre is active through 2026: Planet Zoo 2 (October 2026), SoundFest (May 2026), and 2026 titles such as Town to City, Hotel Architect and Sintopia in a mid-year roundup. [OpenCritic: Planet Zoo 2](https://opencritic.com/game/20786/view); [Steam: SoundFest](https://store.steampowered.com/app/4619060/); [DualShockers roundup](https://www.dualshockers.com/management-games-that-prove-tycoon-games-havent-gone-anywhere/)

### Inferences
All items below are original design proposals, not findings. Real-world fair practices mentioned here are my assumptions and need checking by whoever researches actual state fairs.
- O1. Commission as the central dial. The player sets a fair-wide or per-category commission rate, booth fee and sales guarantee. Vendors accept, counter or walk based on last year's take-home and their alternatives. High commission tempts vendors to underreport, which makes auditors a staff role. Add waitlists, category exclusivity (one lemonade concession per zone, sold at a premium), anchor vendors who draw crowds, and yearly renewal as the churn moment.
- O2. The midway operator contract. One big offseason decision: sign a single carnival company for the whole midway (flat guarantee plus a share of ride gross, less control) or book independent rides lot by lot (more control, more risk).
- O3. The calendar as content. A fixed run of days with themed days (senior day, kids day, discount day, livestock sale day, concert nights, closing fireworks) and a weather forecast means the player plans staffing and pricing per day rather than once.
- O4. Night as its own phase with a policy book. Combine the Prison Architect style tension meter with a Frostpunk style escalating policy track (lighting, bag checks, chaperone rule, curfew, early midway close), each with attendance and goodwill costs. No surveyed game has a nighttime crowd-composition problem.
- O5. A public mission beside profit. A second currency (ribbons or heritage points) earned from livestock shows, judged competitions, youth exhibitors and free educational exhibits. The Fair Board scores both money and mission, so a pure cash strategy loses the job.
- O6. Stakeholder factions unique to a fair: agricultural societies and youth clubs, vendors' association, midway operator, neighbors, sheriff, sponsors, state legislature. Each has a stated interest and a specific threat.
- O7. Offseason use of the grounds. Rent buildings for expos, RV shows and concerts in the off months for small income and wear, which gives the offseason turns their own decisions.
- O8. Parking and arrival as the first system. Lot capacity, price, shuttle and traffic set the daily attendance ceiling and the first impression. Neighbors selling lawn parking is a ready-made event card.
- O9. The yearly "new food" reveal. One headline food item each year works as marketing, a vendor negotiation and a press event.
- O10. Grandstand acts as a mini booking game. Flat guarantee versus ticket split, weather insurance, and an act's fame drifting year to year.
- O11. Advance ticket sales as price discovery and early cash against the loan.
- O12. Push-your-luck hours. Each evening the player can extend midway hours for more revenue at rising tension, a small nightly gamble.
- O13. Ten fairs as ten rule sets. Each state fair gets its own landmark attractions, identity goal, weather odds, parcel map, loan terms and local policy quirks, so moving fairs changes the puzzle instead of reskinning it.
- O14. Carry-over memory. Copy last year's layout as the default, let vendors and staff remember how they were treated, and keep an annual record book (attendance by day, best-selling item, worst incident) that the board and press quote.
- O15. Exit surveys. Because guests are crowd math plus a visible sample, an end-of-day survey by guest type (families, teens, seniors, exhibitors) can state plainly what each group liked and resented, which answers the unexplained-feedback complaint aimed at Two Point Museum.

### Gaps
- The "no direct competitor" reading rests on a limited search of Steam and general web results. Console-only, mobile, Roblox and itch.io titles were not searched.
- Real state fair business practices (commission ranges, midway contracts, chaperone policies, offseason rentals, parking economics) were not researched here and should come from the real-world fair researcher before any numbers are set.
- Capitalism Lab, SimAirport, Software Inc, Football Manager's current manual and Game Dev Tycoon's internals remain unsourced in these notes.
