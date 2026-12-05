import {defineConfig} from 'vitest/config';

// Integration tests: dependencies are started with testcontainers (Docker must be running).
export default defineConfig({
    test: {
        include: ['test/integration/**/*.test.ts'],
        globals: true,
        setupFiles: ['test/helpers/env.ts'],
        environment: 'node',
        testTimeout: 60_000,
        hookTimeout: 180_000, // first run pulls images
        pool: 'forks',
        fileParallelism: false,
    },
});
