import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { concat } from '@ember/helper';
import Route from '@ember/routing/route';
import { isDevelopingApp } from '@embroider/macros';

import { t } from 'ember-intl';
import formatDate from 'ember-intl/helpers/format-date';
import { link } from 'ember-link';
import { pageTitle } from 'ember-page-title';
import { decompressFromEncodedURIComponent } from 'lz-string';

import IconClipboardText from '~icons/ph/clipboard-text';
import IconDownloadSimple from '~icons/ph/download-simple';
import IconExport from '~icons/ph/export';
import IconPencilSimple from '~icons/ph/pencil-simple';

import { IconButton, Page, Popover, popover, TextArea, TextInput } from '@hokulea/ember';

import { copyToClipboard, selectWhenFocus } from '../-utils';
import { Share, Toolbar } from '../analysis/-components';
import { type RoutineResult, type RoutineTest } from '../analysis/domain-objects';
import { RoutineResults } from '../analysis/results';
import { evaluateTimeTracking } from '../analysis/time-tracking/domain';
import { scoreArtistic } from '../artistic/actions';
import { loadSystem, loadSystemDescriptor } from '../systems/actions';

import type { WireTimeTracking } from '../analysis/time-tracking/domain';

interface ResultsModel {
  raw: string;
  routine: RoutineResult;
}

function decodeRoutine(param: string): RoutineResult {
  const data = JSON.parse(decompressFromEncodedURIComponent(param)) as RoutineTest;
  const results: Partial<RoutineResult> = {
    rider: data.rider,
    type: data.type,
    date: data.date,
    event: data.event,
    video: data.video,
    notTodoList: data.notTodoList
  };

  if (data.artistic) {
    const system = loadSystem(loadSystemDescriptor(data.artistic.name));

    results.artistic = scoreArtistic(system, data.artistic);
  }

  if (data.timeTracking) {
    results.timeTracking = {
      ...(data.timeTracking as WireTimeTracking),
      ...evaluateTimeTracking(data.timeTracking as WireTimeTracking)
    };
  }

  return results as RoutineResult;
}

export default class RoutineResultsRoute extends Route {
  model({ data }: { data: string }): ResultsModel {
    return { raw: data, routine: decodeRoutine(data) };
  }
}

class RoutineResultsTemplate extends Component<{ Args: { model: ResultsModel } }> {
  @tracked exportShown = false;

  exportAvailable = isDevelopingApp();

  get shareLink() {
    try {
      return globalThis.location.href;
    } catch {
      return '';
    }
  }

  get exportLink() {
    const url = new URL(this.shareLink);

    url.hostname = 'unidancing.art';
    url.port = '';
    url.protocol = 'https';

    return url.href;
  }

  get exportData() {
    return JSON.stringify(this.args.model.routine, undefined, '  ');
  }

  toggleExport = () => {
    this.exportShown = !this.exportShown;
  };

  <template>
    {{#let
      (concat @model.routine.rider (if @model.routine.event (concat " @ " @model.routine.event)))
      as |title|
    }}
      {{pageTitle title}}
      <Page @title={{title}}>
        <:description>
          {{#if (or @model.routine.type @model.routine.date)}}
            <p>
              {{#if @model.routine.type}}
                {{t (concat "choreography.routines.type." @model.routine.type)}}
              {{/if}}

              {{#if @model.routine.date}}
                <time datetime={{@model.routine.date}}>{{formatDate @model.routine.date}}</time>
              {{/if}}
            </p>
          {{/if}}

          <Toolbar>
            <Share @routine={{@model.routine}} />

            <IconButton
              @icon={{IconPencilSimple}}
              @importance="subtle"
              @spacing="-1"
              @label="Bearbeiten"
              @push={{link "choreography.routines.test_load" @model.raw}}
            />
            {{#if this.exportAvailable}}
              <IconButton
                @icon={{IconDownloadSimple}}
                @importance="subtle"
                @spacing="-1"
                @label="Speichern"
                @push={{this.toggleExport}}
                aria-pressed={{this.exportShown}}
              />

              {{#let (popover position="bottom-start") as |po|}}
                <IconButton
                  @icon={{IconExport}}
                  @importance="subtle"
                  @spacing="-1"
                  @label="Teilen auf unidancing.art"
                  {{po.trigger}}
                />

                <Popover {{po.target}} class="share">
                  <p>Teile den Link zur Kür-Analyse auf unidancing.art:</p>
                  <div>
                    <TextInput @value={{this.exportLink}} readonly {{selectWhenFocus}} />
                    <IconButton
                      @icon={{IconClipboardText}}
                      @importance="subtle"
                      @spacing="-1"
                      @label="Kopieren"
                      @push={{fn copyToClipboard this.exportLink}}
                    />
                  </div>
                </Popover>
              {{/let}}
            {{/if}}
          </Toolbar>

          {{#if this.exportShown}}
            <TextArea @value={{this.exportData}} class="exportData" readonly {{selectWhenFocus}} />
          {{/if}}
        </:description>
        <:content>
          <RoutineResults @data={{@model.routine}} />
        </:content>
      </Page>
    {{/let}}
    <style scoped>
      .exportData {
        box-sizing: border-box;
        width: 100%;
        height: 200px;

        font-family: monospace;
        font-size: var(--s-1);
      }
    </style>
  </template>
}

export { RoutineResultsTemplate };
