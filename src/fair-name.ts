// Only this one list is imported. The rest of the file holds real names, and the build leaves out what is not imported.
import { fair_names } from '../assets/data/ohio/names.json';

/** The fair's display name: the one marked as recommended in the names file. */
export function fairName(names: readonly { name: string; recommended: boolean }[] = fair_names): string {
  const chosen = names.find((n) => n.recommended);
  if (!chosen) throw new Error('no fair name is marked as recommended');
  return chosen.name;
}
