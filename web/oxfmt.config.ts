import { defineConfig } from 'oxfmt';

import config from '@gossi/config-oxfmt';

/**
 * oxfmt formats everything it parses except `gjs`/`gts`, which stay formatted
 * by Prettier through ESLint (see `eslint.config.js`). `.gitignore` and
 * `.prettierignore` are honored natively; these are the app's own additions.
 */
export default defineConfig({
  ...config,
  ignorePatterns: ['translations/', 'public/', 'types/']
});
