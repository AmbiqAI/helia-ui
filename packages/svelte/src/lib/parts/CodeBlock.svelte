<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A code sample rendered through Expressive Code: the highlighted source in a
  frame, with the frame's own copy control.

  A wrapper over Expressive Code rather than a frame of its own: a page that
  mixes a fence with this part has to show one object, not two. The part
  stays because it is the form a component can render from data, and because
  `filename`, `label` and `lineNumbers` have no fence spelling.

  The markup is made on the server only, so the highlighter never reaches the
  browser. On hydration the client has no markup to offer, and Svelte keeps
  the server's `{@html}` as it is rather than replacing it, which is the
  documented outcome of an `{@html}` that differs between the two renders.
  The site is a multi-page one (every link is a full load), so the part is
  never rendered fresh in the browser.
-->
<script lang="ts" module>
  export type CodeLanguage =
    | 'bash'
    | 'c'
    | 'cpp'
    | 'diff'
    | 'json'
    | 'plaintext'
    | 'python'
    | 'sh'
    | 'tsx'
    | 'typescript';

  export const CODE_FRAMES = {
    bare: 'none',
    code: 'code',
    terminal: 'terminal',
  } as const;

  /* A non-empty stand-in, because an empty `{@html}` does not claim the
     server's nodes during hydration and the mismatch remounts the page. */
  export const CLIENT_PLACEHOLDER = ' ';
</script>

<script lang="ts">
  interface Props {
    /** The source, verbatim. It is also what the copy control puts on the clipboard. */
    code: string;
    /** Background surface, independent of the frame variant. Omit to inherit the site default. */
    tone?: 'default' | 'muted';
    /** Grammar to highlight with. */
    language?: CodeLanguage;
    /** Path shown in the frame's title. Takes precedence over `label`. */
    filename?: string;
    /** Frame title when there is no `filename`. */
    label?: string;
    /** 1-based line numbers to mark as changed or worth reading first. */
    highlightLines?: readonly number[];
    /** Renders the line-number gutter. */
    lineNumbers?: boolean;
    /** `code` is the framed default, `terminal` the shell form, `bare` drops the frame. */
    variant?: 'bare' | 'code' | 'terminal';
    /** Forwarded to the frame, so a layout can size it without reaching inside. */
    class?: string;
  }

  let {
    code,
    tone,
    language = 'plaintext',
    filename,
    label,
    highlightLines = [],
    lineNumbers = false,
    variant = 'code',
    class: className,
  }: Props = $props();

  /*
   * Read once, inside a function: the markup is made once on the server and
   * never again, so the props are not tracked.
   */
  async function render() {
    /* First, so the browser build drops the rest, import and all. */
    if (!import.meta.env.SSR) return CLIENT_PLACEHOLDER;
    /* A gutter needs `@expressive-code/plugin-line-numbers`, which the package
       does not depend on. The class hands the job to the counter rule in
       starlight.css. */
    const classes = [
      className,
      tone && `helia-code-tone-${tone}`,
      lineNumbers && 'helia-code-lines',
    ]
      .filter(Boolean)
      .join(' ');
    const { renderCodePart } = await import('./code-render.js');
    return renderCodePart({
      code,
      language,
      className: classes,
      props: {
        frame: CODE_FRAMES[variant],
        title: filename ?? label,
        ...(highlightLines.length > 0 ? { mark: [...highlightLines] } : {}),
      },
    });
  }

  const html = await render();
</script>

<!-- svelte-ignore hydration_html_changed -->
{@html html}
