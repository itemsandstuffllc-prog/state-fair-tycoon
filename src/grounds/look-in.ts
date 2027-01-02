import { panView, pixelOf } from './camera.ts';
import type { CameraSettings, Screen, View } from './camera.ts';
import { INSIDES, farFrom, outOf, showsOf } from './insides-plan.ts';
import type { Ask, Room } from './insides-plan.ts';

// The button that looks into a building: where the view goes for it, and what it asks of the roofs until the player moves on. Nothing of it is kept.

/** The part of the screen that no panel covers, in pixels from the top left. */
export interface Free { left: number; top: number; right: number; bottom: number }

/** The view with a whole building, from its foot to the cut of its walls, in the free part of the screen. It looks the same way as before, and comes no closer than `closest`. */
export function fitView(room: Room, from: View, free: Free, screen: Screen, s: CameraSettings): View {
  const spots = room.ring.map((p) => outOf(p, room.box)), wide = Math.max(1, free.right - free.left), high = Math.max(1, free.bottom - free.top);
  /** The edges of the building on the screen in a view. */
  const edges = (view: View): Free => { const at = spots.flatMap(([x, z]) => [0, room.cut].map((y) => pixelOf(view, [x, y, z], screen, s))), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]); return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }; };
  const first = { ...from, x: room.box.x, z: room.box.z, height: INSIDES.open }, e = edges(first), view = { ...first, height: Math.max(s.closest, (INSIDES.open * Math.max((e.right - e.left) / wide, (e.bottom - e.top) / high)) / INSIDES.look.fill) }, now = edges(view);
  return panView(view, (free.left + free.right - now.left - now.right) / 2, (free.top + free.bottom - now.top - now.bottom) / 2, screen, s);
}

/** What the button has asked for, if anything. One building at a time. */
export class LookIn {
  /** What the roofs have to know: which one is held open and up to where, and which one the player has closed while the view is still close. */
  readonly ask: Ask = { held: null, shut: null };
  private before: View | null = null;
  private readonly rooms: readonly Room[];
  constructor(rooms: readonly Room[]) { this.rooms = rooms; }

  /** Holds the roof of a building open for the view that goes to it, and remembers the view from before. */
  open(id: string, before: View, goal: View, aspect: number): void {
    const room = this.rooms.find((r) => r.id === id);
    if (!room) return;
    this.before = before; this.ask.shut = null;
    this.ask.held = { id, shows: showsOf(goal, aspect) * INSIDES.look.slack, off: farFrom(room, goal) + INSIDES.hold };
  }

  /** Closes a roof, and gives back the view from before the button, or null when the roof opened without it. Then the view stays and the roof comes back over it. */
  close(id: string): View | null {
    const back = this.ask.held?.id === id ? this.before : null;
    this.ask.held = null; this.ask.shut = id; this.before = null;
    return back;
  }

  /** Lets go of what the player has moved away from. `goal` is where the view is going, and `view` where it is. */
  watch(view: View, goal: View, aspect: number): void {
    const { ask } = this, held = ask.held && this.rooms.find((r) => r.id === ask.held!.id), shut = ask.shut && this.rooms.find((r) => r.id === ask.shut);
    if (held && (showsOf(goal, aspect) > ask.held!.shows || farFrom(held, goal) > ask.held!.off)) { ask.held = null; this.before = null; }
    if (shut && (showsOf(view, aspect) > INSIDES.shut || farFrom(shut, view) > INSIDES.hold)) ask.shut = null;
  }

  /** The building that the button closes now, or null: the one it has opened, or else the one whose roof is off by itself. */
  at(opened: string | null): string | null { return this.ask.held?.id ?? (opened === this.ask.shut ? null : opened); }
}
