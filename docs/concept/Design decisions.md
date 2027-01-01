# State Fair Tycoon: design decisions

Last updated December 27, 2026. This is the running log of what has been decided, what the designer has proposed, and what is still open. The research behind it is in "State Fair Tycoon design research.md" and the Research notes folder.

## The game

A management game where you run a state fair. Browser first, then mobile. About ten of the biggest US state fairs, starting with the Ohio State Fair. Each fair has fixed events and attractions (the butter cow, the gondola ride) and the player controls the management side: parking, pricing, the commission taken from vendors, staff, which vendors and food trucks and rides are on the grounds, and security.

## Decided

| Topic | Decision |
|---|---|
| Play view | Fixed map of the real grounds with fixed landmarks. The player fills open lots. |
| Land | Locked parcels can be bought to expand the map. |
| Time | Day by day with a night phase. Upgrades happen in the offseason. |
| Guests | Crowd math by hour and guest type, with a few hundred visible guests as a sample. |
| Night risk | Without security, the fair risks teen takeovers at night. |
| First round of work | Research and design, then review, before any build. |
| Level of detail | Same as the Trot Spot concept doc: simulation-backed tables, tunable values, budget, phases, open questions. |
| How the work is run | Fable oversees the project and handles complex planning. Other models are matched to the task. |
| Art direction | Overhead 3D, rotated in 90 degree steps, not free 360. The look follows the Trot Spot trailer render: clean models, marquee signs, awnings, soft light, mannequin guests. The five flat 2D style boards were rejected. |
| Platform order | Desktop browser first. A desktop app only if a browser cannot handle the load. Phones later. |

## The designer's ideas to build in

- **Startup loan.** Take a loan for startup money, then make the fair better each year with what you save.
- **Buy land.** Keep the fixed map, but unlock more plots by buying them.
- **Park and ride.** Visitors park free and take a bus of about 10 minutes. It costs the fair money and raises attendance.
- **Senior days and free mornings.** Free or discounted entry for certain groups, possibly in the morning only.
- **Concert tickets include admission.** A concert ticket gets the holder into the fair free.
- **Commission shapes the vendor mix.** The rate you set changes which vendors you can attract.
- **Weather changes sales.** Hot days sell more drinks. Rain sends people inside the buildings.
- **Lunch and dinner rushes.** Food demand peaks twice a day.
- **Cooling stations.** Relief from heat that the player can place.
- **Vendor RV parking.** Ohio has parking for vendors' RVs, so the game should too.
- **Learn from other sims.** Study OpenRCT2 and other sim games for ideas, then create original ones.

## Proposed, not yet confirmed

These are working assumptions from the planning chat and the research. Change any of them.

- **Loan structure.** Years one to three are about the loan. Missing payments two years running gets the manager fired by the fair board. Every year the board scores attendance, guest satisfaction, safety and profit. Savings go into offseason capital projects. The research report suggests three to five yearly payments collected after closing day.
- **Commission.** Default 15% (Ohio's real outdoor food rate), slider from 10% to 30%. Vendors accept, counter or walk each winter.
- **Parcels.** Six to ten named parcels per fair, bought in the offseason, each with yearly upkeep.
- **Night system.** A tension meter per zone with warnings in order before anything escalates.
- **Career ladder.** Do well in Ohio and a bigger fair offers you the job.
- **OpenRCT2.** Study how its systems work and write all code from scratch. Its source is GPL v3. Avoid reusing its exact number tables too.
- **Names.** Keep fair, attraction and sponsor names in a swappable data file until licensing is settled.
- **Tech.** TypeScript and canvas, hosted as a static site on Cloudflare Pages, wrapped with Capacitor for the app stores later.
- **Scope.** Ohio only at first. Other fairs come later as data packs.
- **Order of work.** Prototype commission, vendors and night as a numbers-only simulation of one Ohio fair before drawing anything.

## Open questions

1. Which ten fairs? By attendance the top ten state fairs are Texas, Minnesota, Iowa, Arizona, Tulsa, Ohio, North Carolina, New York, Washington and Wisconsin, with Indiana and Oklahoma City next. The research report suggests swapping in the Big E, which is a six-state fair.
2. Can real fair names, landmarks and sponsor names be used? Not researched yet. Needs a legal read before launch.
3. Midway: sign one carnival company for a share, or book rides one at a time?
4. Is a play-through a fixed number of years with a score, or an open-ended career?
5. Pricing: pay once, with later fairs as paid packs, is the best-received model for tycoon games. Not decided.
6. Starting numbers nobody publishes: parking capacity, park and ride cost and lift, food prices, security cost.

## Status

- Done: design research report and five sets of research notes.
- Running: ride, attraction and vendor rosters for the twelve largest state fairs.
- Next: concept doc with a balance simulation, then style mockups, then review.
