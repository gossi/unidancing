import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { Page } from '@hokulea/ember';

import { getSkills } from '../-queries';

import type { Skill } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class SkillsIndexRoute extends Route {
  @service declare store: Store;

  async model(): Promise<Skill[]> {
    const { content } = await this.store.request(getSkills());

    return content.data;
  }
}

const SkillsIndexTemplate: TOC<{ Args: { model: Skill[] } }> = <template>
  {{pageTitle "Fertigkeiten"}}

  <Page @title="Fertigkeiten">
    <ul>
      {{#each @model as |skill|}}
        <li>
          <LinkTo @route="skills.details" @model={{skill.id}}>{{skill.title}}</LinkTo>
        </li>
      {{/each}}
    </ul>
  </Page>
</template>;

export { SkillsIndexTemplate };
