import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.

defineContentSchema('art', ['title', 'parent', 'video', 'links', 'body']);
defineContentSchema('technique', ['title', 'body', 'art', 'links']);
