/**
 * Ohio's 2026 carnival rides. Swappable data: the names are not final and nothing in the core depends on them.
 *
 * ANCHOR: the first 55 rows of docs/research/rosters/ohio_rides.csv, the operator's own 2026 list with height limits.
 * Rows are name, class (0 thrill, 1 family, 2 kiddie), lowest height admitted in inches (with an adult where that is
 * allowed, 0 when no limit is listed), tallest height admitted (99 when there is no maximum), and whether the
 * operator's catalog tags the class. The seven untagged rides are classed by their height limit, a design choice.
 * The last column is the kind, which sets how many riders it takes an hour. Kinds other than thrill, family and kiddie come from
 * the roster's kind_inferred_from_name column.
 * Spinout's page also shows a 48 inch maximum that the roster marks as a likely typo, so it is left out.
 */
export const OHIO_RIDES: readonly (readonly [name: string, cls: number, min: number, max: number, tagged: boolean, kind: RideKind])[] = [
  ['Alien Abduction', 0, 48, 99, true, 'thrill'],
  ['Bear Affair', 1, 42, 99, true, 'family'],
  ['Big Kahuna', 0, 48, 99, true, 'thrill'],
  ['Bumper Boats', 1, 0, 99, true, 'water'],
  ['Century Wheel', 1, 36, 99, true, 'wheel'],
  ['Choo Choo Express', 2, 36, 99, true, 'train'],
  ['Defender', 0, 55, 99, true, 'thrill'],
  ['Downdraft', 0, 48, 99, true, 'thrill'],
  ['Dragons', 2, 36, 54, true, 'kiddie'],
  ['Dune Buggy Jump', 2, 36, 99, true, 'kiddie'],
  ['El Paso Train', 2, 36, 48, true, 'train'],
  ['Farm Tractors', 2, 36, 54, true, 'kiddie'],
  ['Fast Trax Slide', 1, 36, 99, true, 'slide'],
  ['Flying Elephants', 2, 36, 99, false, 'kiddie'],
  ['Fun Slide', 1, 36, 99, true, 'slide'],
  ['Gators', 2, 36, 54, true, 'kiddie'],
  ['Groovy Bus', 2, 39, 54, true, 'kiddie'],
  ['Hard Rock', 0, 48, 99, true, 'thrill'],
  ['Haunted House', 0, 36, 99, true, 'dark'],
  ['Helicopters', 2, 36, 99, true, 'kiddie'],
  ['Helix 360', 0, 48, 99, true, 'thrill'],
  ['Iron Dragon Coaster', 0, 48, 99, true, 'coaster'],
  ['Jukebox Fun House', 0, 36, 99, true, 'funhouse'],
  ['Jumping Cycles', 2, 36, 54, true, 'kiddie'],
  ['Jumping Jumbos', 2, 36, 99, true, 'kiddie'],
  ['Kite Flyer', 1, 42, 99, false, 'family'],
  ['Mega Drop', 0, 54, 99, true, 'drop'],
  ['Metro Maze', 2, 36, 99, true, 'maze'],
  ['Monkey Maze', 1, 36, 99, true, 'maze'],
  ['Monster Trucks', 2, 36, 99, true, 'kiddie'],
  ['Orbitor', 0, 48, 99, true, 'thrill'],
  ['Orient Express', 1, 36, 99, true, 'family'],
  ['Quadzilla', 1, 32, 99, true, 'family'],
  ['Ring of Fire', 0, 48, 99, false, 'thrill'],
  ['Rock N Cars', 1, 42, 99, true, 'family'],
  ['Scorpion', 0, 42, 99, true, 'thrill'],
  ['Ships Ahoy', 1, 42, 99, true, 'family'],
  ['Skyliner', 0, 48, 99, true, 'thrill'],
  ['Spider', 0, 42, 99, true, 'thrill'],
  ['Spinout', 0, 52, 99, false, 'thrill'],
  ['Storm', 1, 42, 99, false, 'family'],
  ['Tea Cups', 2, 36, 99, true, 'kiddie'],
  ['Thunder Fest', 0, 42, 99, true, 'thrill'],
  ['Tilt-A-Whirl', 0, 42, 99, true, 'thrill'],
  ['Tornado', 1, 44, 99, true, 'family'],
  ['Twister', 0, 42, 99, true, 'thrill'],
  ['Wacky Dog', 1, 36, 99, true, 'family'],
  ['Wacky Shack', 0, 36, 99, true, 'funhouse'],
  ['Wave Swinger', 0, 48, 99, true, 'swing'],
  ['Wet Boats', 2, 36, 48, true, 'water'],
  ['Windjammer', 2, 36, 99, false, 'kiddie'],
  ['Winky the Whale', 2, 32, 99, false, 'kiddie'],
  ['Zero Gravity', 0, 42, 77, true, 'thrill'],
  ['Zipper', 0, 48, 99, true, 'thrill'],
  ['Zumur', 0, 42, 99, true, 'thrill'],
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
