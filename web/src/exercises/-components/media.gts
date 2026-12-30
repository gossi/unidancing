import {
  asDanceMix,
  asLoop,
  asMaterial,
  asSong,
  isDanceMix,
  isLoop,
  isMaterial,
  isSong
} from '../domain-objects';
import { DanceMix } from './media/dance-mix';
import { Looper } from './media/loop';
import { Song } from './media/song';

import type { ExerciseMedia } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';

// Glimmer templates don't narrow the media union through `{{#if}}`, so the
// guards below come with small cast helpers for the component arguments.

interface MediaSignature {
  Args: {
    media: ExerciseMedia[];
  };
}

export const Media: TOC<MediaSignature> = <template>
  {{#each @media as |m|}}
    {{#if (isDanceMix m)}}
      <DanceMix @media={{asDanceMix m}} />
    {{/if}}

    {{#if (isLoop m)}}
      <Looper @media={{asLoop m}} />
    {{/if}}

    {{#if (isSong m)}}
      <Song @media={{asSong m}} />
    {{/if}}

    {{#if (isMaterial m)}}
      {{#let (asMaterial m) as |mat|}}
        <ul>
          {{#each mat.material as |item|}}
            <li>{{item}}</li>
          {{/each}}
        </ul>
      {{/let}}
    {{/if}}
  {{/each}}
</template>;
