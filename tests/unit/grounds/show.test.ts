import { Mesh, Points } from 'three';
import type { ShaderMaterial, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import { DAY } from '../../../src/day/settings.ts';
import { ClosingShow, LIFE, SHOW, burstLight, burstsFor, climbLight, droneLight, droneWeights, fit, glowGain, skyLight, stillBursts } from '../../../src/grounds/show.ts';
import type { Live } from '../../../src/grounds/show.ts';
import { ShowLights, dronePlaces, sparkCount } from '../../../src/grounds/show-lights.ts';
import source from '../../../src/grounds/show.ts?raw';
import lights from '../../../src/grounds/show-lights.ts?raw';
import world from '../../../src/grounds/world.ts?raw';

const HOUR = DAY.secondsPerHour, FRAME = 1 / 60, { limits, burst } = SHOW, SPEEDS = DAY.speeds, SHAPES = [1366 / 820, 390 / 844, 2.4];
/** Plays the whole hour of the fireworks at a speed, picture by picture, and gives what is alive in each. */
function play(speed: number, watch: (live: readonly Live[], real: number, show: ClosingShow) => void, { seed = 2, day = 3, frame = FRAME } = {}): void {
  const show = new ClosingShow();
  for (let i = 1, t = 0; ; i++) { t = i * frame * speed; if (t >= HOUR) break; show.step('fireworks', { seed, day, share: t / HOUR, speed, moving: true }); watch(show.live, i * frame, show); }
}
const alive = (live: readonly Live[]): Live[] => live.filter((l) => l.burst);

describe('the list of bursts', () => {
  it('is the same for the same seed and day, and another for any other', () => {
    expect(burstsFor(2, 3)).toEqual(burstsFor(2, 3));
    for (const [seed, day] of [[2, 4], [3, 3], [1, 0]] as const) expect(burstsFor(seed, day)).not.toEqual(burstsFor(2, 3));
  });
  it('takes nothing from the wall clock or from chance', () => { for (const text of [source, lights]) expect(text).not.toMatch(/Math\.random|Date\b|performance\./); });
  it('fills the hour, one after another with pauses, never closer than a second, and all over before it ends', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const list = burstsFor(seed, seed % 12), gaps = list.slice(1).map((b, i) => b.at - list[i]!.at);
      expect(list.length).toBeGreaterThan(30);
      expect(list[0]!.at).toBeGreaterThan(0);
      expect(list[0]!.at).toBeLessThan(3);
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1 / limits.newInSecond);
      expect(gaps.filter((g) => g > SHOW.list.pause[0]!).length).toBeGreaterThan(3);
      expect(list.at(-1)!.at + LIFE).toBeLessThanOrEqual(HOUR);
      expect(list.at(-1)!.at + LIFE).toBeGreaterThan(HOUR - 4);
    }
  });
  it('has warm and cool colours, and no two of the same or in the same place on end', () => {
    const list = burstsFor(2, 3), used = new Set(list.map((b) => b.color));
    expect(used.size).toBeGreaterThan(4);
    list.slice(1).forEach((b, i) => { expect(b.color).not.toBe(list[i]!.color); expect(Math.abs(b.x - list[i]!.x)).toBeGreaterThanOrEqual(SHOW.place.apart); });
  });
});

describe('how gently a burst lights up', () => {
  it('rises and falls over at least a second each, as does the rocket before it', () => {
    expect(limits.least).toBeGreaterThanOrEqual(1);
    expect(limits.newInSecond).toBeLessThanOrEqual(1);
    for (const s of [burst.rise, burst.fall, burst.climb / 2]) expect(s).toBeGreaterThanOrEqual(limits.least);
    expect(SHOW.list.gap).toBeGreaterThanOrEqual(1 / limits.newInSecond);
  });
  it('goes up once and down once, from nothing to nothing, with no step between two pictures', () => {
    expect(limits.burstStep).toBeLessThanOrEqual(0.03);
    for (const light of [burstLight, climbLight]) {
      let was = 0, turns = 0, up = true, most = 0;
      for (let age = 0; age <= LIFE + 0.1; age += FRAME) {
        const now = light(age);
        expect(now).toBeGreaterThanOrEqual(0); expect(now).toBeLessThanOrEqual(1);
        expect(Math.abs(now - was), `at ${age}`).toBeLessThanOrEqual(limits.burstStep);
        if (now !== was && now > was !== up) { up = !up; turns++; }
        was = now; most = Math.max(most, now);
      }
      expect(turns).toBe(1); expect(was).toBe(0); expect(most).toBeGreaterThan(0.99);
    }
  });
});

describe('the whole hour of fireworks', () => {
  for (const speed of SPEEDS) it(`stays gentle at ${speed}x: new bursts, the glow on the ground and the light in the sky`, () => {
    for (const aspect of SHAPES) {
      let gain = 0, sky = 0, mostGain = 0, mostSky = 0, born: number[] = [], most = 0;
      const known = new Set<unknown>();
      play(speed, (live, real, show) => {
        for (const l of alive(live)) if (!known.has(l.burst)) { known.add(l.burst); born.push(real); }
        const g = glowGain(show.live, aspect), s = skyLight(show.live, aspect);
        expect(Math.abs(g - gain)).toBeLessThanOrEqual(limits.glowStep); expect(Math.abs(s - sky)).toBeLessThanOrEqual(limits.lightStep);
        gain = g; sky = s; mostGain = Math.max(mostGain, g); mostSky = Math.max(mostSky, s); most = Math.max(most, alive(live).length);
      });
      expect(mostGain).toBeLessThanOrEqual(limits.glowMost); expect(mostSky).toBeLessThanOrEqual(limits.lightMost); expect(mostGain).toBeGreaterThan(0.02);
      born.slice(1).forEach((t, i) => expect(t - born[i]!).toBeGreaterThanOrEqual(1 / limits.newInSecond));
      expect(born.length).toBeGreaterThan(9);
      expect(most).toBeLessThanOrEqual(SHOW.alive);
    }
  });
  it('is over as the hour ends at every speed, and has begun soon after it began', () => {
    for (const speed of SPEEDS) {
      let first = 0, last: number[] = [];
      play(speed, (live, real) => { if (!first && alive(live).length) first = real; last = alive(live).map((l) => burstLight(l.age)); });
      expect(first).toBeLessThan(3);
      expect(Math.max(0, ...last)).toBeLessThan(0.05);
    }
  });
  it('is the same however quickly the pictures follow each other, and the same for a page that opens in the middle', () => {
    const at = (frame: number): string => { let seen = ''; play(1, (live, real) => { if (Math.abs(real - 45) < 1e-6) seen = JSON.stringify(alive(live).map((l) => [l.burst!.at, Math.round(l.age * 1e4)]).sort()); }, { frame }); return seen; };
    expect(at(1 / 60)).toBe(at(1 / 20));
    const late = new ClosingShow();
    late.step('fireworks', { seed: 2, day: 3, share: 0.5, speed: 4, moving: true });
    expect(JSON.stringify(alive(late.live).map((l) => [l.burst!.at, Math.round(l.age * 1e4)]).sort())).toBe(at(1 / 60));
  });
  it('makes no step when the speed is changed in the middle of a burst, or as the clock is held', () => {
    const show = new ClosingShow(), seen = new Map<unknown, number>();
    let share = 0;
    for (let i = 0; i < 3000; i++) {
      const speed = SPEEDS[Math.floor(i / 47) % SPEEDS.length]!, held = i % 500 > 450;
      if (!held) share += (FRAME * speed) / HOUR;
      if (share >= 1) break;
      show.step('fireworks', { seed: 2, day: 3, share, speed, moving: true });
      for (const l of alive(show.live)) { const now = burstLight(l.age), was = seen.get(l.burst) ?? 0; expect(Math.abs(now - was)).toBeLessThanOrEqual(limits.burstStep); if (held) expect(now).toBe(was); seen.set(l.burst, now); }
    }
  });
  it('lets what is still in the sky fade when the clock was made quicker near the end, and starts nothing new', () => {
    const show = new ClosingShow();
    for (let t = 60; t < 80; t += FRAME) show.step('fireworks', { seed: 2, day: 3, share: t / HOUR, speed: 1, moving: true });
    for (let t = 80; t < HOUR; t += FRAME * 4) show.step('fireworks', { seed: 2, day: 3, share: t / HOUR, speed: 4, moving: true });
    const left = alive(show.live).map((l) => l.burst);
    let was = Infinity, seconds = 0;
    while (show.fade(FRAME)) { seconds += FRAME; for (const l of alive(show.live)) expect(left).toContain(l.burst); const now = alive(show.live).length; expect(now).toBeLessThanOrEqual(was); was = now; }
    expect(seconds).toBeLessThan(LIFE);
    expect(show.kind).toBeNull();
  });
});

describe('with Motion off', () => {
  it('shows a few open bursts that stay as they are for the whole hour, with a steady glow', () => {
    const show = new ClosingShow(), seen = new Set<string>();
    for (let share = 0.001; share < 1; share += 0.01) { show.step('fireworks', { seed: 2, day: 3, share, speed: 1, moving: false }); seen.add(JSON.stringify([show.live, glowGain(show.live, 1.6)])); }
    expect(seen.size).toBe(1);
    expect(alive(show.live)).toHaveLength(SHOW.still.count);
    for (const l of alive(show.live)) expect(burstLight(l.age)).toBe(1);
    expect(stillBursts(2, 3)).toEqual(stillBursts(2, 3)); expect(stillBursts(2, 4)).not.toEqual(stillBursts(2, 3));
  });
  it('holds the drones in one shape', () => {
    const show = new ClosingShow(), seen = new Set<string>();
    for (let share = 0.001; share < 1; share += 0.01) { show.step('drones', { seed: 2, day: 3, share, speed: 1, moving: false }); seen.add(JSON.stringify([show.light, [...show.weights]])); }
    expect([...seen]).toEqual([JSON.stringify([1, [0, 1, 0, 0, 0]])]);
  });
  it('asks for a new picture only as a show comes or goes', () => {
    const show = new ClosingShow(), now = { seed: 2, day: 3, share: 0.1, speed: 1, moving: false };
    expect(show.step(null, now)).toBe(false); expect(show.step('fireworks', now)).toBe(true); expect(show.step('fireworks', { ...now, share: 0.6 })).toBe(false); expect(show.step(null, now)).toBe(true); expect(show.step(null, now)).toBe(false);
  });
});

describe('the drone show', () => {
  it('lifts off, holds each shape in turn and comes down, by the clock alone', () => {
    const w = new Float32Array(SHOW.drones.shapes.length + 1), held: number[] = [];
    for (let i = 0; i <= 1000; i++) {
      const share = i / 1000;
      droneWeights(share, w);
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
      for (const v of w) expect(v).toBeGreaterThanOrEqual(0);
      const k = w.findIndex((v) => v === 1);
      if (k >= 0 && held.at(-1) !== k) held.push(k);
    }
    expect(held).toEqual([0, 1, 2, 3, 4, 0]);
    expect(SHOW.drones.shapes.length).toBeGreaterThanOrEqual(3);
  });
  it('comes up from no light and goes back to none, slowly at every speed, and never blinks', () => {
    expect(droneLight(0)).toBe(0); expect(droneLight(1)).toBe(0); expect(droneLight(0.5)).toBe(1);
    for (const speed of SPEEDS) {
      expect((SHOW.drones.fade * HOUR) / speed).toBeGreaterThanOrEqual(limits.least);
      let was = 0, turns = 0, up = true;
      for (let t = 0; t <= HOUR; t += FRAME * speed) { const now = droneLight(t / HOUR); expect(Math.abs(now - was)).toBeLessThanOrEqual(limits.burstStep); if (now !== was && now > was !== up) { up = !up; turns++; } was = now; }
      expect(turns).toBeLessThanOrEqual(1);
    }
  });
  it('gives every drone a place of its own in each shape, inside the space of the show, with few and with many', () => {
    const { most, few, shapes } = SHOW.drones, places = dronePlaces();
    expect(few).toBeLessThan(most);
    expect(places).toHaveLength(shapes.length + 1);
    for (const own of places) {
      expect(own).toHaveLength(most);
      for (const [x, y] of own) { expect(Math.abs(x)).toBeLessThanOrEqual(1.5); expect(Math.abs(y)).toBeLessThanOrEqual(2); }
    }
    // The fewer ones still draw the whole shape: no point of it is far from a drone.
    for (const own of places.slice(1)) for (const p of own) expect(Math.min(...own.slice(0, few).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))).toBeLessThan(0.12);
  });
});

describe('what is drawn', () => {
  const live = (show: ClosingShow, share: number): ClosingShow => { show.step('fireworks', { seed: 2, day: 3, share, speed: 1, moving: true }); return show; };
  it('is nothing at all until a show is on, and two meshes at most', () => {
    const drawn = new ShowLights(), show = new ClosingShow();
    drawn.show(show, false);
    expect(drawn.meshes.every((m) => !m.visible)).toBe(true);
    drawn.show(live(show, 0.5), false);
    expect(drawn.meshes.filter((m) => m.visible).length).toBe(2);
    show.step('drones', { seed: 2, day: 3, share: 0.5, speed: 1, moving: true }); drawn.show(show, false);
    expect(drawn.meshes.filter((m) => m.visible).length).toBe(1);
    show.step(null, { seed: 2, day: 3, share: 0, speed: 1, moving: true }); drawn.show(show, false);
    expect(drawn.meshes.every((m) => !m.visible)).toBe(true);
    drawn.dispose();
  });
  it('makes no light of any kind on the page until a first show comes', () => {
    // A night without a show must cost nothing: the page makes the lights only when a show is there, and from then on keeps the one set.
    const set = world.match(/setShow\(show: ClosingShow, few: boolean\): void \{([\s\S]*?)\n  \}/)![1]!;
    expect(set.indexOf('if (!show.kind && !this.showLights) return;')).toBeGreaterThanOrEqual(0);
    expect(set.indexOf('if (!show.kind && !this.showLights) return;')).toBeLessThan(set.indexOf('new ShowLights()'));
    expect(world.match(/new ShowLights\(\)/g)).toHaveLength(1);
  });
  it('is fewer points on the lowest crowd size, and holds no picture', () => {
    expect(sparkCount(true)).toBeLessThan(sparkCount(false) * 0.6);
    expect(sparkCount(false)).toBeLessThan(5000);
    const drawn = new ShowLights(), show = live(new ClosingShow(), 0.5), points = drawn.meshes.filter((m) => m instanceof Points);
    drawn.show(show, false); expect(points.find((p) => p.visible)!.geometry.drawRange.count).toBe(sparkCount(false));
    drawn.show(show, true); expect(points.find((p) => p.visible)!.geometry.drawRange.count).toBe(sparkCount(true));
    expect(drawn.meshes.every((m) => m instanceof Points || m instanceof Mesh)).toBe(true);
    expect(lights).not.toMatch(/Texture/);
  });
  it('is as bright as the curve says, and no brighter', () => {
    const drawn = new ShowLights(), show = live(new ClosingShow(), 0.5), { uLook, uLight } = (drawn.meshes[1]!.material as ShaderMaterial).uniforms as { uLook: { value: Vector4[] }; uLight: { value: number } };
    drawn.show(show, false);
    show.live.forEach((l, i) => { expect(uLook.value[i]!.z).toBe(l.burst ? burstLight(l.age) : 0); expect(uLook.value[i]!.w).toBe(l.burst ? climbLight(l.age) : 0); });
    // The sparks start in one spot, so each is dark until it has left it.
    expect(SHOW.sparks.clear).toBeGreaterThan(0.2); expect((drawn.meshes[1]!.material as ShaderMaterial).vertexShader).toContain(`smoothstep(0., ${SHOW.sparks.clear.toFixed(4)}, open)`);
    show.step('drones', { seed: 2, day: 3, share: 0.03, speed: 1, moving: true }); drawn.show(show, false);
    expect(uLight.value).toBe(droneLight(0.03)); expect(uLight.value).toBeLessThan(0.5);
    for (const power of [SHOW.sparks.power, SHOW.drones.power, SHOW.glow.power, burst.trail]) expect(power).toBeLessThanOrEqual(1);
  });
  it('makes nothing new from one picture to the next', () => {
    const drawn = new ShowLights(), show = new ClosingShow();
    drawn.show(live(show, 0.5), false);
    const slots = [...show.live], { live: list, weights } = show;
    live(show, 0.501); drawn.show(show, false);
    expect(show.live).toBe(list); expect(show.weights).toBe(weights); slots.forEach((s, i) => expect(show.live[i]).toBe(s));
  });
  it('stays inside the picture on a wide screen and a phone, over a near view and the whole grounds', () => {
    for (const aspect of [1366 / 820, 390 / 844]) for (const height of [24, 112, 900, 2600]) {
      const scale = fit(height, aspect), { place } = SHOW;
      expect(scale).toBeGreaterThan(0.15); expect(scale).toBeLessThanOrEqual(1);
      expect((place.high + place.size[1]!) * scale).toBeLessThan(0.5);
      expect(place.wide * aspect + place.size[1]! * scale).toBeLessThan(aspect / 2);
      expect(SHOW.drones.size * scale).toBeLessThan(aspect / 2);
    }
  });
});
