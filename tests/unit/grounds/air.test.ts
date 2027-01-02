import { ShaderLib, UniformsUtils } from 'three';
import type { BufferAttribute, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { TUNABLES } from '@sim/tunables.ts';
import { levelFor } from '../../../src/crowd/address.ts';
import { Crowd } from '../../../src/crowd/crowd.ts';
import { Walks } from '../../../src/crowd/walk.ts';
import { DayController } from '../../../src/day/controller.ts';
import { clockLight, stillLight } from '../../../src/day/light.ts';
import { servingNow } from '../../../src/day/serving.ts';
import { DAY } from '../../../src/day/settings.ts';
import { paradeNow } from '../../../src/day/show.ts';
import { fallingAt } from '../../../src/day/weather.ts';
import { lampBeams, lowSun, stageBeams, treeBeams } from '../../../src/grounds/beams.ts';
import { DEEP, EFFECTS, SWITCHES, effectsOf, extrasOf, mayBlur } from '../../../src/grounds/effects.ts';
import type { Extras, Switch } from '../../../src/grounds/effects.ts';
import { groundLayers } from '../../../src/grounds/ground.ts';
import { bulbGlows, glowGeometry, lampGlows, signGlows } from '../../../src/grounds/halos.ts';
import { furnitureOf } from '../../../src/grounds/layout.ts';
import main from '../../../src/grounds/main.ts?raw';
import { material, setEffects } from '../../../src/grounds/materials.ts';
import type { SurfaceName } from '../../../src/grounds/materials.ts';
import { Model } from '../../../src/grounds/model.ts';
import { Particles, confettiAt, dusty, isDirt, plumeOf } from '../../../src/grounds/particles.ts';
import { inside } from '../../../src/grounds/shapes.ts';
import { bothSides } from '../../../src/grounds/signs.ts';
import { gradesOn } from '../../../src/grounds/stands.ts';
import { lotsWorn, tracksOf, tread, wearField } from '../../../src/grounds/wear.ts';
import world from '../../../src/grounds/world.ts?raw';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const all = (on: boolean): Record<Switch, boolean> => Object.fromEntries(SWITCHES.map((s) => [s, on])) as Record<Switch, boolean>;
const NOTHING: Extras = { particles: 0, glow: 0, beams: 0, reflections: false, corners: false, rays: false, blur: false };
const dayOf = (more: object, day = 0): DayController => { const d = new DayController({ ...DEFAULT_SETTINGS, seed: 1, ...more } as typeof DEFAULT_SETTINGS); d.open(day); return d; };
const PARADE = { start: 'today', plan: { calendar: { parade: { time: 'afternoon', days: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], floats: 2 } } } } as const;

afterEach(() => setEffects([]));

describe('what each level and switch draws on top of the fair', () => {
  it('is nothing at Low, a little smoke and dust at Medium, and all but the four costly ones at High', () => {
    expect(extrasOf(0, all(true))).toEqual(NOTHING); expect(extrasOf(0, all(true), true)).toEqual(NOTHING);
    const medium = extrasOf(1, all(true)); expect(medium).toEqual({ ...NOTHING, particles: medium.particles }); expect(medium.particles).toBeGreaterThan(0); expect(medium.particles).toBeLessThan(0.6);
    expect(extrasOf(2, all(true))).toEqual({ ...NOTHING, particles: 1, glow: 1, beams: 1 });
    expect(extrasOf(2, all(true), true)).toEqual({ particles: 1, glow: 1, beams: 1, reflections: true, corners: true, rays: true, blur: true });
  });
  it('loses just its own part with each switch', () => {
    for (const s of SWITCHES) for (const [detail, ultra] of [[1, false], [2, false], [2, true]] as const) {
      const full = extrasOf(detail, all(true), ultra), less = extrasOf(detail, { ...all(true), [s]: false }, ultra);
      expect(less, s).toEqual(s in full ? { ...full, [s]: typeof full[s as keyof Extras] === 'number' ? 0 : false } : full);
    }
    expect(extrasOf(2, all(false), true)).toEqual(NOTHING);
  });
  it('puts the fair into the water only at Ultra, and only with its switch', () => {
    for (const detail of [0, 1, 2] as const) expect(effectsOf(detail, all(true))).not.toContain('REFLECT');
    expect(effectsOf(0, all(true), true)).toEqual([]); expect(effectsOf(2, all(true), true)).toEqual([...effectsOf(2, all(true)), 'REFLECT']); expect(effectsOf(2, { ...all(true), reflections: false }, true)).toEqual(effectsOf(2, all(true)));
  });
  it('starts nobody at Ultra', () => { expect(levelFor(false)).toBe('high'); expect(levelFor(true)).toBe('low'); });
  it('has the four costly ones last in Settings, under a line that says what they need', () => { expect(SWITCHES.slice(-DEEP.length)).toEqual([...DEEP]); });
  it('reaches the world that is drawn', () => {
    expect(main).toContain("world.ultra = shown === 'ultra'"); expect(world).toContain('this.extras = extrasOf(detail, this.switches, this.deepest)'); expect(world).toContain('this.refit(effectsOf(detail, this.switches, this.deepest))');
  });
});

describe('motion blur', () => {
  it('is only there while things move, with its switch on, on a device that does not ask for less motion', () => { for (const on of [true, false]) for (const moving of [true, false]) for (const calm of [true, false]) expect(mayBlur(on, moving, calm)).toBe(on && moving && !calm); });
  it('is asked of the page for every picture', () => { expect(world).toContain('mayBlur(on.blur, !this.still, this.calm)'); expect(main).toContain('world.calm = calm;'); expect(main).toContain('world.pose(seconds, !moving);'); });
});

describe('who serves', () => {
  it('is nobody before the gates open or after the day, and in between only stands that sell in that very hour', () => {
    for (const start of ['today', 'rundown'] as const) {
      const d = dayOf({ start }); expect(servingNow(d)).toEqual([]);
      for (const hour of [0.5, 3.5, 7, 12.5]) {
        d.goTo(hour); const list = servingNow(d), book = d.foodStands.stands; expect(list.length).toBeGreaterThan(20);
        for (const { lot, food } of list) { const s = d.lots.onLot[lot]!, now = book.find((b) => b.id === s.id)!; expect(food).toBe(s.food); expect(now.hour.sales).toBeGreaterThan(0); expect(now.listed).toBe(false); }
      }
      d.goTo(14); expect(servingNow(d)).toEqual([]);
    }
  });
  it('is nobody in a storm, in a closed zone, at a stand that sold nothing or at one that is shut on the list', () => {
    const d = dayOf({ start: 'today' }); d.goTo(5.5);
    const full = servingNow(d), { lot } = full[0]!, { id, lot: at } = d.lots.onLot[lot]!, crowd = d.crowds.at(-1)!, book = d.foodStands, like = (more: object) => servingNow({ over: false, clock: d.clock, crowds: d.crowds, foodStands: book, lots: d.lots, ...more } as unknown as DayController), lots = (l: { lot: number }[]): number[] => l.map((q) => q.lot);
    expect(like({})).toEqual(full); expect(like({ crowds: [{ ...crowd, storm: true }] })).toEqual([]);
    const shut = lots(like({ crowds: [{ ...crowd, closed: crowd.closed.map((_, z) => z === at!.zone) }] })); expect(shut.length).toBeGreaterThan(0); for (const q of shut) expect(d.lots.onLot[q]!.lot!.zone).not.toBe(at!.zone);
    for (const change of [{ listed: true }, { hour: { sales: 0, share: 0 } }]) expect(lots(like({ foodStands: { ...book, stands: book.stands.map((s) => (s.id === id ? { ...s, ...change } : s)) } }))).toEqual(lots(full).filter((q) => q !== lot));
  });
  it('changes nothing of the day, and the same day tells the same', () => {
    const a = dayOf({ start: 'rundown' }), b = dayOf({ start: 'rundown' }); a.goTo(6.5); b.goTo(6.5); const was = JSON.stringify(a.state);
    expect(servingNow(a)).toEqual(servingNow(b)); paradeNow(a); expect(JSON.stringify(a.state)).toBe(was); expect(a.orders).toEqual(b.orders);
  });
  it('has smoke or steam only over food that is cooked, and every food is one or the other', () => {
    const foods = TUNABLES.items.list.map((i) => i[0] as string), cold = ['lemonade', 'soda and slushes', 'ice cream', 'milkshakes', 'beer and wine', 'iced coffee and tea', 'cotton candy', 'cream puffs'];
    expect(foods.filter((f) => plumeOf(f) === null).sort()).toEqual(cold.sort()); for (const f of Object.keys(EFFECTS.particles.cooks)) expect(foods).toContain(f);
  });
});

describe('the smoke', () => {
  const street = [[0, 0], [0, 50]] as const, kinds = (p: Particles): number[] => { const k = p.mesh.geometry.getAttribute('kind') as BufferAttribute; return Array.from({ length: k.count }, (_, i) => k.getX(i)); }, count = (p: Particles, kind: number): number => kinds(p).filter((k) => k === kind).length;
  it('rises over the stands it is given, goes when they stop, and is no draw call while there is none', () => {
    const p = new Particles(3, street), { grill, steam } = EFFECTS.particles.plumes; p.show(1, 1); expect(p.mesh.visible).toBe(false);
    p.cook([{ at: [5, 4, 6], plume: 'grill' }, { at: [9, 4, 6], plume: 'steam' }]); p.show(1, 1); expect(p.mesh.visible).toBe(true); expect(count(p, 0)).toBe(grill.each); expect(count(p, 1)).toBe(0); expect(count(p, 2)).toBe(steam.each);
    p.show(1, 0); expect(p.mesh.visible).toBe(false); p.cook([]); p.show(1, 1); expect(p.mesh.visible).toBe(false); expect(count(p, 0) + count(p, 1) + count(p, 2)).toBe(0);
  });
  it('is dust only at the feet of those who walk on dirt', () => {
    const wear = { data: new Uint8Array(20 * 20 * 4), width: 20, height: 20 }; for (let v = 0; v < 20; v++) for (let u = 10; u < 20; u++) wear.data[(v * 20 + u) * 4 + 1] = 255;
    expect(isDirt(wear, 3, 0)).toBe(true); expect(isDirt(wear, -3, 0)).toBe(false); expect(isDirt(wear, 300, 0)).toBe(false);
    const p = new Particles(1, street), who = (speed: number): { pose: Float32Array; speed: Float32Array; count: number } => ({ pose: new Float32Array([3, 2, 0, 0, -3, 2, 0, 0]), speed: new Float32Array([speed, speed]), count: 2 });
    for (let i = 0; i < 200; i++) p.tread(who(0), wear, i * 0.05, 0.05); expect(count(p, 3)).toBe(0); p.show(10, 1); expect(p.mesh.visible).toBe(false);
    for (let i = 0; i < 200; i++) p.tread(who(1.2), wear, i * 0.05, 0.05); expect(count(p, 3)).toBeGreaterThan(2); p.show(10, 1); expect(p.mesh.visible).toBe(true); p.show(13, 1); expect(p.mesh.visible).toBe(false);
    const at = p.mesh.geometry.getAttribute('position') as BufferAttribute; kinds(p).forEach((k, i) => { if (k === 3) expect(at.getX(i)).toBe(3); });
  });
  it('is the same for the same address', () => {
    const run = (): number[][] => { const p = new Particles(4, street), g = p.mesh.geometry.attributes as Record<string, BufferAttribute>; p.cook([{ at: [5, 4, 6], plume: 'fryer' }]); return Object.values(g).map((a) => [...(a.array as Float32Array)]); };
    expect(run()).toEqual(run()); expect(treeBeams([{ x: 10, z: 20, turn: 0 }])).toEqual(treeBeams([{ x: 10, z: 20, turn: 0 }]));
  });
  it('is never dust in the rain or on wet ground, nor after a storm until the ground is dry', () => {
    const at = (weather: 'fine' | 'hot' | 'rain' | 'storm', hour: number): boolean => { const { rain, wet } = fallingAt(hour, { weather, stormFrom: 5, stormTo: 7 }); return dusty(rain, wet); };
    for (const hour of [1, 5.5, 12]) { expect(at('fine', hour)).toBe(true); expect(at('hot', hour)).toBe(true); expect(at('rain', hour)).toBe(false); }
    expect(at('storm', 1)).toBe(true); expect(at('storm', 5.5)).toBe(false); expect(at('storm', 7.5)).toBe(false); expect(world).toContain('dusty(this.raining, shared.wet.value)');
  });
  it('is dust somewhere at both fairs on a dry day, for people do walk on dirt there', () => {
    for (const start of ['today', 'rundown'] as const) {
      const d = dayOf({ start }), worn = start === 'rundown', gradeOf = gradesOn(d.lots.onLot), walks = new Walks(map, gradeOf), { trees } = furnitureOf(map), w = wearField(map, groundLayers(map), { worn, lots: lotsWorn(map, gradeOf), trees: [...trees.oaks, ...trees.pines] });
      tread(map, w.bytes, tracksOf(walks), worn); d.goTo(6);
      const crowd = new Crowd(walks, 3000, 1), all_ = { x: 0, z: 0, heading: 0, across: 9000, along: 9000, height: 100 }, wear = { data: w.bytes, width: w.columns, height: w.rows }, p = new Particles(1, street); let hour = 5.5; crowd.advance(hour, d.crowds, all_);
      for (let i = 0; i < 40; i++) { hour += 0.05 / DAY.secondsPerHour; crowd.advance(hour, d.crowds, all_); crowd.show(all_, false); p.tread(crowd.figures, wear, i * 0.05, 0.05); }
      expect(count(p, 3), start).toBeGreaterThan(0);
    }
  });
});

describe('the parade', () => {
  it('is known only in its own hour, once that has been played, and never on a day without one', () => {
    const d = dayOf(PARADE, 1), hour = TUNABLES.later.parade.times.afternoon.hour;
    for (const at of [hour - 0.5, hour]) { d.goTo(at); expect(paradeNow(d)).toBeNull(); }
    d.goTo(hour + 0.5); expect(paradeNow(d)).toBeCloseTo(0.5); d.goTo(hour + 1); expect(paradeNow(d)).toBeNull();
    const none = dayOf(PARADE, 0); none.goTo(hour + 0.5); expect(paradeNow(none)).toBeNull(); const plain = dayOf({ start: 'today' }, 1); plain.goTo(hour + 0.5); expect(paradeNow(plain)).toBeNull();
  });
  it('is none when a storm at its hour has called it off', () => {
    const hour = TUNABLES.later.parade.times.afternoon.hour; let off = 0;
    for (let seed = 1; seed < 60 && off === 0; seed++) { const d = new DayController({ ...DEFAULT_SETTINGS, ...PARADE, seed } as unknown as typeof DEFAULT_SETTINGS), day = d.contexts.findIndex((c, i) => i > 0 && i < 11 && c.stormFrom <= hour && c.stormTo > hour); if (day < 0) continue; off++; d.open(day); d.goTo(hour + 0.5); expect(paradeNow(d)).toBeNull(); }
    expect(off).toBe(1);
  });
  it('has confetti that starts and ends softly, over the street of the zone it goes along', () => {
    expect(confettiAt(null)).toBe(0); expect(confettiAt(0)).toBe(0); expect(confettiAt(0.5)).toBe(1); expect(confettiAt(0.01)).toBeLessThan(0.5); expect(confettiAt(0.99)).toBeLessThan(0.5);
    const zone = map.zones.find((z) => z.id === DAY.zones[TUNABLES.later.parade.zone])!, { line } = map.foodSpine, middle = [(line[0]![0] + line.at(-1)![0]) / 2, (line[0]![1] + line.at(-1)![1]) / 2] as const;
    expect(map.foodSpine.zone).toBe(zone.id); expect(zone.polygons.some((ring) => inside(middle, ring))).toBe(true);
  });
});

describe('the glow', () => {
  it('hangs at every lamp just as before, then at what is lit, and at nothing that is out or that light only comes through', () => {
    const lamps = lampGlows([[1, 5, 2]]); expect(lamps).toEqual([{ at: [1, 5, 2], tint: [0.55, 0.72 * 0.55, 0.34 * 0.55], wide: 5.5, behind: 0 }]);
    const m = new Model(); expect(bulbGlows(m)).toEqual([]); m.ball(0.15, 4, 4, 4, '#ffe0a0'); m.ball(0.15, 4.2, 4, 4, '#ffe0a0'); m.ball(0.15, 30, 4, 4, '#ffe0a0'); const near = bulbGlows(m).sort((a, b) => a.at[0] - b.at[0]); expect(near.at(-1)!.at[0]).toBeCloseTo(30, 1); expect(near.length).toBeLessThan(14);
    const butter = new Model(); butter.ball(1, 0, 0, 0, '#f4e2a0fd'); expect(bulbGlows(butter)).toEqual([]);
    const g = glowGeometry([...lamps, ...near]); expect(g.getAttribute('position').count).toBe(1 + near.length); expect(g.getAttribute('size').getX(0)).toBe(5.5);
  });
  it('lies behind a sign, so that the board hides its middle, and the two sides of a board share it', () => {
    const signs = new Model(); bothSides({ signs }, 'CORN DOGS', { wide: 4, high: 1, y: 3, z: 0, off: 0.05, ink: '#ffffff', ground: '#c03020', lines: 1 });
    const list = signGlows(signs); expect(list).toHaveLength(4); for (const q of list) { expect(q.behind).toBeGreaterThan(1); expect(q.at[1]).toBeCloseTo(3.5); expect(Math.max(...q.tint)).toBeLessThan(0.3); }
    const blank = new Model(); bothSides({ signs: blank }, ' ', { wide: 4, high: 1, y: 3, z: 0, off: 0.05, ink: '#ffffff', ground: '#c03020', lines: 1 }); expect(signGlows(blank)).toEqual([]);
  });
});

describe('the beams', () => {
  it('are under every lamp, from the crown of every tree and on the stages that have lights', () => {
    expect(lampBeams([[1, 2]], 4.6)).toEqual([expect.objectContaining({ from: [1, 4.6, 2], to: [1, 0, 2] })]);
    const shafts = treeBeams([{ x: 10, z: 20, turn: 0 }]); expect(shafts).toHaveLength(EFFECTS.beams.sun.each); for (const b of shafts) { expect(b.from[1]).toBeGreaterThan(2); expect(Math.hypot(b.from[0] - 10, b.from[2] - 20)).toBeLessThan(3); }
    expect(stageBeams([{ look: 'stage', at: [0, 0], turn: 0 }])).toEqual([]); const own = stageBeams([{ look: 'stage', at: [0, 0], turn: 0 }, { look: 'gazebo', at: [0, 0], turn: 0 }]); expect(own).toHaveLength(2); for (const b of own) { expect(b.of).toBe(1); expect(b.from[2]).toBeGreaterThan(b.to[2]); }
  });
  it('come through the trees only while the sun is low and no cloud hides it', () => {
    const at = (weather: 'fine' | 'rain' | 'storm', hour: number): number => lowSun(clockLight(hour, { weather, stormFrom: -99, stormTo: 99 }));
    expect(at('fine', 4.5)).toBe(0); expect(at('fine', 10.2)).toBeGreaterThan(0.2); expect(at('fine', 13)).toBeLessThan(0.01); expect(at('rain', 10.2)).toBeLessThan(at('fine', 10.2) * 0.5); expect(lowSun(stillLight(1))).toBe(0); expect(lowSun({ ...clockLight(10.2, { weather: 'fine', stormFrom: -99, stormTo: 99 }), shadow: 0 })).toBe(0);
  });
});

describe('the fair in still water', () => {
  const NAMES: SurfaceName[] = ['solid', 'leaf', 'glass', 'glow', 'beast', 'guest', 'thing', 'mixed'];
  it('needs a new program for the ground alone, and so does the shade under things', () => {
    setEffects(['SKY', 'GREENS']); const made = NAMES.map((n) => material(n)), ground = material('ground'), leaf = made[1]!, were = made.map((m) => m.version), was = ground.version;
    setEffects(['SKY', 'GREENS', 'REFLECT', 'CONTACT']); expect(made.map((m) => m.version)).toEqual(were); expect(ground.version).toBe(was + 1);
    setEffects(['SKY', 'REFLECT', 'CONTACT']); expect(leaf.version).toBe(were[1]! + 1); expect(ground.version).toBe(was + 1);
  });
  it('is read by the ground only where the effect is on', () => {
    const shader = { uniforms: UniformsUtils.clone(ShaderLib.lambert!.uniforms), vertexShader: ShaderLib.lambert!.vertexShader, fragmentShader: ShaderLib.lambert!.fragmentShader } as unknown as WebGLProgramParametersWithUniforms; material('ground').onBeforeCompile(shader, null as unknown as WebGLRenderer);
    const at = shader.fragmentShader.indexOf('texture2D(uMirror'); expect(at).toBeGreaterThan(0); expect(shader.fragmentShader.lastIndexOf('#ifdef', at)).toBe(shader.fragmentShader.lastIndexOf('#ifdef FX_REFLECT', at));
  });
  it('and every other change of the lights is made ready beside the picture, which goes on meanwhile', () => { expect(world).toMatch(/setEffects\(effects\);\n\s+this\.renderer\.compile\(this\.scene, this\.camera\);/); expect(world).toMatch(/setEffects\(before\);/); expect(world).toMatch(/isReady\(\)\)\) \{ setTimeout\(wait/); });
});
