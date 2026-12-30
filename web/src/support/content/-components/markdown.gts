import { htmlSafe } from '@ember/template';

import { Marked } from 'marked';

import type { TOC } from '@ember/component/template-only';

// local instance instead of the global `marked` singleton: content is
// authored in our own repo through Sveltia, so the markdown is trusted and
// its HTML is rendered as-is (this replaces Tina's AST-based renderer);
// `async: false` keeps parsing synchronous for templates
const renderer = new Marked({ async: false, gfm: true, breaks: false });

const toHtml = (markdown?: string | null) =>
  markdown ? htmlSafe(renderer.parse(markdown) as string) : undefined;

/** Renders a markdown string from the content documents. */
const Markdown: TOC<{
  Element?: HTMLElement;
  Args: { markdown?: string | null };
}> = <template>
  {{#if @markdown}}
    {{toHtml @markdown}}
  {{/if}}
</template>;

export { Markdown };
