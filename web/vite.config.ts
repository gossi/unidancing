import { ember, extensions } from '@embroider/vite';
import { fileURLToPath } from 'node:url';

import { loadTranslations } from '@ember-intl/vite';
import { babel } from '@rollup/plugin-babel';
import { playwright } from '@vitest/browser-playwright';
import { scopedCSS } from 'ember-scoped-css/vite';
import { FileSystemIconLoader } from 'unplugin-icons/loaders';
import icons from 'unplugin-icons/vite';
import { loadEnv } from 'vite';
import { emberSsg } from 'vite-ember-ssr/vite-plugin';
import { defineConfig } from 'vitest/config';

import { theemo } from '@theemo/vite';

import { vendorSveltiaAdmin } from './lib/admin/vendor';
import { createAdminRedirect } from './lib/admin/vite-plugin';
import { createContentApi, listContentEntryIds } from './lib/content/vite-plugin';

import type { UserConfig } from 'vite';

/**
 * Enumerates the routes to prerender by walking the content tree
 * (`content/` at the repo root, edited through the Sveltia admin served by
 * gatekeeper). Runs at production build time only.
 */
async function findRoutes(): Promise<string[]> {
  const contentDir = fileURLToPath(new URL('../content', import.meta.url));

  // routines live in `content/routines/<event>/`, so their ids (and route
  // models) keep the folder prefix — everything else is a flat basename.
  const routePaths = async (dir: string, prefix: string, nested = false): Promise<string[]> => {
    const ids = await listContentEntryIds(`${contentDir}/${dir}`, { nested });

    return ids.map((id) => `${prefix}/${id}`);
  };

  const arts = await routePaths('arts', 'kuenste');
  const courses = await routePaths('courses', 'courses');
  const exercises = await routePaths('exercises', 'uebungen');
  const moves = await routePaths('moves', 'moves');
  const skills = await routePaths('skills', 'fertigkeiten');
  const routines = await routePaths('routines', 'choreography/routines', true);

  return [
    'index',
    'kuenste',
    ...arts,
    'courses',
    ...courses,
    'fertigkeiten',
    ...skills,
    'uebungen',
    ...exercises,
    'moves',
    ...moves,
    'choreography',
    'choreography/unidance-writing',
    'choreography/routines',
    ...routines,
    'choreography/not-todo-list',
    'training',
    'training/leistungsprofil',
    'training/planning',
    'training/planning/units',
    'training/planning/assistants',
    'training/planning/games',
    'training/control',
    'training/diagnostics',
    'training/diagnostics/time-tracking',
    'training/diagnostics/body-language'
  ];
}

// the explicit return type keeps TS from widening the `test` block's browser
// literals during overload resolution of `defineConfig`
export default defineConfig(async ({ command, mode }): Promise<UserConfig> => {
  // The admin lives in public/admin (committed) and its vendored Sveltia
  // bundle in public/admin/sveltia (gitignored); Vite serves/copies public/
  // from disk, so the bundle must exist before dev/build start.
  if (command !== 'serve' || mode !== 'test') {
    vendorSveltiaAdmin();
  }

  // SSG only for production builds; also skip in the plugin's internal SSR
  // child build (which would otherwise re-enumerate routes over the network).
  const prerender =
    command === 'build' && mode === 'production' && !process.env.__VITE_EMBER_SSG_CHILD__;
  const routes = prerender ? await findRoutes() : [];

  // .env values baked in at build time via `define` below — the config file
  // itself has no import.meta.env, so read them through loadEnv.
  const env = loadEnv(mode, import.meta.dirname, ['VITE_', 'YOUTUBE_']);

  return {
    // expose .env values beyond the default VITE_ prefix
    envPrefix: ['VITE_', 'YOUTUBE_'],
    define: {
      // the gatekeeper worker: local dev server outside production builds,
      // the deployed origin otherwise (mirrors the old ENV.workerHostURL DEV
      // switch); consumed by the spotify support module
      __WORKER_HOST_URL__: JSON.stringify(
        mode === 'production' ? 'https://connect.unidancing.art' : 'http://127.0.0.1:8787'
      ),
      // YouTube data API key from .env (empty string = unset; consumers guard
      // at the call site)
      __YOUTUBE_API_KEY__: JSON.stringify(env.YOUTUBE_API_KEY ?? '')
    },
    test: {
      include: ['tests/**/*-test.{gjs,gts,js,ts}'],
      // Ember boots one app instance per test file in a single browser tab;
      // keep runs serial (see ember-vitest setup guide).
      maxConcurrency: 1,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' }]
      },
      setupFiles: ['./tests/test-setup.ts']
    },
    plugins: [
      ember(),
      createAdminRedirect(),
      scopedCSS({ layerName: 'app' }),
      // extra plugins here
      babel({
        babelHelpers: 'runtime',
        extensions
      }),
      theemo({
        defaultTheme: 'unidancing'
      }),
      loadTranslations(),
      // hokulea is icon-agnostic; icons are provided through unplugin-icons
      // (Phosphor via iconify, custom SVGs from ./public/icons)
      // https://hokulea.netlify.app/?path=/story/documentation-getting-started-installation--installation
      icons({
        autoInstall: true,
        compiler: 'ember',
        customCollections: {
          custom: FileSystemIconLoader('./public/icons')
        }
      }),
      // JSON:API documents for the warp-drive content store (dev middleware +
      // static files in the build output)
      createContentApi(fileURLToPath(new URL('../content', import.meta.url))),
      ...(prerender ? [emberSsg({ routes, ssrEntry: 'src/app-ssr.ts' })] : [])
    ],
    resolve: {
      alias: {
        // ember-source provides @glimmer/tracking virtually at its root specifier,
        // but older addons (ember-resources 6, statecharts) deep-import this
        // subpath, which needs to be mapped onto ember-source's own dist file.
        '@glimmer/tracking/primitives/cache':
          'ember-source/@glimmer/tracking/primitives/cache/index.js'
      }
    }
  };
});
