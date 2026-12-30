import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import { Page } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingControlRoute extends Route {}

const TrainingControlTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Trainingssteuerung"}}

  <Page @title="Trainingssteuerung">
    tbd.
  </Page>
</template>;

export { TrainingControlTemplate };
