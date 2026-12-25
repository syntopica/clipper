import { readFileSync } from 'node:fs'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    DEFUDDLE_VERSION: JSON.stringify(
      JSON.parse(readFileSync('node_modules/defuddle/package.json', 'utf8'))
        .version,
    ),
  },
  test: {
    reporters: [
      ...configDefaults.reporters,
      '@syntopica/test-quality/slow-tests',
    ],
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      thresholds: { statements: 78, branches: 74, functions: 74, lines: 79 },
    },
  },
})
