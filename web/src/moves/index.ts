import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import DetailsRoute, { MoveDetailsTemplate } from './-routes/details';
import IndexRoute, { MovesIndexTemplate } from './-routes/index';
import RootRoute, { MovesRootTemplate } from './-routes/root';

export { MoveDetails } from './-components';
export type { Move } from './domain-objects';

/**
 * @internal
 */
export const MovesManifest = {
  buildRegistry: buildRegistry({
    './routes/moves': RootRoute,
    './templates/moves': MovesRootTemplate,
    './routes/moves/index': IndexRoute,
    './templates/moves/index': MovesIndexTemplate,
    './routes/moves/details': DetailsRoute,
    './templates/moves/details': MoveDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('moves', function () {
      this.route('details', { path: '/:id' });
    });
  })
};
