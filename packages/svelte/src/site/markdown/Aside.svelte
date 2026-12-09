<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's `<Aside>` user component, markup and all: the helia-ui pages that
  import it by name get Starlight's own aside, not the package `Callout` the
  `:::note` directives are drawn as. The sheet is styles/starlight/asides.css.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import ShellIcon from '#lib/shell/ShellIcon.svelte';

  type AsideVariant = 'note' | 'tip' | 'caution' | 'danger';

  interface Props {
    type?: AsideVariant;
    title?: string;
    children?: Snippet;
  }

  /* Starlight's pairing of variant to icon and its English default titles. */
  const ICONS = {
    note: 'information',
    tip: 'rocket',
    caution: 'warning',
    danger: 'error',
  } as const;
  const TITLES = {
    note: 'Note',
    tip: 'Tip',
    caution: 'Caution',
    danger: 'Danger',
  } as const;

  let { type = 'note', title, children }: Props = $props();
  const label = $derived(title ?? TITLES[type]);
</script>

<aside aria-label={label} class="starlight-aside starlight-aside--{type}">
  <p class="starlight-aside__title" aria-hidden="true">
    <ShellIcon name={ICONS[type]} class="starlight-aside__icon" />{label}
  </p>
  <!-- No whitespace inside, so `:empty` still matches an aside with no body. -->
  <div class="starlight-aside__content">{@render children?.()}</div>
</aside>
