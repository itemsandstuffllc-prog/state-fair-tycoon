import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHOICES, KEPT, graphicsAsked, panelOpen } from '../../../src/crowd/address.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { DAY } from '../../../src/day/settings.ts';
import { mark, motionAsked, openChoices } from '../../../src/grounds/choices.ts';
import type { Choice, Choices, Device, Keepers } from '../../../src/grounds/choices.ts';
import type { Keeper } from '../../../src/keeper.ts';
import { LivePage } from '../live-dom.ts';
import type { Live } from '../live-dom.ts';

const source = (path: string): string => readFileSync(new URL(`../../..${path}`, import.meta.url), 'utf8');
const DESKTOP: Device = { touch: false, calm: false }, PHONE: Device = { touch: true, calm: false }, CALM: Device = { touch: false, calm: true };
/** The one button in the header that turns motion on and off, where Settings starts closed. */
const QUICK = 'motion-quick', LIT = ['true', 'false', 'true'], UNLIT = ['false', 'true', 'false'];
/** An address with everything of a fair in it, and none of the choices. */
const FAIR = '?seed=8231&start=rundown&level=hard&manager=gambler&inspection=1&plan=n4.5.8.3.3.4&day=9&clock=14&fix=111s2.112p314';
/** Each choice with every word that can be kept for it, how the address asks for that word, and what the page then starts with. */
const WORDS: Record<Choice, { word: string; ask: string; start: unknown }[]> = {
  motion: CHOICES.motion.map((word) => ({ word, ask: `motion=${word === 'on' ? 1 : 0}`, start: word === 'on' })),
  animals: CHOICES.animals.map((word) => ({ word, ask: `animals=${word}`, start: word })),
  guests: CHOICES.guests.map((word) => ({ word, ask: `guests=${word}`, start: word })),
  crowd: CHOICES.crowd.map((word) => ({ word, ask: `people=${word}`, start: word })),
};
const EACH = Object.keys(WORDS) as Choice[];
/** What the page picked for a device before anything could be remembered. */
const today = ({ touch, calm }: Device): Choices => ({ motion: !calm, animals: 'realistic', guests: 'realistic', crowd: (touch ? CROWD.level.touch : CROWD.level.desktop) as Choices['crowd'] });

type Held = Keeper & { held: string | null; writes: string[] };
/** Places for the four choices that a test can look into: what each holds, and everything that was written to it. */
function keepers(held: Partial<Record<Choice, string | null>> = {}): Record<Choice, Held> {
  const one = (first: string | null): Held => { const k: Held = { held: first, writes: [], read: () => k.held, write: (value) => { k.writes.push(value); k.held = value; } }; return k; };
  return { motion: one(held.motion ?? null), animals: one(held.animals ?? null), guests: one(held.guests ?? null), crowd: one(held.crowd ?? null) };
}
/** Opens the page at an address, as main.ts does: the buttons of the four choices with the quick one for motion, and a page that follows each press and marks what is taken. */
function visit(search: string, kept?: Keepers, device: Device = DESKTOP) {
  const page = new LivePage(device.touch), buttons = Object.entries(CHOICES).flatMap(([group, names]) => names.map((n) => `${group}-${n}`)).concat(QUICK);
  for (const id of buttons) { const e = new (page.body.constructor as new (tag: string, page: LivePage) => Live)('button', page); e.setAttribute('id', id); page.body.append(e); }
  const { start, listen } = kept ? openChoices(search, device, kept) : openChoices(search, device), now: Choices = { ...start };
  const setMotion = (on: boolean): void => { now.motion = on; mark('motion', on ? 'on' : 'off'); };
  setMotion(now.motion);
  listen({ moving: () => now.motion, motion: setMotion, animals: (to) => { now.animals = to; }, guests: (to) => { now.guests = to; }, crowd: (to) => { now.crowd = to; } });
  /** Presses the button of a word once. */
  const press = (choice: Choice, word: string): void => page.get(`${choice}-${word}`).press();
  /** Presses the quick button once. */
  const quick = (): void => page.get(QUICK).press();
  /** What each button for motion tells of its state: the two in Settings, and the quick one. */
  const told = (): (string | undefined)[] => ['motion-on', 'motion-off', QUICK].map((id) => page.get(id).attributes.get('aria-pressed'));
  return { start, now, press, quick, told };
}
const written = (k: Record<Choice, Held>): Record<Choice, string[]> => ({ motion: k.motion.writes, animals: k.animals.writes, guests: k.guests.writes, crowd: k.crowd.writes });
const NOTHING: Record<Choice, string[]> = { motion: [], animals: [], guests: [], crowd: [] };

afterEach(() => { vi.unstubAllGlobals(); });

describe('what the page starts with', () => {
  it('is what it always was while nothing is remembered, on each kind of device', () => {
    for (const device of [DESKTOP, PHONE, CALM, { touch: true, calm: true }]) for (const q of ['', FAIR, '?motion=yes&animals=x&guests=x&people=x']) expect(visit(q, keepers(), device).start, q).toEqual(today(device));
    expect(motionAsked('', null, false)).toBe(true); expect(motionAsked('', null, true)).toBe(false);
    expect(CROWD.level.touch).not.toBe(CROWD.level.desktop);
  });
  for (const choice of EACH) describe(choice, () => {
    it('is what was remembered when the address says nothing of it, and the other three stay as they were', () => {
      for (const { word, start } of WORDS[choice]) for (const device of [DESKTOP, PHONE, CALM]) for (const q of ['', FAIR]) {
        const k = keepers({ [choice]: word });
        expect(visit(q, k, device).start, `${word} ${q}`).toEqual({ ...today(device), [choice]: start }); expect(written(k)).toEqual(NOTHING);
      }
    });
    it('is what the address asks for, for that one visit, and what is remembered stays as it was', () => {
      for (const { word } of WORDS[choice]) for (const other of WORDS[choice]) {
        const k = keepers({ [choice]: word });
        expect(visit(`?${other.ask}`, k).start[choice], `${word}, ${other.ask}`).toBe(other.start);
        expect(k[choice].held).toBe(word); expect(written(k)).toEqual(NOTHING);
        expect(visit('', k).start[choice]).toBe(WORDS[choice].find((w) => w.word === word)!.start);
      }
    });
    it('goes by what is remembered when the address asks for something that is no choice', () => {
      const key = { motion: 'motion', animals: 'animals', guests: 'guests', crowd: 'people' }[choice];
      for (const { word, start } of WORDS[choice]) for (const no of ['', 'x', 'constructor']) expect(visit(`?${key}=${no}`, keepers({ [choice]: word })).start[choice]).toBe(start);
    });
    it('is what it always was when the remembered word is no choice', () => {
      for (const word of ['', 'x', '1', '0', 'true', 'none', 'ON', 'Low', 'constructor', 'toString', '["low"]']) for (const device of [DESKTOP, PHONE, CALM]) expect(visit('', keepers({ [choice]: word }), device).start, word).toEqual(today(device));
    });
    it('remembers a press for the next visit, and writes nothing but the word of that press', () => {
      const k = keepers(), words = WORDS[choice], order = [...words.map((w) => w.word).reverse(), words[0]!.word];
      const v = visit(FAIR, k); expect(written(k)).toEqual(NOTHING);
      order.forEach((word, i) => {
        v.press(choice, word);
        expect(v.now[choice]).toBe(words.find((w) => w.word === word)!.start);
        expect(written(k)).toEqual({ ...NOTHING, [choice]: order.slice(0, i + 1) });
        expect(visit('', keepers({ [choice]: k[choice].held })).start[choice]).toBe(v.now[choice]);
      });
    });
    it('remembers a press on a visit whose address asked for something else', () => {
      const [first, second] = WORDS[choice], k = keepers({ [choice]: second!.word }), v = visit(`?${second!.ask}`, k);
      v.press(choice, first!.word); expect(k[choice].held).toBe(first!.word); expect(visit('', k).start[choice]).toBe(first!.start);
      // The same address asks for the same again.
      expect(visit(`?${second!.ask}`, k).start[choice]).toBe(second!.start);
    });
  });
  it('remembers a press on the choice that the address had already made', () => {
    for (const choice of EACH) {
      const [first, second] = WORDS[choice], k = keepers({ [choice]: first!.word }), v = visit(`?${second!.ask}`, k);
      v.press(choice, second!.word); expect(k[choice].writes).toEqual([second!.word]); expect(visit('', k).start[choice]).toBe(second!.start);
    }
  });
  it('has a remembered press win over the wish of the system for less motion, and over the size of the crowd for a touch screen', () => {
    const k = keepers(), v = visit('', k, CALM);
    expect(v.now.motion).toBe(false); v.press('motion', 'on'); expect(k.motion.held).toBe('on'); expect(visit('', k, CALM).start.motion).toBe(true);
    expect(visit('', keepers({ motion: 'off' }), DESKTOP).start.motion).toBe(false);
    expect(visit('', keepers({ crowd: 'top' }), PHONE).start.crowd).toBe('top');
  });
  it('can have nobody at all only by the address, and never remembers it', () => {
    const k = keepers({ crowd: 'low' });
    expect(visit('?people=none', k).start.crowd).toBe('none'); expect(k.crowd).toMatchObject({ held: 'low', writes: [] });
    expect(graphicsAsked('', false, { crowd: 'none' }).crowd).toBe(CROWD.level.desktop);
  });
});

describe('the quick motion button', () => {
  it('turns motion the other way at each press, and marks itself and both words in Settings', () => {
    const v = visit('', keepers()); expect(v.told()).toEqual(LIT);
    v.quick(); expect(v.now.motion).toBe(false); expect(v.told()).toEqual(UNLIT);
    v.quick(); expect(v.now.motion).toBe(true); expect(v.told()).toEqual(LIT);
  });
  it('does and keeps just what a press in Settings does, and nothing else', () => {
    /** Three presses on one page, and what the page and the browser hold after each. */
    const after = (press: (v: ReturnType<typeof visit>, word: string) => void): unknown[] => { const k = keepers(), v = visit(FAIR, k); return ['off', 'on', 'off'].map((word) => { press(v, word); return structuredClone([v.now, v.told(), written(k)]); }); };
    const byQuick = after((v) => v.quick());
    expect(byQuick).toEqual(after((v, word) => v.press('motion', word)));
    expect(byQuick.at(-1)).toEqual([{ ...today(DESKTOP), motion: false }, UNLIT, { ...NOTHING, motion: ['off', 'on', 'off'] }]);
  });
  it('is marked by a press in Settings, and then goes on from there', () => {
    const k = keepers(), v = visit('', k);
    v.press('motion', 'off'); expect(v.told()).toEqual(UNLIT); v.press('motion', 'off'); expect(v.told()).toEqual(UNLIT);
    v.quick(); expect(v.told()).toEqual(LIT); v.press('motion', 'on'); v.quick(); expect(v.told()).toEqual(UNLIT);
    expect(k.motion.writes).toEqual(['off', 'off', 'on', 'on', 'off']);
  });
  it('stays as it is at a press on another choice', () => {
    for (const on of [1, 0]) for (const choice of EACH) if (choice !== 'motion') {
      const v = visit(`?motion=${on}`, keepers()), { word } = WORDS[choice][0]!; v.press(choice, word); mark(choice, word);
      expect(v.told(), `${choice} ${on}`).toEqual(on ? LIT : UNLIT);
    }
  });
  it('starts as the address asks, or else as it was left, or else as the system wishes', () => {
    for (const device of [DESKTOP, PHONE, CALM]) {
      const k = keepers(), v = visit('', k, device), first = !device.calm; expect(v.told()).toEqual(first ? LIT : UNLIT); expect(written(k)).toEqual(NOTHING);
      v.quick(); expect(visit('', k, device).told()).toEqual(first ? UNLIT : LIT);
      for (const kept of ['on', 'off']) for (const ask of [0, 1]) expect(visit(`?motion=${ask}`, keepers({ motion: kept }), device).told()).toEqual(ask ? LIT : UNLIT);
    }
  });
  it('is kept in the browser under the one name that the Settings row has', () => {
    const held = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });
    const v = visit(FAIR); v.quick(); expect([...held]).toEqual([[KEPT.motion, 'off']]); expect(visit('').told()).toEqual(UNLIT);
    v.press('motion', 'on'); expect([...held]).toEqual([[KEPT.motion, 'on']]);
  });
});

describe('what is kept in the browser', () => {
  it('is four words of the page under four names of its own, and nothing of a fair', () => {
    const held = new Map<string, string>(), words = new Set(EACH.flatMap((c) => WORDS[c].map((w) => w.word)));
    vi.stubGlobal('localStorage', { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => { held.set(key, value); } });
    const v = visit(`${FAIR}&motion=1&animals=realistic&guests=realistic&people=high`);
    expect([...held]).toEqual([]);
    v.press('motion', 'off'); v.press('animals', 'modeled'); v.press('guests', 'code'); v.press('crowd', 'low');
    expect(Object.fromEntries(held)).toEqual({ [KEPT.motion]: 'off', [KEPT.animals]: 'modeled', [KEPT.guests]: 'code', [KEPT.crowd]: 'low' });
    for (const word of held.values()) expect(words).toContain(word);
    expect(visit(FAIR).start).toEqual({ motion: false, animals: 'modeled', guests: 'code', crowd: 'low' });
    // The names are in the data, one for each choice and none twice, and none says anything of a fair.
    expect(Object.keys(KEPT).sort()).toEqual([...EACH].sort());
    const names = [...Object.values(KEPT), ...Object.values(DAY.kept)];
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) { expect(name).toMatch(/^state-fair-tycoon\.[a-z-]+$/); expect(name).not.toMatch(/seed|start|level|plan|day|hour|order|fix|night/); }
  });
  it('is written by a module that is handed nothing of a fair', () => {
    const code = source('/src/grounds/choices.ts');
    expect(code).not.toMatch(/@sim\/|\/day\/|\/plan\/|settings\.ts|state-fair-tycoon\./);
    expect(code.match(/\.write\(/g)).toHaveLength(1);
  });
  it('is nothing where the browser refuses or has no such place, and the page works as it always did', () => {
    const refuse = (): never => { throw new Error('refused'); };
    for (const store of [{ getItem: refuse, setItem: refuse }, undefined]) {
      vi.stubGlobal('localStorage', store);
      const v = visit('', undefined, PHONE);
      expect(v.start).toEqual(today(PHONE));
      v.press('motion', 'off'); v.press('animals', 'code'); v.press('guests', 'code'); v.press('crowd', 'top');
      expect(v.now).toEqual({ motion: false, animals: 'code', guests: 'code', crowd: 'top' });
    }
  });
});

describe('the page', () => {
  const page = source('/grounds.html'), main = source('/src/grounds/main.ts');
  it('calls the panel Settings, and nothing on it Graphics', () => {
    expect(page).toMatch(/<button id="graphics-open"[^>]*>Settings<\/button>/);
    const read = [...page.replace(/<(style|script)[\s\S]*?<\/\1>/g, '').matchAll(/>([^<]+)<|(?:aria-label|title|placeholder)="([^"]*)"/g)].map((m) => m[1] ?? m[2]!);
    expect(read.filter((text) => /graphics/i.test(text))).toEqual([]);
    for (const path of ['/src/grounds/main.ts', '/src/crowd/address.ts', '/src/labels.ts', '/src/day/view.ts', '/index.html', '/plan.html']) expect(source(path), path).not.toMatch(/Graphics panel|>Graphics</);
  });
  it('has Motion as a choice in the Settings panel with the words On and Off', () => {
    const panel = page.slice(page.indexOf('id="graphics-choices"'), page.indexOf('id="foot"'));
    const group = panel.match(/<div role="group" aria-labelledby="motion-title"[^>]*>([\s\S]*?)<\/div>/)![1]!;
    expect(group).toMatch(/<span id="motion-title">Motion<\/span>/);
    expect([...group.matchAll(/<button id="([^"]+)" type="button" aria-pressed="(?:true|false)">([^<]+)<\/button>/g)].map((m) => [m[1], m[2]])).toEqual([['motion-on', 'On'], ['motion-off', 'Off']]);
    expect([...CHOICES.motion]).toEqual(['on', 'off']); expect(KEPT.motion).toBe('state-fair-tycoon.motion');
  });
  it('has one quick Motion button in the header, a real button that tells its state and is away until the page brings it', () => {
    const header = page.slice(page.indexOf('<header'), page.indexOf('</header>')), quick = [...page.matchAll(/<button[^>]*id="motion-quick"[^>]*>([^<]*)<\/button>/g)];
    expect(quick).toHaveLength(1); expect(header).toContain(quick[0]![0]); expect(header.match(/motion/g)).toHaveLength(1); expect(page).not.toMatch(/id="motion"/);
    expect(quick[0]![1]).toBe('Motion'); for (const part of ['type="button"', 'aria-pressed="true"', ' hidden']) expect(quick[0]![0]).toContain(part);
    expect(quick[0]![0]).not.toMatch(/tabindex|aria-hidden|aria-label/);
  });
  it('brings the quick button just where Settings starts closed, by the same one look at the rule', () => {
    expect(main).toMatch(/\nif \(panelOpen\(innerWidth, innerHeight, touch\)\) openGraphics\(true\);\nelse get\('motion-quick'\)\.hidden = false;\n/);
    expect(main.match(/panelOpen\(/g)).toHaveLength(1); expect(main.match(/motion-quick/g)).toHaveLength(1);
    for (const [wide, high, finger, open] of [[1903, 907, false, true], [1903, 907, true, false], [1024, 600, false, false], [390, 844, true, false], [390, 844, false, false]] as const) expect(panelOpen(wide, high, finger), `${wide} by ${high}`).toBe(open);
  });
  it('never makes the quick button lower than 36 pixels', () => {
    const css = source('/src/grounds/grounds.css'), high = Number(css.match(/\nbutton, input \{[^}]*min-height: (\d+)px/)![1]);
    expect(high).toBeGreaterThanOrEqual(36);
    for (const rule of css.matchAll(/[^{}]*#motion-quick[^{}]*\{([^}]*)\}/g)) { expect(rule[1]).not.toMatch(/(?<!-)height|display/); for (const low of rule[1]!.matchAll(/min-height: (\d+)px/g)) expect(Number(low[1])).toBeGreaterThanOrEqual(36); }
  });
  it('shows on both words which one is taken whenever motion is set, and keeps telling the styles and the drawing', () => {
    const set = main.match(/function setMotion\(on: boolean\): void \{([\s\S]*?)\n\}/)![1]!;
    expect(set).toMatch(/moving = on;/); expect(set).toMatch(/mark\('motion', on \? 'on' : 'off'\)/); expect(set).toMatch(/document\.body\.dataset\.motion = on \? 'on' : 'off'/); expect(set).toMatch(/stale = true/);
    expect(main).toMatch(/moving: \(\) => moving, motion: setMotion/); expect(main).not.toMatch(/get\('motion'\)/);
  });
  it('keeps the numbers under the panel one height, so the buttons above never move under the pointer', () => {
    const css = source('/src/grounds/grounds.css');
    // Two lines of 13 pixels, and three of 11 on a phone.
    expect([...css.matchAll(/#readout \{ min-height: (\d+)px/g)].map((m) => Number(m[1]))).toEqual([49, 57]);
  });
  it('makes room for the open list of light switches, which would push the zones under the top bar', () => {
    const css = source('/src/grounds/grounds.css');
    expect(css).toContain('aside:has(#graphics-choices:not([hidden]) #effects[open]) #legend { display: none; }');
    // Both leave the same room for the rows round them, so neither may grow without the other.
    expect(css).toContain('(max-height: 650px)'); expect(main).toContain('innerHeight > 650'); expect(css).toMatch(/#effects\[open\] \{ max-height: calc\(100vh - 560px\); min-height: 60px;/); expect(css).toMatch(/#zones \{[^}]*max-height: max\(44px, calc\(100vh - 632px\)\)/);
  });
  it('keeps every button of the panel at least 30 pixels high, on every kind of screen', () => {
    const heights = [...source('/src/grounds/grounds.css').matchAll(/#graphics-choices button \{([^}]*)\}/g)].flatMap((m) => [...m[1]!.matchAll(/min-height: (\d+)px/g)].map((n) => Number(n[1])));
    expect(heights.length).toBeGreaterThan(0); for (const high of heights) expect(high).toBeGreaterThanOrEqual(30);
  });
  it('starts with these choices before the grounds are built, and leaves every press on them to the one module', () => {
    expect(main).toMatch(/choices = openChoices\(location\.search, \{ touch, calm \}\)/);
    expect(main).toMatch(/let \{ motion: moving, animals, guests, crowd \} = choices\.start;/);
    // After that only the one function of each choice changes it, so nothing overrules what the page started with.
    for (const name of ['moving', 'animals', 'guests', 'crowd']) expect(main.match(new RegExp(`(?<![\\w.])${name} = `, 'g')), name).toHaveLength(1);
    expect(main.indexOf('choices.start')).toBeLessThan(main.indexOf('new World('));
    expect(main).toMatch(/new World\(canvas, map, touch, animals,/);
    expect(main).toMatch(/choices\.listen\(\{/);
    expect(main).not.toMatch(/graphicsAsked|address\.motion|get\('motion'\)\.addEventListener|get\(`(animals|guests|crowd)-/);
  });
});
