import { TUNABLES as T } from '../tunables.ts';
import type { FairState } from './types.ts';

/** Condition of one landmark, 0 to 1: full once its project is done, less while it is still neglected. */
export const landmarkCondition = (state: Pick<FairState, 'projects'>, id: 'dairy' | 'chairlift' | 'park'): number =>
  (state.projects.includes(id) ? 1 : T.grounds.neglected);
