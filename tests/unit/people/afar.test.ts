import { Color, ShaderLib, Texture, UniformsUtils, Vector2, Vector3 } from 'three';
import type { DataTexture, InstancedMesh, MeshLambertMaterial, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { material, shared } from '../../../src/grounds/materials.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { afar, farOut, liftCloth } from '../../../src/people/afar.ts';
import { Crowd } from '../../../src/people/crowd.ts';
import { LEVELS, PEOPLE, clipNumber, isChild } from '../../../src/people/library.ts';
import { CROWD } from '../../../src/people/settings.ts';
import { TOGETHER, floored } from '../../../src/people/skin.ts';

const HEIGHTS = [10, 24, 36, 40, 60, 75, 90, 112, 168, 400, 1500], blank = PEOPLE.map(() => new Texture()), marks = PEOPLE.map(() => new Texture());
const SUN = new Vector3(0.5, 0.7, 0.5).normalize(), STAND = clipNumber('idle_neutral_01'), CLOTHES = [...CROWD.clothes.tops, ...CROWD.clothes.bottoms];
const seen = (height: number): { x: number; z: number; heading: number; across: number; along: number; height: number } => ({ x: 0, z: 0, heading: 0, across: 90, along: 90, height });
/** A crowd with one of everybody, all in the same clothes and of the same size. */
function row(): Crowd {
  const c = new Crowd({ pictures: blank, marks, bones: new Texture() as unknown as DataTexture });
  PEOPLE.forEach((_, who) => { c.enter(who, { who, size: 1, top: 4, bottom: 3, start: 0 }); c.put(who, who, 0, 0, STAND, 0); });
  return c;
}
/** The mesh that draws each person at each level, in the order of the set. */
const bodies = (c: Crowd): InstancedMesh[] => PEOPLE.flatMap((_, who) => LEVELS.map((level) => c.meshOf(who, level)));
/** What the graphics card is given for one body: its shader and what is set in it. */
function shaderOf(mesh: InstancedMesh): WebGLProgramParametersWithUniforms {
  const shader = { uniforms: UniformsUtils.clone(ShaderLib.lambert!.uniforms), vertexShader: ShaderLib.lambert!.vertexShader, fragmentShader: ShaderLib.lambert!.fragmentShader } as unknown as WebGLProgramParametersWithUniforms;
  (mesh.material as MeshLambertMaterial).onBeforeCompile(shader, null as unknown as WebGLRenderer);
  return shader;
}

describe('people from far off', () => {
  it('are as they are in life at the closest view, on the grounds page and one step out', () => {
    for (const h of [CROWD.closest, STYLE.camera.closest, STYLE.camera.closest * STYLE.camera.zoomStep]) { expect(farOut(h)).toBe(0); expect(afar(h)).toEqual({ tall: 1, wide: 1, shade: 1, cloth: 0, day: [0, 0, 0], night: CROWD.afar.nightNear }); }
  });
  it('are never smaller than in life, and grow evenly with the height of the view', () => {
    let last = afar(HEIGHTS[0]!);
    for (const h of HEIGHTS) { const a = afar(h); for (const k of ['tall', 'wide', 'shade'] as const) { expect(a[k]).toBeGreaterThanOrEqual(1); expect(a[k]).toBeGreaterThanOrEqual(last[k]); } last = a; }
    expect(farOut(STYLE.camera.home.height)).toBe(1);
  });
  it('grow by the same factor, whoever they are', () => {
    const c = row(), sizes = (h: number): number[][] => { c.draw(seen(h), SUN); return PEOPLE.map((_, who) => { const m = bodies(c)[who * LEVELS.length]!.instanceMatrix.array, o = (who % TOGETHER) * 16; return [m[o]!, m[o + 5]!, m[o + 10]!]; }); };
    for (const h of HEIGHTS) { const all = sizes(h), a = afar(h); for (const [x, y, z] of all) { expect(x).toBeCloseTo(a.tall * a.wide, 5); expect(y).toBeCloseTo(a.tall, 5); expect(z).toBeCloseTo(x!, 6); } }
    expect(PEOPLE.some((_, who) => isChild(who))).toBe(true);
  });
  it('get the same floor under their light, for every person at every level of detail', () => {
    const c = row(), shaders = bodies(c).map(shaderOf), first = shaders[0]!;
    c.draw(seen(STYLE.camera.home.height), SUN);
    const want = afar(STYLE.camera.home.height);
    expect(want.day.every((v) => v > 0)).toBe(true); expect(want.night.every((v) => v > 0)).toBe(true);
    for (const s of shaders) {
      expect(s.fragmentShader).toBe(first.fragmentShader); expect(s.vertexShader).toBe(first.vertexShader);
      expect((s.uniforms.uFloorDay!.value as Vector3).toArray()).toEqual(want.day); expect((s.uniforms.uFloorNight!.value as Vector3).toArray()).toEqual(want.night);
    }
    // The floor works on the light, just before the haze.
    expect(first.fragmentShader).toMatch(/outgoingLight = sqrt\([^;]*floorLight[^;]*;\s*outgoingLight = mix\(outgoingLight, uHaze/);
    c.draw(seen(24), SUN);
    for (const s of shaders) { expect((s.uniforms.uFloorNight!.value as Vector3).toArray()).toEqual(CROWD.afar.nightNear); expect((s.uniforms.uFloorDay!.value as Vector3).length()).toBe(0); }
  });
  it('have a floor under the night light near by too, which runs to the one from far off without a step or a fall', () => {
    const { nightNear, night } = CROWD.afar, all = Array.from({ length: 1500 }, (_, i) => afar(10 + i / 10).night);
    expect(all[0]).toEqual(nightNear);
    all.at(-1)!.forEach((v, k) => expect(v).toBeCloseTo(night[k]!, 9));
    nightNear.forEach((v, k) => { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(night[k]! * 0.7); });
    // A tenth of a metre never changes the light by more than a hundredth of the way.
    all.slice(1).forEach((a, i) => a.forEach((v, k) => { expect(v).toBeGreaterThanOrEqual(all[i]![k]!); expect(v - all[i]![k]!).toBeLessThan(night[k]! * 0.01); }));
  });
  it('share their floor with what they hold and carry', () => {
    const c = row(), carried = floored(material('thing'), c.common), held = c.meshes.slice(c.meshes.indexOf(c.shades) + 1).map((m) => m.material as MeshLambertMaterial);
    expect(held).toHaveLength(Object.keys(CROWD.held).length);
    for (const m of [carried, ...held]) {
      const s = shaderOf({ material: m } as unknown as InstancedMesh);
      expect(s.uniforms.uFloorDay).toBe(c.common.uFloorDay); expect(s.uniforms.uFloorNight).toBe(c.common.uFloorNight);
      expect(s.fragmentShader).toMatch(/outgoingLight = sqrt\([^;]*floorLight[^;]*;\s*outgoingLight = mix\(outgoingLight, uHaze/); expect(s.fragmentShader.match(/uniform vec3 uFloorDay/g)).toHaveLength(1);
    }
    // The figures built in code carry the same shapes without it, so the two may not share a program.
    expect(carried.customProgramCacheKey()).not.toBe(material('thing').customProgramCacheKey());
  });
  it('have a cool light at night, and one without a tint worth naming by day', () => {
    const { day, night } = afar(STYLE.camera.home.height);
    expect(night[2]).toBeGreaterThan(night[0]); expect(Math.max(...day) / Math.min(...day)).toBeLessThan(1.15);
  });
});

describe('the colours of clothes from far off', () => {
  it('are left alone near by, and get lighter by one formula', () => {
    for (const hex of CLOTHES) {
      const c = new Color(hex).toArray() as [number, number, number];
      expect(liftCloth(c, 0)).toEqual(c);
      liftCloth(c, 0.3).forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(c[i]!); expect(v).toBeLessThanOrEqual(1); });
      // The colour keeps its hue: every part grows by one factor, but for what is as light as can be.
      const up = liftCloth(c, 0.15); if (Math.max(...up) < 1) up.forEach((v, i) => expect(v / c[i]!).toBeCloseTo(up[0] / c[0], 6));
    }
  });
  it('are all that changes: pictures, marks and shader stay, so skin and hair do', () => {
    const c = row(), shaders = bodies(c).map(shaderOf), dyes = (): number[][] => (shaders[0]!.uniforms.uDyes!.value as Color[]).map((d) => d.toArray());
    c.draw(seen(24), SUN);
    const near = dyes();
    expect(near).toEqual(CLOTHES.map((hex) => new Color(hex).toArray()));
    c.draw(seen(112), SUN);
    const far = dyes();
    far.forEach((d, i) => expect(d).toEqual(liftCloth(near[i] as [number, number, number], afar(112).cloth)));
    shaders.forEach((s, i) => {
      const who = Math.floor(i / LEVELS.length);
      expect((s.uniforms.uPicture!.value as Texture[])[who % TOGETHER]).toBe(blank[who]); expect((s.uniforms.uMarks!.value as Texture[])[who % TOGETHER]).toBe(marks[who]); expect((s.uniforms.uWho!.value as number[])[who % TOGETHER]).toBe(who); expect(s.uniforms.uTurn!.value).toBeInstanceOf(Vector2);
      expect(s.uniforms.uDyes).toBe(shaders[0]!.uniforms.uDyes);
    });
    shared.night.value = 1;
    c.draw(seen(112), SUN);
    shared.night.value = 0;
    dyes().forEach((d, i) => expect(d).toEqual(liftCloth(near[i] as [number, number, number], afar(112, 1).cloth)));
    // The dyes reach the picture only through the marks for the top and the bottom.
    const { fragmentShader } = shaders[0]!;
    expect(fragmentShader.match(/vTop \*[^;]*mark\.r/g)).toHaveLength(1); expect(fragmentShader.match(/vBottom \*[^;]*mark\.g/g)).toHaveLength(1);
    expect(fragmentShader).not.toMatch(/uCloth|cloth/);
  });
});
