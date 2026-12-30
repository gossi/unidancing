import Route from '@ember/routing/route';
import { service } from '@ember/service';

import { pageTitle } from 'ember-page-title';

import { Markdown } from '#support/content';

import { Page } from '@hokulea/ember';

import { getSkill } from '../-queries';

import type { Skill } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Store } from '#support/content';

export default class SkillDetailsRoute extends Route {
  @service declare store: Store;

  async model({ id }: { id: string }): Promise<Skill> {
    const { content } = await this.store.request(getSkill(id));

    return content.data;
  }
}

const SkillDetailsTemplate: TOC<{ Args: { model: Skill } }> = <template>
  {{pageTitle @model.title}}

  <Page @title={{@model.title}}>
    <Markdown @markdown={{@model.body}} />
  </Page>
</template>;

export { SkillDetailsTemplate };
