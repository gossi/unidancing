import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';

import { CardSection, Features } from '#ui';

import type { TOC } from '@ember/component/template-only';

export default class TrainingIndexRoute extends Route {}

const TrainingIndexTemplate: TOC<{ Args: Record<string, never> }> = <template>
  <p>
    Materialien und Informationen zur Trainingsgestaltung und -auswertung.
  </p>

  <Features>
    <CardSection>
      <:header><h2><LinkTo
            @route="training.athletic-profile"
          >Leistungsprofil</LinkTo></h2></:header>
      <:body>
        Leistungsvoraaussetzungen an Athleten zur Erbringung der Wettkampfleistung im UniDancing.
      </:body>
    </CardSection>

    <CardSection>
      <:header><h2><LinkTo @route="training.planning">Planung</LinkTo></h2></:header>
      <:body>
        Trainingsgestaltung und Trainingspläne.
      </:body>
    </CardSection>
  </Features>

  <Features>
    <CardSection>
      <:header><h2><LinkTo @route="training.control">Steuerung</LinkTo></h2></:header>
      <:body>
        Steuergrößen für das Kür-Training.
      </:body>
    </CardSection>

    <CardSection>
      <:header><h2><LinkTo @route="training.diagnostics">Diagnostik</LinkTo></h2></:header>
      <:body>
        Kenngrößen und -werte für die Trainingsanalyse von Küren.
      </:body>
    </CardSection>
  </Features>
</template>;

export { TrainingIndexTemplate };
