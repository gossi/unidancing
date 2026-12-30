import Component from '@glimmer/component';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

import { Page } from '@hokulea/ember';

import { TrainingTesterForm } from '../training/form';

import type { TrainingResult } from '../training/domain-objects';
import type RouterService from '@ember/routing/router-service';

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

export default class RoutineTrainingRoute extends Route {
  model({ data }: { data?: string }): TrainingResult | undefined {
    return decode(data);
  }
}

class RoutineTrainingTemplate extends Component<{ Args: { model?: TrainingResult } }> {
  @service('router') declare emberRouter: RouterService;

  gotoResults = (data: TrainingResult) => {
    const qs = compressToEncodedURIComponent(JSON.stringify(data));

    this.emberRouter.transitionTo('choreography.routines.training.results', qs);
  };

  <template>
    {{pageTitle "Jury Training"}}

    <Page @title="Jury Training">
      {{#if @model}}
        <TrainingTesterForm @submit={{this.gotoResults}} @data={{@model}} />
      {{/if}}
    </Page>
  </template>
}

export { RoutineTrainingTemplate };
