import ember from '@gossi/config-eslint/ember';
import oxlintMigration from '@gossi/config-eslint/oxlint-migration';
import boundaries from 'eslint-plugin-boundaries';
import { defineConfig } from 'eslint/config';

import { rules as boundariesRules, settings as boundariesSettings } from './boundaries.config.js';

/**
 * Hybrid toolchain: oxlint + oxfmt own everything they parse (`oxlint.config.ts`,
 * `oxfmt.config.ts`); ESLint is the fallback for exactly what they cannot parse
 * yet — the `gts` template-tag files — and formats them through Prettier
 * (`eslint --fix`). `oxlintMigration` globally ignores the extensions oxlint
 * owns; the `files` scopes below AND with everything the `ember` facade
 * extends, so its js/ts parts resolve to nothing and only the gts behavior
 * stays effective. When oxlint parses `gts`, this file collapses to oxlint
 * alone.
 */
export default defineConfig([
  {
    name: 'app/ignores',
    ignores: ['public/admin', 'types', 'tina']
  },
  ...oxlintMigration,
  {
    name: 'app/gts',
    files: ['**/*.gts'],
    extends: [ember(import.meta.dirname)],
    rules: {
      'unicorn/consistent-function-scoping': 'off',
      'unicorn/consistent-class-member-order': 'off',
      // Both rules rewrite `if (obj[key])` existence checks to
      // `Object.hasOwn(obj, key)` — which throws on Glimmer's NamedArgsProxy
      // (no real property descriptors; see getParam in dance-oh-mat/dance-mix)
      // and changes truthiness semantics (null/0-valued entries slip through).
      'prefer-object-has-own': 'off',
      'unicorn/no-computed-property-existence-check': 'off',
      // the tester forms are app-level wrappers around `<Form>` and forward the
      // native form events as component arguments, same as `Form` itself; the
      // shared preset ignores `Form`/`Pagination` — this extends that list
      // (rule options are replaced, not merged, so re-declare the shared ones).
      // Ported from the old `.template-lintrc` `no-passed-in-event-handlers` config.
      'ember/template-no-passed-in-event-handlers': [
        'error',
        {
          ignore: {
            Form: ['submit', 'reset'],
            Pagination: ['change'],
            RoutineTesterForm: ['submit', 'reset'],
            TrainingTesterForm: ['submit', 'reset']
          }
        }
      ]
    }
  },
  {
    // The `ts` side of the boundary checks runs in `oxlint.config.ts` (JS
    // plugin); this block keeps the same policies alive for the `gts` files.
    name: 'app/boundaries',
    files: ['{src,tests}/**/*.gts'],
    plugins: { boundaries },
    settings: boundariesSettings,
    rules: boundariesRules
  }
]);
