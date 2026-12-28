import { describe, expect, it } from 'vitest';

// The source as text, by path from the repo root. The bundler reads it, so the test needs no file access of its own.
const files = Object.fromEntries(Object.entries(import.meta.glob<string>(['/src/**/*.ts', '/sim/src/**/*.ts'], { query: '?raw', import: 'default', eager: true })));

/** Every module a file asks for: static, side effect, re-export and dynamic imports. */
function importsOf(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);
}

/** The path of an import from the repo root, or null for a package or a Node module. */
function resolve(from: string, wanted: string): string | null {
  if (wanted.startsWith('@sim/')) return wanted.replace('@sim/', '/sim/src/');
  return wanted.startsWith('.') ? new URL(wanted, `http://repo${from}`).pathname : null;
}

/** Every file the app pulls in, starting from its own source, and every import that is not a file in the repo. */
function reach(): { reached: Set<string>; outside: string[] } {
  const queue = Object.keys(files).filter((f) => f.startsWith('/src/'));
  const reached = new Set(queue);
  const outside: string[] = [];
  for (const file of queue) for (const wanted of importsOf(files[file] ?? '')) {
    const path = resolve(file, wanted);
    if (path === null) outside.push(`${file} imports ${wanted}`);
    else if (!reached.has(path)) { reached.add(path); queue.push(path); }
  }
  return { reached, outside };
}

describe('what the app imports', () => {
  it('finds every kind of import', () => {
    const source = "import a from 'node:fs';\nexport { b } from './b.ts';\nimport './c.css';\nconst d = import('@sim/runners/lab.ts');\n// import 'no'";
    expect(importsOf(source)).toEqual(['node:fs', './b.ts', './c.css', '@sim/runners/lab.ts']);
  });
  it('reaches the simulation core', () => {
    expect([...reach().reached]).toContain('/sim/src/core/season.ts');
  });
  it('takes nothing from the runners, directly or through another file', () => {
    expect([...reach().reached].filter((f) => f.startsWith('/sim/src/runners'))).toEqual([]);
  });
  it('uses no Node module, and no package but three.js in the grounds and people views', () => {
    expect(reach().outside.filter((line) => !/^\/src\/(grounds|people)\/\S+ imports three(\/examples\/(jsm|fonts)\/\S+)?$/.test(line))).toEqual([]);
  });
  it('keeps the simulation out of the grounds view, and the grounds view out of the first page', () => {
    const grounds = Object.entries(files).filter(([f]) => f.startsWith('/src/grounds/')), rest = Object.entries(files).filter(([f]) => /^\/src\/[^/]+$/.test(f));
    expect(grounds.filter(([, source]) => importsOf(source).some((i) => i.startsWith('@sim/')))).toEqual([]);
    expect(rest.filter(([, source]) => importsOf(source).some((i) => i.includes('grounds/')))).toEqual([]);
  });
  it('has no outside address and no browser storage', () => {
    const app = Object.entries(files).filter(([f]) => f.startsWith('/src/'));
    for (const [file, source] of app) expect(source, file).not.toMatch(/https?:\/\/|localStorage|sessionStorage|indexedDB|document\.cookie/);
  });
});
