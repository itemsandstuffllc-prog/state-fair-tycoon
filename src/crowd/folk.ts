import { random } from '../grounds/shapes.ts';
import { guestOf } from '../people/guests.ts';
import type { Guest } from '../people/guests.ts';
import { PEOPLE, isChild, tallOf } from '../people/library.ts';
import { CROWD as SET } from '../people/settings.ts';
import type { Person } from './looks.ts';
import { CROWD } from './settings.ts';

// The guests of the grounds as realistic people. WHO A GUEST IS is an even random draw by the seed and the guest's number only. The numbers are used
// one after another in the order people come, so that nobody is ever passed over or picked. It is independent of anything a guest does, of where they
// go, which line they stand in and what happens around them, with one exception that the designer decided on December 28: whether a guest is a child or
// an adult may follow the hour and the kind of place, as the shares in src/people/crowd.json say. Nothing else may. Within the children the draw is even,
// and within the adults the draw is even. The colours of the clothes are drawn separately. Light and size are one formula for everybody, and the pictures
// of skin and hair are never changed. No behaviour, clip, place or role may ever be tied to who a person is or how a person looks.
// What that one exception allows, and all it allows: a party made for the children's places has more children in it and keeps to those places, and
// in the evening parties with children go home first, which is how the share falls with the hour (see crowd.ts, `young` and `children`).
// A child walks with an adult: a party with nobody grown up in it goes on drawing until it has somebody, and a party walks no faster than its children can.

/** One realistic guest: who they are and their number, with what the crowd needs to know to move them. */
export interface Folk extends Person { guest: Guest; number: number }

/** Makes parties one after another, by a number and the kind. Young is the share of children to draw with, from 0 to 1. Left out, everybody of the set is as likely as anybody else. */
export type Maker = (serial: number, kind: number, young?: number) => Person[];

const { party: P } = CROWD, TALL = 1.72, KIDS = PEOPLE.flatMap((_, who) => (isChild(who) ? [who] : [])), ADULTS = PEOPLE.flatMap((_, who) => (isChild(who) ? [] : [who]));

/** Draws a guest from the seed and their number, with a share of children. Whether it is a child is one draw, and which of the children or of the adults it is another, even among them. Size, clothes and the rest are those of the number, whoever it is. */
export function memberOf(seed: number, number: number, young: number): Guest {
  const next = random(Math.imul(seed + 23, 0x9e3779b1) ^ Math.imul(number + 1, 0xc2b2ae35));
  next();
  const list = next() < young ? KIDS : ADULTS;
  return { ...guestOf(seed, number), who: list[Math.floor(next() * list.length)]! };
}

/** Starts a maker of realistic parties. The same seed gives the same parties in the same order. */
export function folkMaker(seed: number): Maker {
  let number = 0;
  return (serial, kind, young): Folk[] => {
    // How many they are and what they have with them are drawn from a stream of their own.
    const next = random((Math.imul(seed, 7919) ^ Math.imul(serial + 1, 40503)) + 5 * 7368787), sizes = P.sizes[kind]!, drawn: { guest: Guest; number: number }[] = [];
    let at = next(), many = 1;
    for (const share of sizes) { if (at < share) break; at -= share; many++; }
    many = Math.min(sizes.length, many);
    // After so many children in a row without anybody grown up, the next is an adult.
    while (drawn.length < many || drawn.every((d) => isChild(d.guest.who))) { const alone = drawn.length >= SET.young.each && drawn.every((d) => isChild(d.guest.who)); drawn.push({ guest: young === undefined ? guestOf(seed, number) : memberOf(seed, number, alone ? 0 : young), number: number++ }); }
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
