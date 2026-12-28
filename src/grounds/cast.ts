import cast from './cast.json';

// Which bodies play which animals. The lists live in cast.json. Nothing here needs a browser.

/** The settings under which the animals are alive. */
export type LivingSetting = 'realistic' | 'modeled';
/** A body and which of its looks it wears, and how often it is picked against the others. */
export interface Role { body: string; look: number; share: number }
/** The bodies that play a kind. A few in a pen may be another one, by a share of all, but never more than most. */
export interface Company { bodies: Role[]; few?: Role & { most: number } }
/** Who plays in one pen: most are the first, and the rest the second. */
export interface Actors { main: Role; other: Role; few?: Company['few'] }

const ALL = cast as unknown as Record<LivingSetting, Record<string, Company>>;

/** The bodies that play a kind of animal under a setting. The modeled set lacks some kinds, and those are played by the realistic ones. */
export const companyOf = (kind: string, setting: LivingSetting): Company => ALL[setting][kind] ?? ALL.realistic[kind]!;

/** Picks one of a list by its share. */
function pick(list: readonly Role[], at: number): Role {
  let left = at * list.reduce((n, r) => n + r.share, 0);
  for (const r of list) if ((left -= r.share) < 0) return r;
  return list.at(-1)!;
}

/** Picks who plays in one pen: one body or look, and by chance a second one beside it. */
export function actorsOf(kind: string, setting: LivingSetting, twoLooks: number, next: () => number): Actors {
  const { bodies, few } = companyOf(kind, setting), main = pick(bodies, next()), rest = bodies.filter((r) => r !== main), second = next(), other = pick(rest.length ? rest : bodies, next());
  return { main, other: second < twoLooks ? other : main, ...(few ? { few } : {}) };
}

/** Picks the body and look of one animal, when so many rare ones are in the pen already. */
export function actorOf({ main, other, few }: Actors, already: number, next: () => number): { body: string; look: number; rare: boolean } {
  const luck = next(), common = next() < 0.6 ? main : other, rare = few !== undefined && already < few.most && luck < few.share, { body, look } = rare ? few : common;
  return { body, look, rare };
}
