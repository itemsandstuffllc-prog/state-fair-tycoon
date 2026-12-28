/**
 * Permanent restroom buildings by zone: Gate Plaza, Food Row, Midway, Kiddieland and Park, Barns and Exhibits, Concert Hall.
 * ANCHOR for the counts: Ohio's 2026 fair map marks 23 restroom locations (ohio_map_layout.md). Which zone each belongs to follows SPEC.md F1.
 * Swappable: another fair brings its own file.
 */
export const RESTROOM_BUILDINGS: readonly number[] = [3, 0, 0, 3, 15, 2];

/** Buildings that are shut at the start of a run-down fair. spec */
export const RESTROOMS_CLOSED: readonly number[] = [1, 0, 0, 1, 5, 1];

/** Zones a guest will walk to from each zone when the nearest restrooms are full. design choice, after the 2026 map. */
export const RESTROOM_NEIGHBORS: readonly (readonly number[])[] = [[1, 4], [0, 2, 4], [1, 3, 4, 5], [2, 4], [0, 1, 2, 3, 5], [2, 4]];
