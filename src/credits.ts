/** One line of the credits: what was used, and who made it, where it came from, its license and what was changed. */
export interface Credit { what: string; text: string }

/** The things in the game that someone else made and that ask for a credit, or have earned one. The full notices are in THIRD-PARTY-NOTICES.md. */
export const CREDITS: readonly Credit[] = [
  { what: 'Golf cart', text: '"Golf cart" by Eric Wilson, from Poly Pizza (poly.pizza/m/cHsYy--qKC0). License: Creative Commons Attribution 3.0, CC BY 3.0 (creativecommons.org/licenses/by/3.0). We scaled and recolored it.' },
  { what: 'Farm animals', text: 'Cow, pig, sheep, horse and llama from the free Farm Animal Pack by Quaternius (quaternius.com). License: CC0, free for any use. We scaled and recolored them and set them in still poses.' },
];

/** Fills the credits panel of a page and lets its button open it. */
export function setUpCredits(button: HTMLElement, panel: HTMLDialogElement): void {
  const list = panel.querySelector('dl')!;
  list.replaceChildren(...CREDITS.flatMap(({ what, text }) => { const name = document.createElement('dt'), words = document.createElement('dd'); name.textContent = what; words.textContent = text; return [name, words]; }));
  button.addEventListener('click', () => panel.showModal());
  // A tap on the dark ground round the panel closes it too.
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });
}
