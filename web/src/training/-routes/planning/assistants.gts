import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import { Assistant, buildAssistantLink } from '#assistants';

import { Page } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingPlanningAssistantsRoute extends Route {}

const TrainingPlanningAssistantsTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Assistenten"}}

  <Page @title="Assistenten">
    <ul>
      {{#let (buildAssistantLink Assistant.DanceMix) as |link|}}
        <li>
          <a href={{link.url}} {{on "click" link.open}}>Dance Mix</a><br />
          Super Mix zum Freestylen. Einmal anschalten und die Jukebox geht los. Wechselt den Song
          für genügend Abwechselung. Super Training für die ganze Gruppe.
        </li>
      {{/let}}

      {{#let (buildAssistantLink Assistant.Looper) as |link|}}
        <li>
          <a href={{link.url}} {{on "click" link.transitionTo}}>Loops</a><br />
          Die gleiche Sequenz von einem Lied? Immer und immer wieder? Genau das sind Loops, ideal
          zum einstudieren von kurzen Choreos.
        </li>
      {{/let}}
    </ul>
  </Page>
</template>;

export { TrainingPlanningAssistantsTemplate };
