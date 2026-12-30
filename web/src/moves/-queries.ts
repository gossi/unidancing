import './schema';

import { resource, resourceFactory } from 'ember-resources';
import { sweetenOwner } from 'ember-sweet-owner';

import { getCollection, getRecord } from '#support/content';

import type { Move } from './domain-objects';
import type { LinkManagerService } from 'ember-link';

/** request builders for the `move` collection (`content/moves`) */

export const getMoves = () => getCollection<Move>('moves');
export const getMove = (id: string) => getRecord<Move>('move', 'moves', id);

export const buildMoveLink = resourceFactory((move: string) => {
  return resource(({ owner }) => {
    const { services } = sweetenOwner(owner);
    const { linkManager } = services;

    return (linkManager as LinkManagerService).createLink({
      route: 'moves.details',
      models: [move]
    });
  });
});
