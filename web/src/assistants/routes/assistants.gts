import Route from '@ember/routing/route';

import { findAssistant } from '../assistants';

import type { Assistant } from '../assistants';
import type { TOC } from '@ember/component/template-only';

export default class AssistantsRoute extends Route {
  model({ assistant }: { assistant: Assistant }) {
    return findAssistant(assistant);
  }
}

const AssistantsTemplate: TOC<{ Args: { model?: ReturnType<typeof findAssistant> } }> = <template>
  {{#if @model}}
    {{! @glint-ignore }}
    <@model />
  {{/if}}
</template>;

export { AssistantsTemplate };
