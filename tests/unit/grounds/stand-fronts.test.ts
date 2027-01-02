import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { headingOf } from '../../../src/grounds/camera.ts';
import { FOODS, foodOf } from '../../../src/grounds/foods.ts';
import type { Food } from '../../../src/grounds/foods.ts';
import { foodSpot, shapeOf, shutterShape, shuttersOf } from '../../../src/grounds/fronts.ts';
import { standsOf } from '../../../src/grounds/layout.ts';
import { geometryOf, rounded } from '../../../src/grounds/materials.ts';
import { Model } from '../../../src/grounds/model.ts';
import type { Vec } from '../../../src/grounds/model.ts';
import { packSigns, paintsOf, spotsOf } from '../../../src/grounds/signs.ts';
import type { SignPaint } from '../../../src/grounds/signs.ts';
import { GRADES, drawStand, drawStands, gradesOn, standGround, standLook } from '../../../src/grounds/stands.ts';
import type { Grade, StandLook } from '../../../src/grounds/stands.ts';
import { STANDS, STYLE } from '../../../src/grounds/style.ts';
import { drawTopper } from '../../../src/grounds/toppers.ts';
import { ventOf } from '../../../src/grounds/particles.ts';
import { placeStands } from '../../../src/day/stand-lots.ts';
import { openFair } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const copies = map.foodLots.flatMap((r) => standsOf(r, map)), lotsAt = (start: 'rundown' | 'today') => placeStands(openFair({ ...DEFAULT_SETTINGS, seed: 1, start })).onLot, fairs = [lotsAt('rundown'), lotsAt('today')], types = Object.keys(STANDS.types), foods = Object.keys(FOODS.pictures) as Food[];
const drawn = (look: StandLook, words = 'TEST NAME'): Parts => { const p = newParts(); drawStand(p, look, 1, words); return p; }, highest = (m: Model): number => m.points.reduce((top, v, k) => (k % 3 === 1 ? Math.max(top, v) : top), 0);
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], at = (m: Model, i: number): Vec => [m.points[i * 3]!, m.points[i * 3 + 1]!, m.points[i * 3 + 2]!];

/** Every sign of a model: what is on it, its corners, and the way it looks. */
const signsIn = (m: Model): { paint: SignPaint; corner: Vec; across: Vec; up: Vec; out: Vec }[] => Array.from({ length: m.colors.length / 6 }, (_, i) => { const mark = m.colors[i * 6]!, a = at(m, i * 6), b = at(m, i * 6 + 1), c = at(m, i * 6 + 2), across = sub(b, a), up = sub(c, b), n = cross(across, up), l = Math.hypot(...n); return { paint: JSON.parse(mark.slice(0, mark.lastIndexOf('#'))) as SignPaint, corner: a, across, up, out: [n[0] / l, n[1] / l, n[2] / l] }; });
/** True when something solid lies between a spot and the camera. */
function hidden(m: Model, from: Vec, to: Vec): boolean {
  for (let i = 0; i < m.colors.length; i += 3) {
    const a = at(m, i), e = sub(at(m, i + 1), a), f = sub(at(m, i + 2), a), h = cross(to, f), d = dot(e, h);
    if (Math.abs(d) < 1e-9) continue;
    const s = sub(from, a), u = dot(s, h) / d, q = cross(s, e), v = dot(to, q) / d;
    if (u >= 0 && v >= 0 && u + v <= 1 && dot(f, q) / d > 0.05) return true;
  }
  return false;
}
/** The way to the camera at one of its four headings. */
const toCamera = (turn: number): Vec => { const a = headingOf({ x: 0, z: 0, height: 1, turn }, STYLE.camera), pitch = (STYLE.camera.pitch * Math.PI) / 180; return [Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)]; };

describe('a stand from every side', () => {
  it('shows its name to the camera at all four of its headings, on both fairs, with nothing of its own before it', () => {
    for (const onLot of fairs) onLot.forEach((s, i) => {
      if (!s) return;
      const p = newParts(), c = { ...copies[i]!, x: 0, z: 0 };
      p.solid.at(0, 0, 0, 0, () => drawStands(p, copies.map((q, k) => (k === i ? c : { ...q, x: 9999, z: 0 })), [], (k) => (k === i ? s.grade : null), onLot));
      // The boards of the empty lots stand far away.
      const own = signsIn(p.signs).filter((q) => Math.abs(q.corner[0]) < 50 && q.paint.text === s.sign && q.paint.lines > 0), near: Model = Object.assign(newParts().solid, { points: [], colors: [] });
      for (let k = 0; k < p.solid.colors.length; k += 3) if (Math.abs(p.solid.points[k * 3]!) < 50) { near.points.push(...p.solid.points.slice(k * 3, k * 3 + 9)); near.colors.push('', '', ''); }
      for (let turn = 0; turn < 4; turn++) {
        // How large a length looks from the camera.
        const way = toCamera(turn), looks = (v: Vec): number => { const d = dot(v, way); return Math.hypot(v[0] - way[0] * d, v[1] - way[1] * d, v[2] - way[2] * d); };
        const seen = own.some(({ corner, across, up, out }) => {
          if (dot(out, way) < 0.45 || looks(across) < 1.9 || looks(up) < 0.65) return false;
          const spots = [0.15, 0.38, 0.62, 0.85].flatMap((u) => [0.3, 0.7].map((v): Vec => [0, 1, 2].map((k) => corner[k]! + across[k]! * u + up[k]! * v + out[k]! * 0.03) as unknown as Vec));
          return spots.filter((q) => hidden(near, q, way)).length <= 2;
        });
        expect(seen, `${i} ${s.sign} grade ${s.grade} ${standLook(i, s.grade).type} turn ${turn}`).toBe(true);
      }
    });
  }, 120_000);
  it('has no bare wall: a name or a picture looks out of its back and both its ends, and its front has the window', () => {
    for (const type of types) for (const g of GRADES) for (const sign of STANDS.signs) {
      const out = signsIn(drawn({ ...standLook(3, g), type, sign }).signs).map((q) => q.out);
      for (const [side, way] of Object.entries({ back: [0, 0, -1], right: [1, 0, 0], left: [-1, 0, 0] } as Record<string, Vec>)) expect(out.some((n) => dot(n, way) > 0.55), `${type} ${g} ${sign} ${side}`).toBe(true);
    }
  });
  it('paints the food it sells on its boards, and only that', () => { for (const words of ['CORN BARN', 'FRY SHACK', 'COLD SCOOP']) for (const g of GRADES) { const on = signsIn(drawn(standLook(2, g), words).signs).flatMap((q) => q.paint.food ?? []); expect(on.length).toBeGreaterThan(2); expect(new Set(on)).toEqual(new Set([foodOf(words)])); } });
});

describe('the boards, and what stands on the roof', () => {
  it('are plain sheets at grade 1, painted boards at 2 and shaped ones from 3', () => {
    const shapes = (g: Grade): Set<string> => new Set(Array.from({ length: 12 }, (_, i) => [shapeOf(standLook(i, g), false), shapeOf(standLook(i, g), true)]).flat());
    expect([...shapes(1)]).toEqual(['plain']); expect(shapes(2)).toEqual(new Set(['plain', 'peak'])); expect(shapes(3)).toEqual(new Set(['raised', 'arch'])); expect(shapes(4)).toEqual(new Set(['crown', 'arch']));
    for (const g of [2, 3, 4] as const) expect(shapeOf(standLook(0, g), false)).not.toBe(shapeOf(standLook(0, g), true));
  });
  it('carry a large food from grade 3, which stands over the roof and under the mark of a picked stand', () => {
    for (const type of types) for (const sign of STANDS.signs) for (const words of ['CORN BARN', 'COLD SCOOP', 'BY THE SLICE']) {
      const tall = GRADES.map((g) => highest(drawn({ ...standLook(5, g), type, sign }, words).solid));
      for (const t of tall) expect(t, `${type} ${sign}`).toBeLessThan(STANDS.press.mark.over);
      expect(Math.min(tall[2]!, tall[3]!), `${type} ${sign} ${words}`).toBeGreaterThan(tall[0]! + 0.5);
    }
  });
  it('give every food a shape of its own, on its foot and no wider than a counter', () => {
    const told = foods.map((food) => { const p = newParts(); drawTopper(p, food, [0, 0, 0], 0, 1, ['#111111', '#222222']); const xs = p.solid.points.filter((_, k) => k % 3 !== 1); expect(Math.max(...xs.map(Math.abs)), food).toBeLessThan(1.05); expect(Math.min(...p.solid.points.filter((_, k) => k % 3 === 1)), food).toBeGreaterThanOrEqual(0); expect(highest(p.solid), food).toBeGreaterThan(1.3); expect(highest(p.solid), food).toBeLessThan(2.7); expect(p.solid.triangles, food).toBeLessThan(700); return p.solid.points.map((v) => v.toFixed(2)).join(); });
    expect(new Set(told).size).toBe(foods.length);
  });
  it('leave a slim tower on a few of the best: less than half as long as its truck, in steps, with the name on all its sides', () => {
    for (const type of ['trailer', 'tandem', 'step']) {
      const look = { ...standLook(5, 4), type, sign: 'hanging' }, p = drawn(look), { at: [x, top, z] } = foodSpot(look), k = STANDS.scale, near = signsIn(p.signs).filter((q) => q.corner[1] > (top - 1.9) * k);
      for (const way of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]] as Vec[]) expect(near.some((q) => dot(q.out, way) > 0.99 && q.paint.lines > 0), type).toBe(true);
      const width = (from: number, to: number): number => { let a = Infinity, b = -Infinity; for (let i = 0; i < p.solid.colors.length; i++) { const [u, v, w] = at(p.solid, i); if (p.solid.colors[i] === look.main && v / k > from && v / k < to && Math.abs(u / k - x) < 2.1 && Math.abs(w / k - z) < 0.95) { a = Math.min(a, u / k); b = Math.max(b, u / k); } } return b - a; };
      expect(width(top - 0.9, top - 0.4), type).toBeGreaterThan(2); expect(width(top - 0.9, top - 0.4), type).toBeLessThan(2.8); expect(width(top + 0.2, top + 0.4), type).toBeLessThan(1.7); expect(standGround(type).wide / k, type).toBeGreaterThan(2.8 * 1.6);
    }
  });
  it('have a colour of their own among their neighbours', () => { const main = copies.map((_, i) => standLook(i, 4).main); main.forEach((c, i) => expect(main.slice(i + 1, i + 12), String(i)).not.toContain(c)); });
});

describe('the other sides of the signs', () => {
  it('carry the name too: every board is painted on both faces, and letters are on a painted board behind', () => {
    for (const type of ['tent', 'booth']) for (const g of GRADES) { const own = signsIn(drawn({ ...standLook(3, g), type, sign: 'letters' }).signs).filter((q) => q.paint.lines === 2 && q.corner[1] > 2.9), ways = ([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]] as Vec[]).map((way) => own.filter((q) => dot(q.out, way) > 0.99).length); expect(ways[2], `${type} ${g}`).toBe(2); expect(ways[3], `${type} ${g}`).toBe(2); expect(ways[0], `${type} ${g}`).toBeGreaterThan(0); }
    const behind = signsIn(drawn({ ...standLook(3, 3), type: 'booth', sign: 'letters' }).signs).filter((q) => q.paint.lines === 1 && q.out[2] < -0.99); expect(behind.length).toBe(1); expect(behind[0]!.paint.ground).toBe(standLook(3, 3).main);
  });
  it('can be read at a poor stand: dark words on a pale sheet', () => {
    const light = (c: string): number => [1, 3, 5].map((k) => (parseInt(c.slice(k, k + 2), 16) / 255) ** 2.2).reduce((sum, v, k) => sum + v * [0.2126, 0.7152, 0.0722][k]!, 0);
    for (let i = 0; i < 32; i++) for (const { paint } of signsIn(drawn(standLook(i, 1)).signs)) if (paint.lines > 0 && paint.ground && !['awning', 'sandwich', 'banner', 'hanging'].includes(standLook(i, 1).sign)) expect((light(paint.ground) + 0.05) / (light(paint.ink) + 0.05), `${i} ${paint.ink} on ${paint.ground}`).toBeGreaterThan(4);
  });
});

describe('the smoke of a stand', () => {
  it('rises beside its large food at all four turns of the camera, over its own roof', () => {
    for (let i = 0; i < copies.length; i++) for (const g of [3, 4] as const) {
      const s = copies[i]!, look = standLook(i, g), { at: [u, , v] } = foodSpot(look), k = STANDS.scale * (s.scale ?? 1), c = Math.cos(s.turn), q = Math.sin(s.turn), [x, , z] = ventOf(s, i, g), dx = x - s.x - (u * c + v * q) * k, dz = z - s.z - (v * c - u * q) * k;
      for (let turn = 0; turn < 4; turn++) { const way = toCamera(turn), l = Math.hypot(way[0], way[2]); expect(Math.abs(dx * way[2] - dz * way[0]) / l, `${i} ${look.type} ${turn}`).toBeGreaterThan(1.15); }
      const { wide, back, front } = standGround(look.type), a = (x - s.x) * c - (z - s.z) * q, b = (x - s.x) * q + (z - s.z) * c; expect(Math.abs(a)).toBeLessThan(wide / 2); expect(b).toBeGreaterThan(back); expect(b).toBeLessThan(front);
    }
  });
});

describe('what is drawn only close up', () => {
  it('is the staff and the bulbs along the edges, and the rest is the same without them', () => {
    for (const type of types) for (const g of GRADES) {
      const look = { ...standLook(4, g), type }, all = drawn(look), plain = newParts(), fine = newParts();
      drawStand(plain, look, 1, 'TEST NAME', fine);
      expect(plain.solid.triangles + fine.solid.triangles).toBe(all.solid.triangles); expect(plain.glow.triangles + fine.glow.triangles).toBe(all.glow.triangles); expect(fine.signs.triangles).toBe(0);
      expect(fine.solid.triangles, `${type} ${g}`).toBeGreaterThan(60);
      // A poor stand has no bulbs along its edges.
      if (g === 1) expect(fine.glow.triangles).toBe(0); else expect(fine.glow.triangles, `${type} ${g}`).toBeGreaterThan(70);
      // Both lie in the same place.
      const spread = Math.max(...fine.solid.points.map(Math.abs)); expect(spread).toBeLessThan((STANDS.room.wide / 2) * 1.2);
    }
  });
});

describe('a closed stand', () => {
  it('has a shutter down before its whole window, and an empty lot has none', () => {
    for (const onLot of fairs) { const all = shuttersOf(copies, gradesOn(onLot)); expect(all.map((s) => s !== null)).toEqual(onLot.map((s) => s !== null)); }
    for (const g of GRADES) shuttersOf(copies.map((c) => ({ ...c, x: 0, z: 0, turn: 0 })), () => g).forEach((s, i) => {
      const { type } = standLook(i, g), { wide, back, front } = standGround(type), half = (s!.wide * s!.size) / 2, name = `${type} ${g}`;
      expect(Math.abs(s!.x) + half, name).toBeLessThanOrEqual(wide / 2); expect(s!.z, name).toBeLessThanOrEqual(front); expect(s!.z, name).toBeGreaterThan(back + (front - back) * 0.6);
      // From the counter to above the heads of those who stand behind it.
      expect(s!.y / s!.size, name).toBeLessThan(1.5); expect(s!.y / s!.size + s!.high, name).toBeGreaterThan(1.9);
    });
  });
  it('has it turned with its stand, at the front', () => { const [s] = shuttersOf([{ x: 10, z: 20, turn: Math.PI / 2, scale: 1 }], () => 3); expect(s!.x).toBeGreaterThan(10.8); expect(Math.abs(s!.z - 20)).toBeLessThan(1); });
  it('has it down at every stand but the ones that serve, and the small things of a front are drawn only near and above Low', () => {
    const world = readFileSync('src/grounds/world.ts', 'utf8');
    expect(world).toContain('this.close(new Set(serving.map((s) => s.lot)));'); expect(world).toContain('if (!s || open.has(lot)) return;'); expect(world).toContain('setDrawRange(0, this.shown > 0 && view.height < FRONTS.near ? Infinity : this.stands.plain)');
  });
  it('is one metre each way before it is stretched', () => { const m = shutterShape(); expect(highest(m)).toBeCloseTo(1); expect(Math.max(...m.points.filter((_, k) => k % 3 === 0))).toBeCloseTo(0.5); });
});

describe('the crowns of trees', () => {
  it('have soft light: corners in one place share a normal of one metre, and no corner moves', () => {
    const m = new Model(); m.ball(2, 1, 4, -3, '#5d8a3c', { rough: 0.14 }); const flat = geometryOf([m]), soft = rounded(geometryOf([m])), at = soft.getAttribute('position'), n = soft.getAttribute('normal'), old = flat.getAttribute('normal'), seen = new Map<string, string>();
    expect([...at.array]).toEqual([...flat.getAttribute('position').array]);
    let turned = 0;
    for (let i = 0; i < at.count; i++) { const spot = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => v.toFixed(3)).join(), way = [n.getX(i), n.getY(i), n.getZ(i)], told = way.map((v) => v.toFixed(3)).join(); expect(seen.get(spot) ?? told).toBe(told); seen.set(spot, told); expect(Math.hypot(...way)).toBeCloseTo(1); turned += Number(way[0]! * old.getX(i) + way[1]! * old.getY(i) + way[2]! * old.getZ(i) < 0.999); }
    expect(seen.size).toBe(12); expect(turned).toBe(at.count);
  });
  it('have it at every tree of the grounds, those round the stages too', () => { const world = readFileSync('src/grounds/world.ts', 'utf8'); expect(world.match(/(?<!rounded\()this\.copy\(COPIES\.(oak|pine|oakLobes)\(/g)).toBe(null); expect(world.match(/this\.grove\(COPIES\./g)).toHaveLength(3); expect(readFileSync('src/grounds/stage-trees.ts', 'utf8')).toContain('rounded(geometryOf('); });
});

describe('the pictures on the signs', () => {
  it('lie beside or over the words and inside the board', () => {
    const cell = { x: 10, y: 20, w: 300, h: 100 };
    for (const [aspect, w] of [[3, 300], [1.2, 120]] as const) for (const lines of [0, 1, 2]) {
      const { words, pictures } = spotsOf({ food: 'corn', lines, aspect }, { ...cell, w });
      expect(pictures.length).toBe(lines > 0 && aspect >= 2 ? 2 : 1);
      for (const [x, y, size] of pictures) {
        expect(x - size).toBeGreaterThanOrEqual(cell.x); expect(x + size).toBeLessThanOrEqual(cell.x + w); expect(y - size).toBeGreaterThanOrEqual(cell.y); expect(y + size).toBeLessThanOrEqual(cell.y + cell.h);
        if (lines > 0) expect(x + size <= words.x || x - size >= words.x + words.w || y + size <= words.y + 1).toBe(true);
      }
    }
    expect(spotsOf({ lines: 1, aspect: 3 }, cell)).toEqual({ words: cell, pictures: [] });
  });
  it('fit, with every sign of a full fair, into a picture that a phone can hold, with room to spare', () => {
    for (const onLot of fairs) { const p = newParts(); drawStands(p, copies, [], gradesOn(onLot), onLot, { name: 'OPEN LOT', line: 'ROOM FOR A STAND' }); expect(packSigns(paintsOf(p.signs).map((q) => (JSON.parse(q) as SignPaint).aspect), STYLE.signs.width, STYLE.signs.high).cells.reduce((low, c) => Math.max(low, c.y + c.h), 0)).toBeLessThan(3200); }
  });
});
