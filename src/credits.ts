/** One line of the credits: what was used, and who made it, where it came from, its license and what was changed. */
export interface Credit { what: string; text: string }

/** The things in the game that someone else made and that ask for a credit, or have earned one. The full notices are in THIRD-PARTY-NOTICES.md. */
export const CREDITS: readonly Credit[] = [
  { what: 'Golf cart', text: '"Golf cart" by Eric Wilson, from Poly Pizza (poly.pizza/m/cHsYy--qKC0). License: Creative Commons Attribution 3.0, CC BY 3.0 (creativecommons.org/licenses/by/3.0). We scaled and recolored it.' },
  { what: 'Realistic animals', text: 'The realistic cattle, pigs, sheep, goats, horses, donkeys, chickens, ducks and geese are from the Microsoft Rocketbox library (github.com/microsoft/Microsoft-Rocketbox). Copyright (c) 2020 Microsoft. License: MIT. We scaled them, made their pictures smaller and changed the files into the game\'s own data.' },
  { what: 'Modeled animals', text: 'The modeled cow, pig, sheep, horse and llama are from the Farm Animal Pack by Quaternius (quaternius.com). License: CC0 1.0, free for any use. We scaled and recolored them.' },
  { what: 'How the animals move, and the rabbit', text: '"Low-Poly Animated Farm Animals" by Code-Built Props (leftitrunning.itch.io). License: CC0 1.0, free for any use. The designer bought the pack on December 28, 2026. We carried its walking, resting and calling over to the other animals\' bones. The rabbit is the pack\'s own.' },
  { what: 'People', text: 'Twenty-eight people and their movements from the Microsoft Rocketbox avatar library. Copyright (c) 2020 Microsoft. License: MIT. We thinned the models, made their pictures smaller and changed the files into the game\'s own data.' },
];

/** Fills the credits panel of a page and lets its button open it. */
export function setUpCredits(button: HTMLElement, panel: HTMLDialogElement): void {
  const list = panel.querySelector('dl')!;
  list.replaceChildren(...CREDITS.flatMap(({ what, text }) => { const name = document.createElement('dt'), words = document.createElement('dd'); name.textContent = what; words.textContent = text; return [name, words]; }));
  button.addEventListener('click', () => panel.showModal());
  // A tap on the dark ground round the panel closes it too.
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });
}
