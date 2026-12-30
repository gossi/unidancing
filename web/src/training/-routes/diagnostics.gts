import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import type { TOC } from '@ember/component/template-only';

export default class TrainingDiagnosticsRoute extends Route {}

const TrainingDiagnosticsTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Diagnostik"}}

  {{outlet}}
</template>;

export { TrainingDiagnosticsTemplate };
