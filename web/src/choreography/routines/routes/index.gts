import './routines.css';

import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { link } from 'ember-link';
import { pageTitle } from 'ember-page-title';

import { Button, Page } from '@hokulea/ember';

import { asRoutineResults, getRoutines } from '../analysis/-queries';
import { Routines } from '../analysis/routines';

import type { RoutineResult } from '../analysis/domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class RoutinesIndexRoute extends Route {
  @service declare store: Store;

  async model(): Promise<RoutineResult[]> {
    const { content } = await this.store.request(getRoutines());

    return asRoutineResults(content.data);
  }
}

const RoutinesIndexTemplate: TOC<{ Args: { model: RoutineResult[] } }> = <template>
  {{pageTitle "Küren"}}

  <Page @title="Küren">
    <p>
      <Button @push={{link "choreography.routines.test"}}>Küranalyse starten</Button>
    </p>

    <Routines @routines={{@model}} />
  </Page>
</template>;

export { RoutinesIndexTemplate };
