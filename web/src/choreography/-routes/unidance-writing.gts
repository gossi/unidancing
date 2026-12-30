import Route from '@ember/routing/route';

import { pageTitle } from 'ember-page-title';

import type { TOC } from '@ember/component/template-only';

export default class ChoreographyUniDanceWritingRoute extends Route {}

const ChoreographyUniDanceWritingTemplate: TOC<{ Args: Record<string, never> }> = <template>
  {{pageTitle "UniDance Writing"}}

  <h2>UniDance Writing</h2>

  <p>Der Begriff
    <b>Choreographie</b>
    bedeutet wörtlich "Tanz-Schreiben" und leitet sich aus dem griechischen ”χορεία” (khorós = Tanz)
    und ”γραφή” (gráphō = schreiben) ab. Im Tanzen haben sich unter dem Begriff
    <i>Dance Writing</i>
    Schablonen geformt, mit denen eine Choreographie auf Papier gebracht werden kann (ähnlich der
    Noten für ein Musikstück).
  </p><p>
    Mit
    <b>UniDance Writing</b>
    hat David Weichenberger an der Freestyle Convention (2015) den Transfer zum Einradfahren
    geschlagen. In dieser Diskussionsrunde kristallisierten sich unterschiedliche Formate für
    verschiedene Verwendungszwecke heraus.
  </p>

  tbd.
</template>;

export { ChoreographyUniDanceWritingTemplate };
