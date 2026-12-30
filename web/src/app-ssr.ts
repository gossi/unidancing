import '@formatjs/intl-durationformat/polyfill';

import { settled as emberSettled } from '@ember/test-helpers';
import path from 'node:path';

import { drainContentRequests, setServerContentSource } from '#support/content';
import { setSSRMode } from '#support/utils';

import { buildContentDocuments } from '../lib/content/generate';
import Application from './app';

// Marks the app as server-rendering so the content request handler serves
// from the on-disk document map below (see support/content/-store.ts).
setSSRMode(true);

// The content API lives on disk at the repo root (`content/`, a sibling of
// the web package). Build the document map once per worker and serve it to
// every render synchronously — no HTTP, no CMS dev server.
const contentDir = path.resolve('..', 'content');
let contentPromise: Promise<Map<string, string>> | undefined;

function contentDocuments(): Promise<Map<string, string>> {
  contentPromise ??= buildContentDocuments(contentDir);

  return contentPromise;
}

setServerContentSource(async (url) => {
  const documents = await contentDocuments();

  return documents.get(url);
});

// The SSR environment installs a curated set of browser globals from the
// happy-dom window. Addon code (e.g. ember-aria-voyager) references element
// subclasses like HTMLHRElement as bare globals — backfill any HTML* classes
// the app graph may touch.
const globalScope = globalThis as unknown as Record<string, unknown>;
const win = globalScope.window as Record<string, unknown> | undefined;

if (win) {
  for (const key of Object.getOwnPropertyNames(win)) {
    if (key.startsWith('HTML') && globalScope[key] === undefined) {
      try {
        globalScope[key] = win[key];
      } catch {
        // non-writable globals are already present
      }
    }
  }
}

export function createSsrApp() {
  return Application.create({ autoboot: false });
}

/**
 * Awaits in-flight content requests and Ember re-render cycles, so the
 * captured DOM contains resolved content rather than loading states. The
 * handler resolves from an in-memory map, but still asynchronously, so each
 * route renders once pending then again resolved; the extra cycles catch
 * follow-up requests that only fire once earlier data has arrived.
 */
export async function settled(): Promise<void> {
  await emberSettled();
  await drainContentRequests();
  await emberSettled();
  await drainContentRequests();
  await emberSettled();
}
