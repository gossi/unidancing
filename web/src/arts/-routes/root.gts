import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { Page } from '@hokulea/ember';

import { ArtTree } from '../-components';
import { getArts } from '../-queries';

import type { Art } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class ArtsRootRoute extends Route {
  @service declare store: Store;

  async model(): Promise<Art[]> {
    const { content } = await this.store.request(getArts());

    return content.data;
  }
}

const ArtsRootTemplate: TOC<{ Args: { model: Art[] } }> = <template>
  {{pageTitle "Künste"}}

  <Page
    @title="Künste"
    @description="Kunstformen die für UniDancing und deren Umsetzung auf dem Einrad geeignet sind."
  >
    <div class="layout">
      <ArtTree @arts={{@model}} />

      {{outlet}}
    </div>
  </Page>

  <style scoped>
    .layout {
      display: grid;
      gap: var(--s1);
      grid-template-columns: max-content 1fr;

      ul {
        padding-left: calc(var(--spacing-primitive-3) * 2);
      }
    }
  </style>
</template>;

export { ArtsRootTemplate };
