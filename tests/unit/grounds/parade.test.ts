import { DataTexture, Material, Mesh, Points, Texture, Vector2, Vector3, Vector4 } from 'three';
import type { ShaderMaterial, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { ShaderLib, UniformsUtils } from 'three';
import { describe, expect, it } from 'vitest';
import { DESIGNS, PARADE, paradeOf, passingAt, spotOn, streetOf } from '../../../src/crowd/parade.ts';
import type { Member } from '../../../src/crowd/parade.ts';
import { drawFloat, drawParade } from '../../../src/grounds/floats.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import main from '../../../src/grounds/main.ts?raw';
import { Marchers, stepPace } from '../../../src/grounds/marchers.ts';
import { Floats } from '../../../src/grounds/parade.ts';
import { Particles } from '../../../src/grounds/particles.ts';
import world from '../../../src/grounds/world.ts?raw';
import { Crowd as Drawn } from '../../../src/people/crowd.ts';
import { PEOPLE, clipNumber, framePicture, paceOf, secondsOf } from '../../../src/people/library.ts';
import { bonesTexture } from '../../../src/people/skin.ts';
import { map } from '../crowd/grounds.ts';

const street = streetOf(map.foodSpine.line), six = paradeOf(1, 3, 6), SUN = new Vector3(0.3, 0.8, 0.5).normalize(), drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; };
const triangles = (p: Parts): number => p.solid.triangles + p.glow.triangles, span = (list: readonly number[], k: number): [number, number] => { let a = 1e9, b = -1e9; for (let i = k; i < list.length; i += 3) { a = Math.min(a, list[i]!); b = Math.max(b, list[i]!); } return [a, b]; };

describe('the floats', () => {
  it('are each their own, fit on the brick, clear the wires over it and stand on the ground', () => {
    const counts = DESIGNS.map((d) => {
      const p = drawn((q) => drawFloat(q, d, false)), [x0, x1] = span(p.solid.points, 0), [y0, y1] = span(p.solid.points, 1), [z0, z1] = span(p.solid.points, 2);
      expect(x0, d).toBeGreaterThan(-2.6); expect(x1, d).toBeLessThan(2.6); expect(y0, d).toBeGreaterThan(-0.05); expect(y1, d).toBeLessThan(6.5); expect(z1, d).toBeLessThan(PARADE.float.front + 0.1); expect(z0, d).toBeGreaterThan(-PARADE.float.tail - 0.1);
      return triangles(p);
    });
    expect(new Set(counts).size).toBe(DESIGNS.length);
  });
  it('have a skirt in two colours and a row of bulbs, and at a fair in poor repair a plain one and fewer bulbs', () => {
    for (const d of DESIGNS) {
      const good = drawn((q) => drawFloat(q, d, false)), worn = drawn((q) => drawFloat(q, d, true)), { main: a, second: b } = PARADE.designs[d], low = (p: Parts): Set<string> => new Set(p.solid.colors.filter((_, i) => p.solid.points[i * 3 + 1]! < 0.2 && Math.abs(p.solid.points[i * 3 + 2]!) < 3.5));
      expect(low(good).has(a) && low(good).has(b), d).toBe(true); expect(low(worn).has(a), d).toBe(true); if (b !== '#f4efe2') expect(low(worn).has(b), d).toBe(false);
      expect(good.glow.triangles, d).toBeGreaterThan(300); expect(worn.glow.triangles, d).toBeLessThan(good.glow.triangles * 0.75); expect(triangles(worn), d).toBeLessThan(triangles(good));
    }
  });
  it('carry no words at all, so no name can be on them', () => { const p = drawn((q) => drawParade(q, six, false, true)); expect(p.signs.triangles).toBe(0); });
});

describe('the parade as it is drawn', () => {
  const show = (share: number | null, lit = true, seconds = 3): { floats: Floats; shown: Mesh[] } => { const floats = new Floats(six, street, false, false); floats.show(share === null ? null : passingAt(share, six, street), seconds, SUN, lit); return { floats, shown: floats.group.visible ? floats.group.children.filter((o) => o.visible) as Mesh[] : [] }; };
  it('costs nothing when it is not out, and few draws and triangles when it is', () => {
    expect(show(null).shown).toHaveLength(0);
    const { shown } = show(0.5), sum = shown.reduce((n, o) => n + (o instanceof Points ? 0 : ((o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3) * ((o as unknown as { count?: number }).count ?? 1)), 0);
    expect(shown.length).toBeLessThanOrEqual(5); expect(sum).toBeLessThan(60_000); expect(sum).toBeGreaterThan(10_000);
  });
  it('has its head where the clock has it, and its bulbs glow only after dark and only on the brick', () => {
    for (const share of [0.2, 0.5, 0.8]) { const { floats } = show(share), at = spotOn(street, passingAt(share, six, street).head, 0); expect(floats.group.position.x).toBeCloseTo(at[0], 3); expect(floats.group.position.z).toBeCloseTo(at[1], 3); }
    const glows = ({ floats }: { floats: Floats }): Points => floats.group.children.find((o) => o instanceof Points) as Points, many = (share: number): number => glows(show(share)).geometry.drawRange.count;
    expect(glows(show(0.5)).visible).toBe(true); expect(glows(show(0.5, false)).visible).toBe(false); expect(many(0.5)).toBeGreaterThan(80); expect(many(0.2)).toBeLessThan(many(0.5)); expect(many(0.95)).toBeLessThan(many(0.5));
  });
  it('comes and goes at the ends of the brick, in its own paint and with what it is told about the street', () => {
    const paint = show(0.5).shown[0]!.material as Material, shader = { uniforms: UniformsUtils.clone(ShaderLib.lambert.uniforms), vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader } as unknown as WebGLProgramParametersWithUniforms;
    paint.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.fragmentShader).toMatch(/uBrick\.x[^\n]*discard/); expect(shader.fragmentShader).toContain('diffuseColor.rgb * vec3(.62, .47, .27) * uNight'); expect((shader.uniforms.uBrick!.value as Vector2).x).toBeCloseTo(street.long); expect(paint.customProgramCacheKey()).toMatch(/-parade$/);
  });
  it('draws people of its own only where the page has no others for it', () => {
    const own = triangles(drawn((q) => drawParade(q, six, false, true))), none = triangles(drawn((q) => drawParade(q, six, false, false))); expect(own - none).toBeGreaterThan(six.members.length * 60);
    expect(world).toContain('bodies = !people?.march');
  });
});

describe('the people in the parade', () => {
  const wardrobe = { pictures: PEOPLE.map(() => new Texture()), marks: PEOPLE.map(() => new Texture()), bones: bonesTexture(framePicture()) as DataTexture }, WALK = clipNumber(PARADE.march);
  type Somebody = { guest: Member['guest']; x: number; z: number; high: number; turn: number; clip: number; rate: number; second: number };
  const peopleOf = (d: Drawn): (Somebody | undefined)[] => (d as unknown as { people: (Somebody | undefined)[] }).people;
  it('are there only while it is out, each where they belong', () => {
    const d = new Drawn(wardrobe), m = new Marchers(d, 4, 1); m.join(six, null); m.update(0, 1); expect(peopleOf(d).filter(Boolean)).toHaveLength(0);
    const now = passingAt(0.5, six, street); m.join(six, now); m.update(0, 1); expect(peopleOf(d).filter(Boolean)).toHaveLength(six.members.length);
    six.members.forEach((q, i) => { const p = peopleOf(d)[4 + i]!, at = spotOn(street, now.head - q.back, q.side); expect(p.x).toBeCloseTo(at[0], 4); expect(p.z).toBeCloseTo(at[1], 4); if (q.role === 'ride') expect(p.high).toBe(PARADE.float.deck); });
    m.join(six, null); m.update(1, 1); expect(peopleOf(d).filter(Boolean)).toHaveLength(0);
  });
  it('keep step: the band puts its feet down together, however fast the day runs, and stands when it does not run', () => {
    const d = new Drawn(wardrobe), m = new Marchers(d, 0, 1), band = six.members.flatMap((q, i) => (q.role === 'band' ? [i] : [])), phase = (i: number): number => { const p = peopleOf(d)[i]!; return p.second / secondsOf(p.guest.who, WALK); };
    for (let k = 0; k < 200; k++) { m.join(six, passingAt(0.05 + k * 0.004, six, street)); m.update(k * 0.1, k % 3 ? 4 : 1); d.advance(0.1); }
    for (const i of band) expect(Math.abs(phase(i) - phase(band[0]!)) % 1).toBeLessThan(0.01);
    const { guest } = six.members[band[0]!]!, pace = stepPace(guest, 5); expect(pace / (paceOf(guest.who, WALK) * guest.size * secondsOf(guest.who, WALK))).toBeCloseTo(PARADE.steps); expect(stepPace(guest, 0)).toBe(0);
  });
  it('have riders who wave', () => {
    const d = new Drawn(wardrobe), m = new Marchers(d, 0, 1), riders = six.members.flatMap((q, i) => (q.role === 'ride' ? [i] : [])), wave = clipNumber('wave_01'); m.join(six, passingAt(0.5, six, street)); m.update(0, 1);
    const waving = riders.filter((i) => peopleOf(d)[i]!.clip === wave).length; expect(waving).toBeGreaterThan(riders.length / 3); for (const i of riders) expect(Object.keys(PARADE.clips).map(clipNumber)).toContain(peopleOf(d)[i]!.clip);
  });
});

describe('the confetti', () => {
  it('falls over the parade and not over the rest of the street', () => {
    const p = new Particles(0, map.foodSpine.line), { uniforms, vertexShader } = p.mesh.material as ShaderMaterial, now = passingAt(0.5, six, street);
    p.party(1, now.head - now.long, now.head); expect((uniforms.uStreet!.value as Vector4).toArray().map((v) => +v.toFixed(3))).toEqual([...street.from, ...street.along].map((v) => +v.toFixed(3)));
    expect((uniforms.uOver!.value as Vector2).toArray()).toEqual([now.head - now.long, now.head]); expect(vertexShader).toContain('here = uParty * smoothstep(uOver.x');
    p.party(0); expect(uniforms.uParty!.value).toBe(0);
  });
});

describe('the page', () => {
  it('asks the simulation and nothing else when the parade goes out and with how many floats', () => {
    expect(main).toContain('share = paradeNow(day)'); expect(main).toContain('floats: plan.floats'); expect(main).toContain('Math.floor(share * 60) / 60');
  });
});
