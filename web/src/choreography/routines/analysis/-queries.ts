import './schema';

import { asPlain, asPlainList, getRawCollection, getRawRecord } from '#support/content';

import type { RawResource } from '#support/content';
import type { RoutineResult } from './domain-objects';

/**
 * Request builders for the `routine` collection (`content/routines`).
 *
 * Routines are loaded as raw documents (bypassing the record cache): the
 * analysis tooling re-serializes whole routines into compressed share links,
 * and reactive records are circular and cannot be `JSON.stringify`'d.
 */

type RoutineAttributes = Record<string, unknown>;

export const getRoutines = () => getRawCollection<RoutineAttributes>('routines');
export const getRoutine = (id: string) =>
  getRawRecord<RoutineAttributes>('routine', 'routines', id);

export const asRoutineResult = (resource: RawResource<RoutineAttributes>): RoutineResult =>
  asPlain(resource) as unknown as RoutineResult;

export const asRoutineResults = (resources: RawResource<RoutineAttributes>[]): RoutineResult[] =>
  asPlainList(resources) as unknown as RoutineResult[];
