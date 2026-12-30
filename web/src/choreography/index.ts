import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import IndexRoute, { ChoreographyIndexTemplate } from './-routes/index';
import NotTodoListRoute, { ChoreographyNotTodoListTemplate } from './-routes/not-todo-list';
import RootRoute, { ChoreographyRootTemplate } from './-routes/root';
import UniDancingWritingRoute, {
  ChoreographyUniDanceWritingTemplate
} from './-routes/unidance-writing';
import RoutinesDetailsRoute, { RoutineDetailsTemplate } from './routines/routes/details';
import RoutinesIndexRoute, { RoutinesIndexTemplate } from './routines/routes/index';
import RoutinesResultsRoute, { RoutineResultsTemplate } from './routines/routes/results';
import RoutinesRootRoute, { RoutinesTemplate } from './routines/routes/root';
import RoutinesTestRoute, { RoutineTesterTemplate } from './routines/routes/test';
import RoutineTrainingRoute, { RoutineTrainingTemplate } from './routines/routes/training';
import RoutineTrainingResultsRoute, {
  RoutineTrainingResultsTemplate
} from './routines/routes/training/results';

export type { Awfulpractice } from './awful-practices/domain-objects';
export { asAwfulPractices, getAwfulPractices } from './awful-practices/-queries';
export type { RoutineResult } from './routines/analysis/domain-objects';
export { getRoutine, getRoutines, asRoutineResult } from './routines/analysis/-queries';
export { TimeTrackingBalanceIndicator } from './routines/analysis/time-tracking/balance-indicator';
export type { TimeAnalysis } from './routines/analysis/time-tracking/domain';
export { TimeTrackingEffectivityIndicator } from './routines/analysis/time-tracking/effectivity-indicator';
export { TimeTrackingSummary } from './routines/analysis/time-tracking/evaluation';

/**
 * @internal
 */
export const ChoreographyManifest = {
  buildRegistry: buildRegistry({
    './routes/choreography': RootRoute,
    './templates/choreography': ChoreographyRootTemplate,
    './routes/choreography/index': IndexRoute,
    './templates/choreography/index': ChoreographyIndexTemplate,
    './routes/choreography/not-todo-list': NotTodoListRoute,
    './templates/choreography/not-todo-list': ChoreographyNotTodoListTemplate,
    './routes/choreography/unidance-writing': UniDancingWritingRoute,
    './templates/choreography/unidance-writing': ChoreographyUniDanceWritingTemplate,

    './routes/choreography/routines': RoutinesRootRoute,
    './templates/choreography/routines': RoutinesTemplate,
    './routes/choreography/routines/index': RoutinesIndexRoute,
    './templates/choreography/routines/index': RoutinesIndexTemplate,
    './routes/choreography/routines/test': RoutinesTestRoute,
    './templates/choreography/routines/test': RoutineTesterTemplate,
    './routes/choreography/routines/test/index': RoutinesTestRoute,
    './templates/choreography/routines/test/index': RoutineTesterTemplate,
    './routes/choreography/routines/test_load': RoutinesTestRoute,
    './templates/choreography/routines/test_load': RoutineTesterTemplate,
    './routes/choreography/routines/results': RoutinesResultsRoute,
    './templates/choreography/routines/results': RoutineResultsTemplate,
    './routes/choreography/routines/training/index': RoutineTrainingRoute,
    './templates/choreography/routines/training/index': RoutineTrainingTemplate,
    './routes/choreography/routines/training/results': RoutineTrainingResultsRoute,
    './templates/choreography/routines/training/results': RoutineTrainingResultsTemplate,
    './routes/choreography/routines/details': RoutinesDetailsRoute,
    './templates/choreography/routines/details': RoutineDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('choreography', function () {
      this.route('not-todo-list');
      this.route('unidance-writing');
      this.route('routines', function () {
        this.route('test');
        this.route('test_load', { path: '/test/:data' });
        this.route('results', { path: '/results/:data' });
        this.route('training', function () {
          this.route('index', { path: '/:data' });
          this.route('results', { path: '/results/:data' });
        });
        this.route('details', { path: '/*path' });
      });
    });
  })
};
