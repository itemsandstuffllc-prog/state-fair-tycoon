import { describe, expect, it } from 'vitest';
import { clampView, easeView, groundAt, headingOf, panView, pixelOf, readAddress, turnView, wholeHeight, zoomView } from '../../../src/grounds/camera.ts';
import type { View } from '../../../src/grounds/camera.ts';

const s = { pitch: 40, heading: 28, closest: 24, zoomStep: 1.5, edge: 0.1 };
const limits = { width: 1000, height: 1800, aspect: 1.6 }, screen = { width: 1280, height: 800 };
const view: View = { x: 10, z: -20, height: 100, turn: 0 };

describe('the camera', () => {
  it('turns by quarter turns and comes back round', () => {
    expect(headingOf(turnView(view, 1), s) - headingOf(view, s)).toBeCloseTo(Math.PI / 2);
    expect(Math.sin(headingOf(turnView(view, 4), s))).toBeCloseTo(Math.sin(headingOf(view, s)));
  });
  it('shows every corner of the grounds from all four sides when zoomed right out, on a desk or a phone', () => {
    for (const size of [screen, { width: 390, height: 844 }]) for (const turn of [0, 1, 2, 3]) {
      const l = { ...limits, aspect: size.width / size.height }, far = clampView({ x: 400, z: 700, height: 1e6, turn }, l, s);
      expect([far.x, far.z]).toEqual([0, 0].map((n) => expect.closeTo(n, 9)));
      for (const x of [-500, 500]) for (const z of [-900, 900]) {
        const [px, py] = pixelOf(far, [x, 0, z], size, s);
        expect(px).toBeGreaterThan(0); expect(px).toBeLessThan(size.width); expect(py).toBeGreaterThan(0); expect(py).toBeLessThan(size.height);
      }
    }
  });
  it('cannot leave the grounds or pass the zoom limits', () => {
    expect(clampView({ ...view, x: 9999, z: -9999 }, limits, s)).toMatchObject({ x: 500, z: -900 });
    expect(clampView({ ...view, height: 1 }, limits, s).height).toBe(24);
    expect(clampView({ ...view, height: 1e6 }, limits, s).height).toBe(wholeHeight(limits, s));
    expect(zoomView(view, 1e-6, limits, s).height).toBe(24);
  });
  it('finds the ground under a pixel and the pixel over the ground', () => {
    for (const turn of [0, 1, 2, 3]) {
      const v = { ...view, turn }, [x, z] = groundAt(v, [300, 650], screen, s), back = pixelOf(v, [x, 0, z], screen, s);
      expect(back[0]).toBeCloseTo(300); expect(back[1]).toBeCloseTo(650);
    }
    expect(pixelOf(view, [10, 5, -20], screen, s)[1]).toBeLessThan(400);
  });
  it('keeps the ground under the finger while dragging and under the pointer while zooming', () => {
    const v = { ...view, turn: 3 }, held = groundAt(v, [200, 200], screen, s), dragged = panView(v, 90, -40, screen, s), zoomed = zoomView(v, 0.5, limits, s, [200, 200], screen);
    groundAt(dragged, [290, 160], screen, s).forEach((n, i) => expect(n).toBeCloseTo(held[i]!));
    groundAt(zoomed, [200, 200], screen, s).forEach((n, i) => expect(n).toBeCloseTo(held[i]!));
    expect(zoomed.height).toBe(50);
  });
  it('eases toward its goal and lands on it exactly', () => {
    const goal = { x: 300, z: 40, height: 400, turn: 2 };
    let now = view;
    for (let i = 0; i < 80 && now !== goal; i++) now = easeView(now, goal, 0.2);
    expect(now).toBe(goal);
  });
  it('reads a view from the address and passes over what makes no sense', () => {
    expect(readAddress('?at=488,1620&height=90&turn=2&night=1')).toEqual({ at: [488, 1620], height: 90, turn: 2, night: true });
    expect(readAddress('?at=488&height=-4&turn=1.5&night=yes')).toEqual({ night: false });
    expect(readAddress('?motion=0&time=12.5')).toEqual({ night: false, motion: false, time: 12.5 });
    expect(readAddress('?motion=yes&time=-1')).toEqual({ night: false });
  });
});
