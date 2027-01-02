import { describe, expect, it } from 'vitest';
import { LOOK_LABELS } from '../../../src/labels.ts';
import { StandPanel } from '../../../src/day/stand-panel.ts';
import { DayController } from '../../../src/day/controller.ts';
import { clampView, easeView, pixelOf, turnView, zoomView } from '../../../src/grounds/camera.ts';
import type { Screen, View } from '../../../src/grounds/camera.ts';
import { INSIDES, outOf, roomOn, roomsOf } from '../../../src/grounds/insides-plan.ts';
import { LookIn, fitView } from '../../../src/grounds/look-in.ts';
import type { Free } from '../../../src/grounds/look-in.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { Live, LivePage } from '../live-dom.ts';
import { map } from '../crowd/grounds.ts';

const rooms = roomsOf(map), cam = STYLE.camera, FAR: View = { x: 0, z: 0, height: 500, turn: 2 };
const SCREENS: [string, Screen, Free][] = [['a desk', { width: 1366, height: 820 }, { left: 350, top: 76, right: 1170, bottom: 750 }], ['a phone', { width: 390, height: 844 }, { left: 0, top: 176, right: 390, bottom: 590 }]];
const aspect = (s: Screen): number => s.width / s.height, keep = (v: View, s: Screen): View => clampView(v, { width: map.bounds.frame.width, height: map.bounds.frame.height, aspect: aspect(s) }, cam);

describe('a look inside', () => {
  for (const [name, screen, free] of SCREENS) it(`fits every building to what is free of ${name}, with its roof off`, () => {
    rooms.forEach((r, k) => {
      for (const turn of [0, 1, 2, 3]) {
        const look = new LookIn(rooms), goal = keep(fitView(r, { ...FAR, turn }, free, screen, cam), screen);
        for (const p of r.ring) for (const y of [0, r.cut]) { const [u, v] = outOf(p, r.box), [x, t] = pixelOf(goal, [u, y, v], screen, cam); expect(x, r.id).toBeGreaterThanOrEqual(free.left); expect(x, r.id).toBeLessThanOrEqual(free.right); expect(t, r.id).toBeGreaterThanOrEqual(free.top); expect(t, r.id).toBeLessThanOrEqual(free.bottom); }
        look.open(r.id, FAR, goal, aspect(screen)); look.watch(goal, goal, aspect(screen));
        expect(look.at(null)).toBe(r.id);
        // Whatever was open before, this one comes off and no other.
        for (const was of [-1, k, (k + 1) % rooms.length]) expect(roomOn(rooms, goal, aspect(screen), was, look.ask)).toBe(k);
      }
    });
  });

  it('opens on the way there, and the other way of closing brings back the view from before', () => {
    const [, screen, free] = SCREENS[1]!, r = rooms.find((q) => q.id === 'long-stable-complex')!, k = rooms.indexOf(r), look = new LookIn(rooms), a = aspect(screen), before: View = { ...FAR, x: 20 }, goal = keep(fitView(r, before, free, screen, cam), screen);
    // It is far too long for the height where roofs open by themselves.
    expect(goal.height * a).toBeGreaterThan(INSIDES.shut);
    look.open(r.id, before, goal, a);
    expect(roomOn(rooms, before, a, -1, look.ask)).toBe(-1);
    let view = before;
    for (let i = 0; i < 60; i++) { view = easeView(view, goal, 0.2); look.watch(view, goal, a); }
    expect(roomOn(rooms, view, a, -1, look.ask)).toBe(k);
    expect(look.close(r.id)).toEqual(before); expect(look.at(r.id)).toBe(null);
    expect(roomOn(rooms, view, a, k, look.ask)).toBe(-1);
  });

  it('lets go when the player zooms out or moves away, and not for a small move or a turn', () => {
    for (const [, screen, free] of SCREENS) for (const r of rooms) {
      const a = aspect(screen), goal = keep(fitView(r, FAR, free, screen, cam), screen), after = (to: View): string | null => { const look = new LookIn(rooms); look.open(r.id, FAR, goal, a); look.watch(to, to, a); return look.at(null); };
      expect(after({ ...goal, x: goal.x + 3 })).toBe(r.id); expect(after(turnView(goal, 1))).toBe(r.id); expect(after({ ...goal, height: goal.height * 0.5 })).toBe(r.id);
      expect(after(zoomView(goal, cam.zoomStep, { width: 9000, height: 9000, aspect: a }, cam))).toBe(null);
      expect(after({ ...goal, x: goal.x + 400 })).toBe(null);
    }
  });

  it('closes a roof that opened by itself and leaves the view, until the player comes back to it', () => {
    const look = new LookIn(rooms), r = rooms[6]!, close: View = { x: r.box.x, z: r.box.z, height: 60, turn: 0 };
    expect(roomOn(rooms, close, 1.6, -1, look.ask)).toBe(6); expect(look.at(r.id)).toBe(r.id);
    expect(look.close(r.id)).toBe(null); look.watch(close, close, 1.6);
    expect(look.at(r.id)).toBe(null); expect(roomOn(rooms, close, 1.6, 6, look.ask)).toBe(-1);
    const away = { ...close, height: INSIDES.shut + 1 }; look.watch(away, away, 1.6); look.watch(close, close, 1.6);
    expect(roomOn(rooms, close, 1.6, -1, look.ask)).toBe(6);
  });

  it('goes from one building to another with one roof off at a time', () => {
    const [, screen, free] = SCREENS[0]!, look = new LookIn(rooms), a = aspect(screen), [one, two] = [rooms[0]!, rooms[8]!], there = fitView(one, FAR, free, screen, cam), next = fitView(two, there, free, screen, cam);
    look.open(one.id, FAR, there, a); look.open(two.id, there, next, a);
    expect(look.at(one.id)).toBe(two.id); expect(roomOn(rooms, next, a, 0, look.ask)).toBe(8); expect(look.close(two.id)).toEqual(there);
  });
});

describe('the button in the panel', () => {
  const setUp = () => {
    const page = new LivePage(), heard: string[] = [], day = new DayController({ ...DEFAULT_SETTINGS, start: 'today' });
    day.open(3);
    const panel = new StandPanel(day, () => {}, (id) => heard.push(id)), body = panel.body as unknown as Live;
    return { page, panel, heard, button: () => body.querySelector('[data-look]') as Live | undefined, body };
  };
  it('is there for every building whose roof comes off, and for no other', () => {
    const { panel, button } = setUp(), opens = new Set(rooms.map((r) => r.id));
    for (const b of map.buildings) { panel.show({ kind: 'hall', building: b.id }); expect(!!button(), b.id).toBe(opens.has(b.id)); }
    panel.show({ kind: 'stand', id: 0 }); expect(button()).toBeUndefined();
  });
  it('is a real button that asks for its own building and tells whether the roof is off', () => {
    const { panel, button, heard, body } = setUp();
    for (const r of rooms) { panel.show({ kind: 'hall', building: r.id }); button()!.press(); expect(heard.at(-1)).toBe(r.id); }
    expect(heard).toHaveLength(rooms.length);
    const id = rooms.at(-1)!.id, state = (): unknown[] => [button()!.tag, button()!.attributes.get('type'), button()!.textContent, button()!.attributes.get('aria-expanded'), body.classes.has('looking')];
    expect(state()).toEqual(['button', 'button', LOOK_LABELS.open, 'false', false]);
    panel.tellOpen(id); expect(state()).toEqual(['button', 'button', LOOK_LABELS.close, 'true', true]);
    // The roof of another building is not this one's.
    panel.tellOpen(rooms[0]!.id); expect(state()).toEqual(['button', 'button', LOOK_LABELS.open, 'false', false]);
    panel.show({ kind: 'hall', building: rooms[0]!.id }); expect(button()!.textContent).toBe(LOOK_LABELS.close);
  });
  it('keeps the keyboard when the panel is written anew', () => {
    const { page, panel, button } = setUp();
    panel.show({ kind: 'hall', building: rooms[0]!.id }); button()!.press(); panel.show({ kind: 'hall', building: rooms[0]!.id });
    expect(page.active).toBe(button());
  });
});
