import '@formatjs/intl-durationformat/polyfill';

import { bootRehydrated } from 'vite-ember-ssr/client';

import Application from './app';

bootRehydrated(Application, {});
