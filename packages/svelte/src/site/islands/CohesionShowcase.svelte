<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The component-layer half of the cohesion page. The parts half is written
  inline in the page, and the two are read as pairs, so every block here has
  a counterpart there in the same order and with the same content.

  A fragment rather than a wrapper: the page lays the pairs out on one grid,
  so these sections are the grid's own items and each one can sit on the row
  its counterpart is on. A Svelte component renders no element of its own,
  so nothing has to be set to `display: contents` for that.
-->
<script lang="ts">
  import * as Accordion from '#lib/ui/accordion/index.js';
  import { Badge } from '#lib/ui/badge/index.js';
  import { Button } from '#lib/ui/button/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import * as Tabs from '#lib/ui/tabs/index.js';

  const pane = 'cohesion-pane cohesion-pane--component not-content';

  const rows = [
    {
      title: 'Ships with the package',
      body: 'Tokens, the Svelte parts, the Svelte components and the mdsvex plugin.',
    },
    {
      title: 'Ships with the consuming site',
      body: 'The scan list, the site theme, and every page that composes the Svelte components.',
    },
  ];
</script>

<section class={pane} aria-label="Component Button">
  <h3>Svelte component</h3>
  <div class="flex flex-wrap items-center gap-2">
    <Button data-cohesion="component-button">Primary</Button>
    <Button variant="outline">Secondary</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="destructive">Danger</Button>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <Button size="sm">Small</Button>
    <Button>Medium</Button>
    <Button disabled>Disabled</Button>
  </div>
</section>

<section class={pane} aria-label="Component Badge">
  <h3>Svelte component</h3>
  <div class="flex flex-wrap items-center gap-2">
    <Badge variant="outline">Neutral</Badge>
    <Badge variant="secondary">Accent</Badge>
    <Badge variant="destructive">Danger</Badge>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <Badge variant="outline">Small</Badge>
    <Badge variant="outline" class="px-3 py-2 text-sm">Medium</Badge>
  </div>
</section>

<section class={pane} aria-label="Component Card">
  <h3>Svelte component</h3>
  <Card.Root data-cohesion="component-card">
    <!-- One child, so shadcn's second header row is an empty row and a gap. -->
    <Card.Header class="gap-y-0">
      <Card.Title>Consuming the package</Card.Title>
    </Card.Header>
    <Card.Content>
      The components take their data through props, so nothing in it knows what
      a product or a demo is.
    </Card.Content>
    <Card.Footer>
      <Button size="sm">Read the guide</Button>
      <Button size="sm" variant="ghost">Skip</Button>
    </Card.Footer>
  </Card.Root>
</section>

<section class={pane} aria-label="Component Tabs">
  <h3>Svelte component</h3>
  <Tabs.Root value="install">
    <Tabs.List variant="line">
      <Tabs.Trigger value="install">pnpm</Tabs.Trigger>
      <Tabs.Trigger value="import">Import</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="install">
      <p>pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"</p>
    </Tabs.Content>
    <Tabs.Content value="import">
      <p>import Button from '@ambiqai/helia-ui-svelte/parts/Button'</p>
    </Tabs.Content>
  </Tabs.Root>
</section>

<section class={pane} aria-label="Component Accordion">
  <h3>Svelte component</h3>
  <Accordion.Root
    type="single"
    value="row-0"
    class="overflow-hidden rounded-xl border bg-card"
  >
    {#each rows as row, index (row.title)}
      <Accordion.Item value={`row-${index}`}>
        <Accordion.Trigger>{row.title}</Accordion.Trigger>
        <Accordion.Content>{row.body}</Accordion.Content>
      </Accordion.Item>
    {/each}
  </Accordion.Root>
</section>
