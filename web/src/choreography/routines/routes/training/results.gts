import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';
import { decompressFromEncodedURIComponent } from 'lz-string';

import { Page } from '@hokulea/ember';

import TrainingResults from '../../training/results';

import type { TrainingResult } from '../../training/domain-objects';
import type { TOC } from '@ember/component/template-only';

function decode(param?: string): TrainingResult | undefined {
  if (!param) {
    return;
  }

  try {
    return JSON.parse(decompressFromEncodedURIComponent(param)) as TrainingResult;
  } catch {
    return;
  }
}

export default class RoutineTrainingResultsRoute extends Route {
  model({ data }: { data?: string }): TrainingResult | undefined {
    return decode(data);
  }
}

const RoutineTrainingResultsTemplate: TOC<{ Args: { model?: TrainingResult } }> = <template>
  {{pageTitle "Jury Training: Auswertung"}}

  <Page @title="Jury Training: Auswertung">
    {{#if @model}}
      <TrainingResults @data={{@model}} />
    {{/if}}
  </Page>
</template>;

export { RoutineTrainingResultsTemplate };
