import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { MoveDetails } from '../-components';
import { getMove } from '../-queries';

import type { Move } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class MoveDetailsRoute extends Route {
  @service declare store: Store;

  async model({ id }: { id: string }): Promise<Move> {
    const { content } = await this.store.request(getMove(id));

    return content.data;
  }
}

const MoveDetailsTemplate: TOC<{ Args: { model: Move } }> = <template>
  {{pageTitle @model.title}}

  <MoveDetails @move={{@model}} />
</template>;

export { MoveDetailsTemplate };
