import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.
// Routines load as raw documents (SkipCache) so records are never hydrated,
// but the schema keeps the type consistent with the rest of the content model.

defineContentSchema('routine', [
  'rider',
  'type',
  'event',
  'date',
  'video',
  'timeTracking',
  'artistic',
  'notTodoList'
]);
