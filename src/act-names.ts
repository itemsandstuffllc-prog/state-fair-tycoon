// Only the list of acts is imported. The notes in the file are left out of the build.
import { acts } from '../assets/data/ohio/acts.json';
import data from './plan/plan.json';

/**
 * What a concert act is called: its parody name, or its invented one where it has none. `actNames` in plan.json is the one place that says which of the two
 * the game shows, "parody" or "invented".
 */
export function actName(id: string, kind: string = data.actNames): string {
  const act = acts.find((a) => a.id === id);
  if (!act) throw new Error(`no name for the act ${id}`);
  return kind === 'parody' && act.parody !== '' ? act.parody : act.invented;
}
