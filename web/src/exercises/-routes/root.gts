import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import type { TOC } from '@ember/component/template-only';

export default class ExerciseRootRoute extends Route {}

const ExerciseRootTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Übungen"}}

  {{outlet}}
</template>;

export { ExerciseRootTemplate };
