import './schema';

import { resource, resourceFactory } from 'ember-resources';
import { sweetenOwner } from 'ember-sweet-owner';

import { getCollection, getRecord } from '#support/content';

import type { Exercise } from './domain-objects';
import type { LinkManagerService } from 'ember-link';

/** request builders for the `exercise` collection (`content/exercises`) */

export const getExercises = () => getCollection<Exercise>('exercises');
export const getExercise = (id: string) => getRecord<Exercise>('exercise', 'exercises', id);

export const buildExerciseLink = resourceFactory((exercise: string) => {
  return resource(({ owner }) => {
    const { services } = sweetenOwner(owner);
    const { linkManager } = services;

    return (linkManager as LinkManagerService).createLink({
      route: 'exercises.details',
      models: [exercise]
    });
  });
});
