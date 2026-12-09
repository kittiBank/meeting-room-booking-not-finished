import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // .env.test overrides .env → e2e always hits the separate test DB
    env: loadEnv('test', process.cwd(), ''),
    fileParallelism: false,
  },
});
