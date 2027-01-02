import { describe, expect, it } from 'vitest';
import names from '../../../assets/data/ohio/names.json';
import source from '../../../assets/data/ohio/map.json';
import { newParts } from '../../../src/grounds/buildings.ts';
import type { Parts } from '../../../src/grounds/buildings.ts';
import { boothsOf } from '../../../src/grounds/layout.ts';
import type { Copy } from '../../../src/grounds/layout.ts';
import { drawNames, inkOn, nameOf, wayOf } from '../../../src/grounds/market-names.ts';
import { MARKET, drawBooth, drawBooths, marketPlan, numbered } from '../../../src/grounds/market.ts';
import { LOOKS } from '../../../src/grounds/ride-parts.ts';
import { dressTent, gameTent, nameTent, tentLook } from '../../../src/grounds/rides.ts';
import { linesOf, packSigns, paintsOf, spotsOf } from '../../../src/grounds/signs.ts';
import type { SignPaint } from '../../../src/grounds/signs.ts';
import { plainGrade } from '../../../src/grounds/stands.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import worldCode from '../../../src/grounds/world.ts?raw';
import { closedNames, findNames, nameKeys } from '../../../tools/map/real-names.ts';
import { map } from '../crowd/grounds.ts';

const rows = map.merchandise.map((r) => boothsOf(r, map)).filter((r) => r.length), booths = rows.flat(), here: Copy = { x: 0, z: 0, turn: 0, color: '#c8402f' };
const drawn = (draw: (p: Parts) => void): Parts => { const p = newParts(); draw(p); return p; }, read = (p: Parts): SignPaint[] => paintsOf(p.signs).filter(Boolean).map((q) => JSON.parse(q) as SignPaint);
const ways = Object.keys(MARKET.ways.tidy), goods = booths.map((_, i) => marketPlan(i, plainGrade()).goods), called = numbered(booths, goods).map((nth, i) => ({ goods: goods[i]!, name: nameOf(goods[i]!, nth) }));
/** A booth that shows its name in a way. */
const showing = (way: string, old = false): number => booths.findIndex((_, i) => wayOf(i, old) === way);

describe('the names of the market booths', () => {
  it('are the fair\'s own, short enough to read, and told by what a booth sells', () => {
    const closed = closedNames([...names.places, ...names.rides.filter((r) => 'real' in r && typeof r.real === 'string' && !('generic' in r && r.generic)) as { real: string; name: string }[]], nameKeys(source)), all = [...Object.values(MARKET.names).flat(), ...LOOKS.games];
    expect(Object.keys(MARKET.names).sort()).toEqual([...MARKET.goods].sort()); expect(Object.keys(MARKET.logos).sort()).toEqual([...MARKET.goods].sort()); expect(new Set(all).size).toBe(all.length);
    for (const n of all) { expect(n).toMatch(/^[A-Z&' ]{6,15}$/); expect(findNames(n, closed), n).toEqual([]); expect(Math.max(...linesOf(n, 2).map((l) => l.length)), n).toBeLessThan(13); }
  });
  it('do not come twice among booths that stand close together', () => { booths.forEach((a, i) => booths.forEach((b, j) => { if (i < j && Math.hypot(a.x - b.x, a.z - b.z) < 20) expect(called[i]!.name, `${i} ${j}`).not.toBe(called[j]!.name); })); });
  it('are drawn for every booth of a fair as they are counted', () => { const words = read(drawn((p) => drawBooths(p, booths))).map((s) => s.text); called.forEach(({ name }, i) => { if (wayOf(i, false) !== 'plain') expect(words, name).toContain(name); }); });
});

describe('the ways to show a name', () => {
  const count = (old: boolean): Record<string, number> => Object.fromEntries(ways.map((w) => [w, booths.filter((_, i) => wayOf(i, old) === w).length]));
  it('all turn up in a market, by a draw that is always the same, with some plain booths between', () => {
    const now = count(false); for (const w of ways) expect(now[w]!, w).toBeGreaterThan(7); expect(now.plain!).toBeLessThan(booths.length * 0.2); expect(now.print!).toBeGreaterThan(booths.length * 0.2); expect(count(false)).toEqual(now);
    // No long run of one kind, as in a real row.
    for (let i = 0; i + 4 < booths.length; i++) expect(new Set([0, 1, 2, 3, 4].map((k) => wayOf(i + k, false))).size, `${i}`).toBeGreaterThan(1);
  });
  it('are fewer at a run-down fair', () => { const old = count(true); expect(booths.length - old.plain!).toBeLessThan((booths.length - count(false).plain!) * 0.7); expect(old.plain!).toBeLessThan(booths.length * 0.65); });
  it('put the words where they can be read from at least two sides, and a print on the cloth from every side that slopes', () => {
    const sides = (way: string): Set<string> => { const i = showing(way), p = drawn((q) => drawBooth(q, here, i, plainGrade())), seen = new Set<string>(), { points, colors } = p.signs; for (let k = 0; k < colors.length; k += 6) { const [a, b, c] = [0, 1, 2].map((n) => points.slice((k + n) * 3, (k + n) * 3 + 3)) as [number[], number[], number[]], u = a.map((v, n) => b[n]! - v), v = a.map((w, n) => c[n]! - w), nx = u[1]! * v[2]! - u[2]! * v[1]!, nz = u[0]! * v[1]! - u[1]! * v[0]!; seen.add(Math.abs(nx) > Math.abs(nz) ? `x${Math.sign(nx)}` : `z${Math.sign(nz)}`); } return seen; };
    for (const w of ways) if (w !== 'plain') expect(sides(w).size, w).toBeGreaterThanOrEqual(2); else expect(sides(w).size).toBe(0);
    expect(sides('valance').size).toBe(4); expect(sides('pattern').size).toBe(4);
  });
  it('print on the cloth without a ground of their own, in an ink that stands out from it, and a hair over it', () => {
    for (const w of ['print', 'pattern']) for (const old of [false, true]) { const i = showing(w, old), p = drawn((q) => drawBooth(q, here, i, plainGrade(), { old })); for (const s of read(p)) expect(s.ground).toBeNull(); }
    expect(inkOn('#f4d35e')).toBe(MARKET.sign.deep); expect(inkOn('#27407a')).toBe(MARKET.sign.pale);
    // Above the slope, never in it: a roof of 1.56 across that rises 1.15.
    const roof = { wide: 1.56, deep: 1.56, eave: 2.3, rise: 1.15, ridge: 0, stripes: 2 }, p = drawn((q) => drawNames(q, 'print', { goods: 'jars', nth: 0, roof, main: '#c8402f', second: '#f6efdd', old: false, side: 1 })), { points } = p.signs;
    expect(points.length).toBeGreaterThan(0); for (let i = 0; i < points.length; i += 3) { const out = Math.max(Math.abs(points[i]!), Math.abs(points[i + 2]!)), over = points[i + 1]! - (2.3 + 1.15 * (1 - out / 1.56)); expect(over).toBeGreaterThan(0.005); expect(over).toBeLessThan(0.12); }
  });
  it('repeat the mark of a pattern all over the cloth', () => { const p = drawn((q) => drawBooth(q, here, showing('pattern'), plainGrade())), marks = read(p).filter((s) => s.lines === 0); expect(marks).toHaveLength(1); expect(marks[0]!.logo).toBe(marketPlan(showing('pattern'), plainGrade()).goods); expect(p.signs.triangles / 2).toBeGreaterThan(16); });
  it('leave room for a mark beside the words of a long sign and over those of a tall one', () => { const cell = { x: 0, y: 0, w: 400, h: 90 }, wide = spotsOf({ logo: 'hats', lines: 1, aspect: 4.4 }, cell); expect(wide.pictures).toHaveLength(2); expect(wide.words.w).toBeLessThan(400); expect(spotsOf({ logo: 'hats', lines: 0, aspect: 1 }, cell).pictures).toHaveLength(1); });
  it('keep what hangs over a guest higher than a head, and everything on the booth\'s own ground', () => { for (let i = 0; i < booths.length; i++) { const { points } = drawn((p) => drawBooth(p, here, i, plainGrade())).signs; points.forEach((v, k) => { if (k % 3 === 1) expect(v).toBeGreaterThan(1.9); else expect(Math.abs(v)).toBeLessThan(1.68); }); } });
});

describe('the game tents', () => {
  const tents = Array.from({ length: 60 }, (_, i) => i), paints = ['#2f7f86', '#f6efdd'] as const;
  it('have a name on the cloth, on boards or on both, and a few have none', () => { const looks = tents.map((i) => tentLook(i)), none = looks.filter((l) => !l.print && !l.board).length; expect(none).toBeGreaterThan(4); expect(none).toBeLessThan(24); expect(looks.filter((l) => l.print).length).toBeGreaterThan(20); expect(looks.filter((l) => l.board).length).toBeGreaterThan(20); expect(tents.filter((i) => { const l = tentLook(i, true); return l.print || l.board; }).length).toBeLessThan((60 - none) * 0.8); });
  it('show it to all four sides, over everybody\'s head', () => { for (const i of tents) { const { name, print, board } = tentLook(i), p = drawn((q) => nameTent(q, i, paints)); expect(p.signs.triangles).toBe((Number(print) + Number(board)) * 8); for (const s of read(p)) expect(s.text).toBe(name); for (const m of [p.signs, p.solid]) for (let k = 1; k < m.points.length; k += 3) expect(m.points[k]!).toBeGreaterThan(2.4); } });
  it('have finer cloth, panels and prizes close up, and fewer of them at a run-down fair', () => { const fine = (worn: boolean): number => drawn((p) => dressTent({ p, worn, next: () => 0.5 }, paints)).solid.triangles; expect(fine(false)).toBeGreaterThan(drawn((p) => gameTent(p.solid, 0, paints)).solid.triangles * 5); expect(fine(false)).toBeLessThan(2000); expect(fine(true)).toBeLessThan(fine(false)); });
});

describe('what the names cost', () => {
  it('is one draw call in the market and one between the rides, drawn only where they are in view, and cloth glows less than a lit board', () => {
    expect(worldCode.match(/this\.names\(/g)).toHaveLength(2); expect(worldCode).toContain('{ mesh: this.names(wares.signs, MARKET.sign.lit, touch), at: booths }'); expect(worldCode).toContain('{ mesh: this.names(plain.signs, LOOKS.tents.lit), at: fill.tents }'); expect(Math.max(MARKET.sign.lit, LOOKS.tents.lit)).toBeLessThanOrEqual(0.5);
  });
  it('fits the names of all booths into half the picture that the signs of the stands have, as a phone holds no larger one', () => { for (const old of [false, true]) { const p = drawn((q) => drawBooths(q, booths, plainGrade, 0, { old })); expect(packSigns(read(p).map((s) => s.aspect), STYLE.signs.width, STYLE.signs.high).height).toBeLessThanOrEqual(2048); } });
  it('keeps the small things of a booth apart, so that only a close view has them', () => { const p = newParts(), small = newParts(); drawBooths(p, booths, plainGrade, 0, { small }); expect(small.solid.triangles).toBeGreaterThan(booths.length * 50); expect(small.signs.triangles).toBe(0); expect(small.solid.triangles).toBeLessThan(60_000);
    // Each lies on its own booth, and not all in one heap.
    for (const b of booths) expect(small.solid.points.some((x, i) => i % 3 === 0 && Math.abs(x - b.x) < 2.3 && Math.abs(small.solid.points[i + 2]! - b.z) < 2.3)).toBe(true);
  });
});
