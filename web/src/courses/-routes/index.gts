import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { Card, Page } from '@hokulea/ember';

import { getCourses } from '../-queries';

import type { Course } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class CoursesIndexRoute extends Route {
  @service declare store: Store;

  async model(): Promise<Course[]> {
    const { content } = await this.store.request(getCourses());

    return content.data;
  }
}

const CoursesIndexTemplate: TOC<{ Args: { model: Course[] } }> = <template>
  <Page @title="Kurse">
    {{#each @model as |course|}}
      <Card>
        <:header>
          <LinkTo @route="courses.details" @model={{course.id}}>{{course.title}}</LinkTo>
        </:header>

        <:body>
          <p>{{course.description}}</p>
        </:body>
      </Card>
    {{/each}}
  </Page>
</template>;

export { CoursesIndexTemplate };
