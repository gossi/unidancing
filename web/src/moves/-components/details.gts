import { uniqueId } from '@ember/helper';

import { Markdown } from '#support/content';
import { Icon, VideoPlayer } from '#ui';

import { Card, Page } from '@hokulea/ember';

import { buildMoveLink } from '../-queries';

import type { Move } from '..';
import type { TOC } from '@ember/component/template-only';

export interface MoveDetailsSignature {
  Args: {
    move: Move;
  };
}

const MoveDetails: TOC<MoveDetailsSignature> = <template>
  <Page class="page">
    <:title><Icon @icon="move" /> {{@move.title}}</:title>
    <:description>
      {{#if @move.description}}
        <Markdown @markdown={{@move.description}} />
      {{/if}}

      {{#each @move.tags as |tag|}}
        <code>{{tag}}</code>
      {{/each}}
    </:description>

    <:content>
      <div class="layout">
        <section class="main">
          {{#if @move.video}}
            <VideoPlayer @url={{@move.video}} />
          {{/if}}

          {{#if @move.instruction}}
            <h2>Anleitung</h2>
            <Markdown @markdown={{@move.instruction}} />
          {{/if}}
        </section>

        {{#if (or @move.moves @move.links)}}
          <aside>
            <Card>
              {{#if @move.moves}}
                {{#let (uniqueId) as |moveId|}}
                  <nav class="flow" aria-labelledby={{moveId}}>
                    <span id={{moveId}}>Siehe auch:</span>

                    <ul>
                      {{#each @move.moves as |move|}}
                        <li>
                          {{#let (buildMoveLink move.id) as |l|}}
                            <a href={{l.url}} {{on "click" l.transitionTo}}>
                              <Icon @icon="exercise" />
                              {{move.title}}
                            </a>
                          {{/let}}
                        </li>
                      {{/each}}

                      {{#each @move.links as |see|}}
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
            </Card>
          </aside>
        {{/if}}
      </div>
    </:content>
  </Page>
  <style scoped>
    .page {
      header > p > p:not(:has(+ *)) {
        padding: 0;
      }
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

    .player {
      margin-bottom: 2em; /* boooh */
    }
  </style>
</template>;

export { MoveDetails };
