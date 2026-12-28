import type { Table } from './lab.ts';

/** A table as CSV text, quoted where it has to be. */
export const toCsv = (t: Pick<Table, 'columns' | 'rows'>): string => [t.columns, ...t.rows]
  .map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replaceAll('"', '""')}"` : c)).join(',')).join('\n') + '\n';
