<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The rendition sidecar a part states its own Markdown in (see `rendition.ts`).

  Written through `{@html}` because a `<script>` of an unknown type is what the
  discoverability pass reads back, and it renders nothing and takes no part in
  layout. The body has already been through `escapeRendition`, so it cannot
  close the element early.
-->
<script lang="ts">
  import {
    escapeRendition,
    RENDITION_ATTRIBUTE,
    type RenditionKind,
  } from '@ambiqai/helia-ui-core/rendition';

  let { kind, markdown }: { kind: RenditionKind; markdown: string } = $props();

  /* Both tags are split: `svelte-package` rewrites the attributes of
     anything that reads as a `<script>` tag, even inside a string, and drops
     the `type`, which leaves the browser running the Markdown as JavaScript. */
  const html = $derived(
    '<scr' +
      `ipt type="text/markdown" ${RENDITION_ATTRIBUTE}="${kind}" data-pagefind-ignore>` +
      escapeRendition(markdown) +
      '</scr' +
      'ipt>',
  );
</script>

{@html html}
