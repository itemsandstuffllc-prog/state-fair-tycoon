import { Mesh } from 'three';
import type { Material } from 'three';
import data from '../crowd/acts.json';
import { drawFor, keepFor, performFor, walkOf } from '../crowd/acts.ts';
import type { Crowd } from '../crowd/crowd.ts';
import { MOST, castAt, performerOf } from '../crowd/performers.ts';
import type { Deck } from '../crowd/walk.ts';
import type { Crowd as Drawn } from '../people/crowd.ts';
import type { Guest } from '../people/guests.ts';
import { inView } from './camera.ts';
import type { Seen } from './camera.ts';
import { geometryOf, material } from './materials.ts';
import { Model } from './model.ts';

// The stages: who performs on them, drawn with everybody else, and a microphone on a stand with a speaker at each side, all in one mesh.

const { gear: G, edge } = data.perform;

/** What a performer is showing. */
interface Showing { number: number; guest: Guest; clip: number; until: number; turns: number }

/** The performers of all stages and the things that stand there. */
export class StageCraft {
  /** The microphones and speakers of every stage, in one draw call. */
  readonly gear: Mesh;
  private readonly crowd: Crowd;
  private readonly drawn: Drawn;
  private readonly seed: number;
  private readonly stages: { place: number; deck: Deck }[];
  private readonly showing: (Showing | null)[] = [];

  /** Finds the stages. The performers take the numbers after those of the guests in the crowd that is drawn. */
  constructor(crowd: Crowd, drawn: Drawn, seed: number) {
    this.crowd = crowd; this.drawn = drawn; this.seed = seed;
    this.stages = (crowd.walks?.places ?? []).flatMap((p, place) => (p.deck ? [{ place, deck: p.deck }] : []));
    // Every number is taken up once from the first on, so that the list of who is drawn stays a plain one. With gaps in it, it is read much more slowly.
    for (let i = 0; i < this.next; i++) drawn.leave(i);
    const m = new Model(), [w, h, d] = G.speaker as [number, number, number];
    for (const { deck } of this.stages) m.at(deck.x, deck.high, deck.z, deck.turn, () => {
      const front = deck.deep / 2 - edge;
      m.round(0.2, 0.2, 0.04, 0, 0, front, '#23252a', 8); m.round(0.018, 0.018, G.stand, 0, 0, front, '#5b6066', 5); m.round(0.03, 0.045, 0.14, 0, G.stand, front, '#1b1c20', 6);
      for (const s of [-1, 1]) { const x = s * (deck.wide / 2 - w / 2); m.box(w, h, d, x, 0, front - d / 2, '#25272d'); m.box(w * 0.78, h * 0.5, 0.02, x, h * 0.08, front + 0.01, '#3f434c'); m.box(w * 0.5, h * 0.24, 0.02, x, h * 0.66, front + 0.01, '#3f434c'); }
    });
    this.gear = new Mesh(geometryOf([m]), material('solid'));
    this.gear.frustumCulled = false; this.gear.receiveShadow = true; this.gear.visible = false;
  }

  /** Puts the performers where they are and lets them do something. Lived is how long everybody has lived in natural time, and fast how much faster than that the day runs. */
  update(seen: Seen, lived: number, fast: number, still: boolean): void {
    let any = false;
    const { band } = this.crowd;
    // The concert hall comes last. Its act is on for as long as the page says so, and nobody sees it come or go.
    [...this.stages, null].forEach((stage, k) => {
      const near = stage !== null && inView(seen, stage.deck, 12), cast = near ? castAt(stage.deck, stage.place, this.crowd.hourNow, this.seed) : !stage && band ? castAt(band.deck, this.crowd.walks.places.length, 0, this.seed, { number: band.number, since: 1e6, left: 1e6 }) : [];
      any ||= near;
      for (let i = 0; i < MOST; i++) {
        const slot = k * MOST + i, id = this.crowd.most + slot, p = cast[i];
        let s = this.showing[slot] ?? null;
        if (!p) { if (s) { this.drawn.leave(id); this.showing[slot] = null; } continue; }
        if (!s || s.number !== p.number) { s = this.showing[slot] = { number: p.number, guest: performerOf(this.seed, p.number), clip: -1, until: 0, turns: 0 }; this.drawn.enter(id, s.guest); }
        const was = s.clip;
        if (p.speed > 0) { s.clip = walkOf(s.guest.who, p.speed / s.guest.size); s.until = 0; } else if (lived >= s.until) { s.clip = performFor(drawFor(this.seed + 1, p.number, s.turns++)); s.until = lived + keepFor(drawFor(this.seed + 1, p.number, s.turns++)); }
        if (still && was !== s.clip) this.drawn.hide(id);
        this.drawn.put(id, p.x, p.z, p.turn, s.clip, p.speed * fast, p.high, p.high);
      }
    });
    this.gear.visible = any && seen.height < G.far;
  }

  /** The first number after those of the performers. */
  get next(): number { return this.crowd.most + (this.stages.length + 1) * MOST; }

  /** Gives back what the graphics card holds. */
  dispose(): void { this.gear.geometry.dispose(); (this.gear.material as Material).dispose(); }
}
