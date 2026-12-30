import { CacheHandler, Fetch, RequestManager, Store as DataStore } from '@warp-drive/core';
import {
  instantiateRecord,
  registerDerivations,
  SchemaService,
  teardownRecord
} from '@warp-drive/core/reactive';
import { JSONAPICache } from '@warp-drive/json-api';

import { contentSchemas } from './-schemas';

import type { CacheCapabilitiesManager } from '@warp-drive/core/types';
import type { Cache } from '@warp-drive/core/types/cache';
import type { ResourceKey } from '@warp-drive/core/types/identifier';
import type { Context, Handler, NextFn } from '@warp-drive/core/request';
import type { StructuredDataDocument } from '@warp-drive/core/types/request';

/**
 * Server-side document provider for content requests (`/content/…`).
 * Installed once by `app-ssr.ts` from the parsed files on disk. In the browser
 * nothing is installed and requests go through the regular `Fetch` handler to
 * the static `/content/*.json` files deployed with the site.
 */
export type ContentSource = (url: string) => string | undefined | Promise<string | undefined>;

const JSON_API = { 'Content-Type': 'application/vnd.api+json' };

let serverSource: ContentSource | undefined;

export function setServerContentSource(source: ContentSource | undefined): void {
  serverSource = source;
}

/**
 * In-flight content requests during server rendering. The SSG entry drains
 * these before capturing the DOM (warp-drive's own test-waiter integration is
 * compiled out of production builds, so `settled()` alone would not wait).
 * Module-scoped because the SSG worker renders sequentially.
 */
const pending = new Set<Promise<unknown>>();

export async function drainContentRequests(): Promise<void> {
  while (pending.size > 0) {
    await Promise.allSettled(pending);
  }
}

const contentHandler: Handler = {
  request<T>(context: Context, next: NextFn<T>) {
    const url = context.request.url;

    if (!serverSource || !url?.startsWith('/content/')) {
      return next(context.request);
    }

    const work = (async (): Promise<T | StructuredDataDocument<T>> => {
      const body = await serverSource(url);

      if (body === undefined) {
        // only reachable from a server render; means a builder asked for a
        // document the generator does not emit — fail loudly
        throw new Error(`No content document for ${url}`);
      }

      context.setResponse(new Response(body, { status: 200, headers: JSON_API }));

      return JSON.parse(body) as T;
    })();

    pending.add(work);

    const cleanup = () => pending.delete(work);

    void work.then(cleanup, cleanup);

    return work as Promise<T>;
  }
};

/**
 * The app's single warp-drive store, registered as `service:store` (see
 * `app.ts`). Reactive (Polaris) records over the JSON:API cache. Content reads
 * are static files under `/content/` — CDN-cached and immutable per
 * deployment — and warp-drive's request cache dedupes them within a session.
 */
export class Store extends DataStore {
  requestManager = new RequestManager().use([contentHandler, Fetch]).useCache(CacheHandler);

  createSchemaService() {
    const schema = new SchemaService();

    registerDerivations(schema);

    schema.registerResources(contentSchemas);

    return schema;
  }

  createCache(capabilities: CacheCapabilitiesManager): Cache {
    return new JSONAPICache(capabilities);
  }

  instantiateRecord(key: ResourceKey, createArgs?: Record<string, unknown>) {
    return instantiateRecord(this, key, createArgs);
  }

  teardownRecord(record: unknown): void {
    teardownRecord(record);
  }
}
