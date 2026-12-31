import { describe, expect, it } from 'vitest';
import { guestOf, guestsOf } from '../../../src/people/guests.ts';
import { PEOPLE, buildOf, isChild } from '../../../src/people/library.ts';
import { partiesOf } from '../../../src/people/parties.ts';
import { CROWD } from '../../../src/people/settings.ts';
import { squareFor } from '../../../src/people/square.ts';
import { Stroll } from '../../../src/people/stroll.ts';

/** How far the counts of pairs are from what two things that do not know each other would give, for each way to be free. Near one is chance. */
function tied(pairs: readonly (readonly [number, number])[], a: number, b: number): number {
  const n = pairs.length, both = new Map<number, number>(), as = new Array<number>(a).fill(0), bs = new Array<number>(b).fill(0);
  for (const [x, y] of pairs) { both.set(x * b + y, (both.get(x * b + y) ?? 0) + 1); as[x]!++; bs[y]!++; }
  let sum = 0;
  for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) { const want = (as[x]! * bs[y]!) / n; if (want > 0) sum += ((both.get(x * b + y) ?? 0) - want) ** 2 / want; }
  return sum / ((as.filter(Boolean).length - 1) * (bs.filter(Boolean).length - 1));
}

describe('who a guest is', () => {
  const many = guestsOf(7, 32000);
  it('is an even draw from the whole set', () => {
    const counts = PEOPLE.map((_, who) => many.filter((g) => g.who === who).length), want = many.length / PEOPLE.length, free = PEOPLE.length - 1;
    for (const c of counts) expect(Math.abs(c - want)).toBeLessThan(want * 0.1);
    expect(counts.reduce((s, c) => s + (c - want) ** 2 / want, 0)).toBeLessThan(free + 4.2 * Math.sqrt(2 * free));
  });
  it('gives women, men, children and each adult their share of the set, and no more', () => {
    const share = (test: (who: number) => boolean): number => many.filter((g) => test(g.who)).length / many.length, of = (test: (who: number) => boolean): number => PEOPLE.filter((_, who) => test(who)).length / PEOPLE.length;
    for (const test of [isChild, (who: number) => buildOf(who) === 0, (who: number) => buildOf(who) === 1]) expect(Math.abs(share(test) - of(test))).toBeLessThan(0.01);
  });
  it('is the same for the same seed and number, whoever else is there', () => {
    expect(guestsOf(7, 50)).toEqual(many.slice(0, 50));
    expect(guestOf(7, 31)).toEqual(many[31]);
    expect(guestsOf(8, 200).filter((g, i) => g.who === many[i]!.who).length).toBeLessThan(40);
  });
  it('says nothing about size, clothes or where they start in a clip', () => {
    const { tops, bottoms } = CROWD.clothes, tenth = (v: number): number => Math.min(9, Math.floor(v * 10)), [low, high] = CROWD.size as [number, number];
    expect(tied(many.map((g) => [g.who, g.top]), PEOPLE.length, tops.length)).toBeLessThan(1.35);
    expect(tied(many.map((g) => [g.who, g.bottom]), PEOPLE.length, bottoms.length)).toBeLessThan(1.35);
    expect(tied(many.map((g) => [g.top, g.bottom]), tops.length, bottoms.length)).toBeLessThan(1.35);
    expect(tied(many.map((g) => [g.who, tenth((g.size - low) / (high - low))]), PEOPLE.length, 10)).toBeLessThan(1.35);
    expect(tied(many.map((g) => [g.who, tenth(g.start)]), PEOPLE.length, 10)).toBeLessThan(1.35);
  });
  it('says nothing about what they do or where they are', () => {
    // Among adults, since children go where an adult goes. Whole parties are drawn together, which makes the counts a little less even than chance.
    const does: [number, number][] = [], place: [number, number][] = [];
    for (const seed of [1, 2, 3, 4]) {
      const guests = guestsOf(seed, 3000), square = squareFor(3000), s = new Stroll(guests, square, seed), modes = ['walk', 'stop', 'stay'];
      s.advance(12);
      s.groups.forEach((g) => g.members.forEach((m) => { const { who } = guests[m]!, p = s.people[m]!, q = (v: number): number => Math.min(3, Math.max(0, Math.floor((v / square.side + 0.5) * 4))); if (isChild(who)) return; does.push([who, g.stays ? 3 : modes.indexOf(g.mode)]); place.push([who, q(p.x) * 4 + q(p.z)]); }));
    }
    expect(tied(does, PEOPLE.length, 4)).toBeLessThan(1.7);
    expect(tied(place, PEOPLE.length, 16)).toBeLessThan(1.4);
  });
});

describe('the parties', () => {
  const guests = guestsOf(7, 6000), parties = partiesOf(guests, 7);
  it('hold everybody once', () => { expect(parties.flatMap((p) => p.members).sort((a, b) => a - b)).toEqual(guests.map((_, i) => i)); });
  it('give every child an adult, and never too many children', () => {
    for (const p of parties) { const young = p.members.filter((m) => isChild(guests[m]!.who)).length; expect(young).toBe(p.children); expect(p.members.length - young).toBeGreaterThan(0); expect(young).toBeLessThanOrEqual(CROWD.parties.children + 1); }
  });
  it('are of all sizes, with room between their members', () => {
    expect(new Set(parties.map((p) => p.members.length)).size).toBeGreaterThan(3);
    for (const p of parties) p.places.forEach(([u, v], i) => p.places.forEach(([x, y], j) => { if (i < j) expect(Math.hypot(u - x, v - y)).toBeGreaterThan(0.45); }));
  });
  it('are the same for the same seed', () => { expect(partiesOf(guests, 7)).toEqual(parties); });
});
