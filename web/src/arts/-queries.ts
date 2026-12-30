import './schema';

import { resource, resourceFactory } from 'ember-resources';
import { sweetenOwner } from 'ember-sweet-owner';

import { getCollection, getRecord } from '#support/content';

import type { Art } from './domain-objects';
import type { LinkManagerService } from 'ember-link';

/** request builders for the `art` collection (`content/arts`) */

export const getArts = () => getCollection<Art>('arts');
export const getArt = (id: string) => getRecord<Art>('art', 'arts', id);

export const buildArtLink = resourceFactory((art: string) => {
  return resource(({ owner }) => {
    const { services } = sweetenOwner(owner);
    const { linkManager } = services;

    return (linkManager as LinkManagerService).createLink({
      route: 'arts.details',
      models: [art]
    });
  });
});
