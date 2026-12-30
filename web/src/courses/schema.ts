import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.

defineContentSchema('course', ['title', 'description', 'about', 'learn', 'examples', 'lessons']);
