import { describe, expect, it } from 'vitest';
import { CREDITS } from '../../src/credits.ts';

describe('the credits', () => {
  it('name the golf cart, its maker, its license and what was changed', () => {
    const cart = CREDITS.find((c) => c.what === 'Golf cart')!;
    expect(cart.text).toContain('Eric Wilson');
    expect(cart.text).toContain('Creative Commons Attribution 3.0');
    expect(cart.text).toMatch(/recolored/);
  });
  it('name the animals and their license', () => { expect(CREDITS.find((c) => c.what === 'Farm animals')!.text).toContain('CC0'); });
  it('use plain sentences with no long dashes', () => { for (const c of CREDITS) expect(c.text).not.toMatch(/[\u2013\u2014]/); });
});
