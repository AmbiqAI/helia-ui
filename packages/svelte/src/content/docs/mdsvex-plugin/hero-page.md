---
title: Hero page example
description: A page whose content opens with the Hero part, with the shell's own page title suppressed so the hero headline is the only h1 on the page.
helia:
  pageTitle: false
---

<script>
  import Hero from '#lib/parts/Hero.svelte';
  import Button from '#lib/parts/Button.svelte';
  import CardGrid from '#lib/parts/CardGrid.svelte';
  import StatCard from '#lib/parts/StatCard.svelte';
</script>

<Hero
  variant="contrast"
  data-helia-accent="helia-core"
  eyebrow="mdsvex plugin"
  summary="The shell draws the page title above the content of every page that has no hero frontmatter. This page asks it not to, so the headline below is the page's only h1."
>
  {@html 'A page that opens with a <em>hero</em>.'}
  {#snippet actions()}

    <Button href="/helia-ui/svelte/mdsvex-plugin/">Adopting</Button>

    <Button href="/helia-ui/svelte/gallery/#hero" variant="secondary">The part</Button>
  {/snippet}
  {#snippet aside()}
    <CardGrid columns={2}>
      <StatCard label="Headings on the page">1</StatCard>
      <StatCard label="Skip link target">Kept</StatCard>
    </CardGrid>
  {/snippet}
</Hero>

## What the frontmatter does

`helia: { pageTitle: false }` is read by the shell's `PageTitle`. The heading goes; a bare `_top` anchor stays in its place, which is
what the skip link at the top of the page and the overview entry in the table
of contents point at. The panel that held the title collapses, so the hero is
the first thing under the header rather than the second.

Every other page of this site is untouched: leave the field off and the shell's
own heading renders exactly as it always did.

## What the page still owes

The hero headline is an `h1` by default, and it has to stay one here: the page
needs a heading, and suppressing the title removes the one the shell gave it. A
section hero further down the same page takes `titleAs="h2"`.
