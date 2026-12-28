import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../../../src/grounds/map.json';
import cast from '../../../src/grounds/cast.json';
import { companyOf } from '../../../src/grounds/cast.ts';
import type { LivingSetting } from '../../../src/grounds/cast.ts';
import { Herd } from '../../../src/grounds/herd.ts';
import { pictureOf } from '../../../src/grounds/hides.ts';
import { pensOf } from '../../../src/grounds/layout.ts';
import { BODIES, hideOf } from '../../../src/grounds/livestock.ts';
import { readMap, sceneMap } from '../../../src/grounds/map.ts';
import { animalsIn, FARM } from '../../../src/grounds/pens.ts';

const map = sceneMap(readMap(data)), pens = pensOf(map), KINDS = Object.keys(FARM.kinds), herds: Record<LivingSetting, Herd> = { realistic: new Herd(pens), modeled: new Herd(pens, undefined, 'modeled') };
const bodies = (setting: LivingSetting, barn: string): string[] => [...new Set(herds[setting].beasts.filter((b) => pens[b.pen]!.barn === barn).map((b) => b.body))].sort();

describe('which bodies play which animals', () => {
  it('names only bodies and looks that are there, and uses every one', () => {
    const used = new Set<string>();
    for (const setting of ['realistic', 'modeled'] as const) for (const kind of KINDS) {
      const { bodies: list, few } = companyOf(kind, setting);
      for (const r of [...list, ...(few ? [few] : [])]) { expect(BODIES, r.body).toContain(r.body); expect(r.look).toBeLessThan(hideOf(r.body).colors?.[0]?.length ?? 1); used.add(r.body); }
    }
    expect([...used].sort()).toEqual([...BODIES].sort());
  });
  it('fills each barn with its realistic bodies', () => {
    expect(bodies('realistic', 'prairie-stock-center')).toEqual(['bull', 'cow-black', 'cow-brown']);
    expect(bodies('realistic', 'happy-hog-barn')).toEqual(['pig']);
    expect(bodies('realistic', 'woolly-barn')).toEqual(['sheep']);
    expect(bodies('realistic', 'long-stable-complex')).toEqual(['horse-brown', 'horse-lightbrown']);
    expect(bodies('realistic', 'hutch-coop-pavilion')).toEqual(['chicken-brown', 'chicken-white', 'duck-female', 'duck-male', 'goat-brown', 'goat-white', 'goose-grey', 'goose-white', 'rabbit', 'rooster']);
    expect(bodies('realistic', 'cluck-oink-yard')).toEqual(expect.arrayContaining(['donkey', 'modeled-llama', 'pig']));
  });
  it('fills each barn with the modeled bodies there are, and the realistic ones for the rest', () => {
    for (const [barn, body] of [['prairie-stock-center', 'modeled-cow'], ['happy-hog-barn', 'modeled-pig'], ['woolly-barn', 'modeled-sheep'], ['long-stable-complex', 'modeled-horse']] as const) expect(bodies('modeled', barn)).toEqual([body]);
    expect(bodies('modeled', 'hutch-coop-pavilion')).toEqual(bodies('realistic', 'hutch-coop-pavilion'));
    expect(new Set(herds.modeled.beasts.filter((b) => b.kind === 'cow').map((b) => b.look)).size).toBe(3);
  });
  it('fills each barn with those built in code where that kind has one', () => {
    const kinds = (barn: string): string[] => [...new Set(animalsIn(pens).filter((a) => a.barn === barn).map((a) => a.kind))].sort();
    for (const [barn, kind] of [['prairie-stock-center', 'cow'], ['happy-hog-barn', 'pig'], ['woolly-barn', 'sheep'], ['long-stable-complex', 'horse'], ['hutch-coop-pavilion', 'goat']] as const) expect(kinds(barn)).toEqual([kind]);
  });
  it('has only a few bulls, and a rooster here and there', () => {
    const all = herds.realistic.beasts, share = (body: string, kind: string): number => all.filter((b) => b.body === body).length / all.filter((b) => b.kind === kind).length;
    expect(share('bull', 'cow')).toBeGreaterThan(0.02); expect(share('bull', 'cow')).toBeLessThan(0.25);
    expect(share('rooster', 'chicken')).toBeGreaterThan(0.02); expect(share('rooster', 'chicken')).toBeLessThan(0.25);
  });
  it('comes out the same from the same seed under each setting', () => {
    const told = (h: Herd): string => h.beasts.map((b) => `${b.body} ${b.look} ${b.scale} ${Object.values(h.show(b)).join()}`).join(';');
    for (const setting of ['realistic', 'modeled'] as const) { const [a, b, c] = [new Herd(pens, 5, setting), new Herd(pens, 5, setting), new Herd(pens, 6, setting)] as const; a.advance(40); b.advance(40); c.advance(40); expect(told(a)).toBe(told(b)); expect(told(a)).not.toBe(told(c)); }
  });
  it('takes its mix from the data', () => { expect(Object.keys(cast.realistic).sort()).toEqual([...KINDS].sort()); expect(Object.keys(cast.modeled).sort()).toEqual(['cow', 'horse', 'pig', 'sheep']); });
});

describe('the pictures of the hides', () => {
  it('are there for every body that is not painted, and for no other', () => {
    for (const body of BODIES) { expect(pictureOf(body) !== undefined, body).toBe(hideOf(body).uvs !== null); if (hideOf(body).uvs) expect(existsSync(new URL(`../../../src/grounds/hides/${body}.webp`, import.meta.url))).toBe(true); }
  });
});
