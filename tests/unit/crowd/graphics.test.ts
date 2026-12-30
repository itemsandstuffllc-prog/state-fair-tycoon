import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHOICES, graphicsAsked, guestSetting, panelOpen, peopleSetting } from '../../../src/crowd/address.ts';
import { CROWD } from '../../../src/crowd/settings.ts';
import { readAddress } from '../../../src/grounds/camera.ts';

const page = readFileSync(new URL('../../../grounds.html', import.meta.url), 'utf8');

describe('the Settings panel', () => {
  it('shows what the address asks for', () => {
    for (const animals of CHOICES.animals) expect(graphicsAsked(`?animals=${animals}`, false).animals).toBe(animals);
    for (const guests of CHOICES.guests) expect(graphicsAsked(`?guests=${guests}`, false).guests).toBe(guests);
    for (const crowd of CHOICES.crowd) for (const touch of [true, false]) expect(graphicsAsked(`?people=${crowd}`, touch).crowd).toBe(crowd);
    expect(graphicsAsked('?people=none&guests=code&animals=modeled', false)).toEqual({ animals: 'modeled', guests: 'code', crowd: 'none' });
  });
  it('shows what the device starts with when the address says nothing, or nonsense', () => {
    for (const query of ['', '?people=9&guests=x&animals=constructor', '?day=4']) {
      expect(graphicsAsked(query, false)).toEqual({ animals: 'realistic', guests: 'realistic', crowd: CROWD.level.desktop });
      expect(graphicsAsked(query, true)).toEqual({ animals: 'realistic', guests: 'realistic', crowd: CROWD.level.touch });
    }
  });
  it('offers just the settings that the code has, each with a button that says its state', () => {
    expect([...CHOICES.crowd]).toEqual(Object.keys(CROWD.levels));
    // Each choice is one the address could ask for as well, so a press and an address end up at the same setting.
    for (const c of CHOICES.crowd) expect(peopleSetting(`?people=${c}`)).toBe(c);
    for (const c of CHOICES.guests) expect(guestSetting(`?guests=${c}`)).toBe(c);
    for (const c of CHOICES.animals) expect(readAddress(`?animals=${c}`).animals).toBe(c);
    for (const [group, values] of Object.entries(CHOICES)) {
      expect(page).toMatch(new RegExp(`role="group" aria-labelledby="${group}-title"`));
      for (const value of values) expect(page).toMatch(new RegExp(`<button id="${group}-${value}" type="button" aria-pressed="(true|false)">`));
    }
    expect(page).toMatch(/<button id="graphics-open" type="button" aria-expanded="false" aria-controls="graphics-choices">/);
  });
  it('starts open on a wide screen, and closed on a narrow, low or touch screen', () => {
    expect(panelOpen(1400, 900, false)).toBe(true); expect(panelOpen(1280, 720, false)).toBe(true);
    for (const [w, h, touch] of [[390, 844, true], [390, 844, false], [900, 1000, false], [1400, 900, true], [844, 390, true], [1400, 500, false]] as const) expect(panelOpen(w, h, touch)).toBe(false);
  });
});
