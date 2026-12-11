import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // demo/ 는 참고용 데모라 린트하지 않는다 (TRD FE21)
  globalIgnores(['dist', 'coverage', 'demo', 'public/mockServiceWorker.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      // 컴포넌트에서 fetch 를 직접 부르지 않는다. API 호출은 src/api/ 의 쿼리 훅으로만 (CLAUDE.md)
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'API 호출은 src/api/ 의 쿼리 훅으로만 한다.' },
      ],
    },
  },
  {
    files: ['src/api/client.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
  prettier,
]);
