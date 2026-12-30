import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import DetailsRoute, { CourseDetailsTemplate } from './-routes/details';
import IndexRoute, { CoursesIndexTemplate } from './-routes/index';
import RootRoute, { CoursesRootTemplate } from './-routes/root';

export type { Course } from './domain-objects';

/**
 * @internal
 */
export const CoursesManifest = {
  buildRegistry: buildRegistry({
    './routes/courses': RootRoute,
    './templates/courses': CoursesRootTemplate,
    './routes/courses/index': IndexRoute,
    './templates/courses/index': CoursesIndexTemplate,
    './routes/courses/details': DetailsRoute,
    './templates/courses/details': CourseDetailsTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('courses', function () {
      this.route('details', { path: '/:id' });
    });
  })
};
