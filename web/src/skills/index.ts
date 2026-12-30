import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import SkillDetailsRoute, { SkillDetailsTemplate } from './-routes/details';
import SkillsIndexRoute, { SkillsIndexTemplate } from './-routes/index';

export { buildSkillLink } from './-queries';
export type { Skill } from './domain-objects';
export type { Move } from '#moves';
export { MoveDetails } from '#moves';

/**
 * The `skills` parent itself has no route module. Ember's implicit route
 * serves it, only the children need registration.
 *
 * @internal
 */
export const SkillsManifest = {
  buildRegistry: buildRegistry({
    './routes/skills/index': SkillsIndexRoute,
    './templates/skills/index': SkillsIndexTemplate,
    './routes/skills/details': SkillDetailsRoute,
    './templates/skills/details': SkillDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('skills', { path: 'fertigkeiten' }, function () {
      this.route('details', { path: '/:id' });
    });
  })
};
