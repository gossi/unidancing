import { defineContentSchema } from '#support/content';

// Fields mirror the entry shape in ./domain-objects.ts.

defineContentSchema('exercise', [
  'title',
  'excerpt',
  'body',
  'media',
  'instruction',
  'difficulty',
  'locomotion',
  'personal',
  'tags',
  'exercises',
  'links',
  'video',
  'art',
  'technique',
  'skills'
]);
