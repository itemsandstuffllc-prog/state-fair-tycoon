# Ready-made 3D models for State Fair Tycoon

Researched December 27, 2026. This is not legal advice. Read the license you rely on, and save a copy of it with each download.

## Short answer

**Start with these:**

1. **[Quaternius](https://quaternius.com/)**. Free, animals are animated, pack pages say CC0. First stop for animals and farm buildings.
2. **[Kenney](https://kenney.nl/support)**. Free, CC0, consistent style. Coaster kit, food, small animated characters.
3. **[Poly Pizza](https://poly.pizza/) and Sketchfab downloads marked CC0 or CC BY**. For one-offs: golf cart, helicopter, tractor, big wheel. Style will vary.
4. **One cheap paid ride pack from itch.io**, such as [HERA Funfair](https://heraklessi.itch.io/hera-funfair) ($9.99 top tier, GLB). The free sources don't cover carnival rides well. Read the caveat below first.

**The main license trap:** "royalty-free, commercial use OK" does not mean "OK in a browser game". Anyone can pull your GLB files out of the browser.

- CC0 and CC BY allow that.
- [TurboSquid](https://www.turbosquid.com/help/en/articles/9937422-royalty-free-license) effectively forbids a three.js game with open-format models.
- [CGTrader](https://www.cgtrader.com/pages/terms-and-conditions) requires you to stop players getting at the model.
- Synty, Unity, Fab and most itch packs ban passing files on, but don't clearly say whether a web game counts.

A related trap: don't put paid model files in a public GitHub repo. That is handing them out.

**Butter cow:** I found no ready-made butter sculpture. The cheapest try is a CC0 cow and calf, posed in Blender with one butter material. If that looks weak, commission it. It is the piece players will look at up close.

## Comparison

"Web" means: can the model files be sent to a player's browser?

| Source | Fits | License | Web | Price | Format |
|---|---|---|---|---|---|
| Kenney | coaster, food, people, cars | CC0 | Yes | Free | check pack |
| Quaternius | animals, people, farm | CC0 (see note) | Yes | Free | FBX, often glTF |
| Poly Pizza | one-offs | CC0 or CC BY | Yes | Free | GLTF, FBX/OBJ |
| Sketchfab CC | one-offs | per model | CC0/BY yes | Free | glTF, GLB |
| itch CC0 packs | animals, people | CC0 | Yes | Free to ~$6 | GLB |
| itch paid packs | rides, animals | each differs | Unclear | $3 to $10 | GLB, FBX |
| threejsassets | rides | own license | Unclear | $49 or $69 | Draco GLB |
| ITHappy | rides | paid license | Unclear | $26.70 on sale | glTF, FBX |
| Synty | farm, carnival | own EULA | Unclear | $20 to $100 | FBX |
| Unity Asset Store | rides, animals | Unity EULA | Unclear | $15 to $45 seen | mostly Unity |
| Fab | rides, animals | Fab EULA | Unclear | varies | varies |
| CGTrader | chairlift, rides | Royalty Free | No, as is | free to $100 | varies |
| TurboSquid | broad | Royalty Free | No | varies | varies |

Prices and formats are sourced in the sections below.

## Licenses in plain words

**CC0 ([Kenney](https://kenney.nl/support), Quaternius, some itch and Poly Pizza).** Commercial use yes, credit no, extraction fine. Kenney: "all game assets on the asset pages are public domain licensed (CC0)". Don't use Kenney's logo.

**Quaternius needs a careful read.** Its pack pages still link CC0 (for example [Downtown City, May 2026](https://quaternius.com/packs/downtowncitymegakit.html)). It also has a newer [Quaternius Asset License](https://quaternius.com/license.html) dated August 28, 2026. That one allows commercial games without credit, but you may not "extract, repackage, sublicense, sell, or otherwise redistribute the Assets" on their own. It doesn't mention web games. I could not tell which packs it covers. Check the license file inside each download. The license page says the version in force when you got the files applies.

**CC BY ([4.0 text](https://creativecommons.org/licenses/by/4.0/legalcode.en)).** Commercial use yes, credit required, extraction fine. You may not add encryption or other locks that limit reuse of that model. Keep a credits screen. Avoid [NC (non-commercial)](https://creativecommons.org/licenses/by-nc/4.0/). Also skip ND (no changes) and SA (share alike) unless you have read them.

**Sketchfab store license.** The store was [announced as closing in October 2024, with sales moving to Fab](https://en.wikipedia.org/wiki/Sketchfab). If you already own a store model, its [Standard license](https://sketchfab.com/licenses) bars letting others "use, download, extract or access the Licensed Material as a stand-alone file." Treat that as a problem for plain GLB files.

**Synty ([one-time license](https://syntystore.com/pages/one-time-purchase-licence), July 9, 2026). Careful read.** Commercial games yes, any engine, no credit requirement seen. It says "You must not share the source files of any Assets outside your team." I found nothing on web builds or extraction. Ask Synty in writing before using it. If you buy, the one-time license is safer than the [subscription](https://syntystore.com/pages/standard-subscription-licence), which stops you using assets in new work after you cancel.

**Unity Asset Store ([EULA](https://unity.com/legal/as-terms), last updated December 2024). Careful read.** The grant section names no Unity engine requirement. Assets must ship "as an embedded component of that Licensed Product". Web games and file extraction are not addressed. Some assets carry extra "Restricted Asset" terms.

**Fab ([license page](https://www.fab.com/eula)). Careful read.** The summary says any compatible engine is fine. It bans "Resell or redistribute the asset for free on a standalone basis", or letting others do so. Extraction from web games is not addressed. I only got the non-binding summary, not the full text. Content marked [UE-Only](https://www.unrealengine.com/eula/content) can be used only with Unreal, so skip it.

**CGTrader ([terms](https://www.cgtrader.com/pages/terms-and-conditions), section 21A, undated).** Games are allowed when the model is inside a proprietary format. You must take reasonable steps to "prevent the end user from gaining access to the Product". The [help page](https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License) gives encryption or a proprietary format as examples. A plain GLB does not meet this.

**TurboSquid ([license](https://www.turbosquid.com/licensing), [FAQ](https://www.turbosquid.com/help/en/articles/9937423-royalty-free-license-faq)).** Models need a "proprietary format that cannot be opened in a publicly available software application". WebGL from Unity, Unreal and a few engines is excepted. Other WebGL needs written approval. Skip it.

**threejsassets. Careful read.** The [pack license](https://threejsassets.com/license) bans redistributing files and says nothing on extraction. The subscription license on the same page requires assets to be "embedded in an end product, not extractable from it". Ask which applies to your web game.

**ITHappy. Careful read.** Its [one-time license](https://ithappystudios.com/one-time-purchase-licence-agreement/) bans redistributing assets "as standalone items". No clause on web games or extraction.

## Animals

Best picks:

| Pack | What's in it | License | Price | Notes |
|---|---|---|---|---|
| [Left It Running, Farm Animals](https://leftitrunning.itch.io/animated-farm-animals) | cow, pig, sheep, goat, horse, rabbit, chicken and 7 more | CC0 | free starter; full from $3.57 on sale to Jan 2 | GLB, FBX. 1,700 to 6,000 tris. Animated. No calf |
| [EH98, Low Poly Farm Animals](https://eh98.itch.io/low-poly-farm-animals-rigged-animated) | 16 incl. calf, lamb, piglet, goat, rabbit, chicken | royalty-free, no resale | $2.99 on sale | GLB, FBX. 610 to 1,198 tris. Animated |
| [SproutG, Meadow Animals](https://sproutg.itch.io/meadow-animals-3d) | 12 incl. calf, goat, chicken; no rabbit | no sharing files | $2.99 | GLB, FBX. 2,000 to 4,200 tris. 112 animations |
| [Quaternius Farm Animal Pack](https://quaternius.com/packs/farmanimal.html) | 7 animals; [Poly Pizza's bundle](https://poly.pizza/bundle/Farm-Animal-Pack-1kUvRTPLzT) lists llama, pig, pug, sheep, horse, cow, zebra | CC0 | free | Old (June 2018). Animated. glTF via Poly Pizza |
| [Quaternius Ultimate Animated Animals](https://quaternius.com/packs/ultimateanimatedanimals.html) | 12 animals, not named on the page | CC0 | free | glTF, 12+ animations each |

**Caveat on the three itch packs.** All say they were built by AI-written scripts, not sculpted by hand. They are also new (SproutG went up December 26). Script-built animals may look much like your current joined-shapes cow. Look at them up close before counting on them.

**Others**

- [Kenney Cube Pets](https://kenney.nl/assets/cube-pets): CC0, animated, 24 files. Cube style, probably wrong for this game.
- [Poly Pizza cow search](https://poly.pizza/search/cow): many cows. A [Quaternius one](https://poly.pizza/m/5XSc2Fka3F) is CC0. A [64-animal bundle](https://poly.pizza/bundle/Animals-ULEaWm7bsY) mixes CC0 and CC BY, so check each model.
- [Unity: Farm Life](https://assetstore.unity.com/packages/3d/characters/animals/farm-life-animated-low-poly-farm-animals-8-animals-63-breeds-418280): $14.99, 8 animals, 63 breeds, animated. Useful for breed variety if the Unity license works for you.

**Butter cow:** start from a smooth, hand-made cow (try Quaternius first). Delete the animation, pose it, apply one pale yellow material, and scale a copy for the calf.

## Carnival rides

Ride animation matters less than separate parts. If the wheel, seats and horses are separate objects, your code can spin them.

| Pack | Rides | Price | Notes |
|---|---|---|---|
| [HERA Funfair](https://heraklessi.itch.io/hera-funfair) | rides, coaster pieces, games, food (ride list not itemized) | free 16 models; $4.99 for 78; $9.99 adds colors | GLB, FBX. Under 13k tris each. 15 animations. No resale. Published Dec 24. AI-assisted graphics |
| [Merryvale Park](https://sandial.itch.io/merryvale-park-low-poly-theme-park-mega-pack) | 760 theme park models, rides and coasters | $10+ | GLB. 119 animated. No raw redistribution. Published today. AI-assisted |
| [Surprise Development](https://surprise-development.itch.io/amusement-park-pack) | 300 models, 100 large attractions | $5.99+, free sample | GLB with 3 detail levels. Static, moving parts grouped. AI-scripted |
| [ITHappy Amusement Park](https://ithappystudios.com/environment/amusement-park/) | 30 rides, 33 buildings, 187 props | $26.70 on sale, list $89 | glTF. About 1.2k tris average. Web terms unclear |
| [threejsassets Fairground](https://threejsassets.com/packs/fairground) | big wheel, carousel, teacups, drop tower, coaster kit, stalls | $49, or $69 lifetime Stylised | Draco GLB for three.js. 800 to 139,000 tris; the carousel is the heavy one |
| [Assets.fun Fairground](https://assetsdotfun.itch.io/fairground-carnival-night-01) | wheel, horse carousel, chair swing, bumper cars, small coaster, train, fun house | $2 | GLB. 99k tris total. **No license stated. Don't use without asking** |
| [Synty Horror Carnival](https://syntystore.com/products/polygon-horror-carnival) | wheel, merry-go-round, teacups, swing chairs, bumper car | $99.99, shown sold out | FBX. Horror look |

**Free**

- [Kenney Coaster Kit](https://kenney.nl/assets/coaster-kit): CC0 coaster and theme park pieces.
- [Poly Pizza big wheel](https://poly.pizza/m/5KiVEnXN5Cw): CC BY 3.0, from 2017.
- [Sketchfab low poly fairground](https://sketchfab.com/3d-models/fairground-low-poly-9ed8924d8a67411d96cb2236d9a426d1): CC BY 4.0, 334k tris for the whole scene. Split it up first.

**Gaps**

- **Flying elephants:** nothing found.
- **Giant slide:** nothing confirmed. It is a simple shape, so keep it in code.
- **Chairlift:** [CGTrader has several](https://www.cgtrader.com/3d-models/chairlift), but its license is the web problem above. Keep it in code.

## Fair buildings and structures

No pack found for a fair-style coliseum, concert hall or grandstand. These are mostly boxes and roofs. Code is a reasonable way to keep building them.

- **Barns:** [Quaternius Farm Buildings](https://quaternius.com/packs/farmbuildings.html), CC0, 13 untextured models, FBX/OBJ, old (2018).
- **Barns, paid:** [Synty Farm Pack](https://syntystore.com/products/polygon-farm-pack), $49.99, 15 buildings.
- **Food stands, ticket booths, gates, tents:** the ride packs above include many of these ([Assets.fun list](https://assetsdotfun.itch.io/fairground-carnival-night-01), [threejsassets list](https://threejsassets.com/packs/fairground)).
- **Food for stall counters:** [Kenney Food Kit](https://kenney.nl/assets/food-kit), CC0, 200 files.
- **Arena:** [one Sketchfab low poly arena](https://sketchfab.com/3d-models/arena-low-poly-25821d86141d48659e8ba8275f6c9c08), CC BY, about 2k tris. I did not check its look.

## People

Budget matters most here. My arithmetic for 3,000 visible guests:

| Triangles per person | Total on screen |
|---|---|
| 750 | 2.25 million |
| 1,400 | 4.2 million |
| 13,000 | 39 million |

- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) (CC0, about 13k tris) are **too heavy** for the crowd. Fine for a few close-up staff.
- [Munchkin Gaming, 12 characters](https://munchkin-jonesy.itch.io/low-poly-characters): about 749 tris, 7 bones, 6 animations, one palette texture, GLB. $5.99. Commercial OK, no resale. Chibi style, and some are knights and skeletons.
- [kayquer crowd characters](https://github.com/kayquer/low-poly-characters-rigged-animated): CC0, 55 characters, 1,058 to 1,806 tris, 10 animations, GLB. Script-generated, some faces AI-made.
- [Kenney Mini Characters](https://kenney.nl/assets/mini-characters): CC0, animated, 25 files. Triangle count not stated.
- [Quaternius Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html): CC0, 11 characters with swappable parts, 24 animations, glTF. Triangle count not stated. There is a [Women pack](https://quaternius.com/packs/ultimatemodularwomen.html) too (not checked).

**Technical catch.** Ordinary skinned characters can't be drawn thousands at a time cheaply in three.js. You would bake the animation into textures (vertex animation textures). [three-vat](https://github.com/MikeFernandez-Pro/three-vat) does this (MIT, small young project, demo shows 500). Recoloring also needs per-person shader work. A practical plan: keep your code-built guests for the far view, and try models under about 800 tris only if close-up looks demand it.

## Vehicles

| Item | Pick | License | Tris |
|---|---|---|---|
| Tractor | [Sketchfab, Rabit](https://sketchfab.com/3d-models/tractor-low-poly-ce8df28df8f04f43991cc7c3c64e3479) | CC BY 4.0 | about 4k |
| Tractors (2), paid | [Synty Farm Pack](https://syntystore.com/products/polygon-farm-pack), $49.99 | Synty EULA | not stated |
| Golf cart | [Sketchfab, apolodz](https://sketchfab.com/3d-models/low-poly-golfcart-5233072cb81145b99a06eaa94eafdd2e) | CC BY 4.0 | 18.6k (heavy) |
| Golf cart | [Poly Pizza, Eric Wilson](https://poly.pizza/m/cHsYy--qKC0) | CC BY 3.0 | not stated |
| Helicopter | [Sketchfab, antonmoek](https://sketchfab.com/3d-models/low-poly-helicopter-5bbed2de9baa4a13a7faa72653b78b64) | CC BY 4.0 | 1.9k |
| Cars, parking lot | [Kenney Car Kit](https://kenney.nl/assets/car-kit), updated Jan 2026 | CC0 | not stated |
| Hay wagon | none confirmed; build in code | | |

Free Sketchfab downloads come as [glTF, GLB or USDZ through its API](https://sketchfab.com/developers/download-api).

## Commissioning a freelance artist

Published figures vary a lot. Most come from studios or price-guide sites with something to sell.

| Item | Range | Source |
|---|---|---|
| Low-poly animal | $70 for one Fiverr gig's basic tier (model only) | [gig page](https://www.fiverr.com/parswa2770/create-3d-low-poly-character-model) |
| Low-poly character | $1,000 to $2,500 (studio) | [gamedevoutsourcing, Nov 2026](https://www.gamedevoutsourcing.com/blog/game-art-outsourcing-costs-and-studios) |
| Simple low-poly prop or building piece | $130 to $700 | [freelancerates, 2026](https://www.freelancerates.net/hire/3d-artist-cost) |
| Vehicle (nearest thing to a ride) | $800 to $4,000+ (not low-poly specific) | [Pixune, July 2026](https://pixune.com/blog/how-much-does-3d-art-outsourcing-cost/) |
| Low-poly scene, per location | $1,500 to $5,500 | [gamedevoutsourcing](https://www.gamedevoutsourcing.com/blog/game-art-outsourcing-costs-and-studios) |
| Mid-level US hourly | $55 to $110 | [freelancerates](https://www.freelancerates.net/hire/3d-artist-cost) |

I found no price for a ride or a matched set of 20. My estimate for 20 simple static models is $2,600 to $14,000 (20 times the prop range). Rigged animals and complex rides would add to it. Put in writing that you get the rights to ship the files in a web game, plus the source files.

## AI model generators

They turn text or an image into a textured mesh.

| Tool | Cost | Commercial and ownership terms |
|---|---|---|
| Meshy | [free; Pro $20/month list](https://www.meshy.ai/pricing). Exports include GLB, FBX, OBJ | [Terms](https://www.meshy.ai/terms-of-use): free output belongs to Meshy, shared to you as CC BY 4.0 with credit. Paid users own output as far as law allows. The page is dated January 1, 2027, a few days ahead |
| Tripo | price not confirmed | [Terms, Nov 2026](https://www.tripo3d.ai/terms): free outputs are public and you waive rights so anyone can use them. Paid outputs are yours, commercial use included |
| Hyper3D Rodin | [free previews; $30/month Creator](https://hyper3d.ai/pricing) | [Terms](https://hyper3d.ai/legal/terms) don't say you own output; commercial export depends on plan |
| Hunyuan3D 2.1 (self-run) | free weights, needs a GPU | [License](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE) excludes the EU, UK and South Korea, and bars showing outputs there. Bad fit for a web game |

**Ownership:** the [US Copyright Office](https://www.copyright.gov/newsnet/2025/1060.html) says prompts alone don't give you copyright in the output. You may not be able to stop others copying such a model.

**Known weaknesses** ([one developer blog](https://wavect.io/blog/ai-3d-model-generators-game-development-2026/)): invented backs and undersides, dense messy meshes that animate badly, shading baked into textures, rigs needing hand work, and poor style matching across a set. Expect cleanup in Blender.

## Delivery size

**Rough sizes**

- My estimate for an untextured low-poly model of 1,000 triangles, uncompressed: about 50 to 100 KB.
- A textured, animated character of 1,058 to 1,806 triangles: [231 to 378 KB as GLB](https://github.com/kayquer/low-poly-characters-rigged-animated).
- 67 fairground assets, 1.1 million triangles, Draco: [6.2 MB total](https://threejsassets.com/packs/fairground).

**Compression**

- **Draco:** geometry [typically 80 to 95% smaller](https://compress-glb.com/blog/draco-compression/); whole textured game assets often 30 to 60%.
- **Meshopt:** [about 2 to 4 times smaller than already-quantized data](https://github.com/zeux/meshoptimizer), then gzip helps further. Usually [a bit larger than Draco](https://compress-glb.com/blog/draco-compression/).
- **KTX2:** helps textured models. One Khronos example: a [2K normal map went from 3.32 MB PNG to 0.31 MB](https://www.khronos.org/assets/uploads/developers/presentations/3D_on_the_Web_2026_-_Best_Practices_for_Compressing_glTF_Textures.pdf), with about 81% less GPU memory.
- One [December 2026 test](https://terryl.in/en/blog/gltf-compression-threejs): a 5.97 MB model became 1.01 MB (Draco) or 1.36 MB (Meshopt). A texture-heavy 9.83 MB one barely moved until KTX2 took it to 0.85 MB.

**My view:** flat-colored models with one small shared palette texture don't need KTX2. Use Meshopt. A few hundred such models should total single-digit to low tens of MB. Load rides and animals as needed. [Cloudflare Pages caps each file at 25 MiB](https://developers.cloudflare.com/pages/platform/limits/).

FBX and OBJ convert to GLB in Blender (free). Check scale, materials and animations after converting.

## What I could not confirm

1. **Web delivery** under Synty, Unity, Fab, ITHappy, threejsassets and the non-CC0 itch packs. None clearly says yes.
2. **Which Quaternius license** covers which pack (CC0 on pack pages, newer custom license on the site).
3. **Full Fab license text.** Only the summary loaded.
4. **What the models look like.** I read pages; I opened no files and judged no screenshots. Style match is unchecked for every pack.
5. **Contents:** animal names in Quaternius Ultimate Animals; Kenney pack file lists, formats and any tractor; HERA's exact ride list.
6. **Triangle counts** for Kenney, most Quaternius packs, Synty and most Poly Pizza models.
7. **Tripo prices and formats**, and Rodin formats.
8. **Prices** for a low-poly ride, a building alone, or a matched set of 20. Upwork and Fiverr guide pages would not load.
9. **Flying elephants, hay wagon, grandstand, concert hall:** no ready-made model confirmed. Searches were not exhaustive.
10. **Whether prices still hold.** Several are holiday sales. Some pages came from stored copies, a few from October or November 2026.
11. **Out of stock:** Synty's [Simple series](https://syntystore.com/collections/all/simple) and Horror Carnival showed "sold out". I don't know why.

## Sources

**Free and CC**
- https://kenney.nl/support
- https://kenney.nl/assets/coaster-kit
- https://kenney.nl/assets/food-kit
- https://kenney.nl/assets/car-kit
- https://kenney.nl/assets/mini-characters
- https://kenney.nl/assets/cube-pets
- https://quaternius.com/
- https://quaternius.com/license.html
- https://quaternius.com/packs/farmanimal.html
- https://quaternius.com/packs/ultimateanimatedanimals.html
- https://quaternius.com/packs/farmbuildings.html
- https://quaternius.com/packs/universalbasecharacters.html
- https://quaternius.com/packs/ultimatemodularcharacters.html
- https://quaternius.com/packs/downtowncitymegakit.html
- https://poly.pizza/bundle/Farm-Animal-Pack-1kUvRTPLzT
- https://poly.pizza/bundle/Animals-ULEaWm7bsY
- https://poly.pizza/m/5XSc2Fka3F
- https://poly.pizza/m/5KiVEnXN5Cw
- https://poly.pizza/m/cHsYy--qKC0
- https://sketchfab.com/licenses
- https://sketchfab.com/developers/download-api
- https://en.wikipedia.org/wiki/Sketchfab
- https://creativecommons.org/licenses/by/4.0/legalcode.en
- https://creativecommons.org/licenses/by-nc/4.0/

**Stores and packs**
- https://syntystore.com/pages/one-time-purchase-licence
- https://syntystore.com/pages/standard-subscription-licence
- https://syntystore.com/products/polygon-farm-pack
- https://syntystore.com/products/polygon-horror-carnival
- https://syntystore.com/collections/all/simple
- https://unity.com/legal/as-terms
- https://assetstore.unity.com/packages/3d/environments/landscapes/amusement-park-low-poly-3d-models-pack-235574
- https://assetstore.unity.com/packages/3d/characters/animals/farm-life-animated-low-poly-farm-animals-8-animals-63-breeds-418280
- https://www.fab.com/eula
- https://www.unrealengine.com/eula/content
- https://www.cgtrader.com/pages/terms-and-conditions
- https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License
- https://www.cgtrader.com/3d-models/chairlift
- https://www.turbosquid.com/licensing
- https://www.turbosquid.com/help/en/articles/9937422-royalty-free-license
- https://threejsassets.com/license
- https://threejsassets.com/packs/fairground
- https://ithappystudios.com/one-time-purchase-licence-agreement/
- https://ithappystudios.com/environment/amusement-park/

The itch.io, GitHub, commissioning, AI and compression pages are linked where they are used above.
