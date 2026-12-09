---
title: PRODUCT NAME
description: One line describing what the product does.
---

<script>
  import Badge from '@ambiqai/helia-ui-svelte/parts/Badge';
  import Card from '@ambiqai/helia-ui-svelte/parts/Card';
  import CardActions from '@ambiqai/helia-ui-svelte/parts/CardActions';
  import CardContent from '@ambiqai/helia-ui-svelte/parts/CardContent';
  import CardHeader from '@ambiqai/helia-ui-svelte/parts/CardHeader';
</script>

Say what the product is and who it is for in two or three sentences. Lead with
the outcome a reader gets, not the inventory of features. Replace every
placeholder on this page before the first deploy.

:::caution[Placeholder copy]
Nothing on this page is approved copy. Product status, support and performance
statements come from the approved export of the handbook's `portfolio.yaml`,
not from this template.
:::

## Where to start

<Card>
  <CardHeader titleAs="h3" href="install/" eyebrow="Step one">
    Install
    {#snippet meta()}
      <Badge tone="info" dot>Start here</Badge>
    {/snippet}
  </CardHeader>
  <CardContent>
    What a reader needs on their machine, and the one command that proves the
    install worked.
  </CardContent>
</Card>

<Card>
  <CardHeader titleAs="h3" href="how-to/first-measurement/" eyebrow="Step two">
    Take a first measurement
  </CardHeader>
  <CardContent>
    A single task, start to finish, with the output a reader should expect to
    see.
  </CardContent>
  <CardActions align="end">
    <Badge tone="neutral">10 minutes</Badge>
  </CardActions>
</Card>

## How this site is organized

- **Install** is setup only. Everything a reader does once.
- **How-to** is task-shaped. One page per job, each with a visible outcome.
- **Reference** is generated or exhaustive. Nothing here needs to be readable
  end to end.
- **Guides** is the long-form explanation: concepts, tradeoffs, background.
