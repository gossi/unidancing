import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { Page } from '@hokulea/ember';

import { MoveTeaser } from '../-components';
import { getMoves } from '../-queries';

import type { Move } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class MovesIndexRoute extends Route {
  @service declare store: Store;

  async model(): Promise<Move[]> {
    const { content } = await this.store.request(getMoves());

    return content.data;
  }
}

const MovesIndexTemplate: TOC<{ Args: { model: Move[] } }> = <template>
  <Page
    @title="Moves"
    @description="Spezielle Auswahl von Bewegungen und Körpertechniken für Einradfahrer, die deiner Kür Charakter verleihen."
  >
    {{#each @model as |move|}}
      <MoveTeaser @move={{move}} />
    {{/each}}
  </Page>
</template>;

export { MovesIndexTemplate };
