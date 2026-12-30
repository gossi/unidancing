import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import DetailsRoute, { ArtDetailsTemplate } from './-routes/details';
import IndexRoute, { ArtsIndexTemplate } from './-routes/index';
import RootRoute, { ArtsRootTemplate } from './-routes/root';

export { buildArtLink } from './-queries';
export type { Art, Technique } from './domain-objects';

/**
 * @internal
 */
export const ArtsManifest = {
  buildRegistry: buildRegistry({
    './routes/arts': RootRoute,
    './templates/arts': ArtsRootTemplate,
    './routes/arts/index': IndexRoute,
    './templates/arts/index': ArtsIndexTemplate,
    './routes/arts/details': DetailsRoute,
    './templates/arts/details': ArtDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('arts', { path: 'kuenste' }, function () {
      this.route('details', { path: '/:id' });
    });
  })
};
