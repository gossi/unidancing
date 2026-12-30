import './schema';

import { resource, resourceFactory } from 'ember-resources';
import { sweetenOwner } from 'ember-sweet-owner';

import { getCollection, getRecord } from '#support/content';

import type { Skill } from './domain-objects';
import type { LinkManagerService } from 'ember-link';

/** request builders for the `skills` collection (`content/skills`) */

export const getSkills = () => getCollection<Skill>('skills');
export const getSkill = (id: string) => getRecord<Skill>('skill', 'skills', id);

export const buildSkillLink = resourceFactory((skill: string) => {
  return resource(({ owner }) => {
    const { services } = sweetenOwner(owner);
    const { linkManager } = services;

    return (linkManager as LinkManagerService).createLink({
      route: 'skills.details',
      models: [skill]
    });
  });
});
