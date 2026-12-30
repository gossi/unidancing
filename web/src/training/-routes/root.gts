import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import { SectionedPage } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingRootRoute extends Route {}

const TrainingRootTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Training"}}

  <SectionedPage>
    <:title>Training</:title>
    <:nav as |Item|>
      <Item @href="/training/">Übersicht</Item>
      <Item @href="/training/leistungsprofil">Leistungsprofil</Item>
      <Item @href="/training/planning">Planung</Item>
      <Item @href="/training/control">Steuerung</Item>
      <Item @href="/training/diagnostics">Diagnostik</Item>
    </:nav>

    <:content>
      {{outlet}}
    </:content>
  </SectionedPage>
</template>;

export { TrainingRootTemplate };
