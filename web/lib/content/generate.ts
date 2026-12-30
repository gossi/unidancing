import path from 'node:path';

import { readFile, readdir } from 'node:fs/promises';

import { COLLECTIONS, type CollectionSpec, type ResourceType } from './collections';
import {
  indexEntries,
  parseEntry,
  resolveEntry,
  type ContentStoreData,
  type ParsedEntry
} from './parse';

const SPECS = new Map<ResourceType, CollectionSpec>(COLLECTIONS.map((c) => [c.type, c]));

async function readDirRecursive(dir: string): Promise<string[]> {
  const out: string[] = [];

  for (const entry of await readdir(dir, { withFileTypes: true, encoding: 'utf8' })) {
    if (entry.name.startsWith('.') || entry.name === 'unpublished') {
      continue;
    }

    const child = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      out.push(...(await readDirRecursive(child)));
    } else if (/\.(md|json)$/.test(entry.name)) {
      out.push(child);
    }
  }

  return out;
}

/**
 * Reads the repo-root `content/` directory and returns every entry parsed and indexed.
 */
async function loadContent(contentRoot: string): Promise<ContentStoreData> {
  const parsed: ParsedEntry[] = [];

  for (const spec of COLLECTIONS) {
    const dir = path.join(contentRoot, spec.dir);
    let files: string[];

    try {
      files = await readDirRecursive(dir);
    } catch {
      continue; // collection folder missing — empty collection
    }

    const seenIds = new Set<string>();

    for (const file of files) {
      const relative = path.relative(dir, file).replaceAll('\\', '/');
      const text = await readFile(file, 'utf8');
      let entry: ParsedEntry;

      try {
        entry = parseEntry(spec, relative, text);
      } catch (error) {
        throw new Error(`Failed to parse content file ${file}`, { cause: error });
      }

      // flat collections identify entries by basename: two files with the same
      // name in different subfolders would silently overwrite each other
      if (!spec.nested && seenIds.has(entry.id)) {
        throw new Error(
          `Duplicate ${spec.type} id "${entry.id}" (file ${file}) — ids must be unique per collection`
        );
      }

      seenIds.add(entry.id);
      parsed.push(entry);
    }
  }

  return indexEntries(parsed);
}

function toResource(entry: ParsedEntry, store: ContentStoreData) {
  const attributes = resolveEntry(entry, SPECS, store, new Set());

  return { type: entry.type, id: entry.id, attributes };
}

/** entries sorted by title (then id) so documents are stable across builds */
function sortedResources(spec: CollectionSpec, store: ContentStoreData) {
  const entries = [...(store.entries.get(spec.type)?.values() ?? [])];

  const title = (entry: ParsedEntry) =>
    typeof entry.data.title === 'string' ? entry.data.title.toLowerCase() : '';

  return entries
    .toSorted((a, b) => title(a).localeCompare(title(b)) || a.id.localeCompare(b.id))
    .map((entry) => toResource(entry, store));
}

/**
 * Every URL the content API serves, mapped to its JSON text.
 *
 * - `/content/<dir>.json` — the whole collection
 * - `/content/<dir>/<id>.json` — one entry (nested for routines:
 *   `/content/routines/<event>/<slug>.json`)
 */
export async function buildContentDocuments(contentRoot: string): Promise<Map<string, string>> {
  const store = await loadContent(contentRoot);
  const documents = new Map<string, string>();

  for (const spec of COLLECTIONS) {
    const collection = sortedResources(spec, store);

    documents.set(
      `/content/${spec.dir}.json`,
      JSON.stringify({ data: collection, meta: { count: collection.length } })
    );

    for (const entry of store.entries.get(spec.type)?.values() ?? []) {
      documents.set(
        `/content/${spec.dir}/${entry.id}.json`,
        JSON.stringify({ data: toResource(entry, store) })
      );
    }
  }

  return documents;
}
