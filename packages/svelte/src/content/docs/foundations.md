---
title: Foundations
description: The token layers, the scales every part compiles against, and the Ambiq wordmark.
---

<script>
  import AmbiqLogo from '#lib/shell/AmbiqLogo.svelte';
  import Callout from '#lib/parts/Callout.svelte';
  import MotionDemo from '#site/foundations/MotionDemo.svelte';
  import SurfaceStack from '#site/foundations/SurfaceStack.svelte';
  import TokenRuler from '#site/foundations/TokenRuler.svelte';
  import TypeRamp from '#site/foundations/TypeRamp.svelte';
  import TypographyShowcase from '#site/foundations/TypographyShowcase.svelte';
</script>

Every value a part draws with comes from a token, and every token belongs to
one of four files. This page is the tour of them: what each scale is for, what
each step looks like, and which page shows the token doing its job. The
[color reference](/helia-ui/svelte/foundations/tokens/) carries the values themselves,
generated from the token files, and the
[site theme](/helia-ui/svelte/foundations/site-theme/) page lists the dials a site is
free to move.

## How the layers stack

`tokens.css` holds the primitives both HELIA sites share and maps them onto
the docs shell's `--sl-*` variables. `semantic.css` names the steps authoring uses:
spacing, radius, type, weight, leading, ink, surfaces, tones, accents.
`recipes.css` turns those into the shapes the parts share. `site-theme.css` is
the contract of dials a consuming site sets, which move the two layers under it
without forking either.

```mermaid
flowchart LR
  T["tokens.css<br/>primitives, both themes"] --> S["semantic.css<br/>named steps"]
  S --> R["recipes.css<br/>shared shapes"]
  R --> P["Svelte parts, Svelte components, pages"]
  D["site-theme.css<br/>the dials a site sets"] -.-> S
  D -.-> R
```

The three package sheets are unlayered on purpose, so they outrank every
cascade layer a Tailwind entry declares. That is what keeps a token
authoritative over whatever the shell's Tailwind variable bridge wires up
underneath.

## Color

Four surfaces and four inks, both sets swapped by the theme flip. Nothing in
the package writes a color literal outside the token files; everything else
resolves through these.

<div class="token-swatches not-content">
  <figure>
    <div
      class="token-swatch token-swatch--bordered"
      style="background: var(--helia-surface-canvas)"
    />
    <figcaption>
      <code>--helia-surface-canvas</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch token-swatch--bordered"
      style="background: var(--helia-surface-paper)"
    />
    <figcaption>
      <code>--helia-surface-paper</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch token-swatch--bordered"
      style="background: var(--helia-surface-card)"
    />
    <figcaption>
      <code>--helia-surface-card</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch token-swatch--bordered"
      style="background: var(--helia-surface-card-muted)"
    />
    <figcaption>
      <code>--helia-surface-card-muted</code>
    </figcaption>
  </figure>
</div>

<div class="token-ink-row not-content">
  <span style="color: var(--helia-ink-primary)">
    <code>--helia-ink-primary</code>
  </span>
  <span style="color: var(--helia-ink-secondary)">
    <code>--helia-ink-secondary</code>
  </span>
  <span style="color: var(--helia-ink-muted)">
    <code>--helia-ink-muted</code>
  </span>
  <span style="color: var(--helia-ink-caution)">
    <code>--helia-ink-caution</code>
  </span>
</div>

The accent set is the package's whole color vocabulary. There are no product
names in it: a consuming site maps its own subjects onto an accent in the
composition that knows what they mean, and hands it to a part as `--accent`.

<div class="token-swatches token-swatches--small not-content">
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-blue)"
    />
    <figcaption>
      <code>blue</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-cyan)"
    />
    <figcaption>
      <code>cyan</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-green)"
    />
    <figcaption>
      <code>green</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-orange)"
    />
    <figcaption>
      <code>orange</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-pink)"
    />
    <figcaption>
      <code>pink</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-purple)"
    />
    <figcaption>
      <code>purple</code>
    </figcaption>
  </figure>
  <figure>
    <div class="token-swatch" style="background: var(--helia-accent-red)" />
    <figcaption>
      <code>red</code>
    </figcaption>
  </figure>
  <figure>
    <div
      class="token-swatch"
      style="background: var(--helia-accent-slate)"
    />
    <figcaption>
      <code>slate</code>
    </figcaption>
  </figure>
</div>

Every color token, its value in each theme, and the contrast each ink reaches
on the canvas and on the card are on the
[color reference](/helia-ui/svelte/foundations/tokens/). The accents are shown
carrying meaning on the [gallery](/helia-ui/svelte/gallery/#content-first).

<Callout tone="note" title="Accent is a custom property, not a prop">
  `Media` takes its color as `style="--accent: var(--helia-accent-cyan)"` rather
  than `accent="cyan"`. That is deliberate: a prop would be an enumeration the
  package has to own, and owning it would mean owning what each name is for. As
  a custom property the part never learns the vocabulary.
</Callout>

## Type

One ramp of thirteen sizes, five weights, three leadings, and seven tracking
steps. A role is named before a size is chosen: `--helia-text-body` says what
the text is, where `0.94rem` says only how big it is. Tracking belongs to the
face rather than to the size, so a component that sets a letter-spacing of its
own is holding a value the ramp should own: uppercase labels take
`--helia-tracking-caps` and a wordmark takes `--helia-tracking-wordmark`, the
two steps that are roles rather than sizes.

<TypeRamp/>

The [Primitives](/helia-ui/svelte/primitives/) page shows the ramp inside the parts
that use it, and the roles below read the same tokens as a page of copy does.

<TypographyShowcase/>

## Space, radius, and control height

One spacing scale, six steps and a hairline. A part that takes a spacing prop
names a step rather than a length, so the same value reaches the part, the
recipe, and the Tailwind utility: the Tailwind entry maps each step onto
`--spacing-*`, which makes `p-3` and `padding: var(--helia-space-3)` the same
value by construction rather than by convention.

<TokenRuler
  kind="space"
  tokens={[
    '--helia-space-px',
    '--helia-space-1',
    '--helia-space-2',
    '--helia-space-3',
    '--helia-space-4',
    '--helia-space-5',
    '--helia-space-6',
  ]}
/>

Four radius steps derive from the `--helia-radius` primitive, so a site that
turns that one dial moves the whole set together. The pill sits outside the
scale, because a pill is a shape rather than a step.

<TokenRuler
  kind="radius"
  tokens={[
    '--helia-radius-xs',
    '--helia-radius-sm',
    '--helia-radius-md',
    '--helia-radius-lg',
    '--helia-radius-pill',
  ]}
/>

Control heights belong to the size step rather than to the recipe that draws
it. The part's button and the component's one are separate code paths, and reading the
same token is what puts them on the same row; the
[Cohesion](/helia-ui/svelte/components/cohesion/) page measures that they do.

<TokenRuler
  kind="control"
  tokens={['--helia-control-sm', '--helia-control-md', '--helia-control-lg']}
/>

## Elevation and surface tones

Depth is a surface tone first and a shadow second. A panel changes what it is
filled with to separate from the page, and casts one of three shadow steps when
it also has to sit above it. A hover lift moves one step, never two.

<SurfaceStack/>

The tones are shown on the parts that carry them under
[Surface](/helia-ui/svelte/primitives/#surface), and the whole card family sits on
them on the [gallery](/helia-ui/svelte/gallery/).

## Motion

Three durations, one easing, and three travel distances, each duration
multiplied by a per-site dial and by the visitor's own. Reduced motion zeroes
both the dial and the distances, so a transition that survives has nothing left
to animate.

<MotionDemo/>

The [gallery](/helia-ui/svelte/gallery/#reveal-on-scroll) carries every named
transition on one page, and [Layout](/helia-ui/svelte/layout/#showcase-carousel) shows
the reveal used at section scale.

## Status inks

Advisory color comes in pairs. The tone is the fill an icon, a rim, or an edge
takes, and the ink is the same meaning chosen as text: each ink clears 4.5:1
against the raised surface of the theme it is declared in. Anything that sets a
status color on a word takes the ink, never the fill.

<div class="token-ink-row not-content">
  <span style="color: var(--helia-tone-success-ink)">
    <code>--helia-tone-success-ink</code>
  </span>
  <span style="color: var(--helia-tone-warning-ink)">
    <code>--helia-tone-warning-ink</code>
  </span>
  <span style="color: var(--helia-tone-critical-ink)">
    <code>--helia-tone-critical-ink</code>
  </span>
  <span style="color: var(--helia-tone-important-ink)">
    <code>--helia-tone-important-ink</code>
  </span>
</div>

The measured ratios are on the
[color reference](/helia-ui/svelte/foundations/tokens/#ink-on-surface), and
[Callouts](/helia-ui/svelte/callouts/) shows each tone and its ink in the part they
belong to.

## The Ambiq wordmark

The shell's footer renders the approved Ambiq wordmark, and the component is
available on its own as `AmbiqLogo` from `@ambiqai/helia-ui-svelte/shell`. It keeps
the supplied official vector artwork, with empty canvas trimmed for layout.

The footer defaults to blue in light mode and white in dark mode. Set
`footer: { links: [], logoLightTone: 'black' }` in the shell config to use
black in light mode instead. Direct component users can select
`tone="adaptive" lightTone="blue"` or `tone="adaptive" lightTone="black"`.
Explicit `blue`, `black`, and `white` tones remain fixed colors.

<div class="logo-grid not-content">
  <div data-logo-example="blue">
    <AmbiqLogo tone="adaptive" lightTone="blue" />
  </div>
  <div data-logo-example="black">
    <AmbiqLogo tone="adaptive" lightTone="black" />
  </div>
</div>

<div class="logo-grid not-content">
  <div class="logo-swatch logo-swatch--light">
    <AmbiqLogo tone="blue" />
    <span>Blue</span>
  </div>
  <div class="logo-swatch logo-swatch--light">
    <AmbiqLogo tone="black" />
    <span>Black</span>
  </div>
  <div class="logo-swatch logo-swatch--dark">
    <AmbiqLogo tone="white" />
    <span>White</span>
  </div>
</div>
