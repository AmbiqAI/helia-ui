<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A markdown heading as the shell draws one: the heading in a wrapper, with the
  anchor link beside it rather than inside it, so the link is not part of the
  heading's accessible name. mdsvex's `heading_ids` gives the id; the plugin in
  `plugin.ts` gives the plain text the link is named after.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    level: 1 | 2 | 3 | 4 | 5 | 6;
    id?: string;
    /** The heading's text as the page shows it. */
    label?: string;
    children?: Snippet;
  }

  let { level, id, label = '', children }: Props = $props();
  const tag = $derived(`h${level}`);
</script>

<!-- One line on purpose: whitespace between the parts would be a text node
     inside the wrapper, which Starlight's markup does not have. -->
{#if id}
  <div class="sl-heading-wrapper level-{tag}">
    <svelte:element this={tag} {id}>{@render children?.()}</svelte:element><a
      class="sl-anchor-link"
      href="#{id}"
    >
      <span aria-hidden="true" class="sl-anchor-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path
            d="m12.11 15.39-3.88 3.88a2.52 2.52 0 0 1-3.5 0 2.47 2.47 0 0 1 0-3.5l3.88-3.88a1 1 0 1 0-1.42-1.42l-3.88 3.89a4.48 4.48 0 0 0 6.33 6.33l3.89-3.88a1 1 0 0 0-1.42-1.42m8.58-12.08a4.49 4.49 0 0 0-6.33 0l-3.89 3.88a1 1 0 1 0 1.42 1.42l3.88-3.88a2.52 2.52 0 0 1 3.5 0 2.47 2.47 0 0 1 0 3.5l-3.88 3.88a1 1 0 0 0 0 1.42 1 1 0 0 0 1.42 0l3.88-3.89a4.49 4.49 0 0 0 0-6.33M8.83 15.17a1 1 0 0 0 .71.29 1 1 0 0 0 .71-.29l4.92-4.92a1 1 0 1 0-1.42-1.42l-4.92 4.92a1 1 0 0 0 0 1.42"
          />
        </svg>
      </span><span class="sr-only" data-pagefind-ignore>
        Section titled “{label}”
      </span>
    </a>
  </div>
{:else}
  <svelte:element this={tag}>{@render children?.()}</svelte:element>
{/if}
