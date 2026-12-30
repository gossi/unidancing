import { buildRegistry } from 'ember-strict-application-resolver/build-registry';

import { buildRoutes } from '#support/routing';

import GamesRoute, { GamesTemplate } from './routes/games';

export { GameFactory } from './components/game-factory';
export type { AllGameParams, GameParams } from './games';
export { ALL_GAME_PARAMS, Game } from './games';
export type { GameLinkBuilder } from './resources';
export { buildGameLink } from './resources';

/**
 * @internal
 */
export const GamesManifest = {
  buildRegistry: buildRegistry({
    './routes/games': GamesRoute,
    './templates/games': GamesTemplate
  }),
  buildRoutes: buildRoutes(function () {
    this.route('games', { path: '/games/:game' });
  })
};
