import { describe, expect, it } from 'vitest';
import { CREDITS } from '../../src/credits.ts';

describe('the credits', () => {
  it('name the golf cart, its maker, its license and what was changed', () => {
    const cart = CREDITS.find((c) => c.what === 'Golf cart')!;
    expect(cart.text).toContain('Eric Wilson');
    expect(cart.text).toContain('Creative Commons Attribution 3.0');
    expect(cart.text).toMatch(/recolored/);
  });
  it('name each maker of the animals, with the license and what was taken', () => {
    const of = (what: string): string => CREDITS.find((c) => c.what === what)!.text;
    for (const word of ['Microsoft Rocketbox', 'Copyright (c) 2020 Microsoft', 'MIT']) expect(of('Realistic animals')).toContain(word);
    for (const word of ['Quaternius', 'CC0']) expect(of('Modeled animals')).toContain(word);
    for (const word of ['Low-Poly Animated Farm Animals', 'Code-Built Props', 'CC0', 'December 28, 2026', 'rabbit']) expect(of('How the animals move, and the rabbit')).toContain(word);
  });
  it('name the people, their maker and their license', () => { const text = CREDITS.find((c) => c.what === 'People')!.text; for (const word of ['Microsoft Rocketbox', 'Copyright (c) 2020 Microsoft', 'MIT']) expect(text).toContain(word); });
  it('use plain sentences with no long dashes', () => { for (const c of CREDITS) expect(c.text).not.toMatch(/[\u2013\u2014]/); });
});
