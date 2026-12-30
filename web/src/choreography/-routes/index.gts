import Route from '@ember/routing/route';

import type { TOC } from '@ember/component/template-only';

export default class ChoreographyIndexRoute extends Route {}

const ChoreographyIndexTemplate: TOC<{ Args: Record<string, never> }> = <template>
  <blockquote>
    <b>Choreographie</b>
    ist die Kunst und das Handwerk Bewegungenssequenzen zu designen. In einer
    <i>Choreographie</i>
    sind Bewegungsablauf, -form oder beides
    <i>niedergeschrieben</i>.
  </blockquote>
</template>;

export { ChoreographyIndexTemplate };
