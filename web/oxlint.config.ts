import node from '@gossi/config-oxlint/node';
import { defineConfig } from 'oxlint';

import { rules as boundariesRules, settings as boundariesSettings } from './boundaries.config.js';

// oxlint.config.ts is outside the tsconfig program, tsgolint sees
// `import.meta.dirname` as error-typed without @types/node in scope
// oxlint-disable-next-line typescript/no-unsafe-argument
const config = node(import.meta.dirname);

/**
 * The ox half of the hybrid toolchain (see `eslint.config.js`): oxlint owns
 * everything it can parse — js, ts, json — while ESLint keeps the `gts`
 * template-tag files. oxlint skips `gts` silently by extension, so the two
 * halves are disjoint.
 */
export default defineConfig({
  ...config,

  // The presets ship ignorePatterns, but oxlint does not merge them through
  // `extends`, so the full list lives here (mirrors the ESLint ignores plus
  // the unformatted generated trees).
  ignorePatterns: [...(config.ignorePatterns ?? []), 'public/admin', 'types', 'tina'],

  // Architectural boundaries run here on the `ts` files as a JS plugin
  // (https://www.jsboundaries.dev/docs/guides/oxlint-integration/); the same
  // shared definitions run in `eslint.config.js` for the `gts` files.
  jsPlugins: ['eslint-plugin-boundaries'],
  settings: boundariesSettings,

  rules: {
    ...config.rules,
    // the app deliberately nests helpers in render paths and closures; the
    // ESLint side turns this rule off for `gts` for the same reason
    'unicorn/consistent-function-scoping': 'off'
  },

  overrides: [
    ...(config.overrides ?? []),
    // the node config sets env `node` globally; the app directories are browser land
    {
      files: ['{src,tests}/**'],
      env: { browser: true }
    },
    {
      files: ['{src,tests}/**'],
      rules: boundariesRules
    },
    {
      files: ['**/*.ts'],
      rules: {
        // tsc reports unknown names and duplicate identifiers itself; the
        // core ESLint rules misfire on TS (type and value live in separate
        // declaration spaces — `const Category` + `type Category` is legal)
        'no-redeclare': 'off',
        'no-undef': 'off'
      }
    }
  ]
});
