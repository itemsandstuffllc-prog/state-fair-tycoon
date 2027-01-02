import type { Point } from './map.ts';
import type { AnimalSetting } from './pens.ts';

/** Where the camera looks: a spot on the ground, how many metres of view fit from top to bottom, and quarter turns. */
export interface View { x: number; z: number; height: number; turn: number }

/** The camera's settings, from style.json. Angles are in degrees. */
export interface CameraSettings { pitch: number; heading: number; closest: number; zoomStep: number; edge: number }

/** The view that the map opens on: how high it is and where on the screen the gate stands, as shares of its width and height, for wide screens and tall ones, and how many pixels the panels on the left of a wide one take. */
export interface Home { turn: number; wide: { height: number; spot: readonly number[] }; tall: { height: number; spot: readonly number[] }; panel: number }

/** What limits the camera: the size of the grounds, and the width of the screen divided by its height. */
export interface Limits { width: number; height: number; aspect: number }

/** The size of the screen in pixels. */
export interface Screen { width: number; height: number }

const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

/** The direction the camera stands in, seen from the spot it looks at. Zero is south, a quarter turn is east. */
export const headingOf = (view: View, s: CameraSettings): number => rad(s.heading) + (view.turn * Math.PI) / 2;

/** The view height that shows the whole grounds. It is the same for all four headings, so turning never changes the zoom. */
export function wholeHeight(limits: Limits, s: CameraSettings): number {
  const a = rad(s.heading), pairs = [[limits.width, limits.height], [limits.height, limits.width]] as const;
  return Math.max(...pairs.map(([w, d]) => {
    const across = w * Math.cos(a) + d * Math.sin(a), up = (w * Math.sin(a) + d * Math.cos(a)) * Math.sin(rad(s.pitch));
    return Math.max(up, across / limits.aspect) * (1 + s.edge);
  }));
}

/** Keeps a view on the grounds and inside the zoom range. Far out, the view is drawn to the middle. */
export function clampView(view: View, limits: Limits, s: CameraSettings): View {
  const whole = wholeHeight(limits, s), height = clamp(view.height, Math.min(s.closest, whole), whole);
  const room = 1 - clamp((height - whole / 2) / (whole / 2), 0, 1);
  return { height, turn: view.turn, x: clamp(view.x, (-limits.width / 2) * room, (limits.width / 2) * room), z: clamp(view.z, (-limits.height / 2) * room, (limits.height / 2) * room) };
}

/** Turns the camera by quarter turns. */
export const turnView = (view: View, quarters: number): View => ({ ...view, turn: view.turn + quarters });

/** The ground under a pixel, counted from the top left of the screen. */
export function groundAt(view: View, [px, py]: Point, screen: Screen, s: CameraSettings): Point {
  const m = view.height / screen.height, a = headingOf(view, s);
  const right = (px - screen.width / 2) * m, near = ((py - screen.height / 2) * m) / Math.sin(rad(s.pitch));
  return [view.x + right * Math.cos(a) + near * Math.sin(a), view.z - right * Math.sin(a) + near * Math.cos(a)];
}

/** Where a spot in the scene lands on the screen, in pixels from the top left. */
export function pixelOf(view: View, [x, y, z]: readonly [number, number, number], screen: Screen, s: CameraSettings): Point {
  const m = view.height / screen.height, a = headingOf(view, s), dx = x - view.x, dz = z - view.z;
  const right = dx * Math.cos(a) - dz * Math.sin(a), near = dx * Math.sin(a) + dz * Math.cos(a);
  return [screen.width / 2 + right / m, screen.height / 2 + (near * Math.sin(rad(s.pitch)) - y * Math.cos(rad(s.pitch))) / m];
}

/** Moves the ground with the pointer, so what was under a finger stays under it. */
export function panView(view: View, dx: number, dy: number, screen: Screen, s: CameraSettings): View {
  const [x, z] = groundAt(view, [screen.width / 2 - dx, screen.height / 2 - dy], screen, s);
  return { ...view, x, z };
}

/** Zooms by a factor, below one to go closer, and keeps the ground under a pixel in place. */
export function zoomView(view: View, factor: number, limits: Limits, s: CameraSettings, pixel?: Point, screen?: Screen): View {
  const height = clamp(view.height * factor, Math.min(s.closest, wholeHeight(limits, s)), wholeHeight(limits, s));
  if (!pixel || !screen) return { ...view, height };
  const before = groundAt(view, pixel, screen, s), after = groundAt({ ...view, height }, pixel, screen, s);
  return { ...view, height, x: view.x + before[0] - after[0], z: view.z + before[1] - after[1] };
}

/** The view that opens the map: the main gate low in the picture, with the fair above it. On a wide screen the gate stands beside the panel that is open there, and a tall one shows it over the buttons. */
export function homeView(gate: Point, half: number, screen: Screen, s: CameraSettings & { home: Home }): View {
  const { turn, wide, tall, panel } = s.home, upright = screen.width < screen.height, { height, spot } = upright ? tall : wide, view = { x: gate[0], z: gate[1], height, turn };
  const x = upright ? spot[0]! * screen.width : Math.max(spot[0]! * screen.width, Math.min(panel + (half * Math.cos(rad(s.heading)) * screen.height) / height, screen.width * 0.6));
  // The view that has the gate in the middle, moved so that the gate comes to its place.
  const at = groundAt(view, [screen.width - x, screen.height * (1 - spot[1]!)], screen, s);
  return { ...view, x: at[0], z: at[1] };
}

/** One step of an eased move. Share is how much of the way to go. It ends exactly on the goal. */
export function easeView(now: View, goal: View, share: number): View {
  const mix = (a: number, b: number): number => a + (b - a) * share;
  const next = { x: mix(now.x, goal.x), z: mix(now.z, goal.z), height: now.height * (goal.height / now.height) ** share, turn: mix(now.turn, goal.turn) };
  const off = Math.max(Math.abs(next.x - goal.x) / goal.height, Math.abs(next.z - goal.z) / goal.height, Math.abs(Math.log(next.height / goal.height)), Math.abs(next.turn - goal.turn));
  return off < 0.0005 ? goal : next;
}

/** A view, whether it is night, how the animals are made, whether things move, and the second to show them at, as read from the page's address. Map metres are used there. */
export function readAddress(query: string): { at?: Point; height?: number; turn?: number; night: boolean; motion?: boolean; time?: number; animals?: AnimalSetting } {
  const q = new URLSearchParams(query), number = (text: string | null | undefined): number | undefined => (text && Number.isFinite(Number(text)) ? Number(text) : undefined);
  const [east, north] = (q.get('at') ?? '').split(',').map(number), height = number(q.get('height')), turn = number(q.get('turn')), time = number(q.get('time')), motion = q.get('motion'), animals = q.get('animals');
  return {
    night: q.get('night') === '1',
    ...(east !== undefined && north !== undefined ? { at: [east, north] as Point } : {}),
    ...(height !== undefined && height > 0 ? { height } : {}),
    ...(motion === '1' || motion === '0' ? { motion: motion === '1' } : {}),
    ...(animals === 'code' || animals === 'modeled' || animals === 'realistic' ? { animals } : {}),
    ...(time !== undefined && time >= 0 ? { time } : {}),
    ...(turn !== undefined && Number.isInteger(turn) ? { turn } : {}),
  };
}

/** What part of the grounds a picture shows: its middle, half its size on the ground, the way the camera stands, and how high the view is. */
export interface Seen { x: number; z: number; heading: number; across: number; along: number; height: number }

/** True when something this big at a place may be in the picture. */
export function inView({ x, z, heading, across, along }: Seen, at: { x: number; z: number }, size: number): boolean {
  const dx = at.x - x, dz = at.z - z, s = Math.sin(heading), c = Math.cos(heading);
  return Math.abs(dx * c - dz * s) < across + size && Math.abs(dx * s + dz * c) < along + size;
}

/** What part of the grounds a view shows on a screen. */
export function seenBy(view: View, screen: Screen, s: CameraSettings): Seen {
  const h = view.height / 2;
  return { x: view.x, z: view.z, heading: headingOf(view, s), across: (h * screen.width) / screen.height, along: h / Math.sin(rad(s.pitch)), height: view.height };
}
