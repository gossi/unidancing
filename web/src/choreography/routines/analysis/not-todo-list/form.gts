import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import { service } from '@ember/service';

import { getRequestState } from '@warp-drive/ember';

import { asAwfulPractices, getAwfulPractices } from '../../../awful-practices/-queries';

import type { NotTodoListFormData } from './domain';
import type { FormBuilder } from '@hokulea/ember';
import type { Store } from '#support/content';

interface NotTodoListFormSignature {
  Args: {
    form: FormBuilder<NotTodoListFormData>;
  };
}

export class NotTodeListForm extends Component<NotTodoListFormSignature> {
  @service declare store: Store;

  @cached
  get request() {
    return this.store.request(getAwfulPractices());
  }

  get practices() {
    const data = getRequestState(this.request).value?.data;

    return data ? asAwfulPractices(data) : undefined;
  }

  <template>
    {{#let @form as |f|}}
      {{#if this.practices}}
        <f.MultipleChoice @name="not-todo-list" @label="" as |c|>
          {{#each this.practices as |practice|}}
            <c.Option @value={{practice.id}} @label={{practice.title}} />
          {{/each}}
        </f.MultipleChoice>
      {{/if}}
    {{/let}}
  </template>
}
