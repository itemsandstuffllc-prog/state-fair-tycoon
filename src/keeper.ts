/**
 * The one place in the app that touches the browser's storage. It keeps a choice of the player about how a page behaves, under a name, between visits.
 * Nothing of a fair is kept here: the seed, the plan and every order live in the address, so the same address plays the same fair for anybody.
 */

/** A place that keeps one choice of the player between visits. It may hold nothing, and it never fails. */
export interface Keeper { read(): string | null; write(value: string): void }

/** The browser's own place for the choice with this name. Where the browser has none or refuses, nothing is kept and nothing fails. */
export function browserKeeper(name: string): Keeper {
  return {
    read: () => { try { return localStorage.getItem(name); } catch { return null; } },
    write: (value) => { try { localStorage.setItem(name, value); } catch { /* Not kept: the choice holds for this visit. */ } },
  };
}
