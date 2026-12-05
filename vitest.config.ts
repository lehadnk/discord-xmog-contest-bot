import {defineConfig} from 'vitest/config';

// Unit + fast DB tests (in-memory SQLite). No Docker required.
export default defineConfig({
    test: {
        include: ['test/unit/**/*.test.ts'],
        globals: true,
        setupFiles: ['test/helpers/env.ts'],
        environment: 'node',
    },
});
