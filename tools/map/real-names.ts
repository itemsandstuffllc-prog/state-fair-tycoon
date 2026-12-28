/** One entry of names.json's places. */
export interface PlaceName { real: string; name: string; generic?: boolean }

/** Lower case words with single spaces, so that "Main-Street" and "MAIN STREET" read the same. */
export function plainWords(text: string): string {
  return text.toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/**
 * True when a name may be shown as it is: it is marked as plain English, or the project made it up
 * and the display name is the same, as with the parcels of land.
 */
export function isOpen(place: PlaceName): boolean {
  return place.generic === true || plainWords(place.real) === plainWords(place.name);
}

/** The names that must never ship: every real place name and every map name that is not open. */
export function closedNames(places: readonly PlaceName[], mapNames: readonly string[] = []): string[] {
  const open = new Set(places.filter(isOpen).map((p) => plainWords(p.real)));
  const all = new Set([...places.map((p) => p.real), ...mapNames].map(plainWords));
  return [...all].filter((name) => name !== '' && !open.has(name));
}

/** Which of the closed names stand in a text as whole words, whatever the case and the punctuation. */
export function findNames(text: string, closed: readonly string[]): string[] {
  const words = ` ${plainWords(text)} `;
  return closed.filter((name) => words.includes(` ${name} `));
}

/** Every value under a key named nameKey, at any depth. */
export function nameKeys(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(nameKeys);
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, v]) => (key === 'nameKey' && typeof v === 'string' ? [v] : nameKeys(v)));
}
