import { LinkTo } from '@ember/routing';
import Route from '@ember/routing/route';

import { CardSection, Features } from '#ui';

import { Page } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingPlanningIndexRoute extends Route {}

const TrainingPlanningIndexTemplate: TOC<{ Args: Record<string, never> }> = <template>
  <Page @title="Trainingsplanung">
    <p>Trainingsgestaltung und Trainingspläne.</p>

    <Features>
      {{! <CardSection>
          <:header><h2><LinkTo
                @route="training.planning.plans"
              >Trainingspläne</LinkTo></h2></:header>
          <:body>

            ...
          </:body>
        </CardSection> }}

      <CardSection>
        <:header><h2><LinkTo
              @route="training.planning.units"
            >Trainingsgestaltung</LinkTo></h2></:header>
        <:body>
          Zusammenstellung einer Trainigseinheit.
        </:body>
      </CardSection>
    </Features>
  </Page>
</template>;

export { TrainingPlanningIndexTemplate };
