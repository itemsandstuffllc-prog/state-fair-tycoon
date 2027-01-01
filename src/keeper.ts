/**
 * The one place in the app that touches the browser's storage. Between visits it keeps a choice of the player about how a page behaves, under a name.
 * Nothing of a fair is kept between visits: the seed, the plan and every order live in the address, so the same address plays the same fair for anybody.
 * For as long as a tab is open it also keeps the address of its season, so that the Back button does not lose what was chosen on the page before. The designer agreed to that on December 31, 2026.
 */

/** A place that keeps one thing under a name. It may hold nothing, and it never fails. */
export interface Keeper { read(): string | null; write(value: string): void }

/** The browser's own place for the choice with this name. Where the browser has none or refuses, nothing is kept and nothing fails. */
export function browserKeeper(name: string): Keeper {
  return {
    read: () => { try { return localStorage.getItem(name); } catch { return null; } },
    write: (value) => { try { localStorage.setItem(name, value); } catch { /* Not kept: the choice holds for this visit. */ } },
  };
}

/** The same for this tab alone, until it is closed. */
export function tabKeeper(name: string): Keeper {
  return {
    read: () => { try { return sessionStorage.getItem(name); } catch { return null; } },
    write: (value) => { try { sessionStorage.setItem(name, value); } catch { /* Not kept: the address still has it. */ } },
  };
}
