import './schema';

import { asPlainList, getRawCollection } from '#support/content';

import type { RawResource } from '#support/content';
import type { Awfulpractice } from './domain-objects';

/**
 * Request builder for the `awfulpractice` collection (`content/awful-practices`).
 *
 * Loaded as raw documents (not live records): the bingo game serializes the
 * selected principles into `localStorage`, and reactive records don't survive
 * `JSON.stringify`. The list is small, so bypassing the record cache is cheap.
 */
export const getAwfulPractices = () => getRawCollection<Awfulpractice>('awful-practices');

/** Turn a {@link getAwfulPractices} response body into data objects. */
export function asAwfulPractices(data: RawResource<Awfulpractice>[]): Awfulpractice[] {
  return asPlainList(data);
}
