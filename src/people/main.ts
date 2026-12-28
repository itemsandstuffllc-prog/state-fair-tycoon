import { setUpCredits } from '../credits.ts';
import { clampView, easeView, panView, turnView, zoomView } from '../grounds/camera.ts';
import type { Limits, Screen, View } from '../grounds/camera.ts';
import type { Point } from '../grounds/map.ts';
import { STYLE } from '../grounds/style.ts';
import { readAddress } from './address.ts';
import { Crowd, openWardrobe } from './crowd.ts';
import type { Wardrobe } from './crowd.ts';
import { guestsOf } from './guests.ts';
import type { Guest } from './guests.ts';
import { PEOPLE, clipNumber } from './library.ts';
import { SquareScene } from './scene.ts';
import type { Cost } from './scene.ts';
import { CROWD } from './settings.ts';
import { squareFor } from './square.ts';
import type { Square } from './square.ts';
import { Stroll } from './stroll.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('view'), asked = readAddress(location.search), settings = { ...STYLE.camera, closest: CROWD.closest }, screen: Screen = { width: innerWidth, height: innerHeight };
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Pictures of the set are taken with everybody in a row: ?row=f01,m04 with the clip to play, the way to face, and how steeply to look down.
const row = new URLSearchParams(location.search).get('row')?.split(',').map((p) => PEOPLE.indexOf(p)).filter((k) => k >= 0), rowClip = new URLSearchParams(location.search).get('clip') ?? 'idle_neutral_01', rowTurn = Number(new URLSearchParams(location.search).get('face') ?? 0), pitch = Number(new URLSearchParams(location.search).get('pitch') ?? 0);
if (row) { settings.closest = 2; if (pitch) settings.pitch = pitch; }

let scene: SquareScene | null = null, wardrobe: Wardrobe | null = null, crowd: Crowd | null = null, stroll: Stroll | null = null, square: Square = squareFor(asked.people), people = asked.people;
let clothes = asked.clothes, moving = asked.motion ?? !calm, night = asked.night ? 1 : 0, nightGoal = night, seconds = asked.time ?? 0, stale = true, cost: Cost = { calls: 0, triangles: 0 };
const limits = (): Limits => ({ width: square.side + 24, height: square.side + 24, aspect: screen.width / screen.height }), keep = (v: View): View => clampView(v, limits(), settings);
const home = (): View => keep({ x: 0, z: 0, height: CROWD.start.height * Math.max(1, 1.1 / limits().aspect), turn: 0 });
let goal = keep({ ...home(), ...(asked.height ? { height: asked.height } : {}), ...(asked.turn === undefined ? {} : { turn: asked.turn }), ...(asked.at ? { x: asked.at[0], z: asked.at[1] } : {}) }), view = goal;

/** Sets where the camera is heading. A drag lands at once. */
function go(next: View, now = false): void { goal = keep(next); if (now || calm) view = goal; stale = true; }
const nudge = (right: number, down: number): void => go(panView(goal, -right * screen.height * 0.18, -down * screen.height * 0.18, screen, settings));
const ACTIONS: Record<string, () => void> = {
  left: () => go(turnView(goal, -1)), right: () => go(turnView(goal, 1)), home: () => go(home()), in: () => go(zoomView(goal, 1 / settings.zoomStep, limits(), settings)), out: () => go(zoomView(goal, settings.zoomStep, limits(), settings)),
  up: () => nudge(0, -1), down: () => nudge(0, 1), west: () => nudge(-1, 0), east: () => nudge(1, 0),
};
const KEYS: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'west', ArrowRight: 'east', q: 'left', e: 'right', h: 'home', '+': 'in', '=': 'in', '-': 'out', _: 'out' };

const press = (id: string, on: boolean): void => get(id).setAttribute('aria-pressed', String(on));
function setNight(on: boolean): void { nightGoal = on ? 1 : 0; if (calm) night = nightGoal; press('day', !on); press('night', on); stale = true; }
function setMotion(on: boolean): void { moving = on; press('motion', on); stale = true; }
function setClothes(on: boolean): void { clothes = on; if (crowd) crowd.dyed = on; press('clothes', on); stale = true; }

/** Lays out a square for a number of people and fills it. */
function fill(many: number): void {
  if (!scene || !wardrobe) return;
  people = many;
  square = squareFor(many);
  if (crowd) { scene.join(crowd.meshes, false); crowd.dispose(); }
  scene.lay(square);
  const guests = row ? row.map((who, i): Guest => ({ who, size: 1, top: i % CROWD.clothes.tops.length, bottom: i % CROWD.clothes.bottoms.length, start: 0 })) : guestsOf(asked.seed, many);
  crowd = new Crowd(wardrobe);
  for (const [i, g] of guests.entries()) crowd.enter(i, g);
  crowd.dyed = clothes;
  scene.join(crowd.meshes, true);
  if (row) {
    const a = (settings.heading * Math.PI) / 180, line = crowd;
    guests.forEach((_, i) => { const u = (i - (guests.length - 1) / 2) * 0.95; line.put(i, view.x + u * Math.cos(a), view.z - u * Math.sin(a), a + rowTurn, clipNumber(rowClip), 0.8); });
    line.advance(seconds);
  } else { stroll = new Stroll(guests, square, asked.seed); stroll.show(crowd); stroll.advance(seconds, crowd); }
  scene.setNight(night * night * (3 - 2 * night));
  for (const b of get('counts').querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.people) === many));
  goal = view = keep(view);
  stale = true;
}

// Drag to move, pinch or wheel to zoom, as on the grounds page.
const fingers = new Map<number, Point>();
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add('dragging'); });
canvas.addEventListener('pointermove', (e) => {
  const old = fingers.get(e.pointerId), now: Point = [e.clientX, e.clientY];
  if (!old) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, now);
  if (!other) return go(panView(goal, now[0] - old[0], now[1] - old[1], screen, settings), true);
  const before = Math.hypot(old[0] - other[0], old[1] - other[1]), after = Math.hypot(now[0] - other[0], now[1] - other[1]), middle: Point = [(now[0] + other[0]) / 2, (now[1] + other[1]) / 2];
  go(zoomView(panView(goal, (now[0] - old[0]) / 2, (now[1] - old[1]) / 2, screen, settings), before / Math.max(1, after), limits(), settings, middle, screen), true);
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => { fingers.delete(e.pointerId); if (fingers.size === 0) canvas.classList.remove('dragging'); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); go(zoomView(goal, Math.exp(Math.min(120, Math.max(-120, e.deltaY * (e.deltaMode ? 16 : 1))) * 0.0022), limits(), settings, [e.clientX, e.clientY], screen)); }, { passive: false });
addEventListener('keydown', (e) => { const action = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!action || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('dialog')) return; e.preventDefault(); ACTIONS[action]!(); });
get('controls').addEventListener('click', (e) => { const name = (e.target as HTMLElement).closest('button')?.dataset.do; if (name) ACTIONS[name]!(); });
get('day').addEventListener('click', () => setNight(false));
get('night').addEventListener('click', () => setNight(true));
get('motion').addEventListener('click', () => setMotion(!moving));
get('clothes').addEventListener('click', () => setClothes(!clothes));
for (const many of CROWD.counts) { const b = document.createElement('button'); b.type = 'button'; b.dataset.people = String(many); b.textContent = many.toLocaleString('en-US'); b.addEventListener('click', () => { if (many !== people) fill(many); }); get('counts').append(b); }
setUpCredits(get('credits-open'), get<HTMLDialogElement>('credits'));

let last = 0, drawn = 0, told = 0, running = 0, frames: number[] = [], rate = 0;
/** Shows what the picture costs. The rate is measured only while pictures follow each other, since nothing is drawn at rest. */
function showCost(resting: boolean): void {
  if (frames.length > 4) rate = Math.round((1000 * frames.length) / frames.reduce((a, b) => a + b, 0));
  const speed = rate === 0 ? 'At rest' : resting ? `At rest, last ${rate} frames a second` : `${rate} frames a second`;
  get('readout').textContent = `${speed}, ${cost.calls} draw calls, ${cost.triangles.toLocaleString('en-US')} triangles, ${(crowd?.shown ?? 0).toLocaleString('en-US')} people in view`;
}

/** Moves the camera, the light and the people a little, and draws if anything changed. */
function tick(now: number): void {
  running = requestAnimationFrame(tick);
  const passed = Math.min(100, now - last), share = 1 - Math.exp(-passed * 0.009);
  last = now;
  if (frames.length === 0) drawn = now - passed;
  if (view !== goal) { view = easeView(view, goal, share); stale = true; }
  if (night !== nightGoal) { night += (nightGoal - night) * share; if (Math.abs(night - nightGoal) < 0.004) night = nightGoal; scene?.setNight(night * night * (3 - 2 * night)); stale = true; }
  if (moving && !row && crowd) { seconds += passed / 1000; stroll?.advance(passed / 1000, crowd); stale = true; }
  if (!stale || !scene || !crowd) { if (frames.length > 0) { showCost(true); frames = []; } return; }
  stale = false;
  scene.pose(seconds);
  cost = scene.draw(view, screen, settings, crowd);
  frames = [...frames, now - drawn].slice(-40);
  drawn = now;
  if (!moving || now - told > 400) { told = now; showCost(false); }
}

function fail(text: string): void { get('notice').textContent = text; get('notice').hidden = false; }

/** Loads the people's pictures and starts. */
async function open(): Promise<void> {
  try { scene = new SquareScene(canvas, touch); } catch (error) { console.error(error); return fail('This browser cannot show the 3D view. WebGL may be turned off.'); }
  try { wardrobe = await openWardrobe(); } catch (error) { console.error(error); return fail('The pictures of the people did not load. Reload the page to try again.'); }
  scene.onChange = () => { stale = true; };
  scene.resize(screen);
  fill(people);
  setNight(asked.night); setMotion(moving); setClothes(clothes);
  get('notice').hidden = true;
  run();
}

/** Runs the loop, but only while the page can be seen. */
function run(): void { cancelAnimationFrame(running); frames = []; last = performance.now(); if (scene && !document.hidden) running = requestAnimationFrame(tick); }
document.addEventListener('visibilitychange', run);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The browser stopped the 3D view. Reload the page to try again.'); });
addEventListener('resize', () => { Object.assign(screen, { width: innerWidth, height: innerHeight }); scene?.resize(screen); go(goal, true); });
void open();
