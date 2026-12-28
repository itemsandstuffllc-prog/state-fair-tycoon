/**
 * Ohio's 2026 carnival rides. Swappable data: nothing in the core depends on the names.
 *
 * The names are invented. Real ride names are not cleared for use, so none is written here. Row i of this list is row i of
 * docs/research/rosters/ohio_rides.csv, and its name is the one assets/data/ohio/names.json gives for that row.
 *
 * ANCHOR: the first 55 rows of that roster, the operator's own 2026 list with height limits.
 * Rows are name, class (0 thrill, 1 family, 2 kiddie), lowest height admitted in inches (with an adult where that is
 * allowed, 0 when no limit is listed), tallest height admitted (99 when there is no maximum), and whether the
 * operator's catalog tags the class. The seven untagged rides are classed by their height limit, a design choice.
 * The last column is the kind, which sets how many riders it takes an hour. Kinds other than thrill, family and kiddie come from
 * the roster's kind_inferred_from_name column.
 * One roster page also shows a 48 inch maximum that the roster marks as a likely typo, so it is left out.
 */
export const OHIO_RIDES: readonly (readonly [name: string, cls: number, min: number, max: number, tagged: boolean, kind: RideKind])[] = [
  ['Visitor from Beyond', 0, 48, 99, true, 'thrill'],
  ['Honey Bear Hop', 1, 42, 99, true, 'family'],
  ['The Big Splashdown', 0, 48, 99, true, 'thrill'],
  ['Puddle Bumpers', 1, 0, 99, true, 'water'],
  ['The Grand Sunflower Wheel', 1, 36, 99, true, 'wheel'],
  ['Little Whistle Express', 2, 36, 99, true, 'train'],
  ['The Sentinel', 0, 55, 99, true, 'thrill'],
  ['Cellar Drop', 0, 48, 99, true, 'thrill'],
  ['Baby Wyvern Flyers', 2, 36, 54, true, 'kiddie'],
  ['Backroad Buggy Bounce', 2, 36, 99, true, 'kiddie'],
  ['Dusty Gulch Railroad', 2, 36, 48, true, 'train'],
  ['Tiny Tiller Tractors', 2, 36, 54, true, 'kiddie'],
  ['Burlap Blitz Slide', 1, 36, 99, true, 'slide'],
  ['Floppy Ear Flyers', 2, 36, 99, false, 'kiddie'],
  ['Gunny Sack Slide', 1, 36, 99, true, 'slide'],
  ['Snappy Swamp Friends', 2, 36, 54, true, 'kiddie'],
  ['Far Out Wagon', 2, 39, 54, true, 'kiddie'],
  ['Power Chord', 0, 48, 99, true, 'thrill'],
  ['Creaky Manor', 0, 36, 99, true, 'dark'],
  ['Whirlybird Kids', 2, 36, 99, true, 'kiddie'],
  ['Corkscrew Sky', 0, 48, 99, true, 'thrill'],
  ['Copper Wyrm Coaster', 0, 48, 99, true, 'coaster'],
  ['Boogie Barn Funhouse', 0, 36, 99, true, 'funhouse'],
  ['Kickstand Kids', 2, 36, 54, true, 'kiddie'],
  ['Peanut Parade', 2, 36, 99, true, 'kiddie'],
  ['Box Kite Soar', 1, 42, 99, false, 'family'],
  ['The Long Way Down', 0, 54, 99, true, 'drop'],
  ['City Mouse Maze', 2, 36, 99, true, 'maze'],
  ['Banana Grove Maze', 1, 36, 99, true, 'maze'],
  ['Mud Bog Rigs', 2, 36, 99, true, 'kiddie'],
  ['Comet Cage', 0, 48, 99, true, 'thrill'],
  ['Lantern Garden Express', 1, 36, 99, true, 'family'],
  ['Four Wheel Frolic', 1, 32, 99, true, 'family'],
  ['Hoop of Embers', 0, 48, 99, false, 'thrill'],
  ['Sock Hop Cruisers', 1, 42, 99, true, 'family'],
  ['Stinger Swirl', 0, 42, 99, true, 'thrill'],
  ['High Seas Swing', 1, 42, 99, true, 'family'],
  ['Cloudline Cruiser', 0, 48, 99, true, 'thrill'],
  ['Eight Leg Jig', 0, 42, 99, true, 'thrill'],
  ['Top Spinner Frenzy', 0, 52, 99, false, 'thrill'],
  ['Thunderhead Run', 1, 42, 99, false, 'family'],
  ['Dizzy Gravy Boats', 2, 36, 99, true, 'kiddie'],
  ['Barrel Roll Twirl', 0, 42, 99, true, 'thrill'],
  ['Prairie Twirl', 0, 42, 99, true, 'thrill'],
  ['Cyclone Cellar', 1, 44, 99, true, 'family'],
  ['Tumbleweed', 0, 42, 99, true, 'thrill'],
  ['Goofy Hound Coaster', 1, 36, 99, true, 'family'],
  ['Topsy Turvy Shack', 0, 36, 99, true, 'funhouse'],
  ['Prairie Swings', 0, 48, 99, true, 'swing'],
  ['Puddle Duck Boats', 2, 36, 48, true, 'water'],
  ['Weathervane Whirl', 2, 36, 99, false, 'kiddie'],
  ['Bubbles the Whale', 2, 32, 99, false, 'kiddie'],
  ['Weightless Wonder Drum', 0, 42, 77, true, 'thrill'],
  ['The Big Stitch', 0, 48, 99, true, 'thrill'],
  ['Zig Zag Zoom', 0, 42, 99, true, 'thrill'],
];

/**
 * Riders an hour for each kind of ride, with half-full cars and slow loading. Capacities are not published for these rides, so every
 * number is a design choice, fitted to targets 47 to 49. They sit below what such rides could carry, because ride spending per guest is
 * anchored and works out to about one ride a visitor.
 */
export const RIDES_PER_HOUR = {
  thrill: 185, family: 260, kiddie: 155,
  coaster: 260, wheel: 300, swing: 225, drop: 125, dark: 170, funhouse: 215, slide: 335, maze: 265, train: 190, water: 110,
} as const;
export type RideKind = keyof typeof RIDES_PER_HOUR;
