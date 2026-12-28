// npm run build writes a static site to dist/. Vitest reads the test block.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works from any folder on any host.
  base: './',
  publicDir: false,
  // The one way into the simulation. It stays in sim/ as its own package.
  resolve: { alias: { '@sim': new URL('./sim/src', import.meta.url).pathname } },
  // Only the game's page is scanned, not the other pages in the repo.
  optimizeDeps: { entries: ['index.html'] },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // The saved cache does not notice new files, so the import check would miss them.
    fsModuleCache: false,
  },
});
