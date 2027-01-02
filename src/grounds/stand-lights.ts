import { BufferAttribute } from 'three';
import type { BufferGeometry, DataTexture } from 'three';
import { FRONTS } from './fronts.ts';
import { addLights } from './ground.ts';
import type { Light } from './ground.ts';
import type { Glow } from './halos.ts';
import type { Copy } from './layout.ts';
import type { GradeOf } from './stands.ts';
import { STANDS } from './style.ts';

// The lights of the food stands, which follow the hour: a stand that serves has its bulbs, its boards and its window lit and a warm pool on the ground before it,
// and one that is closed has none of them. They are told apart by where they are, so no drawing code has to know of it.

const L = FRONTS.lights;

/** Finds the stand on whose lot a spot lies, or -1. */
export function lotFinder(stands: readonly Copy[]): (x: number, z: number) => number {
  const wide = STANDS.room.wide / 2 + 0.2, deep = STANDS.room.deep / 2 + 0.2, turns = stands.map((s) => [Math.cos(s.turn), Math.sin(s.turn)] as const);
  return (x, z) => stands.findIndex((s, i) => { const dx = x - s.x, dz = z - s.z, [c, q] = turns[i]!; return Math.abs(dx * c - dz * q) < wide && Math.abs(dx * q + dz * c) < deep; });
}

/** The pool of light that an open stand throws on the ground before its counter. A poor one has fewer lamps. */
export const poolOf = (s: Copy, share = 1): Light => ({ at: [s.x + Math.sin(s.turn) * L.pool.ahead, s.z + Math.cos(s.turn) * L.pool.ahead], reach: L.pool.reach, power: L.pool.power * share, color: L.pool.color as [number, number, number] });

/** The brightness of the boards of a game stall, as those of an open stand of the better grades. Stalls have no hours of their own. Names on cloth are only lit by what is round them, so they have less power. */
export function lightBoards(signs: BufferGeometry, from: number, to: number, power = L.board): void { const lit = signs.getAttribute('lit') as BufferAttribute; for (let i = from; i < to; i++) lit.setX(i, power); }

/** Turns the lights of every stand on and off. */
export class StandLights {
  private readonly stands: readonly Copy[];
  /** How much of the full light each stand has, by its grade. */
  private readonly share: readonly number[];
  private readonly lotAt: (x: number, z: number) => number;
  private readonly part: BufferAttribute;
  private readonly lit: BufferAttribute;
  /** The corners of bulbs and windows in the stands' mesh, and of their signs, by stand. */
  private readonly bulbs: number[][];
  private readonly signs: number[][];
  private readonly picture: DataTexture;
  /** The light on the ground without the stands' own, and how large the ground is. */
  private readonly base: Uint8Array;
  private readonly size: { width: number; height: number };
  private readonly lots = new WeakMap<Glow, number>();
  private open: ReadonlySet<number> = new Set();
  /** The lamps in the building whose roof is off. */
  private indoors: readonly Light[] = [];

  /** Finds what belongs to each stand in their mesh and among the signs. The picture is the night's light on the ground, without the stands. */
  constructor(stands: readonly Copy[], gradeOf: GradeOf, kit: BufferGeometry, signs: BufferGeometry, picture: DataTexture, size: { width: number; height: number }) {
    this.stands = stands; this.share = stands.map((_, i) => L.share[(gradeOf(i) ?? 1) - 1]!); this.picture = picture; this.size = size;
    this.lotAt = lotFinder(stands);
    this.part = kit.getAttribute('part') as BufferAttribute; this.lit = signs.getAttribute('lit') as BufferAttribute;
    this.base = (picture.image.data as Uint8Array).slice();
    this.bulbs = stands.map(() => []); this.signs = stands.map(() => []);
    const sort = (g: BufferGeometry, step: number, into: number[][], counts: (i: number) => boolean): void => { const at = g.getAttribute('position'); for (let i = 0; i < at.count; i += step) if (counts(i)) { const lot = this.lotAt((at.getX(i) + at.getX(i + 2)) / 2, (at.getZ(i) + at.getZ(i + 2)) / 2); if (lot >= 0) for (let k = 0; k < step; k++) into[lot]!.push(i + k); } };
    sort(kit, 3, this.bulbs, (i) => this.part.getX(i) % 4 === 1);
    sort(signs, 6, this.signs, () => true);
  }

  /** Lights the stands that serve, and turns off all others. The stages' lights have to be drawn over the ground again after it. */
  set(open: ReadonlySet<number>): void {
    this.open = open;
    this.stands.forEach((_, lot) => {
      const on = open.has(lot);
      // Parts are counted in fours: 1 is a thing that glows and 3 the same thing when it is out.
      for (const i of this.bulbs[lot]!) this.part.setX(i, this.part.getX(i) - (this.part.getX(i) % 4) + (on ? 1 : 3));
      for (const i of this.signs[lot]!) this.lit.setX(i, on ? L.board * this.share[lot]! : 0);
    });
    this.part.needsUpdate = this.lit.needsUpdate = true;
    const { width, height, data } = this.picture.image as { width: number; height: number; data: Uint8Array };
    data.set(this.base);
    addLights(data, [...this.stands.flatMap((s, lot) => (open.has(lot) ? [poolOf(s, this.share[lot])] : [])), ...this.indoors], this.size, width, height);
  }

  /** Lights the lamps of the building whose roof is off, in place of those of the last one. The stages' lights have to be drawn again after it. */
  within(lights: readonly Light[]): void { this.indoors = lights; this.set(this.open); }

  /** Adds lights that always burn to the ground. */
  add(lights: readonly Light[]): void { const { width, height, data } = this.picture.image as { width: number; height: number; data: Uint8Array }; for (const bytes of [this.base, data]) addLights(bytes, lights, this.size, width, height); }

  /** The glows that are seen now: none of a closed stand, and stronger ones at an open stand. */
  shining(glows: readonly Glow[]): Glow[] {
    return glows.flatMap((g) => {
      let lot = this.lots.get(g);
      if (lot === undefined) this.lots.set(g, lot = this.lotAt(g.at[0], g.at[2]));
      if (lot < 0) return [g];
      return this.open.has(lot) ? [{ ...g, tint: g.tint.map((v) => v * L.halo * this.share[lot]!) as [number, number, number] }] : [];
    });
  }
}
