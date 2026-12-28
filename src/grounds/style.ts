import motion from './motion.json';
import stands from './stands.json';
import data from './style.json';

/** How a kind of building is drawn. Bands colour the wall from the ground up, each to its own height. */
export interface Mass {
  height: number; roof: 'flat' | 'gable' | 'gambrel' | 'arch'; rise: number; over: number; wall: string; cap: string;
  bands?: [number, string][]; panes?: { low: number; high: number; wide: number; every: number } | null; trim?: string; doors?: string; vents?: string;
}

/** Every measure and colour of the grounds view. The numbers live in style.json. */
export const STYLE = data;

/** How fast things move. The numbers live in motion.json: times in seconds, speeds in metres a second. */
export const MOTION = motion;

/** What food stands are made of: types, signs, colours and grades. */
export const STANDS = stands;

/** The style for a building: its kind first, then what its look changes. */
export function massOf(kind: string, look?: string): Mass {
  const kinds = data.kinds as unknown as Record<string, Mass>, looks = data.looks as unknown as Record<string, Partial<Mass>>;
  return { ...(kinds[kind] ?? kinds.other!), ...(look ? looks[look] : undefined) };
}
