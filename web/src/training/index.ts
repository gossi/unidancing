import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import AthleticProfileRoute, { AthleticProfileTemplate } from './-routes/athletic-profile';
import ControlRoute, { TrainingControlTemplate } from './-routes/control';
import DiagnosticsRoute, { TrainingDiagnosticsTemplate } from './-routes/diagnostics';
import DiagnosticsBodyLanguageRoute, {
  TrainingDiagnosticsBodyLanguageTemplate
} from './-routes/diagnostics/body-language';
import DiagnosticsIndexRoute, {
  TrainingDiagnosticsIndexTemplate
} from './-routes/diagnostics/index';
import DiagnosticsTimeTrackingRoute, {
  TrainingDiagnosticsTimeTrackingTemplate
} from './-routes/diagnostics/time-tracking';
import IndexRoute, { TrainingIndexTemplate } from './-routes/index';
import PlanningRoute, { TrainingPlanningTemplate } from './-routes/planning';
import PlanningAssistantsRoute, {
  TrainingPlanningAssistantsTemplate
} from './-routes/planning/assistants';
import PlanningGamesRoute, { TrainingPlanningGamesTemplate } from './-routes/planning/games';
import PlanningIndexRoute, { TrainingPlanningIndexTemplate } from './-routes/planning/index';
import PlanningPlansRoute, { TrainingPlanningPlansTemplate } from './-routes/planning/plans';
import PlanningUnitsRoute, { TrainingPlanningUnitsTemplate } from './-routes/planning/units';
import RootRoute, { TrainingRootTemplate } from './-routes/root';

/**
 * @internal
 */
export const TrainingManifest = {
  buildRegistry: buildRegistry({
    './routes/training': RootRoute,
    './templates/training': TrainingRootTemplate,
    './routes/training/index': IndexRoute,
    './templates/training/index': TrainingIndexTemplate,
    './routes/training/athletic-profile': AthleticProfileRoute,
    './templates/training/athletic-profile': AthleticProfileTemplate,
    './routes/training/control': ControlRoute,
    './templates/training/control': TrainingControlTemplate,

    './routes/training/planning': PlanningRoute,
    './templates/training/planning': TrainingPlanningTemplate,
    './routes/training/planning/index': PlanningIndexRoute,
    './templates/training/planning/index': TrainingPlanningIndexTemplate,
    './routes/training/planning/units': PlanningUnitsRoute,
    './templates/training/planning/units': TrainingPlanningUnitsTemplate,
    './routes/training/planning/plans': PlanningPlansRoute,
    './templates/training/planning/plans': TrainingPlanningPlansTemplate,
    './routes/training/planning/assistants': PlanningAssistantsRoute,
    './templates/training/planning/assistants': TrainingPlanningAssistantsTemplate,
    './routes/training/planning/games': PlanningGamesRoute,
    './templates/training/planning/games': TrainingPlanningGamesTemplate,

    './routes/training/diagnostics': DiagnosticsRoute,
    './templates/training/diagnostics': TrainingDiagnosticsTemplate,
    './routes/training/diagnostics/index': DiagnosticsIndexRoute,
    './templates/training/diagnostics/index': TrainingDiagnosticsIndexTemplate,
    './routes/training/diagnostics/time-tracking': DiagnosticsTimeTrackingRoute,
    './templates/training/diagnostics/time-tracking': TrainingDiagnosticsTimeTrackingTemplate,
    './routes/training/diagnostics/body-language': DiagnosticsBodyLanguageRoute,
    './templates/training/diagnostics/body-language': TrainingDiagnosticsBodyLanguageTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('training', function () {
      this.route('athletic-profile', { path: '/leistungsprofil' });
      this.route('planning', function () {
        this.route('units');
        this.route('plans');
        this.route('assistants');
        this.route('games');
      });
      this.route('control');
      this.route('diagnostics', function () {
        this.route('time-tracking');
        this.route('body-language');
      });
    });
  })
};
