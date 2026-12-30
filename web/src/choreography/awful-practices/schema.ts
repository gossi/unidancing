import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.

defineContentSchema('awfulpractice', ['title', 'tags', 'see', 'body']);
