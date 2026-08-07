import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // better-sqlite3 is synchronous and each file owns its own database, so
    // files can run in parallel but tests within a file must not.
    sequence: { concurrent: false },
  },
});
