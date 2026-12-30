import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { ExerciseDetails } from '../-components';
import { getExercise } from '../-queries';

import type { Exercise } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class ExerciseDetailsRoute extends Route {
  @service declare store: Store;

  async model({ id }: { id: string }): Promise<Exercise> {
    const { content } = await this.store.request(getExercise(id));

    return content.data;
  }
}

const ExerciseDetailsTemplate: TOC<{ Args: { model: Exercise } }> = <template>
  {{pageTitle @model.title}}

  <ExerciseDetails @exercise={{@model}} />
</template>;

export { ExerciseDetailsTemplate };
