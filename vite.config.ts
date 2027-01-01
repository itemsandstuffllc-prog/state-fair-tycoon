// npm run build writes a static site to dist/. Vitest reads the test block.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works from any folder on any host.
  base: './',
  publicDir: false,
  // The one way into the simulation. It stays in sim/ as its own package.
  resolve: { alias: { '@sim': fileURLToPath(new URL('./sim/src', import.meta.url)) } },
  // Only the game's pages are scanned, not the other pages in the repo.
  optimizeDeps: { entries: ['index.html', 'grounds.html', 'plan.html', 'people.html'] },
  build: {
    // three.js alone is about this big. It is needed whole, so a warning would tell nothing new.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: ['index.html', 'grounds.html', 'plan.html', 'people.html'],
      // The simulation is a file of its own, so the check for real names can tell its data from the rest.
      output: { codeSplitting: { groups: [{ name: 'sim', test: /\/sim\/src\// }] } },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // Many tests play whole days and seasons. On a busy machine those run past the usual five seconds, and the limit holds nothing about the game.
    testTimeout: 30_000,
    // The saved cache does not notice new files, so the import check would miss them.
    fsModuleCache: false,
  },
});
