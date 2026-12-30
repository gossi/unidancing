import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.

defineContentSchema('move', [
  'title',
  'art',
  'description',
  'instruction',
  'video',
  'links',
  'moves',
  'body',
  'tags'
]);
