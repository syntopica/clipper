import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
import { createNodeConfig } from '@syntopica/eslint-config/node'

export default [
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createNodeConfig(),
  ...createCodeQualityConfig(),
  { ignores: ['coverage/**', 'dist/**'] },
  {
    files: ['**/*.ts'],
    // The presets report these as warnings, which eslint-suppressions.json
    // cannot freeze. As errors the existing debt is frozen and new debt fails.
    rules: {
      complexity: 'error',
      'max-lines-per-function': 'error',
      'max-params': 'error',
      'promise/prefer-await-to-callbacks': 'error',
      'promise/prefer-await-to-then': 'error',
      'security/detect-non-literal-fs-filename': 'error',
      'security/detect-non-literal-regexp': 'error',
      'security/detect-possible-timing-attacks': 'error',
      'sonarjs/no-duplicate-string': 'error',
    },
  },
  {
    files: ['**/*.mjs'],
    rules: { 'security/detect-non-literal-fs-filename': 'error' },
  },
]
