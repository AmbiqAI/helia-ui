<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's nested table-of-contents list (MIT). -->
<script lang="ts">
  import Self from './TableOfContentsList.svelte';
  import type { TocItem } from './navigation.ts';

  interface Props {
    toc: TocItem[];
    depth?: number;
    isMobile?: boolean;
    /** The slug of the heading being read. */
    current?: string;
  }

  let { toc, depth = 0, isMobile = false, current }: Props = $props();
</script>

<ul class={{ isMobile }} style:--depth={depth}>
  {#each toc as heading (heading.slug)}
    <li style:--depth={depth}>
      <a
        href={'#' + heading.slug}
        style:--depth={depth}
        aria-current={current === heading.slug ? 'true' : undefined}
      >
        <span style:--depth={depth}>{heading.text}</span>
      </a>
      {#if heading.children.length > 0}
        <Self toc={heading.children} depth={depth + 1} {isMobile} {current} />
      {/if}
    </li>
  {/each}
</ul>

<style>
  @layer starlight.core {
    ul {
      padding: 0;
      list-style: none;
    }
    a {
      --pad-inline: 0.5rem;
      display: block;
      border-radius: 0.25rem;
      padding-block: 0.25rem;
      padding-inline: calc(1rem * var(--depth) + var(--pad-inline))
        var(--pad-inline);
      line-height: 1.25;
    }
    a[aria-current='true'] {
      color: var(--sl-color-text-accent);
    }
    .isMobile a {
      --pad-inline: 1rem;
      display: flex;
      justify-content: space-between;
      gap: var(--pad-inline);
      border-top: 1px solid var(--sl-color-gray-6);
      border-radius: 0;
      padding-block: 0.5rem;
      color: var(--sl-color-text);
      font-size: var(--sl-text-sm);
      text-decoration: none;
      outline-offset: var(--sl-outline-offset-inside);
    }
    .isMobile:first-child > li:first-child > a {
      border-top: 0;
    }
    .isMobile a[aria-current='true'],
    .isMobile a[aria-current='true']:hover,
    .isMobile a[aria-current='true']:focus {
      color: var(--sl-color-white);
      background-color: unset;
    }
    .isMobile a[aria-current='true']::after {
      content: '';
      width: 1rem;
      background-color: var(--sl-color-text-accent);
      /* Check mark SVG icon */
      -webkit-mask-image: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxNCAxNCc+PHBhdGggZD0nTTEwLjkxNCA0LjIwNmEuNTgzLjU4MyAwIDAgMC0uODI4IDBMNS43NCA4LjU1NyAzLjkxNCA2LjcyNmEuNTk2LjU5NiAwIDAgMC0uODI4Ljg1N2wyLjI0IDIuMjRhLjU4My41ODMgMCAwIDAgLjgyOCAwbDQuNzYtNC43NmEuNTgzLjU4MyAwIDAgMCAwLS44NTdaJy8+PC9zdmc+Cg==');
      mask-image: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxNCAxNCc+PHBhdGggZD0nTTEwLjkxNCA0LjIwNmEuNTgzLjU4MyAwIDAgMC0uODI4IDBMNS43NCA4LjU1NyAzLjkxNCA2LjcyNmEuNTk2LjU5NiAwIDAgMC0uODI4Ljg1N2wyLjI0IDIuMjRhLjU4My41ODMgMCAwIDAgLjgyOCAwbDQuNzYtNC43NmEuNTgzLjU4MyAwIDAgMCAwLS44NTdaJy8+PC9zdmc+Cg==');
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      flex-shrink: 0;
    }
  }
</style>
