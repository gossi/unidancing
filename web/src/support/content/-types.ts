/**
 * Cross-domain content primitives. Per-resource types live in each domain's
 * `domain-objects.ts`; this module only holds the pieces shared by all of them.
 */

/** a field that may be absent (undefined) or explicitly null in a document */
export type Maybe<T> = T | null | undefined;

/** a labelled external link, embedded in arts, techniques, moves, exercises */
export interface LinkItem {
  label?: Maybe<string>;
  url: string;
}
