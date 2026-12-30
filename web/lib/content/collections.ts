/**
 * Declarative description of the content model: which files make up each
 * collection and which frontmatter fields reference other entries.
 *
 * On-disk conventions (what Sveltia writes, see
 * `web/public/admin/config.yml`, and what `parse.ts` expects):
 * - references store the bare entry slug (file basename without extension),
 *   as a string or an array of strings
 * - media lists carry a `type` tag per entry (the Sveltia structured-list
 *   default `typeKey`), so they need no normalization here
 * - rich-text fields are plain markdown strings; the app renders them
 *
 * The generator walks these rules to turn files into JSON:API documents with
 * references resolved inline. Keep it in sync with the Sveltia config and with
 * each domain's `schema.ts` / `domain-objects.ts` in `src/`.
 */

export type ResourceType =
  | 'art'
  | 'awfulpractice'
  | 'course'
  | 'exercise'
  | 'move'
  | 'routine'
  | 'skill'
  | 'technique';

export type FieldRule =
  /** slug of another entry (string) or list of slugs (string[]) */
  | { kind: 'ref'; target: ResourceType }
  /** list of plain objects whose fields follow more rules */
  | { kind: 'objects'; rules: Record<string, FieldRule> };

export interface CollectionSpec {
  /** JSON:API resource type */
  type: ResourceType;
  /** directory under the content root, also the URL segment (plural) */
  dir: string;
  /** how entries are stored */
  file: 'md' | 'json';
  /** whether the markdown body counts as a field value */
  body?: boolean;
  /** true when entries live in subfolders and the id is the full relative path */
  nested?: boolean;
  rules: Record<string, FieldRule>;
}

export const COLLECTIONS: CollectionSpec[] = [
  {
    type: 'art',
    dir: 'arts',
    file: 'md',
    body: true,
    rules: {
      parent: { kind: 'ref', target: 'art' }
    }
  },
  {
    type: 'technique',
    dir: 'techniques',
    file: 'md',
    body: true,
    rules: {
      art: { kind: 'ref', target: 'art' }
    }
  },
  {
    type: 'skill',
    dir: 'skills',
    file: 'md',
    body: true,
    rules: {}
  },
  {
    type: 'move',
    dir: 'moves',
    file: 'md',
    body: true,
    rules: {
      art: { kind: 'ref', target: 'art' },
      moves: { kind: 'ref', target: 'move' }
    }
  },
  {
    type: 'exercise',
    dir: 'exercises',
    file: 'md',
    body: true,
    rules: {
      art: { kind: 'ref', target: 'art' },
      technique: { kind: 'ref', target: 'technique' },
      skills: { kind: 'ref', target: 'skill' },
      exercises: { kind: 'ref', target: 'exercise' },
      instruction: {
        kind: 'objects',
        rules: {
          move: { kind: 'ref', target: 'move' }
        }
      }
    }
  },
  {
    type: 'course',
    dir: 'courses',
    file: 'md',
    rules: {
      lessons: {
        kind: 'objects',
        rules: {
          exercises: { kind: 'ref', target: 'exercise' }
        }
      }
    }
  },
  {
    type: 'awfulpractice',
    dir: 'awful-practices',
    file: 'md',
    body: true,
    rules: {}
  },
  // routines are machine-written JSON files from the analysis tooling, one
  // folder per event; the id is the relative path (e.g.
  // `unicon-21/lara-kubiczek`), and there are no cross-references to resolve
  {
    type: 'routine',
    dir: 'routines',
    file: 'json',
    nested: true,
    rules: {}
  }
];
