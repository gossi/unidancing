import Route from '@ember/routing/route';

import { Page } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';

export default class TrainingPlanningPlansRoute extends Route {}

const TrainingPlanningPlansTemplate: TOC<{ Args: Record<string, never> }> = <template>
  <Page @title="Trainingspläne">
    rr
  </Page>
</template>;

export { TrainingPlanningPlansTemplate };
