import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';

import IconArrowLeft from '~icons/ph/arrow-left';

import { Icon } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class ArtsIndexRoute extends Route {}

const ArtsIndexTemplate: TOC<{ Args: Record<string, never> }> = <template>
  <div class="content">
    <p>Kurze Vorstellung der Kunstformen inklusive Geschichte und historische Relevanz, sowie die
      <LinkTo @route="moves">Moves</LinkTo>
      und
      <LinkTo @route="exercises">Übungen</LinkTo>
      die diesen Kunstformen zugeschrieben werden können.</p>

    <p><Icon @icon={{IconArrowLeft}} /> Kunstform auswählen</p>
  </div>

  <style scoped>
    .content {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-primitive0);
    }
  </style>
</template>;

export { ArtsIndexTemplate };
