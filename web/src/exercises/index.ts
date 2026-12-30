import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import DetailsRoute, { ExerciseDetailsTemplate } from './-routes/details';
import IndexRoute, { ExercisesIndexTemplate } from './-routes/index';
import RootRoute, { ExerciseRootTemplate } from './-routes/root';

export { ExerciseTeaser } from './-components';
export { buildExerciseLink } from './-queries';
export type {
  Difficulty,
  Exercise,
  ExerciseInstructionMedia,
  ExerciseMedia,
  ExerciseMediaDancemix,
  ExerciseMediaLoop,
  ExerciseMediaMaterial,
  ExerciseMediaSong,
  Instruction,
  Locomotion,
  Personal
} from './domain-objects';
export {
  asDifficulty,
  asLocomotion,
  asMedia,
  asMediaCollection,
  asPersonal,
  isDanceMix,
  isLoop,
  isMaterial,
  isSong
} from './domain-objects';

/**
 * @internal
 */
export const ExercisesManifest = {
  buildRegistry: buildRegistry({
    './routes/exercises': RootRoute,
    './templates/exercises': ExerciseRootTemplate,
    './routes/exercises/index': IndexRoute,
    './templates/exercises/index': ExercisesIndexTemplate,
    './routes/exercises/details': DetailsRoute,
    './templates/exercises/details': ExerciseDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('exercises', { path: 'uebungen' }, function () {
      this.route('details', { path: '/:id' });
    });
  })
};
