import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // The admin panel never reaches the public bundle: nothing outside src/admin may import it...
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/admin/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)admin(/|$)',
              message:
                'src/admin is a separate chunk: only app/lazyPages.ts may load it (dynamic import).',
            },
          ],
        },
      ],
    },
  },
  {
    // ...except through one lazy line in app/lazyPages.ts.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/admin/**', 'src/app/lazyPages.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression[source.value=/(^|\\/)admin(\\/|$)/]',
          message: 'src/admin is a separate chunk: only app/lazyPages.ts may load it.',
        },
      ],
    },
  },
  prettier,
])
