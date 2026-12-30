import { concat } from '@ember/helper';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { t } from 'ember-intl';
import formatDate from 'ember-intl/helpers/format-date';
import { link } from 'ember-link';
import { pageTitle } from 'ember-page-title';
import { compressToEncodedURIComponent } from 'lz-string';

import IconPencilSimple from '~icons/ph/pencil-simple';

import { IconButton, Page } from '@hokulea/ember';

import { Share, Toolbar } from '../analysis/-components';
import { asRoutineResult, getRoutine } from '../analysis/-queries';
import { type RoutineResult } from '../analysis/domain-objects';
import { RoutineResults } from '../analysis/results';

import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

function toUrlParam(data: RoutineResult) {
  return compressToEncodedURIComponent(JSON.stringify(data));
}

export default class RoutineDetailsRoute extends Route {
  @service declare store: Store;

  async model({ path }: { path: string }): Promise<RoutineResult> {
    const { content } = await this.store.request(getRoutine(path));

    return asRoutineResult(content.data);
  }
}

const RoutineDetailsTemplate: TOC<{ Args: { model: RoutineResult } }> = <template>
  {{#let (concat @model.rider (if @model.event (concat " @ " @model.event))) as |title|}}
    {{pageTitle title}}
    <Page @title={{title}}>
      <:description>
        {{#if (or @model.type @model.date)}}
          <p>
            {{#if @model.type}}
              {{t (concat "choreography.routines.type." @model.type)}}
            {{/if}}

            {{#if @model.date}}
              <time datetime={{@model.date}}>{{formatDate @model.date}}</time>
            {{/if}}
          </p>
        {{/if}}

        <Toolbar>
          <Share @routine={{@model}} />

          <IconButton
            @icon={{IconPencilSimple}}
            @importance="subtle"
            @spacing="-1"
            @label="Bearbeiten"
            @push={{link "choreography.routines.test_load" (toUrlParam @model)}}
          />
        </Toolbar>
      </:description>
      <:content>
        <RoutineResults @data={{@model}} />
      </:content>
    </Page>
  {{/let}}
</template>;

export { RoutineDetailsTemplate };
