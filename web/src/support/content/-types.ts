/**
 * Cross-domain content primitives. Per-resource types live in each domain's
 * `domain-objects.ts`; this module only holds the pieces shared by all of them.
 */

/** a labelled external link, embedded in arts, techniques, moves, exercises */
export interface LinkItem {
  label?: string;
  url: string;
}
