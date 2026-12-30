import { uniqueId } from '@ember/helper';

import { buildSkillLink } from '#skills';
import { Markdown } from '#support/content';
import { Icon, Tag, VideoPlayer } from '#ui';

import { Card, Page } from '@hokulea/ember';

import { buildExerciseLink } from '../-queries';
import {
  asDifficulty,
  asLocomotion,
  asMediaCollection,
  asPersonal,
  isMaterial
} from '../domain-objects';
import { FormatLocomotion, FormatPersonal } from './-formatters';
import Difficulty from './difficulty';
import { Instruction } from './instruction';
import { Media } from './media';

import type { Exercise, ExerciseMedia } from '../domain-objects';
import type { TOC } from '@ember/component/template-only';
import type { Maybe } from '#support/content';

function hasMaterial(media: Maybe<Maybe<ExerciseMedia>[]> | undefined) {
  // @ts-expect-error some tina types, huh?
  return media?.some((material: ExerciseMedia) => isMaterial(material));
}

function filterMaterial(media: Maybe<Maybe<ExerciseMedia>[]> | undefined) {
  // @ts-expect-error some tina types, huh?
  return (media ?? []).filter((material: ExerciseMedia) => isMaterial(material)) as ExerciseMedia[];
}

export interface ExerciseDetailsSignature {
  Args: {
    exercise: Exercise;
  };
}

const ExerciseDetails: TOC<ExerciseDetailsSignature> = <template>
  <Page>
    <:title><Icon @icon="exercise" /> {{@exercise.title}}</:title>
    <:description>
      <Difficulty @difficulty={{asDifficulty @exercise.difficulty}} />

      {{#each @exercise.personal as |personal|}}
        <Tag><FormatPersonal @personal={{asPersonal personal}} /></Tag>
      {{/each}}

      {{#each @exercise.locomotion as |locomotion|}}
        <Tag><FormatLocomotion @locomotion={{asLocomotion locomotion}} /></Tag>
      {{/each}}

      {{#each @exercise.tags as |tag|}}
        <Tag>#{{tag}}</Tag>
      {{/each}}
    </:description>

    <:content>
      <div class="layout">
        <section class="main">
          {{#if @exercise.media}}
            <header class="header">
              <Media @media={{asMediaCollection @exercise.media}} />
            </header>
          {{/if}}

          {{#if @exercise.video}}
            <VideoPlayer @url={{@exercise.video}} class="player" />
          {{/if}}

          <Markdown @markdown={{@exercise.body}} />

          {{#if @exercise.instruction}}
            <h2>Verlauf</h2>

            <Instruction @instructions={{@exercise.instruction}} />
          {{/if}}
        </section>

        {{#if
          (or @exercise.links @exercise.exercises @exercise.skills (hasMaterial @exercise.media))
        }}
          <aside>
            <Card>
              {{#if (or @exercise.links @exercise.exercises)}}
                {{#let (uniqueId) as |exercisesId|}}
                  <nav class="flow" aria-labelledby={{exercisesId}}>
                    <span id={{exercisesId}}>Siehe auch:</span>

                    <ul>
                      {{#each @exercise.exercises as |ex|}}
                        <li>
                          {{#let (buildExerciseLink ex.id) as |l|}}
                            <a href={{l.url}} {{on "click" l.transitionTo}}>
                              <Icon @icon="exercise" />
                              {{ex.title}}
                            </a>
                          {{/let}}
                        </li>
                      {{/each}}

                      {{#each @exercise.links as |see|}}
                        <li>
                          <a href={{see.url}} target="_blank" rel="noopener noreferrer">
                            <Icon @icon="link" />
                            {{if see.label see.label see.url}}
                          </a>
                        </li>
                      {{/each}}
                    </ul>
                  </nav>
                {{/let}}
              {{/if}}

              {{#if @exercise.skills}}
                {{#let (uniqueId) as |skillsId|}}
                  <nav class="flow" aria-labelledby={{skillsId}}>
                    <span id={{skillsId}}>Fertigkeiten:</span>

                    <ul>
                      {{#each @exercise.skills as |skill|}}
                        <li>
                          {{#let (buildSkillLink skill.id) as |l|}}
                            <a href={{l.url}} {{on "click" l.transitionTo}}>
                              <Icon @icon="skill" />
                              {{skill.title}}
                            </a>
                          {{/let}}
                        </li>
                      {{/each}}
                    </ul>
                  </nav>
                {{/let}}
              {{/if}}

              {{#if (hasMaterial @exercise.media)}}
                <ul>
                  Das brauchst du:

                  <Media @media={{filterMaterial @exercise.media}} />
                </ul>
              {{/if}}
            </Card>
          </aside>
        {{/if}}
      </div>
    </:content>
  </Page>
  <style scoped>
    .header {
      margin-bottom: var(--typography-spacing-vertical);
    }

    .tagline {
      padding-inline-start: 2.5em;
    }

    .layout {
      display: flex;
      flex-wrap: wrap;
      gap: 2rem;

      iframe {
        margin-bottom: var(--block-spacing-vertical);
      }

      .main {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-primitive0);
      }

      aside {
        ul {
          padding: 0;
          list-style-type: none;
          display: flex;
          flex-direction: column;
          gap: var(--spacing-container-4);
        }

        li a {
          display: inline-block;
          text-indent: 1.2em hanging;
        }
      }
    }

    .layout > :last-child {
      flex-basis: 30%;
      flex-grow: 1;
    }

    .layout > :first-child {
      flex-basis: 0;
      flex-grow: 999;
      min-inline-size: 65%;
    }

    .video {
      width: 80vw;
    }

    .curriculum {
      container-type: inline-size;

      & > div {
        display: grid;
        grid-template-columns: repeat(4, auto);

        & > div {
          display: grid;
          grid-column: span 4;
          grid-template-columns: subgrid;

          border-block-start: 1px solid var(--shape-stroke-color);
          border-inline-start: 1px solid var(--shape-stroke-color);

          & > * {
            padding: 0.5rem 0.75rem;
            border-inline-end: 1px solid var(--shape-stroke-color);

            &:first-child {
              border-block-end: 1px solid var(--shape-stroke-color);
            }
          }

          &:last-child {
            border-block-end: 1px solid var(--shape-stroke-color);
          }
        }

        [data-header] {
          background: var(--surface-container1);
          border-block-end: 1px solid var(--shape-stroke-color);
        }

        [data-title] {
          grid-column: span 4;
          background: var(--surface-container);

          details {
            &[open] summary {
              margin-block-end: var(--spacing-primitive-2);
            }

            :not(summary) {
              color: var(--typography-muted);
            }
          }
        }

        [data-instruction] {
          & > * + * {
            margin-block-start: 1em;
          }
        }

        @container (inline-size < 40em) {
          grid-template-columns: auto;
          gap: var(--spacing-container0);

          & > div {
            grid-column: auto;
            grid-template-areas:
              "title title"
              "duration method"
              "instruction instruction"
              "media media";
            grid-template-columns: 1fr 1fr;
            border-block-end: 0;

            & > * {
              border-block-end: 1px solid var(--shape-stroke-color);
            }

            &:last-child {
              border-block-end: 0;
            }
          }

          [data-header] {
            display: none;
          }

          [data-title] {
            grid-area: title;
            grid-column: auto;
            grid-column: span 2;
          }

          [data-duration] {
            grid-area: duration;
          }

          [data-instruction] {
            grid-area: instruction;
          }

          [data-method] {
            grid-area: method;
          }

          [data-media] {
            grid-area: media;
          }
        }
      }
    }
  </style>
</template>;

export { ExerciseDetails };
