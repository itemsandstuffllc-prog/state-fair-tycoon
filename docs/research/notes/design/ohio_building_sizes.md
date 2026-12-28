# Ohio fairgrounds: published building sizes

Written December 27, 2026. This note collects sizes the venue publishes for its buildings, so the game map's footprints can be set to real sizes. The game map was traced from the fair's illustrated visitor map, which draws buildings larger than life.

Rules followed: published figures only. Nothing was measured from satellite images or online maps.

## Sizes from the venue's rate sheet

Source for every row unless noted: https://www.ohioexpocenter.com/p/planevent/pricing (read December 27, 2026).

| Building on the rate sheet | Published size | What it measures | Building in `map.json` |
|---|---|---|---|
| Bricker Multi-Purpose | 155,000 sq ft | Event floor | `bricker-marketplace` |
| Brown Arena | 104,000 sq ft | Event floor | `brown-sheep-building` |
| Celeste Center | 60,000 sq ft | Open floor. The venue's page gives a peak ceiling height of 53 ft and a permanent stage 75 ft by 32 ft: https://www.ohioexpocenter.com/p/facilities/celeste-center | `celeste-center` |
| Coliseum | 25,200 sq ft | Arena floor only, not the seating or the building | `taft-coliseum` |
| North Commercial and Poultry Pavilion | 36,288 sq ft each | Event floor | `machinery-social-hall` and `rabbit-and-poultry` (our matching, not confirmed) |
| South Commercial | 25,740 sq ft | Event floor | `fair-flea-market` (our matching, not confirmed) |
| Congress Pavilion | 196 ft by 94 ft | Outer size | Not matched to a building on our map |
| Cooper Arena | 14,212 sq ft | Arena floor only | `cooper-arena` |
| Denny Hales Pavilion | 300 ft by 128 ft | Outer size | `denny-hales-arena` |
| Gilligan Complex | 1,012 stalls. South half 70,000 sq ft | Half the complex | `gilligan-complex` |
| Kasich Hall, entire building | 75,000 sq ft | Exhibit floor. The lobby, meeting rooms and cafe are extra | `kasich-hall` |
| Lausche Building | 52,000 sq ft. North two-thirds 35,100 sq ft | Event floor | `lausche-youth-space` |
| Ohio Showcase Building | First floor event space 1,866 sq ft, food hall 4,868, second floor with patio 4,293 sq ft | Rooms, not the building | `ohio-showcase` |
| Ohio Agriculture Center | Exhibit hall 100,000 sq ft: north hall 60,000, south hall 40,000 | Exhibit floor. The venue's page gives 100,760 sq ft of exhibit floor and 177,491 sq ft in total: https://www.ohioexpocenter.com/p/planevent/buildings-and-floorplans/ohio-agriculture-center | `agriculture-center` |
| O'Neill Building | 78,000 sq ft | Event floor | `oneill-swine-building` |
| Paddock | 40,660 sq ft | Open ring | `practice-ring` (our matching, not confirmed) |
| Rhodes Center | Auditorium 15,680 sq ft: west half 6,720, east half 8,960. Cafeteria 6,500 sq ft | Rooms. The venue's floor plan shows two halls 96 ft and 138 ft long and 70 to 72 ft wide, and a cafeteria 100 ft by 65 ft, which puts the whole building at roughly 290 ft by 150 ft | `rhodes-center` |
| Voinovich Livestock and Trade Center | 71,000 sq ft | Event floor | `voinovich-livestock-center` |

The venue says it has more than one million square feet of event space. The rows above add up to about 1.09 million, so these figures are that event space.

## Scale references

- The chairlift: the fair's rides page calls it a half-mile ride with stations in Kiddieland and near the Cardinal Gate. Half a mile is 805 m. Our map's line is about 720 m. So the map's overall scale is right to within about a tenth, and it is the buildings that are drawn too large. Source: https://ohiostatefair.com/p/visit/rides
- The site: 360 acres, as the venue states.

## What this means for the map

Our `map.json` buildings cover about 437,000 sq m in all. That is about 4.7 million sq ft, against roughly 1.1 million sq ft of published event space plus the service buildings. Building by building, our footprints are about 1.5 to 2 times too long and wide.

## Not found

No published size for: the dairy building, the fine arts building, the Barnyard, the first aid, administration and maintenance buildings, the restroom buildings, the Cardinal Stage, the FFA building, the Ohio History Center, Ohio Village and the Highway Patrol Academy. These are shrunk by the typical factor of the buildings that do have a size, and marked low confidence.

## Still to do

- Confirm which of the three long pavilions is North Commercial, South Commercial and the Poultry Pavilion.
- Find which building is the Congress Pavilion.
- Outer sizes, not floor areas, for the arena, the concert hall and the long modern hall.
