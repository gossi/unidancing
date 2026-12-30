import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import { asGame, findGame, getGameTitle } from '../games';

import type { Game } from '../games';
import type { TOC } from '@ember/component/template-only';

export default class GamesRoute extends Route {
  model(params: { game: string }) {
    const game = params.game as unknown as Game;

    return {
      title: getGameTitle(asGame(game)),
      Game: findGame(game)
    };
  }
}

const GamesTemplate: TOC<{
  Args: { model: { title: string; Game?: ReturnType<typeof findGame> } };
}> = <template>
  {{#let @model.Game as |GameComponent|}}
    {{#if GameComponent}}
      {{pageTitle @model.title}}
      {{! @glint-ignore }}
      <GameComponent />
    {{/if}}
  {{/let}}
</template>;

export { GamesTemplate };
