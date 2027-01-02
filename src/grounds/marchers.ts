import { SEATED, drawFor, keepFor } from '../crowd/acts.ts';
import { PARADE, spotOn } from '../crowd/parade.ts';
import type { Member, Parade, Passing } from '../crowd/parade.ts';
import { clipNumber, hipsOf, paceOf, secondsOf } from '../people/library.ts';
import type { Crowd as Drawn } from '../people/crowd.ts';
import { CROWD as PEOPLE } from '../people/settings.ts';

// The people of the parade as realistic people, drawn with the guests: those on foot march, the riders wave, and the drivers sit.

const MARCH = clipNumber(PARADE.march), SHARES = Object.entries(PARADE.clips).map(([name, share]) => [clipNumber(name), share] as const);
/** Where nobody is ever seen. Whoever is not on the brick yet waits there and keeps step, since somebody who is hidden would start their step again. */
const AWAY = 1e5;
/** The most people a parade can have, with room to spare. */
const ROOM = 96;

/** What a rider does, for a number drawn from 0 to 1. */
function rideFor(share: number): number { let at = share; return (SHARES.find(([, part]) => (at -= part) < 0) ?? SHARES[0]!)[0]; }

/** How fast somebody's clip has to be told that they go, in metres a second, so that everybody takes the same number of steps and the band keeps step. They take long steps rather than run: an hour of the fair is a minute and a half, and the brick is long. */
export function stepPace({ who, size }: Member['guest'], speed: number): number {
  const own = paceOf(who, MARCH) * size, cycle = secondsOf(who, MARCH);
  return own * cycle * Math.min(PARADE.steps, speed / 1.3);
}

/** Everybody in the parade. */
export class Marchers {
  private readonly drawn: Drawn;
  private readonly first: number;
  private readonly seed: number;
  private parade: Parade | null = null;
  private now: Passing | null = null;
  private readonly riding: { clip: number; until: number; turns: number }[] = [];

  /** The people of the parade take the numbers from the first on in the crowd that is drawn. */
  constructor(drawn: Drawn, first: number, seed: number) {
    this.drawn = drawn; this.first = first; this.seed = seed;
    for (let i = 0; i < ROOM; i++) drawn.leave(first + i);
  }

  /** Says which parade goes by and where it is now. Nobody is there before it sets off or after it has gone. */
  join(parade: Parade | null, now: Passing | null): void {
    const was = this.now ? this.parade : null, is = now ? parade : null;
    this.parade = parade; this.now = now;
    if (was === is) return;
    was?.members.forEach((_, i) => this.drawn.leave(this.first + i));
    is?.members.forEach((m, i) => { this.drawn.enter(this.first + i, m.guest); this.riding[i] = { clip: -1, until: 0, turns: 0 }; });
  }

  /** Puts everybody where they are. Lived is how long people have lived in natural time, and fast how much faster than that the day runs. */
  update(lived: number, fast: number): void {
    const { parade, now } = this;
    if (!parade || !now) return;
    parade.members.forEach((m, i) => {
      const at = now.head - m.back, id = this.first + i, { guest } = m, turn = now.street.turn + m.turn, here = at > -1 && at < now.street.long + 1, [x, z] = here ? spotOn(now.street, at, m.side) : [AWAY, AWAY];
      if (m.role === 'ride') {
        const r = this.riding[i]!;
        if (r.clip < 0 || lived >= r.until) { r.clip = rideFor(drawFor(this.seed + 2, m.number, r.turns++)); r.until = lived + keepFor(drawFor(this.seed + 2, m.number, r.turns++)); }
        this.drawn.put(id, x, z, turn, r.clip, 0, m.high, m.high);
      } else if (m.role === 'drive') this.drawn.put(id, x, z, turn, SEATED, 0, m.high + PEOPLE.seat - hipsOf(guest.who, SEATED) * guest.size, PARADE.float.deck);
      else this.drawn.put(id, x, z, turn, MARCH, stepPace(guest, now.pace * fast));
    });
  }
}
