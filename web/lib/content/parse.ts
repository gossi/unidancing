import { load } from 'js-yaml';

import type { CollectionSpec, FieldRule, ResourceType } from './collections';

export interface ParsedEntry {
  type: ResourceType;
  /** id within its collection: file basename, or relative path for nested */
  id: string;
  /** frontmatter data (md) or the whole document (json) */
  data: Record<string, unknown>;
  /** markdown body of an md entry, empty for json entries */
  body: string;
}

/**
 * All parsed entries keyed by type and id, plus a slug alias map so a
 * reference written as a file basename or as a Sveltia entry slug (derived
 * from the title) resolves to the same entry.
 */
export interface ContentStoreData {
  entries: Map<ResourceType, Map<string, ParsedEntry>>;
  slugs: Map<ResourceType, Map<string, string>>;
}

const FRONTMATTER_RE = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/;

/**
 * Mirrors Sveltia's slugification (transliterating, `&` to `and`, `ß` to
 * `ss`) closely enough that CMS-written slugs match the aliases computed here.
 */
function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .replaceAll('ß', 'ss')
    .replaceAll('&', ' and ')
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');
}

/**
 * Reads one content file into a parsed entry. Reference values are still in
 * their stored shape here — `resolveEntry` turns them into embedded entries.
 */
export function parseEntry(spec: CollectionSpec, relativePath: string, text: string): ParsedEntry {
  const withoutExt = relativePath.replace(/\.(md|json)$/, '');
  const id = spec.nested ? withoutExt : (withoutExt.split('/').pop() as string);

  if (spec.file === 'json') {
    return {
      type: spec.type,
      id,
      data: (JSON.parse(text) ?? {}) as Record<string, unknown>,
      body: ''
    };
  }

  const match = FRONTMATTER_RE.exec(text);
  const data = (match ? load(match[1] ?? '') : load(text)) as Record<string, unknown> | undefined;

  return {
    type: spec.type,
    id,
    data: data ?? {},
    body: match ? text.slice(match[0].length).trim() : ''
  };
}

export function indexEntries(parsed: ParsedEntry[]): ContentStoreData {
  const entries: ContentStoreData['entries'] = new Map();
  const slugs: ContentStoreData['slugs'] = new Map();

  for (const entry of parsed) {
    const byId = entries.get(entry.type) ?? new Map<string, ParsedEntry>();
    const bySlug = slugs.get(entry.type) ?? new Map<string, string>();

    byId.set(entry.id, entry);
    bySlug.set(slug(entry.id), entry.id);

    const title = entry.data.title;

    if (typeof title === 'string' && title) {
      bySlug.set(slug(title), entry.id);
    }

    entries.set(entry.type, byId);
    slugs.set(entry.type, bySlug);
  }

  return { entries, slugs };
}

/** reference values are entry slugs; a stray path yields its basename */
function asSlug(value: string): string {
  return value.includes('/')
    ? (value.split('/').pop() as string).replace(/\.(md|json)$/, '')
    : value;
}

function findEntry(
  store: ContentStoreData,
  type: ResourceType,
  value: string
): ParsedEntry | undefined {
  const byId = store.entries.get(type);
  const direct = byId?.get(value);

  if (direct) {
    return direct;
  }

  const alias = store.slugs.get(type)?.get(slug(asSlug(value)));

  return alias ? byId?.get(alias) : undefined;
}

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

function resolveRef(
  value: unknown,
  target: ResourceType,
  specs: Map<ResourceType, CollectionSpec>,
  store: ContentStoreData,
  seen: Set<string>
): Record<string, unknown> | undefined {
  if (typeof value !== 'string' || !value) {
    return undefined;
  }

  const entry = findEntry(store, target, value);

  if (!entry) {
    // dangling reference: keep the slug so the app can still link to it
    return { id: asSlug(value) };
  }

  // id last so a stray frontmatter `id` field never overrides the identity
  // mutual recursion: resolveEntry -> applyRule -> resolveRef
  // eslint-disable-next-line no-use-before-define
  return { ...resolveEntry(entry, specs, store, seen), id: entry.id };
}

function applyRule(
  rule: FieldRule | undefined,
  value: unknown,
  specs: Map<ResourceType, CollectionSpec>,
  store: ContentStoreData,
  seen: Set<string>
): unknown {
  if (!rule) {
    return value;
  }

  switch (rule.kind) {
    case 'ref': {
      if (Array.isArray(value)) {
        return (value as unknown[])
          .map((item) => resolveRef(item, rule.target, specs, store, seen))
          .filter((item) => item !== undefined);
      }

      return resolveRef(value, rule.target, specs, store, seen);
    }

    case 'objects': {
      if (!Array.isArray(value)) {
        return [];
      }

      return (value as unknown[]).map((item) => {
        const record = item as Record<string, unknown>;
        const out: Record<string, unknown> = {};

        for (const [field, fieldValue] of Object.entries(record)) {
          if (isEmpty(fieldValue)) {
            continue;
          }

          out[field] = applyRule(rule.rules[field], fieldValue, specs, store, seen);
        }

        return out;
      });
    }
  }
}

/**
 * JSON:API attributes for an entry: rules applied, references resolved
 * recursively (cycle-guarded). `seen` carries the chain of resolving entries.
 */
export function resolveEntry(
  entry: ParsedEntry,
  specs: Map<ResourceType, CollectionSpec>,
  store: ContentStoreData,
  seen: Set<string>
): Record<string, unknown> {
  const spec = specs.get(entry.type);

  if (!spec) {
    throw new Error(`No collection spec for resource type ${entry.type}`);
  }

  const key = `${entry.type}:${entry.id}`;

  if (seen.has(key)) {
    // cycle: keep identity so links still resolve, drop the content
    return { id: entry.id, title: entry.data.title };
  }

  seen.add(key);

  const attributes: Record<string, unknown> = {};

  for (const [field, value] of Object.entries(entry.data)) {
    if (isEmpty(value)) {
      continue;
    }

    attributes[field] = applyRule(spec.rules[field], value, specs, store, seen);
  }

  if (spec.body && entry.body) {
    attributes.body = entry.body;
  }

  seen.delete(key);

  return attributes;
}
