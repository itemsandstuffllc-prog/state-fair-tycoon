import { setUpCredits } from '../credits.ts';
import { followDay, keepAddress, planAddress, readDay, seasonAddress, stallAsked, standAsked, withoutStand } from '../day/address.ts';
import { DayController } from '../day/controller.ts';
import { setUpNews } from '../day/news.ts';
import { servingNow } from '../day/serving.ts';
import { SEATS, boothsOfHalls, concertNow } from '../day/halls.ts';
import { lotsFull } from '../day/parking.ts';
import { paradeNow, showNow, showShare } from '../day/show.ts';
import { openSpeed } from '../day/speed.ts';
import { mixLight, stillLight, stillUnder } from '../day/light.ts';
import { DAY } from '../day/settings.ts';
import { EFFECT_LABELS, coolingText, onLevel } from '../labels.ts';
import { arriveAt } from '../season-memory.ts';
import { DayView, LEFT } from '../day/view.ts';
import type { StandPick } from '../day/stand-panel.ts';
import { cloudGlow, fallingAt, weatherAsked } from '../day/weather.ts';
import { stationsOf } from '../day/zone-hour.ts';
import { levelFor, panelOpen } from '../crowd/address.ts';
import type { Graphics, GuestSetting } from '../crowd/address.ts';
import { Crowd } from '../crowd/crowd.ts';
import { folkMaker } from '../crowd/folk.ts';
import { openWardrobe } from '../people/crowd.ts';
import type { Wardrobe } from '../people/crowd.ts';
import { People } from './people.ts';
import type { Guests } from './people.ts';
import { RealPeople } from './realistic.ts';
import { CROWD } from '../crowd/settings.ts';
import { Ground, solidsOf } from '../crowd/ground.ts';
import { Walks, zoneIndex } from '../crowd/walk.ts';
import { clampView, easeView, groundAt, homeView, panView, pixelOf, readAddress, seenBy, turnView, zoomView } from './camera.ts';
import type { Limits, Screen, View } from './camera.ts';
import { mark, openChoices } from './choices.ts';
import { SWITCHES, setUpSwitches } from './effects.ts';
import { furnish, hang, standIn } from './furnish.ts';
import { furnitureOf, withPlots, withStalls } from './layout.ts';
import { readMap, sceneMap, toScene } from './map.ts';
import type { Point } from './map.ts';
import { fillMidway, railsOf } from './midway.ts';
import { FILL, plantMidway } from './midway-fill.ts';
import { pressedAt, targetsOf } from './press.ts';
import type { Target } from './press.ts';
import { gradesOn } from './stands.ts';
import type { AnimalSetting } from './pens.ts';
import { stallsOfLots } from './parked.ts';
import { placesOf, searchPlaces } from './places.ts';
import type { Place } from './places.ts';
import { boxOf, centroid, inside } from './shapes.ts';
import { ClosingShow } from './show.ts';
import { STANDS, STYLE } from './style.ts';
import { gateTrees } from './grove.ts';
import { dressHalls } from './hall-dress.ts';
import { garlandsOf } from './garlands.ts';
import { walkLamps } from './walk-lamps.ts';
import { cutsOf, lotsWorn, tracksOf } from './wear.ts';
import { roomsOf } from './insides-plan.ts';
import { LookIn, fitView } from './look-in.ts';
import type { Free } from './look-in.ts';
import { World } from './world.ts';
import type { Cost } from './world.ts';
import data from './map.json';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('view'), labels = get('labels'), tip = get('tip'), found = get('found'), find = get<HTMLInputElement>('find');
arriveAt();
// The day comes first, since it knows the fair: what stands on the food lots, and what each stand is called, and which game stalls the carnival has brought.
const asked = readDay(location.search), day = new DayController(asked.settings, undefined, { orders: asked.orders }), { stands: fairStands, onLot } = day.lots;
const settings = STYLE.camera, map = withStalls(withPlots(sceneMap(readMap(data))), day.stalls.map((s) => s.id)), { frame } = map.bounds;
const gradeOf = gradesOn(onLot, location.search), places = placesOf(map, fairStands, day.stalls);
const rooms = roomsOf(map), lookIn = new LookIn(rooms);
const targets = targetsOf(map, gradeOf, [...new Set([...map.foodLots.flatMap((row) => row.building ?? []), ...rooms.map((r) => r.id)])]);
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const screen: Screen = { width: innerWidth, height: innerHeight };
const limits = (): Limits => ({ width: frame.width, height: frame.height, aspect: screen.width / screen.height });
const keep = (view: View): View => clampView(view, limits(), settings);

/** The view over the main gate, from outside, so the fair's name reads the right way round. */
const home = (): View => keep(homeView(map.gates.find((g) => g.main)!.at, STYLE.gate.span / 2, screen, settings));

const address = readAddress(location.search), start = home();
const [sx, sz] = address.at ? toScene(address.at, frame) : [start.x, start.z];
let goal = keep({ x: sx, z: sz, height: address.height ?? start.height, turn: address.turn ?? start.turn }), view = goal;
let night = address.night ? 1 : 0, nightGoal = night, stale = true, world: World | null = null, cost: Cost = { calls: 0, triangles: 0 };
// Each choice is as the address asks, or else as the player left it on an earlier visit, or else as suits the device. The clock runs only while things move.
const choices = openChoices(location.search, { touch, calm });
let { motion: moving, animals, guests, crowd } = choices.start;
let seconds = address.time ?? 0, labelled: View | null = null;
let people: Guests | null = null, spent = 0;
// The stand, the hall or the game stall that the panel of the stands is on. It has a mark on the map for as long as the panel is open.
let picked: Target | null = null;
const closing = new ClosingShow(), moment = { seed: 0, day: 0, share: 0, speed: 1, moving: false };
/** Whether the fair that is open is in poor repair. Its scenery follows this and nothing else. */
const worn = asked.settings.start === 'rundown';
let ground: Ground | null = null, walks: Walks | null = null, wardrobe: Wardrobe | null = null;
// How far the light has gone over from the Day and Night buttons to the clock of a running day.
let onClock = 0, clockGoal = 0, lit = -1;

/** Sets where the camera is heading. A fast move, such as a drag, lands at once. */
function go(next: View, now = false): void {
  goal = keep(next);
  if (now || calm) view = goal;
  hideTip();
  stale = true;
}

/** Flies to a named place. */
const flyTo = (p: Place): void => go({ ...goal, x: p.at[0], z: p.at[1], height: Math.max(settings.closest * 2, p.size * Math.max(1, 1 / limits().aspect)) });

/** Moves by a share of the screen, as the arrow keys and buttons do. */
const nudge = (right: number, down: number): void => go(panView(goal, -right * screen.height * 0.18, -down * screen.height * 0.18, screen, settings));

const ACTIONS: Record<string, () => void> = {
  left: () => go(turnView(goal, -1)), right: () => go(turnView(goal, 1)), home: () => go(home()),
  in: () => go(zoomView(goal, 1 / settings.zoomStep, limits(), settings)), out: () => go(zoomView(goal, settings.zoomStep, limits(), settings)),
  up: () => nudge(0, -1), down: () => nudge(0, 1), west: () => nudge(-1, 0), east: () => nudge(1, 0),
};
const KEYS: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'west', ArrowRight: 'east', q: 'left', e: 'right', h: 'home', '+': 'in', '=': 'in', '-': 'out', _: 'out' };

/** Switches between day and night. */
function setNight(on: boolean): void {
  nightGoal = on ? 1 : 0;
  if (calm) night = nightGoal;
  get('day').setAttribute('aria-pressed', String(!on));
  get('night').setAttribute('aria-pressed', String(on));
  stale = true;
}

/** Starts or stops everything that moves. Stopped, the page draws only when something changes. */
function setMotion(on: boolean): void {
  moving = on;
  mark('motion', on ? 'on' : 'off');
  document.body.dataset.motion = on ? 'on' : 'off';
  stale = true;
}

/** Opens or closes the Settings panel. On a wide screen it shares the left side with the changes panel, so opening one puts the other away. */
function openGraphics(on: boolean): void {
  get('graphics-choices').hidden = !on;
  get('graphics-open').setAttribute('aria-expanded', String(on));
  if (on) panels.closeLeft();
}

/** Draws the animals another way: realistic or modeled, both alive, or built in code. */
function setAnimals(setting: AnimalSetting): void {
  if (world && setting !== animals) world.setAnimals(setting);
  animals = setting;
  mark('animals', setting);
  hideTip();
  stale = true;
}

/** Lays the network of the crowd once the first picture is up, for it takes a while, and then puts in all that depends on where people walk. */
function layNetwork(): void {
  if (walks || !world || !ground) return;
  walks = new Walks(map, gradeOf, (i) => onLot[i]?.category ?? 0, ground);
  const things = furnish(map, walks, CROWD.ground.body, worn, lotsWorn(map, gradeOf));
  const shady = dressHalls(map, walks, things, worn);
  standIn(ground, things);
  const booths = fillMidway(map, walks, things, worn);
  world.settle(map, things, tracksOf(walks));
  world.raise(railsOf(walks), booths);
  const fill = plantMidway(map, walks, things, booths, worn);
  world.dress(fill, cutsOf(walks, fill.open), garlandsOf(map, walks, fill, worn), { lamps: walkLamps(map, walks, fill, worn), trees: [...shady, ...gateTrees(map, walks, worn)] });
  world.park(stallsOfLots(map, walks));
  stale = true;
}

/** Draws the guests another way: realistic people, or figures built in code. The day goes on, and the grounds fill at once with as many as there were. */
async function setGuests(setting: GuestSetting): Promise<void> {
  guests = setting;
  mark('guests', setting);
  if (!world) return;
  if (crowd === 'none') return layNetwork();
  if (setting === 'realistic' && !wardrobe) {
    try { wardrobe = await openWardrobe(); } catch (error) { console.error(error); if (guests === setting) await setGuests('code'); return; }
    // Somebody may have pressed the other button while the pictures came.
    if (guests !== setting) return;
  }
  layNetwork();
  const level = crowd, most = CROWD.levels[level], { seed } = asked.settings;
  people = setting === 'realistic' ? new RealPeople(new Crowd(walks!, most, seed, () => folkMaker(seed)), level, wardrobe!, seed) : new People(new Crowd(walks!, most, seed), level);
  world.setPeople(people);
  stale = true;
}

/** Changes how many guests there may be. The grounds fill at once, as they do for another way to draw them. */
function setCrowd(level: Graphics['crowd']): Promise<void> {
  crowd = level;
  mark('crowd', level);
  const shown = level === 'none' ? levelFor(touch) : level;
  if (world) { world.ultra = shown === 'ultra'; world.detail = shown === 'low' ? 0 : shown === 'medium' ? 1 : 2; }
  return setGuests(guests);
}

function hideTip(): void { tip.hidden = true; }

/** What a thing on the map is called when it is pointed at. */
const targetName = ({ kind, key }: Target): string => (kind === 'stand' ? onLot[key as number]!.name : kind === 'empty' ? `Lot ${Number(key) + 1}, empty` : kind === 'stall' ? day.stalls.find((s) => s.id === key)!.name : map.buildings.find((b) => b.id === key)!.name);

/** The marker that is nearest to a pixel, when it is near enough. */
function markerAt(at: Point, slack: number): { name: string; at: Point; spot: Point } | null {
  const near = (world?.markers ?? []).map((m) => ({ m, at: pixelOf(view, [m.at[0], m.y + 1.5, m.at[1]], screen, settings) })).map((q) => ({ ...q, off: Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) })).sort((a, b) => a.off - b.off)[0];
  return near && near.off < slack ? { name: near.m.name, at: near.at, spot: near.m.at } : null;
}

/** Shows the name of what is under a pixel: a marker first, then a stand or a stall, then a building. */
function point(at: Point, slack: number): void {
  if (!world) return;
  const near = markerAt(at, slack), ground = groundAt(view, at, screen, settings), met = near ? null : pressedAt(targets, view, at, screen, settings), name = near?.name ?? (met && targetName(met)) ?? coolingText(world.cooling?.at(ground[0], ground[1], FILL.rooms.cool)) ?? map.buildings.find((b) => inside(ground, b.polygon))?.name;
  if (!name) return hideTip();
  tip.textContent = name;
  tip.hidden = false;
  const [x, y] = near?.at ?? at, half = tip.offsetWidth / 2 + 6;
  tip.style.transform = `translate(${Math.min(screen.width - half, Math.max(half, x)) - half + 6}px, ${Math.max(6, y - 46)}px)`;
}

// Drag to move, pinch to zoom, wheel to zoom toward the pointer.
const fingers = new Map<number, Point>();
let travelled = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); if (fingers.size === 0) travelled = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add('dragging'); });
canvas.addEventListener('pointermove', (e) => {
  const old = fingers.get(e.pointerId), now: Point = [e.clientX, e.clientY];
  if (!old) { if (e.pointerType === 'mouse') point(now, 24); return; }
  travelled += Math.hypot(now[0] - old[0], now[1] - old[1]);
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, now);
  // Small shakes of a tap do not move the ground.
  if (travelled < 5) return;
  if (!other) return go(panView(goal, now[0] - old[0], now[1] - old[1], screen, settings), true);
  const before = Math.hypot(old[0] - other[0], old[1] - other[1]), after = Math.hypot(now[0] - other[0], now[1] - other[1]), middle: Point = [(now[0] + other[0]) / 2, (now[1] + other[1]) / 2];
  const moved = panView(goal, (now[0] - old[0]) / 2, (now[1] - old[1]) / 2, screen, settings);
  go(zoomView(moved, before / Math.max(1, after), limits(), settings, middle, screen), true);
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, (e) => {
  fingers.delete(e.pointerId);
  if (fingers.size === 0) canvas.classList.remove('dragging');
  if (type !== 'pointerup' || travelled >= 5) return;
  const at: Point = [e.clientX, e.clientY];
  point(at, 30);
  if (!pressThing(at, e.pointerType === 'mouse' ? 0 : STANDS.press.finger)) tapZone(at);
});
// A finger leaves as it lifts, so only a mouse takes the name away with it.
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); go(zoomView(goal, Math.exp(Math.min(120, Math.max(-120, e.deltaY * (e.deltaMode ? 16 : 1))) * 0.0022), limits(), settings, [e.clientX, e.clientY], screen)); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.key === ' ' && e.target === canvas) { e.preventDefault(); return panels.toggle(); }
  if (e.key === 'Enter' && e.target === canvas) { e.preventDefault(); return tapZone([screen.width / 2, screen.height / 2]); }
  if (e.key === 'Escape' && e.target === canvas) { panels.showZone(null); return panels.closeSheet('day-stands'); }
  const action = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!action || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, select, dialog')) return;
  e.preventDefault();
  ACTIONS[action]!();
});
get('controls').addEventListener('click', (e) => { const name = (e.target as HTMLElement).closest('button')?.dataset.do; if (name) ACTIONS[name]!(); });
get('day').addEventListener('click', () => setNight(false));
get('night').addEventListener('click', () => setNight(true));
choices.listen({
  moving: () => moving, motion: setMotion, animals: setAnimals,
  guests: (to) => { if (guests !== to) void setGuests(to); },
  crowd: (to) => { if (crowd !== to) void setCrowd(to); },
});
const switches = setUpSwitches(location.search, (s, on) => { world?.turn(s, on); stale = true; }, EFFECT_LABELS);
get('graphics-open').addEventListener('click', () => openGraphics(get('graphics-open').ariaExpanded !== 'true'));
setUpCredits(get('credits-open'), get<HTMLDialogElement>('credits'));

const look = weatherAsked(location.search);
day.open(asked.day, true);
if (asked.hour) day.goTo(asked.hour);
const news = setUpNews(location.search), pace = openSpeed();
// The clock is as quick as the player left it, and still waits for Play.
day.speed(pace.start);
// The hour panel may open as the day arrives, so the page knows by then whether it may slide.
setMotion(moving);
// The buttons say what is taken while the grounds are still being built.
mark('animals', animals); mark('guests', guests); mark('crowd', crowd);
const panels = new DayView(get('fair-day'), day, {
  weather: look,
  places: DAY.zones.map((id) => map.zones.find((z) => z.id === id)?.name ?? ''),
  onAddress: () => { keepAddress(followDay(location.search, day.settings, day.day, day.orders, day.hoursDone)); linkSeason(); },
  newsOpens: () => news.opens,
  onSpeed: pace.remember,
  onStand: (pick, show) => { const target = targetOf(pick); world?.mark(target, goal.height); picked = target; stale = true; if (target && show) showTarget(target); },
  onLook: lookInto,
  onPhase: (phase) => {
    clockGoal = phase === 'running' ? 1 : 0;
    // The buttons come back with the light the day left behind.
    if (phase !== 'running') setNight(phase === 'over' || (lit < 0 && address.night));
    if (calm) onClock = clockGoal;
    stale = true;
  },
});
if (asked.hour) onClock = clockGoal;
/** The season report and the planning page are of the same season, with the same choices. */
function linkSeason(): void {
  document.querySelector<HTMLAnchorElement>('header a')!.href = seasonAddress(day.settings, day.orders);
  get<HTMLAnchorElement>('plan-link').href = planAddress(day.settings, day.orders);
}
linkSeason();
// The clock hangs under the header, which grows when its title wraps.
const header = document.querySelector('header')!;
new ResizeObserver(() => document.documentElement.style.setProperty('--head', `${header.offsetHeight}px`)).observe(header);
// On a wide screen the zone list shares the left side, so opening one puts the other away.
const legend = get<HTMLDetailsElement>('legend');
get('fair-day').addEventListener('sheet', (e) => { const { id, open } = (e as CustomEvent<{ id: string; open: boolean }>).detail; if (open && LEFT.includes(id)) { legend.open = false; openGraphics(false); } });
if (panelOpen(innerWidth, innerHeight, touch)) openGraphics(true);
else get('motion-quick').hidden = false;
legend.addEventListener('toggle', () => { if (legend.open) panels.closeLeft(); });

/** The thing on the map that the panel is on, or null for none and for a stand without a lot. A stand in a hall is shown by its hall. */
function targetOf(pick: StandPick | null): Target | null {
  const lot = pick?.kind === 'stand' ? fairStands.find((s) => s.id === pick.id)?.lot : null;
  const is = (kind: Target['kind'], key: number | string | null | undefined): Target | null => targets.find((t) => t.kind === kind && t.key === key) ?? null;
  return !pick ? null : pick.kind === 'stall' ? is('stall', pick.id) : pick.kind === 'hall' ? is('hall', pick.building) : lot?.index != null ? is('stand', lot.index) : is('hall', lot?.building);
}

/** The middle of the part of the screen that the open panel of the stands leaves free, and whether a pixel is behind the panel. */
function clearOf(): { middle: Point; covers(at: Point): boolean } {
  const box = get('day-stands').getBoundingClientRect(), up = box.left < 24 && box.right > screen.width - 24, low = get('day-pick').getBoundingClientRect().bottom, half = up && box.top > low ? (low + box.top) / 2 : screen.height / 2;
  return { middle: [up ? screen.width / 2 : (box.right + screen.width) / 2, half], covers: ([x, y]) => x > box.left - 20 && x < box.right + 20 && y > box.top - 20 && y < box.bottom + 20 };
}

/** The part of the screen that the panel, the header, the clock and the buttons leave free. */
function freeOf(): Free {
  const box = get('day-stands').getBoundingClientRect(), up = box.left < 24 && box.right > screen.width - 24, pad = get('controls').getBoundingClientRect(), free: Free = { left: up ? 0 : box.right, top: 0, right: up || pad.left < box.right ? screen.width : pad.left, bottom: up ? box.top : screen.height };
  for (const r of [header, get('day-pick'), get('day-bar')].map((e) => e.getBoundingClientRect())) if (r.top + r.bottom < screen.height) free.top = Math.max(free.top, r.bottom); else free.bottom = Math.min(free.bottom, r.top);
  return free;
}

/** Takes the roof off a building and brings the whole of it into the free part of the screen, or closes it and goes back to the view from before. */
function lookInto(id: string): void {
  const room = rooms.find((r) => r.id === id)!;
  if (lookIn.at(world?.opened ?? null) === id) { const back = lookIn.close(id); if (back) go(back); } else {
    const before = goal;
    // The panel makes room first.
    panels.tellOpen(id);
    go(fitView(room, goal, freeOf(), screen, settings));
    lookIn.open(id, before, goal, limits().aspect);
  }
  panels.tellOpen(lookIn.at(null));
  stale = true;
}

/** Flies to a thing so that it stands in the part of the screen that the panel leaves free. A view that is close enough keeps its height, but a hall is shown whole. */
function showTarget(t: Target, now = false): void {
  const wide = Math.max(1, 1 / limits().aspect), box = boxOf(t.ring), { middle } = clearOf(), there = { ...goal, x: t.x, z: t.z, height: t.kind === 'hall' ? Math.min(STANDS.press.far, Math.max(box.length, box.width) * STANDS.press.hall * wide) : Math.min(goal.height, STANDS.press.near * wide) };
  go(panView(there, middle[0] - screen.width / 2, middle[1] - screen.height / 2, screen, settings), now);
}

/** Opens the panel of the stands on what is pressed: a stand, a game stall, or a hall with stands in it by its roof, its walls or its marker. True when there was something to press. An empty lot only tells what it is. */
function pressThing(at: Point, slack: number): boolean {
  // A marker right under the pointer comes first, then what stands there, and then what is only near.
  const close = view.height > STANDS.press.far ? null : markerAt(at, 30), on = close && Math.hypot(close.at[0] - at[0], close.at[1] - at[1]) < 14, hall = close && targets.find((t) => t.kind === 'hall' && inside(close.spot, t.ring));
  const t = on ? hall : pressedAt(targets, view, at, screen, settings) ?? hall ?? (close ? null : pressedAt(targets, view, at, screen, settings, slack));
  if (!t) return false;
  if (t.kind === 'empty') return true;
  // The mark and the panel say what it is from here on.
  hideTip();
  if (zoneOpen >= 0) panels.showZone(null);
  panels.showStand(t.kind === 'stand' ? { kind: 'stand', id: onLot[t.key as number]!.id } : t.kind === 'hall' ? { kind: 'hall', building: t.key as string } : { kind: 'stall', id: t.key as string });
  // What was pressed may be behind the panel now.
  if (clearOf().covers(pixelOf(goal, [t.x, 2, t.z], screen, settings))) showTarget(t);
  return true;
}

/** Fills the list under the search box. */
function showFound(): Place[] {
  const list = searchPlaces(places, find.value, 30), typed = find.value.trim() !== '';
  found.replaceChildren(...list.map((p) => {
    const item = document.createElement('li'), button = document.createElement('button'), kind = document.createElement('small');
    button.type = 'button';
    kind.textContent = p.kind;
    button.append(p.name, kind);
    button.addEventListener('click', (e) => choose(p, e.detail === 0));
    item.append(button);
    return item;
  }));
  if (typed && list.length === 0) { const none = document.createElement('p'); none.textContent = 'No place by that name.'; found.append(none); }
  found.hidden = !typed;
  get('found-count').textContent = typed ? `${list.length} found` : '';
  return list;
}

/** What the panel of the stands opens on for a place that was found, or null for a place that has no books. A building that can be looked into opens it too. */
const pickOf = (p: Place): StandPick | null => (p.stand !== undefined ? { kind: 'stand', id: p.stand } : p.stall !== undefined ? { kind: 'stall', id: p.stall } : rooms.some((r) => r.id === p.id) ? { kind: 'hall', building: p.id } : null);

/** Opens the panel of the stands on a food stand or a game stall and brings it into view. With `now` the view is there at once. */
function openStand(pick: StandPick, keys: boolean, now = false): void {
  const target = targetOf(pick);
  if (zoneOpen >= 0) panels.showZone(null);
  panels.showStand(pick, keys);
  if (target) showTarget(target, now);
}

/** Flies to a place that was found. A food stand and a game stall open their panel too, and the keyboard goes there when it made the choice. */
function choose(p: Place, keys: boolean): void {
  find.value = p.name;
  found.hidden = true;
  const pick = pickOf(p);
  if (pick) {
    openStand(pick, keys);
    if (!keys) canvas.focus({ preventScroll: true });
    return;
  }
  flyTo(p);
  canvas.focus({ preventScroll: true });
}
find.addEventListener('input', showFound);
find.addEventListener('focus', () => { find.select(); });
get('search').addEventListener('submit', (e) => { e.preventDefault(); const first = showFound()[0]; if (first) choose(first, true); });
get('search').addEventListener('keydown', (e) => { if (e.key === 'Escape') { found.hidden = true; find.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!get('search').contains(e.target as Node)) found.hidden = true; });

// Each zone has a line in the legend and a label over every piece of ground it covers.
const zoneLabels = map.zones.flatMap((zone, i) => {
  const color = STYLE.zoneColors[i % STYLE.zoneColors.length]!, item = document.createElement('li'), button = document.createElement('button'), swatch = document.createElement('i');
  button.type = 'button';
  button.style.setProperty('--zone', color);
  button.append(swatch, zone.name);
  button.addEventListener('click', (e) => { const p = places.find((q) => q.id === zone.id); if (p) flyTo(p); openZone(i, button, e.detail === 0); });
  item.append(button);
  get('zones').append(item);
  const label = document.createElement('span');
  label.textContent = zone.name;
  label.style.setProperty('--zone', color);
  labels.append(label);
  return { label, at: centroid(zone.polygons[0]!) };
});

// The zone whose numbers are open, by its place on the map, and what opened it.
const simZone = zoneIndex(map);
let zoneOpen = -1, opener: HTMLElement | null = null;

/** Opens the numbers of a zone of the map and draws a line round it. */
function openZone(i: number, from: HTMLElement, focus: boolean): void {
  const { id, name, polygons } = map.zones[i]!, zone = simZone(id), own = DAY.zones.indexOf(id) >= 0;
  if (zone < 0) return;
  zoneOpen = i; opener = from;
  panels.showZone({ name, zone, ...(own ? {} : { with: map.zones.find((z) => z.id === DAY.zones[zone])?.name ?? '' }) }, focus);
  world?.outline(polygons, STYLE.zoneColors[i % STYLE.zoneColors.length], goal.height);
  stale = true;
}

/** A tap on the ground opens the numbers of the zone it is in. While some are open, a tap puts them away. */
function tapZone(at: Point): void {
  if (zoneOpen >= 0) return panels.showZone(null);
  const ground = groundAt(view, at, screen, settings), i = map.zones.findIndex((z) => z.polygons.some((ring) => inside(ground, ring)));
  if (i >= 0) openZone(i, canvas, false);
}
get('fair-day').addEventListener('sheet', (e) => {
  const { id, open } = (e as CustomEvent<{ id: string; open: boolean }>).detail;
  if (id !== 'day-zone' || open || zoneOpen < 0) return;
  zoneOpen = -1;
  world?.outline(null);
  stale = true;
  // The keyboard goes back to where it came from.
  if (document.activeElement?.closest('#day-zone')) opener?.focus({ preventScroll: true });
});

/** Puts the zone names over their ground. They step aside when they would cover each other or the view is close. */
function placeLabels(): void {
  const put: { x: number; y: number; w: number }[] = [], show = view.height > 260;
  for (const { label, at } of zoneLabels) {
    const [x, y] = pixelOf(view, [at[0], 0, at[1]], screen, settings), w = label.offsetWidth;
    label.hidden = !show;
    label.style.visibility = put.some((q) => Math.abs(q.y - y) < 24 && Math.abs(q.x - x) < (q.w + w) / 2 + 4) ? 'hidden' : 'visible';
    if (label.style.visibility === 'visible') put.push({ x, y, w });
    label.style.transform = `translate(${x - w / 2}px, ${y - 12}px)`;
  }
}

// Whether all of the grounds is there to be drawn.
let ready = false;
let roofOff: string | null = null;
let last = 0, drawn = 0, told = 0, running = 0, frames: number[] = [], rate = 0;
/** Shows what the picture costs. The rate is measured only while pictures follow each other, since nothing is drawn at rest. */
function showCost(resting: boolean): void {
  if (frames.length > 4) rate = Math.round((1000 * frames.length) / frames.reduce((a, b) => a + b, 0));
  const speed = rate === 0 ? 'At rest' : resting ? `At rest, last ${rate} frames a second` : `${rate} frames a second`;
  get('readout').textContent = `${speed}, ${cost.calls} draw calls, ${cost.triangles.toLocaleString('en-US')} triangles`;
  // For whoever times the page: the people drawn and on the grounds, and the script time they take on a picture.
  if (people) Object.assign(canvas.dataset, { people: people.crowd.figures.count, on: people.crowd.total, spent: spent.toFixed(2) });
}

/** Brings the closing show to where the day's clock stands. True when it has come or gone. */
function stepShow(passed: number): boolean {
  const kind = showNow(day);
  // The last lights go out by themselves when a quicker clock has ended the hour under them.
  if (!kind && day.over && moving && closing.kind) { closing.fade(passed); return true; }
  moment.seed = asked.settings.seed; moment.day = day.day; moment.share = showShare(day.clock); moment.speed = day.clock.speed; moment.moving = moving;
  return closing.step(kind, moment);
}

// The hour and the day that the smoke over the stands was last set for. It is worked out once an hour, since it goes through the books of every stand.
let cooked = '';
/** Lets the stands that serve in this hour smoke, and the parade go down the food street. With motion off it stands where it is at that minute. */
function stepAir(): void {
  if (!world) return;
  const hour = `${day.day} ${day.readings.length} ${day.version} ${day.over} ${day.clock.hour > 0}`;
  if (hour !== cooked) { cooked = hour; world.cook(servingNow(day)); }
  const plan = day.state.inputs.policy.extras?.parade, share = paradeNow(day);
  world.sing(concertNow(day));
  world.parade(share === null || moving ? share : Math.floor(share * 60) / 60, plan?.days.includes(day.day) ? { day: day.day, floats: plan.floats } : null);
}

/** Moves the camera and the light a little, and draws if anything changed. */
function tick(now: number): void {
  running = requestAnimationFrame(tick);
  // The first picture can carry a time from before the loop began. Nothing on the grounds runs backwards for it.
  const before = last, passed = Math.max(0, Math.min(100, now - last)), share = 1 - Math.exp(-passed * 0.009);
  last = now;
  if (frames.length === 0) drawn = now - passed;
  if (view !== goal) { view = easeView(view, goal, share); stale = true; }
  if (night !== nightGoal) { night += (nightGoal - night) * share; if (Math.abs(night - nightGoal) < 0.004) night = nightGoal; stale = true; }
  if (onClock !== clockGoal) { onClock += (clockGoal - onClock) * share; if (Math.abs(onClock - clockGoal) < 0.004) onClock = clockGoal; stale = true; }
  panels.tick((now - before) / 1000);
  // With motion off the light still follows the clock, a step at a time.
  const step = Math.floor((day.clock.hour * 60) / DAY.clockStep);
  if (step !== lit) { lit = step; stale = true; }
  if (moving) { seconds += passed / 1000; stale = true; }
  if (stepShow(passed / 1000)) stale = true;
  // The stations follow the plan and the day that are open.
  if (world?.cool(stationsOf(day.state.inputs))) stale = true;
  lookIn.watch(view, goal, limits().aspect);
  if (world?.watchStages(view, screen, calm ? Infinity : passed / 1000, lookIn.ask)) stale = true;
  // The button follows the roof, also when the player has moved away.
  const opened = lookIn.at(world?.opened ?? null);
  if (opened !== roofOff) { roofOff = opened; panels.tellOpen(opened); }
  if (!ready || !stale || !world) { if (frames.length > 0) { showCost(true); frames = []; } return; }
  stale = false;
  const dark = night * night * (3 - 2 * night), still = look ? stillUnder(dark, look) : stillLight(dark);
  world.setLight(onClock > 0 ? mixLight(still, panels.light, onClock) : still, day.clock.hour);
  // The weather comes with the clock of the day. One asked for by the address is there from the start.
  const falling = fallingAt(day.clock.hour, panels.skyDay), part = look ? 1 : onClock, glow = cloudGlow(seconds, falling.storm * part, moving);
  world.setWeather({ rain: falling.rain * part, wet: falling.wet * part }, glow);
  panels.glow(glow);
  world.setShow(closing, crowd === 'low' || crowd === 'none');
  stepAir();
  world.full = lotsFull(day.crowds, day.clock.hour);
  world.pose(seconds, !moving);
  const from = performance.now();
  // The people live by the day's clock, so they stand still when it does and hurry when it is quick.
  people?.crowd.advance(day.clock.hour, day.crowds, seenBy(view, screen, settings));
  world.peopleSeconds = day.clock.hour * DAY.secondsPerHour;
  const lived = performance.now() - from;
  cost = world.draw(view, screen, settings);
  spent = spent * 0.9 + (lived + world.peopleTime) * 0.1;
  if (labelled !== view) placeLabels();
  labelled = view;
  uncover();
  frames = [...frames, now - drawn].slice(-40);
  drawn = now;
  // Often enough to read, without writing on every picture.
  if (!moving || now - told > 400) { told = now; showCost(false); }
}

/** Takes the picture of the gate away: it fades, or goes at once where less motion is asked for. */
function uncover(): void {
  const cover = document.getElementById('wait');
  if (!cover || cover.classList.contains('gone')) return;
  cover.classList.add('gone');
  setTimeout(() => { cover.hidden = true; }, calm ? 0 : 800);
}

function fail(text: string): void { uncover(); get('notice').textContent = text; get('notice').hidden = false; }

/** Builds the fair once the page has had a chance to draw. */
function open(): void {
  try {
    const solids = solidsOf(map, gradeOf), booths = boothsOfHalls(day.fair, map);
    ground = new Ground(map, solids);
    world = new World(canvas, map, touch, animals, asked.settings.seed, gradeOf, onLot, { worn, solids, fills: new Map(map.buildings.map((b) => [b.id, { booths: booths.get(b.id), food: fairStands.filter((s) => s.lot?.building === b.id), seats: b.kind === 'concert hall' ? SEATS : undefined }])), hung: hang(map, ground, worn, furnitureOf(map).lamps) });
  } catch (error) {
    console.error(error);
    labels.hidden = true;
    fail('This browser cannot show the 3D view, but the day still runs. WebGL may be turned off.');
    return run();
  }
  world.onChange = () => { stale = true; };
  world.calm = calm;
  world.resize(screen);
  world.mark(picked, goal.height);
  for (const s of SWITCHES) if (!switches[s]) world.turn(s, false);
  // The graphics card makes its programs while the network of the crowd is laid, and nothing is drawn until all of it is there.
  const set = setCrowd(crowd);
  world.warm();
  void set.catch((error: unknown) => console.error(error)).then(() => { ready = true; });
  setNight(nightGoal === 1);
  setMotion(moving);
  setAnimals(animals);
  run();
}

/**
 * Opens the stand or the game stall that the page's address asks for, as Find a place does, and takes it off the address, so that it is read this once. One that
 * is not on the map is passed over. It comes after the news of the night and the lists that open by themselves: the player asked for this one. The keyboard stays where it is.
 */
function arriveAtStand(): void {
  const query = location.search, id = standAsked(query), stall = stallAsked(query), place = places.find((p) => (id !== null && p.stand === id) || (stall !== null && p.stall === stall)), rest = withoutStand(query);
  if (rest !== query) keepAddress(rest);
  if (!place) return;
  find.value = place.name;
  openStand(pickOf(place)!, false, true);
}

/** Runs the loop, but only while the page can be seen. The clock carries on from where it stood. */
function run(): void {
  cancelAnimationFrame(running);
  frames = [];
  last = performance.now();
  if (!document.hidden) running = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', run);

canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The browser stopped the 3D view. Reload the page to try again.'); });
addEventListener('resize', () => { Object.assign(screen, { width: innerWidth, height: innerHeight }); world?.resize(screen); labelled = null; go(goal, true); });
get('fair-name').textContent = map.fair;
get('fair-level').textContent = onLevel(day.settings.level);
document.title = `The grounds of the ${map.fair}: State Fair Tycoon`;
get<HTMLDetailsElement>('legend').open = innerWidth > 900 && innerHeight > 650;
arriveAtStand();
// The picture of the gate is up before the page gets busy.
void (document.querySelector<HTMLImageElement>('#wait img')?.decode?.() ?? Promise.resolve()).catch(() => undefined).then(() => setTimeout(open, 30));
