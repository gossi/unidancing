import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import { service } from '@ember/service';

import { getRequestState } from '@warp-drive/ember';

import { asAwfulPractices, getAwfulPractices } from '../../../awful-practices/-queries';
import { AwfulPracticeDetails } from '../../../awful-practices/components';

import type { NotTodoList } from './domain';
import type { Store } from '#support/content';

interface NotTodoListResultsSignature {
  Args: {
    data: NotTodoList;
  };
}

export class NotTodoListResults extends Component<NotTodoListResultsSignature> {
  @service declare store: Store;

  @cached
  get request() {
    return this.store.request(getAwfulPractices());
  }

  get practices() {
    const data = getRequestState(this.request).value?.data;

    if (!data) {
      return;
    }

    return asAwfulPractices(data).filter((p) => this.args.data.includes(p.id));
  }

  <template>
    {{#if this.practices}}
      {{#each this.practices as |practice|}}
        <AwfulPracticeDetails @practice={{practice}} />
      {{/each}}
    {{/if}}
  </template>
}
