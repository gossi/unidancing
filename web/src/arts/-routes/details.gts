import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { ArtDetails } from '../-components';
import { getArt } from '../-queries';

import type { Art } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class ArtDetailsRoute extends Route {
  @service declare store: Store;

  async model({ id }: { id: string }): Promise<Art> {
    const { content } = await this.store.request(getArt(id));

    return content.data;
  }
}

const ArtDetailsTemplate: TOC<{ Args: { model: Art } }> = <template>
  {{pageTitle @model.title}}

  <ArtDetails @art={{@model}} />
</template>;

export { ArtDetailsTemplate };
