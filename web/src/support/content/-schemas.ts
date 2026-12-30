import { withDefaults } from '@warp-drive/core/reactive';

import type { PolarisResourceSchema } from '@warp-drive/core/types/schema/fields';

/**
 * Live registry of content resource schemas. Each domain declares its own in a
 * `schema.ts` sibling to `domain-objects.ts` and registers through
 * {@link defineContentSchema}. The store reads this array lazily (when it
 * first creates its schema service), which happens after `app.ts` has
 * imported every domain barrel, so the whole registry is populated in time.
 *
 * A content schema is a reactive (Polaris) schema with every top-level field
 * a plain `field`: the generator (`web/lib/content`) resolves references
 * inline and carries nested objects verbatim, so there is no relationship
 * graph to model. Fields not listed are not exposed as record properties, so
 * keep these lists in sync with the domain's `domain-objects.ts`. `id` is
 * identity (added by `withDefaults`).
 */
const contentSchemas: PolarisResourceSchema[] = [];

/** Declare and register a content resource schema for a domain. */
export function defineContentSchema(type: string, fields: string[]): void {
  contentSchemas.push(
    withDefaults({
      type,
      fields: fields.map((name) => ({ kind: 'field' as const, name }))
    })
  );
}

export { contentSchemas };
