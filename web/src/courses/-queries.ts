import './schema';

import { resource, resourceFactory } from 'ember-resources';
import { sweetenOwner } from 'ember-sweet-owner';

import { getCollection, getRecord } from '#support/content';

import type { Course } from './domain-objects';
import type { LinkManagerService } from 'ember-link';

/** request builders for the `course` collection (`content/courses`) */

export const getCourses = () => getCollection<Course>('courses');
export const getCourse = (id: string) => getRecord<Course>('course', 'courses', id);

export const buildCourseLink = resourceFactory((course: string) => {
  return resource(({ owner }) => {
    const { services } = sweetenOwner(owner);
    const { linkManager } = services;

    return (linkManager as LinkManagerService).createLink({
      route: 'courses.details',
      models: [course]
    });
  });
});
