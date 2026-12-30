import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';

import { link } from 'ember-link';
import { pageTitle } from 'ember-page-title';

import { Game } from '#games';

import { Page } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingPlanningGamesRoute extends Route {}

const TrainingPlanningGamesTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Spiele"}}

  <Page @title="Spiele">
    <ul>
      {{#let (link "games" Game.Bingo) as |bingoLink|}}
        <li>
          <a href={{bingoLink.url}} {{on "click" bingoLink.transitionTo}}>Bingo</a><br />
          Spielerische Sensibilisierung für Aspekte, die man besser
          <LinkTo @route="choreography.not-todo-list"><i>nicht macht</i> in einer Kür</LinkTo>.
        </li>
      {{/let}}
    </ul>
  </Page>
</template>;

export { TrainingPlanningGamesTemplate };
