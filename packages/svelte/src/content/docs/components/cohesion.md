---
title: Cohesion
description: The Svelte parts and their shadcn-svelte counterparts on one page, pair by pair.
---

<script>
  import Badge from '#lib/parts/Badge.svelte';
  import Button from '#lib/parts/Button.svelte';
  import Card from '#lib/parts/Card.svelte';
  import CardActions from '#lib/parts/CardActions.svelte';
  import CardContent from '#lib/parts/CardContent.svelte';
  import CardHeader from '#lib/parts/CardHeader.svelte';
  import AccordionGroup from '#lib/parts/AccordionGroup.svelte';
  import CodeTabs from '#lib/parts/CodeTabs.svelte';
  import CohesionShowcase from '#site/islands/CohesionShowcase.svelte';
</script>

The two layers are meant to be invisible to a reader. A Svelte part ships no
JavaScript and a Svelte component ships Bits UI behavior, but a button
is the same button either way: the same radius, the same edge, the same focus
ring, the same row height.

This page is where that is checked rather than asserted. Each pair is the Svelte
part on the left and its shadcn-svelte counterpart on the right, with the same content
in both, so a value that has drifted shows up as a step between the columns.
The docs suite measures the button pair on every run; everything else is read
by eye.

Two vocabularies do not pair one for one, and the page does not pretend they
do. `Button` calls its outlined step `secondary` where shadcn calls it
`outline`, and `Badge`'s tinted advisory tones — info, success, warning — have
no shadcn counterpart, so only the three shapes that do correspond are shown.

<div class="cohesion-pairs not-content">

<section class="cohesion-pane cohesion-pane--part" aria-label="Part Button">
  <h3>Svelte part</h3>
  <div class="cohesion-row">
    <Button data-cohesion="part-button">Primary</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="danger">Danger</Button>
  </div>
  <div class="cohesion-row">
    <Button size="sm">Small</Button>
    <Button>Medium</Button>
    <Button disabled>Disabled</Button>
  </div>
</section>

<section class="cohesion-pane cohesion-pane--part" aria-label="Part Badge">
  <h3>Svelte part</h3>
  <div class="cohesion-row">
    <Badge>Neutral</Badge>
    <Badge tone="accent">Accent</Badge>
    <Badge tone="danger">Danger</Badge>
  </div>
  <div class="cohesion-row">
    <Badge size="sm">Small</Badge>
    <Badge size="md">Medium</Badge>
  </div>
</section>

<section class="cohesion-pane cohesion-pane--part" aria-label="Part Card">
  <h3>Svelte part</h3>
  <Card data-cohesion="part-card">
    <CardHeader>Consuming the package</CardHeader>
    <CardContent>
      The Svelte parts take their data through props, so nothing in them knows
      what a product or a demo is.
    </CardContent>
    <CardActions>
      <Button size="sm">Read the guide</Button>
      <Button size="sm" variant="ghost">
        Skip
      </Button>
    </CardActions>
  </Card>
</section>

<section class="cohesion-pane cohesion-pane--part" aria-label="Part CodeTabs">
  <h3>Svelte part</h3>
  <CodeTabs
    ariaLabel="Install the package"
    tabs={[
      { label: 'pnpm', language: 'sh', code: 'pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"' },
      {
        label: 'Import',
        language: 'ts',
        code: "import Button from '@ambiqai/helia-ui-svelte/parts/Button';",
      },
    ]}
  />
</section>

<section
  class="cohesion-pane cohesion-pane--part"
  aria-label="Part AccordionGroup"
>
  <h3>Svelte part</h3>
  <AccordionGroup
    items={[
      {
        title: 'Ships with the package',
        content:
          'Tokens, the Svelte parts, the Svelte components and the mdsvex plugin.',
      },
      {
        title: 'Ships with the consuming site',
        content:
          'The scan list, the site theme, and every page that composes the Svelte components.',
      },
    ]}
  />
</section>

<CohesionShowcase/>

</div>

## What holds the pairs together

Nothing on this page is drawn twice. The shape, the edge, the ring and the
motion all come from the same tokens; what differs is only which file reads
them.

- `shadcn.css` aliases every shadcn variable onto a hub token, and names the
  scales shadcn writes against — the radius ladder, the type ramp, the spacing
  unit, the three motion steps — so a generated class cannot introduce a value
  the hub has not already named.
- The control heights are tokens, `--helia-control-sm`, `--helia-control-md`
  and `--helia-control-lg`. A recipe and a class string that both read one of
  them land on the same row.
- The focus ring is one outline: 2px at a 2px offset, drawn in
  `--helia-focus-ring-color`, whether it arrives as `.helia-focus-ring` or as
  `focus-visible:outline-2`.
- `shadcn add` rewrites the file it regenerates. Re-run
  `node packages/helia-ui/scripts/rename-token-prefix.mjs --root .` after an
  add to put the token-mapped class strings back.
