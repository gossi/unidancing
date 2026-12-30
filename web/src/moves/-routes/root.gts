import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import type { TOC } from '@ember/component/template-only';

export default class MovesRootRoute extends Route {}

const MovesRootTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "Moves"}}

  {{outlet}}
</template>;

export { MovesRootTemplate };
