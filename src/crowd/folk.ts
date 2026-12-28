import { random } from '../grounds/shapes.ts';
import { guestOf } from '../people/guests.ts';
import type { Guest } from '../people/guests.ts';
import { isChild, tallOf } from '../people/library.ts';
import type { Person } from './looks.ts';
import { CROWD } from './settings.ts';

// The guests of the grounds as realistic people. WHO A GUEST IS comes only from guestOf, by the seed and the guest's number, and the numbers are
// used one after another in the order people come, so that nobody is ever passed over or picked. What kind of party it is, where it goes and what
// it does have no say in it. A child is drawn like everybody else and then walks with an adult: a party with nobody grown up in it goes on
// drawing until it has somebody. That is the only thing a draw decides, besides that a party walks no faster than its children can.

/** One realistic guest: who they are and their number, with what the crowd needs to know to move them. */
export interface Folk extends Person { guest: Guest; number: number }

/** Makes parties one after another. */
export type Maker = (serial: number, kind: number) => Person[];

const { party: P } = CROWD, TALL = 1.72;

/** Starts a maker of realistic parties. The same seed gives the same parties in the same order. */
export function folkMaker(seed: number): Maker {
  let number = 0;
  return (serial, kind): Folk[] => {
    // How many they are and what they have with them are drawn from a stream of their own.
    const next = random((Math.imul(seed, 7919) ^ Math.imul(serial + 1, 40503)) + 5 * 7368787), sizes = P.sizes[kind]!, drawn: { guest: Guest; number: number }[] = [];
    let at = next(), many = 1;
    for (const share of sizes) { if (at < share) break; at -= share; many++; }
    many = Math.min(sizes.length, many);
    while (drawn.length < many || drawn.every((d) => isChild(d.guest.who))) drawn.push({ guest: guestOf(seed, number), number: number++ });
    const people = sideBySide(drawn, (d) => isChild(d.guest.who)).map(({ guest, number }): Folk => ({
      guest, number, age: isChild(guest.who) ? 0 : 2, tall: (tallOf(guest.who) * guest.size) / TALL, wide: 1, thing: null, tint: P.tints[Math.floor(next() * P.tints.length)]!, arms: 0, hand: 0, right: 0, ahead: 0,
      // The box figures' looks are not used.
      skin: '', hair: '', top: '', legs: '', hat: '', wear: 0,
    }));
    // A stroller goes with some families, whoever they are, and an adult of the party has it. A balloon goes with anybody.
    if (kind === 0 && next() < P.pram) people.find((p) => p.age > 0)!.thing = 'stroller';
    for (const p of people) if (next() < P.balloon && !p.thing) p.thing = 'balloon';
    form(people);
    return people;
  };
}

/** Puts children next to adults: an adult or a child first, then the other, for as long as there are both. */
function sideBySide<T>(list: readonly T[], young: (t: T) => boolean): T[] {
  const kids = list.filter(young), grown = list.filter((t) => !young(t)), out: T[] = [];
  let child = kids.length > grown.length;
  while (kids.length || grown.length) { const from = (child && kids.length) || !grown.length ? kids : grown; out.push(from.shift()!); child = !child; }
  return out;
}

/** Puts a party in its walking order: three abreast, the next three right behind them, and any more just ahead. */
function form(people: Folk[]): void {
  people.forEach((p, i) => { const row = Math.floor(i / 3), n = Math.min(3, people.length - row * 3); p.right = ((i % 3) - (n - 1) / 2) * P.side; p.ahead = (row % 2 ? -(row + 1) / 2 : row / 2) * P.behind + ((i % 3) - 1) * 0.06; });
}
