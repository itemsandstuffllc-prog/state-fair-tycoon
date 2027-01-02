import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { FIRST_GAMES } from './first-games.ts';
import data from './games.json';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import { cornersOf, edgesOf, patchFree } from './pens.ts';
import { inside, nearestOn, pointAlong, turnTo } from './shapes.ts';
import type { Taken } from './shapes.ts';
import { drawStallFront } from './stall-fronts.ts';
import { ROW, STALLS, shiftOf } from './stalls.ts';
import { STYLE } from './style.ts';

/** A game stall: which design it is, the ride area it belongs to, where it stands and which way its counter looks. */
export interface Stall extends Copy { kind: string; area: string }
/** A game stall on the map. Its id is its ride area and its place in the count there, as the simulation has it. */
export interface PlacedStall extends Stall { id: string }

/** The measures and colours of the game stalls. They live in games.json. */
export const GAMES = data;

/** How much ground a design covers. */
export const stallSize = (kind: string): { wide: number; deep: number } => (data.sizes as Record<string, { wide: number; deep: number }>)[kind]!;

/** The ground that a stall takes, from its middle: how wide it is, how far it reaches back, and how far out to where its players stand. An awning may reach over them. */
export function stallGround(kind: string): { wide: number; back: number; front: number } { const { wide, deep, front } = stallSize(kind) as { wide: number; deep: number; front?: number }; return { wide, back: -deep / 2, front: front ?? deep / 2 }; }

/** The designs that stand in a ride area, in the order in which they take the best places. */
export const lotsIn = (area: string): readonly string[] => { const lots = data.place.lots as Record<string, string[]>; return lots[area] ?? lots.other!; };

/** Puts a few game stalls along the edge of each ride area, with their counters toward the nearest path, on ground that nothing else has. Marks them as taken. */
export function placeStalls(map: GroundsMap, taken: Taken): PlacedStall[] {
  const { apart, insets, front, step } = data.place;
  return map.rideAreas.flatMap((area) => {
    const mine: PlacedStall[] = [];
    for (const kind of lotsIn(area.id)) {
      const { wide, deep } = stallSize(kind);
      let best: PlacedStall | null = null, least = Infinity;
      // Where stands already line the edge, a stall goes into a second row behind them.
      for (const inset of insets) if (!best) for (const e of edgesOf(area.polygon)) for (let s = wide / 2 + 1; s < e.long - wide / 2; s += step) {
        const { at } = pointAlong([e.a, e.b], s), off = inset + deep / 2, p: Point = [at[0] - e.out[0] * off, at[1] - e.out[1] * off], way = map.walkways.map((w) => nearestOn(p, w.line)).reduce((a, b) => (b.distance < a.distance ? b : a));
        // The path has to be out past the counter, not behind the stall or far off to one side.
        if (way.distance >= least || (way.at[0] - p[0]) * e.out[0] + (way.at[1] - p[1]) * e.out[1] < way.distance * 0.5 || mine.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < apart)) continue;
        // Room to stand in front of the counter counts as part of the stall.
        const ground = { x: p[0] + (e.out[0] * front) / 2, z: p[1] + (e.out[1] * front) / 2, turn: turnTo(e.out), wide, deep: deep + front };
        if (!cornersOf({ ...ground, x: p[0], z: p[1], deep }).every((q) => inside(q, area.polygon)) || !patchFree(ground, map, taken, STYLE.widths.path / 2)) continue;
        least = way.distance;
        best = { id: `${area.id}-${mine.length + 1}`, kind, area: area.id, x: p[0], z: p[1], turn: turnTo(e.out) };
      }
      if (!best) continue;
      mine.push(best);
      taken.area(cornersOf({ ...best, wide, deep }), front);
    }
    return mine;
  });
}

/** The name on a stall: the one the map gives it, or else the one from games.json. */
export const stallName = (kind: string, names: readonly { kind: string; name: string }[] = []): string => names.find((n) => n.kind === kind)?.name ?? (data.names as Record<string, string>)[kind] ?? '';

/** Draws the game stalls with their names. What moves on them is in play.ts. */
export function drawStalls(p: Parts, stalls: readonly Stall[], names: readonly { kind: string; name: string }[] = []): void {
  const seen = new Map<string, number>();
  for (const s of stalls) {
    // The same game in another ride area belongs to somebody else, and has other colours.
    const many = seen.get(s.kind) ?? 0, name = stallName(s.kind, names), draw = FIRST_GAMES[s.kind], looks = (data.looks as Partial<Record<string, { second: string; third: string; pale: string }[]>>)[s.kind], [x, z] = shiftOf(s.kind);
    seen.set(s.kind, many + 1);
    place(p, s.x, 0, s.z, s.turn, () => { if (draw) draw(p, name, many); else STALLS[s.kind]!(p, name); place(p, x, 0, z, 0, () => drawStallFront(p, s.kind, name, looks?.[many % looks.length]), ROW.scale); });
  }
}
