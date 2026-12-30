import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { Page } from '@hokulea/ember';

import { ExerciseTeaser } from '../-components';
import { getExercises } from '../-queries';

import type { Exercise } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class ExercisesIndexRoute extends Route {
  @service declare store: Store;

  async model(): Promise<Exercise[]> {
    const { content } = await this.store.request(getExercises());

    return content.data;
  }
}

const ExercisesIndexTemplate: TOC<{ Args: { model: Exercise[] } }> = <template>
  <Page>
    <:title>Übungen</:title>
    <:description>
      Zum Lernen von
      <LinkTo @route="moves">Moves</LinkTo>
      und
      <LinkTo @route="arts">Körperkünsten</LinkTo>. Unter
      <LinkTo @route="training.planning.units">Trainingsgestaltung</LinkTo>
      ist der Einsatz für's Training beschrieben.
    </:description>

    <:content>
      <div class="listing">
        {{#each @model as |exercise|}}
          <ExerciseTeaser @exercise={{exercise}} />
        {{/each}}
      </div>
    </:content>
  </Page>
  <style scoped>
    .listing {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
      gap: var(--spacing-container0);
    }
  </style>
</template>;

export { ExercisesIndexTemplate };
