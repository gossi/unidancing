import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import type { TOC } from '@ember/component/template-only';

export default class CoursesRootRoute extends Route {}

const CoursesRootTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Kurse"}}

  {{outlet}}
</template>;

export { CoursesRootTemplate };
