/// <reference types="node" />
// Writes src/grounds/map.json from the source map and the names file. With --check it reads dist/ instead and fails if a real name is in it.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { makeGameMap } from './game-map.ts';
import { closedNames, findNames, nameKeys, plainWords } from './real-names.ts';

const root = new URL('../../', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const source = read('assets/data/ohio/map.json');
const names = read('assets/data/ohio/names.json');
// Places and rides both carry a real name beside the invented one. Rides from the run-down set are invented outright and have none.
const plain = new Set<string>((names.plain_words?.words ?? []).map(plainWords));
const closed = closedNames([...names.places, ...names.rides.filter((ride: { real?: string }) => typeof ride.real === 'string')], nameKeys(source)).filter((name) => !plain.has(name));

/** Stops with an error if a text holds a real name. */
function check(file: string, text: string): void {
  const found = findNames(text, closed);
  if (found.length === 0) return;
  console.error(`${file} holds real names: ${found.join(', ')}`);
  process.exit(1);
}

if (process.argv.includes('--check')) {
  const files = readdirSync(new URL('dist/', root), { recursive: true, encoding: 'utf8' }).filter((f) => /\.(html|js|css|json)$/.test(f));
  for (const file of files) check(`dist/${file}`, readFileSync(new URL(`dist/${file}`, root), 'utf8'));
  console.log(`No real place or ride name in ${files.length} built files.`);
} else {
  // The ways to the halls go round what the page's own layout puts on the ground. That code takes its data files in without saying what they are, as its bundler lets it.
  registerHooks({ load: (url, context, next) => (url.endsWith('.json') ? { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}`, shortCircuit: true } : next(url, context)) });
  const { withHallPaths } = await import('./hall-paths.ts'), { withGateStands } = await import('./gate-stands.ts'), { readMap } = await import('../../src/grounds/map.ts');
  const text = `${JSON.stringify(withHallPaths(withGateStands(readMap(makeGameMap(source, names, read('tools/map/looks.json'), read('tools/map/signs.json'), read('tools/map/closer.json'))))))}\n`;
  check('the game map', text);
  writeFileSync(new URL('src/grounds/map.json', root), text);
  console.log(`src/grounds/map.json written, ${(text.length / 1024).toFixed(0)} kB.`);
}
