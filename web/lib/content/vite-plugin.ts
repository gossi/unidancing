import path from 'node:path';

import { readdir, stat } from 'node:fs/promises';

import { buildContentDocuments } from './generate';

import type { Plugin } from 'vite';

/**
 * Serves the content store (parsed files from the repo-root `content/` directory) as static JSON:API
 * documents at `/content/*.json`.
 *
 * - Dev/preview: middleware answers `/content/*.json` from disk and re-reads
 *   when a file changes, so editing content — or a Sveltia local-backend
 *   commit — appears on reload.
 * - Build: the same documents are emitted into `dist/content/`, which is what
 *   the deployed site serves for client-side navigation.
 * - SSG: the renderer bypasses HTTP entirely and reads the documents through
 *   `buildContentDocuments` (see `src/app-ssr.ts`).
 */
export function createContentApi(contentDir: string): Plugin {
  let cache: { stamp: number; documents: Map<string, string> } | undefined;

  // cheap change fingerprint: newest mtime across content files
  async function fingerprint(dir: string): Promise<number> {
    let newest = 0;

    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true, encoding: 'utf8' });
    } catch {
      return newest;
    }

    for (const entry of entries) {
      if (entry.name.startsWith('.')) {
        continue;
      }

      const child = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        newest = Math.max(newest, await fingerprint(child));
      } else if (/\.(md|json)$/.test(entry.name)) {
        const info = await stat(child);

        newest = Math.max(newest, Math.floor(info.mtimeMs));
      }
    }

    return newest;
  }

  async function documents(): Promise<Map<string, string>> {
    const stamp = await fingerprint(contentDir);

    if (!cache || cache.stamp !== stamp) {
      cache = { stamp, documents: await buildContentDocuments(contentDir) };
    }

    return cache.documents;
  }

  return {
    name: 'unidancing-content-api',

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];

        if (!url?.startsWith('/content/') || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next();

          return;
        }

        documents().then(
          (docs) => {
            const body = docs.get(url);

            if (body === undefined) {
              // never fall through to the SPA shell — content consumers
              // expect JSON or a hard 404
              res.statusCode = 404;
              res.setHeader('Content-Type', 'application/vnd.api+json');
              res.end(
                JSON.stringify({ errors: [{ status: '404', title: 'Not Found', detail: url }] })
              );

              return;
            }

            res.setHeader('Content-Type', 'application/vnd.api+json');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(req.method === 'HEAD' ? undefined : body);
          },
          (error: unknown) => next(error)
        );
      });
    },

    // only the client build (index) ships static content files; the internal
    // SSR build for prerendering reads content straight from disk
    async generateBundle(_options, _chunk, isWrite) {
      if (!isWrite || process.env.__VITE_EMBER_SSG_CHILD__) {
        return;
      }

      const docs = await documents();

      for (const [url, body] of docs) {
        this.emitFile({ type: 'asset', fileName: url.slice(1), source: body });
      }
    }
  };
}

/**
 * Ids of every entry in a collection directory, matching the resource ids
 * (`basename` for flat md, relative path for nested).
 */
export async function listContentEntryIds(
  dir: string,
  options: { nested?: boolean } = {}
): Promise<string[]> {
  const files: string[] = [];

  async function walk(current: string): Promise<void> {
    let entries: string[];

    try {
      entries = await readdir(current, { encoding: 'utf8' });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.startsWith('.') || entry === 'unpublished') {
        continue;
      }

      const child = path.join(current, entry);
      const info = await stat(child);

      if (info.isDirectory()) {
        await walk(child);
      } else if (/\.(md|json)$/.test(entry)) {
        files.push(child);
      }
    }
  }

  await walk(dir);

  return files.map((file) => {
    const relative = path
      .relative(dir, file)
      .replaceAll('\\', '/')
      .replace(/\.(md|json)$/, '');

    // flat collections identify entries by basename (the resource ids);
    // nested collections keep the full relative path (`event/slug`)
    return options.nested ? relative : (relative.split('/').pop() as string);
  });
}
