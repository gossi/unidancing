import Component from '@glimmer/component';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

import { Page } from '@hokulea/ember';

import { RoutineTesterForm } from '../analysis/form';

import type { RoutineTest } from '../analysis/domain-objects';
import type RouterService from '@ember/routing/router-service';

function decode(param?: string): RoutineTest | undefined {
  if (!param) {
    return;
  }

  try {
    return JSON.parse(decompressFromEncodedURIComponent(param)) as RoutineTest;
  } catch {
    return;
  }
}

export default class RoutineTesterRoute extends Route {
  model({ data }: { data?: string }): RoutineTest | undefined {
    return decode(data);
  }
}

class RoutineTesterTemplate extends Component<{ Args: { model?: RoutineTest } }> {
  @service('router') declare emberRouter: RouterService;

  gotoResults = (data: RoutineTest) => {
    const qs = compressToEncodedURIComponent(JSON.stringify(data));

    this.emberRouter.transitionTo('choreography.routines.results', qs);
  };

  <template>
    {{pageTitle "Kür Analyse"}}

    <Page @title="Kür Analyse">
      <RoutineTesterForm @submit={{this.gotoResults}} @data={{@model}} />
    </Page>
  </template>
}

export { RoutineTesterTemplate };
