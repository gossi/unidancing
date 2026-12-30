import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { service } from '@ember/service';

import { getRequestState } from '@warp-drive/ember';

import { asAwfulPractices, getAwfulPractices } from '../awful-practices/-queries';
import { AwfulPracticeDetails, TagLabel } from '../awful-practices/components';
import { filterByTag, TAGS } from '../awful-practices/domain-objects';

import type { Tag } from '../awful-practices/domain-objects';
import type { Store } from '#support/content';

export default class ChoreographyNotTodoList extends Component {
  @service declare store: Store;

  @tracked tag?: Tag;

  setFilter = (tag: Tag) => {
    return () => {
      this.tag = tag === this.tag ? undefined : tag;
    };
  };

  @cached
  get request() {
    return this.store.request(getAwfulPractices());
  }

  get practices() {
    const data = getRequestState(this.request).value?.data;

    if (!data) {
      return;
    }

    let practices = asAwfulPractices(data);

    if (this.tag) {
      practices = filterByTag(practices, this.tag);
    }

    return practices;
  }

  <template>
    <p>
      Filter:
      {{#each TAGS as |tag|}}
        <TagLabel
          @tag={{tag}}
          @selected={{eq tag this.tag}}
          role="button"
          {{on "click" (this.setFilter tag)}}
        />
      {{/each}}
    </p>

    {{#if this.practices}}
      {{#each this.practices as |principle|}}
        <AwfulPracticeDetails @practice={{principle}} />
      {{/each}}
    {{/if}}
  </template>
}
