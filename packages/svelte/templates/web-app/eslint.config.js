// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/*
 * Type-checked rules are on. They are the reason this config exists: the ones
 * that matter to a streaming app — no-floating-promises, no-misused-promises —
 * cannot be expressed without types, and a dropped await on `connect` or
 * `disconnect` leaves the transport in a state the UI does not show.
 */
export default tseslint.config(
  { ignores: ['build/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...svelte.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        // eslint.config.js and scripts/ are outside tsconfig's include, so they are linted from
        // the default project rather than failing to resolve.
        projectService: {
          allowDefaultProject: [
            'eslint.config.js',
            'svelte.config.js',
            'scripts/*.mjs',
          ],
        },
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.svelte'],
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
