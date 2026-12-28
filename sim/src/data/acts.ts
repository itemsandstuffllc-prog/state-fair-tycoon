/**
 * The concert roster. An act is only an id, a level, an audience and four numbers. Display names live in a separate names file, keyed by
 * id, so the simulation never knows who is playing. No act carries anything about its music, and none may be added: what a concert does to
 * the night comes from the size and the age mix of its crowd.
 *
 * What Ohio pays its acts is not published, so every number here is a design choice. They were fitted to targets 54 to 58 around the three
 * original tiers, which filled about 57,000 seats over ten nights (ANCHOR: Ohio 2022 sold nearly 54,000 tickets over ten concerts).
 */
export type ActLevel = 'local' | 'regional' | 'national' | 'headliner';
export type Audience = 'kids and families' | 'teens and young adults' | 'adults' | 'older adults';

export interface Act {
  readonly id: string;
  readonly level: ActLevel;
  readonly audience: Audience;
  /** Tickets fans want on an ordinary weeknight at the reference price. */
  readonly draw: number;
  /** Paid half in winter and half at the fair. */
  readonly booking: number;
  /** Ticket price the draw was measured at, and the range its fans take as fair. */
  readonly price: number;
  readonly band: readonly [number, number];
}

const act = (n: number, level: ActLevel, audience: Audience, draw: number, booking: number, price: number, band: readonly [number, number]): Act =>
  ({ id: `act${String(n).padStart(2, '0')}`, level, audience, draw, booking, price, band });

export const ACTS: readonly Act[] = [
  act(1, 'local', 'kids and families', 2_100, 31_000, 15, [11, 19]),
  act(2, 'local', 'kids and families', 2_900, 47_000, 16, [12, 20]),
  act(3, 'local', 'teens and young adults', 2_200, 36_000, 16, [12, 20]),
  act(4, 'local', 'teens and young adults', 3_100, 56_000, 18, [13, 23]),
  act(5, 'local', 'adults', 2_600, 47_000, 18, [13, 23]),
  act(6, 'local', 'adults', 3_400, 68_000, 20, [15, 25]),
  act(7, 'local', 'older adults', 2_400, 41_000, 17, [13, 21]),
  act(8, 'local', 'older adults', 3_000, 54_000, 18, [13, 23]),
  act(9, 'regional', 'kids and families', 4_300, 116_000, 27, [20, 34]),
  act(10, 'regional', 'kids and families', 5_200, 156_000, 30, [22, 38]),
  act(11, 'regional', 'teens and young adults', 4_800, 154_000, 32, [24, 40]),
  act(12, 'regional', 'teens and young adults', 5_600, 196_000, 35, [26, 44]),
  act(13, 'regional', 'adults', 5_000, 170_000, 34, [25, 43]),
  act(14, 'regional', 'adults', 5_800, 209_000, 36, [27, 45]),
  act(15, 'regional', 'older adults', 5_100, 163_000, 32, [24, 40]),
  act(16, 'national', 'kids and families', 6_900, 304_000, 43, [32, 54]),
  act(17, 'national', 'teens and young adults', 7_600, 365_000, 47, [35, 59]),
  act(18, 'national', 'adults', 7_200, 338_000, 46, [34, 58]),
  act(19, 'national', 'adults', 8_300, 415_000, 49, [36, 62]),
  act(20, 'national', 'older adults', 7_000, 315_000, 44, [33, 55]),
  act(21, 'headliner', 'kids and families', 10_800, 687_000, 62, [46, 84]),
  act(22, 'headliner', 'teens and young adults', 12_400, 852_000, 70, [52, 95]),
  act(23, 'headliner', 'adults', 11_600, 787_000, 68, [51, 92]),
  act(24, 'headliner', 'older adults', 11_000, 714_000, 64, [48, 87]),
];
