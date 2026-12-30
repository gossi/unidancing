import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { CourseDetails } from '../-components';
import { getCourse } from '../-queries';

import type { Course } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class CourseDetailsRoute extends Route {
  @service declare store: Store;

  async model({ id }: { id: string }): Promise<Course> {
    const { content } = await this.store.request(getCourse(id));

    return content.data;
  }
}

const CourseDetailsTemplate: TOC<{ Args: { model: Course } }> = <template>
  {{pageTitle @model.title}}

  <CourseDetails @course={{@model}} />
</template>;

export { CourseDetailsTemplate };
