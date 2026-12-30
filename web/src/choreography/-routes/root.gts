import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import { SectionedPage } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class ChoreographyRootRoute extends Route {}

const ChoreographyRootTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Choreographie"}}

  <SectionedPage>
    <:title>Choreographie</:title>
    <:nav as |Item|>
      <Item @href="/choreography">Übersicht</Item>
      <Item @href="/choreography/routines">Küren</Item>
      <Item @href="/choreography/unidance-writing">UniDance Writing</Item>
      <Item @href="/choreography/not-todo-list">Not Todo Liste</Item>
    </:nav>

    <:content>
      {{outlet}}
    </:content>
  </SectionedPage>
</template>;

export { ChoreographyRootTemplate };
