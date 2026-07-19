import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['./src/tests/env.setup.ts', './src/tests/setup.ts'],
    testTimeout: 30000,
  },
});
