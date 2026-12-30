import Route from '@ember/routing/route';

import type { TOC } from '@ember/component/template-only';

export default class RoutinesRoute extends Route {}

const RoutinesTemplate: TOC<{ Args: Record<string, never> }> = <template>{{outlet}}</template>;

export { RoutinesTemplate };
