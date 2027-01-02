import { readFileSync } from 'node:fs';
import { ShaderLib, UniformsUtils } from 'three';
import type { Material, MeshLambertMaterial, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHOICES, KEPT } from '../../../src/crowd/address.ts';
import { clockLight, stillLight } from '../../../src/day/light.ts';
import type { Rgb } from '../../../src/day/light.ts';
import { DAY } from '../../../src/day/settings.ts';
import { fallingAt } from '../../../src/day/weather.ts';
import { canopy } from '../../../src/grounds/canvas.ts';
import { EFFECTS, SWITCHES, effectsOf, openSwitches, setUpSwitches, toneOf } from '../../../src/grounds/effects.ts';
import type { Effect, Switch, SwitchKeepers } from '../../../src/grounds/effects.ts';
import { SOFT_BYTES, geometryOf, material, noiseBytes, setEffects, shared } from '../../../src/grounds/materials.ts';
import { Model, thin } from '../../../src/grounds/model.ts';
import { inside, nearestOn, random } from '../../../src/grounds/shapes.ts';
import { domeLight, skyOf } from '../../../src/grounds/sky.ts';
import { Sheet, contactField, contactUnder } from '../../../src/grounds/wear.ts';
import type { Point } from '../../../src/grounds/map.ts';
import { EFFECT_LABELS } from '../../../src/labels.ts';
import { LivePage } from '../live-dom.ts';
import type { Live } from '../live-dom.ts';

const all = (on: boolean): Record<Switch, boolean> => Object.fromEntries(SWITCHES.map((s) => [s, on])) as Record<Switch, boolean>;
const ALL: Effect[] = ['PAINT', 'GREENS', 'LAMPS', 'GRAIN', 'FINE', 'SKY', 'MIRROR', 'SOFT', 'CONTACT', 'THIN', 'GRADE'], OWN: Effect[] = ['PAINT', 'GREENS', 'LAMPS'];
const WEATHERS = ['fine', 'normal', 'hot', 'rain', 'storm'] as const, HOURS = [0, 2, 4.5, 8, 10, 10.7, 11.5, 12.5];
const under = (weather: (typeof WEATHERS)[number], hour: number) => clockLight(hour, { weather, stormFrom: -99, stormTo: 99 });
const bright = ([r, g, b]: readonly number[]): number => 0.2126 * r! + 0.7152 * g! + 0.0722 * b!, linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), line = (c: Rgb): number[] => c.map(linear);

/** What the graphics card runs of a material's two shaders while these effects are on: the parts that another effect would need are taken out, as its compiler does. */
function runs(m: MeshLambertMaterial, on: readonly Effect[]): { vertex: string; fragment: string } {
  const shader = { uniforms: UniformsUtils.clone(ShaderLib.lambert!.uniforms), vertexShader: ShaderLib.lambert!.vertexShader, fragmentShader: ShaderLib.lambert!.fragmentShader } as unknown as WebGLProgramParametersWithUniforms;
  m.onBeforeCompile(shader, null as unknown as WebGLRenderer);
  const words = new Set<string>([...on.map((e) => `FX_${e}`), 'USE_SHADOWMAP', 'USE_INSTANCING']), cut = (text: string): string => {
    const held: boolean[] = [], out: string[] = [];
    for (const row of text.split('\n')) {
      const t = row.trim(), live = held.every(Boolean);
      if (/^#ifdef /.test(t)) held.push(words.has(t.slice(7).trim()));
      else if (/^#if /.test(t)) held.push([...t.matchAll(/defined\((\w+)\)/g)].every((d) => words.has(d[1]!)));
      else if (t === '#else') held.push(!held.pop()!);
      else if (t === '#endif') held.pop();
      else if (live) { const d = /^#define (\w+)/.exec(t); if (d) words.add(d[1]!); out.push(row); }
    }
    expect(held).toEqual([]);
    return out.join('\n');
  };
  return { vertex: cut(shader.vertexShader), fragment: cut(shader.fragmentShader) };
}
const after = (text: string): string => text.slice(text.indexOf('void main()'));

afterEach(() => { setEffects([]); shared.worn.value = -1; vi.unstubAllGlobals(); });

describe('what each level and switch turns on', () => {
  it('is nothing at Low, whatever the switches say', () => { expect(effectsOf(0, all(true))).toEqual([]); expect(effectsOf(0, all(false))).toEqual([]); });
  it('is everything at High, and only the cheap forms at Medium', () => {
    expect([...effectsOf(2, all(true))].sort()).toEqual([...ALL].sort());
    expect([...effectsOf(1, all(true))].sort()).toEqual(ALL.filter((e) => !['FINE', 'MIRROR', 'SOFT'].includes(e)).sort());
  });
  it('loses just its own part with each switch, and keeps the paint, the trees and the lamps of the fair with none', () => {
    const own: Record<Switch, Effect[]> = { surfaces: ['GRAIN', 'FINE'], sky: ['SKY', 'MIRROR'], shadows: ['SOFT'], contact: ['CONTACT'], cloth: ['THIN'], grade: ['GRADE'], particles: [], glow: [], beams: [], reflections: [], corners: [], rays: [], blur: [] };
    for (const s of SWITCHES) for (const detail of [1, 2] as const) { const full = effectsOf(detail, all(true)); expect(effectsOf(detail, { ...all(true), [s]: false }), s).toEqual(full.filter((e) => !own[s].includes(e))); }
    for (const detail of [1, 2] as const) expect(effectsOf(detail, all(false))).toEqual(OWN);
  });
});

describe('the shaders', () => {
  const MARKS: Record<Exclude<Effect, 'FINE' | 'LAMPS' | 'REFLECT'>, RegExp> = { PAINT: /uWorn \* \(\.18/, GREENS: /vGreen\)/, GRAIN: /texture2D\(uGrain/, SKY: /irradiance = domeLight/, MIRROR: /texture2D\(uSky/, SOFT: /define getShadow|float softShade/, CONTACT: /texture2D\(uContact/, THIN: /float behind/, GRADE: /uTone\.w/ };
  const kinds = { ground: material('ground'), wall: material('solid', { wet: true, paint: 'still' }), stand: material('mixed', { paint: 'still' }), ride: material('mixed', { paint: 'moving' }), leaf: material('leaf'), glass: material('glass'), glow: material('glow'), guest: material('guest'), thing: material('thing'), coat: material('solid', { wet: true }) };
  it('run nothing of any effect at Low', () => { for (const [name, m] of Object.entries(kinds)) { const { fragment } = runs(m, []); for (const [e, mark] of Object.entries(MARKS)) { const text = e === 'GREENS' ? after(fragment) : fragment; expect(text, `${name} ${e}`).not.toMatch(mark); } } });
  it('have each effect where it belongs', () => {
    const has = (m: MeshLambertMaterial, e: keyof typeof MARKS): boolean => MARKS[e].test(runs(m, ALL).fragment);
    for (const e of ['GRAIN', 'SKY', 'MIRROR', 'SOFT', 'CONTACT', 'GRADE'] as const) expect(has(kinds.ground, e), e).toBe(true);
    for (const k of ['wall', 'stand'] as const) for (const e of ['PAINT', 'GRAIN', 'SKY', 'SOFT', 'THIN', 'GRADE'] as const) expect(has(kinds[k], e), `${k} ${e}`).toBe(true);
    expect(has(kinds.leaf, 'GREENS')).toBe(true); expect(has(kinds.leaf, 'THIN')).toBe(true);
  });
  it('never fade, rust or roughen a person, what a person carries or an animal, and give what turns no grain that would slide over it', () => {
    for (const m of [kinds.guest, kinds.thing, kinds.coat, material('beast')]) { const text = runs(m, ALL).fragment; expect(text).not.toMatch(MARKS.PAINT); expect(after(text)).not.toMatch(MARKS.GRAIN); expect(text).not.toMatch(MARKS.THIN); }
    expect(after(runs(kinds.ride, ALL).fragment)).not.toMatch(MARKS.GRAIN); expect(runs(kinds.ride, ALL).fragment).toMatch(MARKS.PAINT);
  });
  it('fade paint only at a fair in poor repair, and rust no cloth', () => {
    for (const m of [kinds.wall, kinds.stand, kinds.ride]) { const text = runs(m, ALL).fragment, at = text.search(MARKS.PAINT), from = text.lastIndexOf('if (uWorn > 0.', at); expect(at - from).toBeLessThan(400); expect(from).toBeGreaterThan(0); expect(text.slice(at, at + 300)).toMatch(/diffuseColor\.a > \.995/); }
  });
  it('shine on wet ground alone, and only while it is wet', () => {
    const text = runs(kinds.ground, ALL).fragment, shine = text.indexOf('float face = 1.'), gate = text.lastIndexOf('if (uWet > 0. && kind != 4)', shine);
    expect(gate).toBeGreaterThan(0); expect(shine - gate).toBeLessThan(1200);
    for (const weather of WEATHERS) for (const hour of [1, 6, 11]) { const { wet } = fallingAt(hour, { weather, stormFrom: 5, stormTo: 7 }); if (weather === 'rain' || (weather === 'storm' && hour === 6)) expect(wet).toBeGreaterThan(0.5); else if (weather !== 'storm') expect(wet).toBe(0); }
  });
  it('are made anew for every material when the list changes, and left alone when it does not', () => {
    const m = material('solid'), gone = material('solid'), count = (q: Material): number => q.version, defines = (q: Material): object => (q as unknown as { defines: object }).defines;
    gone.dispose();
    const [a, b] = [count(m), count(gone)]; setEffects(['SKY']); expect(count(m)).toBe(a + 1); expect(count(gone)).toBe(b); expect(defines(m)).toEqual({ FX_SKY: '' });
    setEffects(['SKY']); expect(count(m)).toBe(a + 1); setEffects([]); expect(count(m)).toBe(a + 2); expect(defines(m)).toEqual({});
  });
  it('have the plain lamps at Low, and warmer ones above it, a little weaker at a fair in poor repair', () => {
    setEffects([]); expect(shared.gain.value.toArray()).toEqual([1, 1]);
    shared.worn.value = 0; setEffects(['LAMPS']); const [power, color] = shared.gain.value.toArray(); expect(color).toBeGreaterThan(1.3);
    shared.worn.value = 1; setEffects(['LAMPS']); expect(shared.gain.value.x).toBeLessThan(power); expect(shared.gain.value.y).toBe(color);
  });
});

describe('the pictures made in code', () => {
  it('are the same every time', () => {
    const a = noiseBytes(), b = noiseBytes(); expect(Buffer.from(a.soft).equals(Buffer.from(b.soft))).toBe(true); expect(Buffer.from(a.grain).equals(Buffer.from(b.grain))).toBe(true); expect(Buffer.from(a.soft).equals(Buffer.from(SOFT_BYTES.bytes))).toBe(true);
    for (const w of WEATHERS) { const one = skyOf(under(w, 5), 5, SOFT_BYTES, 24), two = skyOf(under(w, 5), 5, SOFT_BYTES, 24); expect(one).toEqual(two); }
  });
  it('have a grain that is level on the whole and runs on without a seam', () => {
    const { grain, size } = noiseBytes(); let u = 0, v = 0; for (let i = 0; i < size * size; i++) { u += grain[i * 4]!; v += grain[i * 4 + 1]!; }
    expect(Math.abs(u / size / size - 127.3)).toBeLessThan(1.5); expect(Math.abs(v / size / size - 127.3)).toBeLessThan(1.5);
    const step = (x: number, to: number): number => { let sum = 0; for (let y = 0; y < size; y++) sum += Math.abs(grain[(y * size + x) * 4 + 3]! - grain[(y * size + to) * 4 + 3]!); return sum / size; }, usual = Array.from({ length: size - 1 }, (_, x) => step(x, x + 1)).reduce((a, b) => a + b) / (size - 1);
    expect(step(size - 1, 0)).toBeLessThan(usual * 1.6); expect(new Set(grain.filter((_, i) => i % 4 === 3)).size).toBeGreaterThan(100);
  });
});

describe('the sky', () => {
  it('gives level ground as much light as the plain sky did, at every hour and in every weather, so nothing is harder to see', () => {
    for (const w of WEATHERS) for (const h of HOURS) { const l = under(w, h), up = bright(domeLight(skyOf(l, h, SOFT_BYTES, 32).dome, [0, 1, 0])), plain = bright(line(l.sky)) * l.skyPower; expect(up / plain, `${w} ${h}`).toBeGreaterThan(0.97); expect(up / plain, `${w} ${h}`).toBeLessThan(1.03); }
  });
  it('lights the side toward a low sun more than the other, and leaves no side dark', () => {
    const l = under('fine', 10), { dome } = skyOf(l, 10, SOFT_BYTES, 32), [x, , z] = l.from, far = Math.hypot(x, z), to = bright(domeLight(dome, [x / far, 0, z / far])), off = bright(domeLight(dome, [-x / far, 0, -z / far]));
    expect(to).toBeGreaterThan(off * 1.15); expect(off).toBeGreaterThan(0.2 * bright(line(l.sky)) * l.skyPower);
  });
  it('is brighter on a fine day than in a storm, and darker at night', () => {
    const mean = (w: (typeof WEATHERS)[number], h: number): number[] => { const { picture } = skyOf(under(w, h), h, SOFT_BYTES, 32); return [0, 1, 2].map((i) => { let s = 0; for (let k = i; k < picture.length; k += 4) s += picture[k]!; return s; }); };
    expect(bright(mean('fine', 4))).toBeGreaterThan(bright(mean('storm', 4)) * 1.1); expect(bright(mean('fine', 4))).toBeGreaterThan(bright(mean('fine', 12.5)) * 1.5);
  });
});

describe('the color tone', () => {
  it('is greyer at a fair in poor repair than at a tidy one at every hour, and warmer when the sun is low', () => {
    for (const w of WEATHERS) for (const h of HOURS) { const l = under(w, h), worn = toneOf(l, true), tidy = toneOf(l, false); expect(worn.color).toBeLessThan(tidy.color); for (const t of [worn, tidy]) { expect(t.color).toBeGreaterThan(0.65); expect(t.color).toBeLessThan(1.25); for (const v of t.tint) expect(Math.abs(v - 1)).toBeLessThan(0.12); } }
    const warm = (h: number): number => { const { tint } = toneOf(under('fine', h), false); return tint[0] / tint[2]; }; expect(warm(10.7)).toBeGreaterThan(warm(4.5) + 0.03);
    expect(toneOf(under('rain', 4.5), false).color).toBeLessThan(toneOf(stillLight(0), false).color);
  });
});

describe('the shade under things', () => {
  const frame = { width: 60, height: 40 }, box = (x: number, z: number, r: number): Point[] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], at = (f: { columns: number; bytes: Uint8Array }, x: number, z: number): number => f.bytes[Math.floor(z + 20) * f.columns + Math.floor(x + 30)]!;
  const things = { rings: [{ ring: box(-15, 0, 5), what: 'building' }, { ring: box(15, 0, 5), what: 'pen' }], rounds: [{ at: [0, 10] as Point, r: 0.5, what: 'tree' }, { at: [0, -10] as Point, r: 6, what: 'ride' }], lines: [{ line: [[-25, 15], [25, 15]] as Point[], what: 'fence' }] };
  it('lies against a building and round a tree, fades within a few steps, and is not in a pen or under a ride', () => {
    const f = contactField(frame, things); expect(f).toEqual(contactField(frame, things));
    expect(at(f, -9.5, 0)).toBeGreaterThan(50); expect(at(f, -5.5, 0)).toBe(0); expect(at(f, 0, 10)).toBeGreaterThan(90); expect(at(f, 15, 0)).toBe(0); expect(at(f, 0, -10)).toBe(0); expect(at(f, 0, 15)).toBeGreaterThan(20); expect(at(f, 0, 15)).toBeLessThan(at(f, 0, 10));
  });
  it('comes under the tables too once they stand, and takes nothing away', () => {
    const f = contactField(frame, things), before = f.bytes.slice(); contactUnder(frame, f.bytes, [{ at: [-8, 0], r: 1 }, { at: [5, 0], r: 1 }]);
    expect(at(f, 5, 0)).toBeGreaterThan(80); f.bytes.forEach((v, i) => { if (v < before[i]!) throw new Error(`lighter at ${i}`); });
  });
});

describe('cloth', () => {
  it('is known by a last step short of solid, which changes neither its colour nor a mark that stands for one', () => {
    expect(thin('#c4553f')).toBe('#c4553ffb'); expect(thin(thin('#c4553f'))).toBe('#c4553ffb'); expect(thin('main')).toBe('main');
    const m = new Model(); canopy(m, { wide: 2, deep: 2, eave: 2, rise: 1, ridge: 0, stripes: 4 }, () => '#c4553f'); expect(new Set(m.colors)).toEqual(new Set(['#c4553ffb']));
    m.box(1, 1, 1, 0, 0, 0, '#c4553f'); const c = geometryOf([m]).getAttribute('color'); expect(c.itemSize).toBe(4); expect([c.getX(0), c.getY(0), c.getZ(0)]).toEqual([c.getX(c.count - 1), c.getY(c.count - 1), c.getZ(c.count - 1)]); expect(c.getW(0)).toBeLessThan(0.995); expect(c.getW(c.count - 1)).toBe(1);
  });
});

describe('the quicker opening', () => {
  it('finds the same nearest point and the same inside as going through every piece', () => {
    const next = random(5), spot = (): Point => [next() * 40 - 20, next() * 40 - 20];
    for (let n = 0; n < 300; n++) {
      const l = Array.from({ length: 2 + Math.floor(next() * 12) }, spot), p = spot(); let best = Infinity, where: Point = l[0]!;
      for (let i = 0; i + 1 < l.length; i++) { const near = nearestOn(p, [l[i]!, l[i + 1]!]); if (near.distance < best) { best = near.distance; where = near.at; } }
      const got = nearestOn(p, l); expect(got.distance).toBe(best); expect(got.at).toEqual(where);
      let odd = false; l.forEach(([a, b], i) => { const [c, d] = l[(i + 1) % l.length]!; if (b > p[1] !== d > p[1] && p[0] < ((c - a) * (p[1] - b)) / (d - b) + a) odd = !odd; }); expect(inside(p, l)).toBe(odd);
    }
  });
  it('softens a sheet just as a plain average does', () => {
    const s = new Sheet({ width: 17, height: 11 }), next = random(3), by = 2; s.cells = s.cells.map(() => next());
    let want = s.cells; for (let twice = 0; twice < 2; twice++) for (const [dx, dz] of [[1, 0], [0, 1]] as const) { const from = want; want = from.map((_, i) => { const x = i % 17, z = Math.floor(i / 17); let sum = 0; for (let k = -by; k <= by; k++) sum += from[Math.min(10, Math.max(0, z + k * dz)) * 17 + Math.min(16, Math.max(0, x + k * dx))]!; return sum / (by * 2 + 1); }); }
    s.blur(by); s.cells.forEach((v, i) => { expect(v).toBeCloseTo(want[i]!, 5); });
  });
});

describe('the switches in Settings', () => {
  type Held = { held: string | null; writes: string[]; read(): string | null; write(v: string): void };
  const places = (held: Partial<Record<Switch, string>> = {}): Record<Switch, Held> & SwitchKeepers => Object.fromEntries(SWITCHES.map((s) => { const k: Held = { held: held[s] ?? null, writes: [], read: () => k.held, write: (v) => { k.held = v; k.writes.push(v); } }; return [s, k]; })) as Record<Switch, Held>;
  const visit = (query: string, keepers?: SwitchKeepers) => { const page = new LivePage(), host = new (page.body.constructor as new (tag: string, page: LivePage) => Live)('details', page), pressed: [Switch, boolean][] = []; host.setAttribute('id', 'effects'); page.body.append(host); const start = setUpSwitches(query, (s, on) => { pressed.push([s, on]); }, EFFECT_LABELS, keepers); return { page, host, start, pressed, told: (s: Switch) => ['on', 'off'].map((w) => page.get(`${s}-${w}`).attributes.get('aria-pressed')) }; };
  it('start on, or as they were left, or as the address asks for that one visit', () => {
    expect(visit('', places()).start).toEqual(all(true));
    for (const s of SWITCHES) { expect(openSwitches('', places({ [s]: 'off' })).start).toEqual({ ...all(true), [s]: false }); const k = places({ [s]: 'off' }); expect(openSwitches(`?${s}=on`, k).start).toEqual(all(true)); expect(k[s].writes).toEqual([]); for (const odd of ['', 'x', 'ON', '1']) expect(openSwitches(`?${s}=${odd}`, places({ [s]: odd })).start[s]).toBe(true); }
  });
  it('each keep the word of a press and nothing else, mark it, pass it on, and read it back on the next visit', () => {
    for (const s of SWITCHES) {
      const k = places(), v = visit('', k); expect(v.told(s)).toEqual(['true', 'false']); v.page.get(`${s}-off`).press();
      expect(v.told(s)).toEqual(['false', 'true']); expect(v.pressed).toEqual([[s, false]]); expect(k[s].writes).toEqual(['off']); for (const other of SWITCHES) if (other !== s) expect(k[other].writes).toEqual([]);
      const back = visit('', k); expect(back.start).toEqual({ ...all(true), [s]: false }); expect(back.told(s)).toEqual(['false', 'true']); back.page.get(`${s}-on`).press(); expect(visit('', k).start).toEqual(all(true));
    }
  });
  it('are kept in the browser under names of their own that say nothing of a fair, and work where nothing can be kept', () => {
    const held = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (n: string) => held.get(n) ?? null, setItem: (n: string, v: string) => { held.set(n, v); } });
    const v = visit(''); expect(held.size).toBe(0); for (const s of SWITCHES) v.page.get(`${s}-off`).press(); expect(Object.fromEntries(held)).toEqual(Object.fromEntries(SWITCHES.map((s) => [EFFECTS.kept[s], 'off']))); expect(visit('').start).toEqual(all(false));
    const names = [...Object.values(EFFECTS.kept), ...Object.values(KEPT), ...Object.values(DAY.kept)]; expect(new Set(names).size).toBe(names.length); for (const n of names) { expect(n).toMatch(/^state-fair-tycoon\.[a-z-]+$/); expect(n).not.toMatch(/seed|start|level|plan|day|hour|order|fix|night/); }
    const no = (): never => { throw new Error('refused'); }; vi.stubGlobal('localStorage', { getItem: no, setItem: no }); const w = visit(''); expect(w.start).toEqual(all(true)); w.page.get('sky-off').press(); expect(w.pressed).toEqual([['sky', false]]);
  });
  it('do not take the name of another choice, and have plain words', () => {
    for (const s of SWITCHES) { expect(Object.keys(CHOICES)).not.toContain(s); const { name, tells } = EFFECT_LABELS[s]; for (const text of [name, tells, EFFECT_LABELS.low, EFFECT_LABELS.title]) { expect(text.length).toBeGreaterThan(5); expect(text).not.toMatch(/[\u2013\u2014]|shader|PCF|ambient|HDR/i); } }
    expect(Object.keys(EFFECTS.medium).sort()).toEqual([...SWITCHES].sort()); expect(Object.keys(EFFECTS.high).sort()).toEqual([...SWITCHES].sort());
  });
  it('reach the page: what it starts with and every press go to the world that is drawn', () => {
    const main = readFileSync(new URL('../../../src/grounds/main.ts', import.meta.url), 'utf8'), world = readFileSync(new URL('../../../src/grounds/world.ts', import.meta.url), 'utf8');
    expect(main).toMatch(/setUpSwitches\(location\.search, \(s, on\) => \{ world\?\.turn\(s, on\); stale = true; \}, EFFECT_LABELS\)/); expect(main).toMatch(/if \(!switches\[s\]\) world\.turn\(s, false\)/); expect(world).toMatch(/this\.refit\(effectsOf\(detail, this\.switches, this\.deepest\)\)/);
  });
});
