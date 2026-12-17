import { defineConfig } from 'oxfmt';

import config from '@gossi/config-oxfmt';

/**
 * oxfmt formats everything it parses except `gjs`/`gts`, which stay formatted
 * by Prettier through ESLint (see `eslint.config.js`). `.gitignore` and
 * `.prettierignore` are honored natively; these are the app's own additions.
 */
export default defineConfig({
  ...config,
  ignorePatterns: [
    // Tina-managed content and translations — not machine-formatted territory
    'content/',
    'translations/',
    // build output and generated code (admin bundle, tina client, vendored types)
    'public/',
    'tina/',
    'types/'
  ]
});
