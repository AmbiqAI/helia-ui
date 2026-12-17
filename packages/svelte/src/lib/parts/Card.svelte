<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The card container: a `Surface` that carries no padding of its own.

  Padding belongs to the parts (`CardHeader`, `CardContent`, `CardActions`) so
  a `CardMedia` can reach the edge of the same card. Any subset of the parts
  composes, in any order; the card only stacks what it is handed.

  The card is never an anchor. A whole-card link is `CardHeader href`, whose
  link stretches over the card: an anchor here would nest the actions' own
  links inside it.

  Everything past `as` is a modifier on the one recipe rather than a fork of
  it: tone changes what stands in for the edge, `media` changes where the
  frame sits, `density` moves the padding step.

  A card never carries an accent edge or brim. `ink` is the one tone that is a
  field rather than a hint, which is why a set gets one of them: see the
  accent budget in docs/design-system.md.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  /**
   * `outlined` is the default hairline card and `filled` the muted fill; both
   * name what `card` and `muted` already did and stay as aliases of them. `ink`
   * is the inked tile: a ground pinned dark in both themes, with the inks and
   * the accent re-derived against it.
   */
  export type CardTone =
    | 'card'
    | 'muted'
    | 'paper'
    | 'outlined'
    | 'filled'
    | 'elevated'
    | 'ghost'
    | 'ink';

  export type CardDensity = 'default' | 'compact' | 'comfortable';

  export interface CardProps extends HTMLAttributes<HTMLElement> {
    /** Element to render. Never an anchor: the whole-card link is `CardHeader href`. */
    as?: string;
    /** What stands in for the card's edge and fill. */
    tone?: CardTone;
    /** Where a `CardMedia` child sits. `side` stacks again below 42rem. */
    media?: 'top' | 'side' | 'background';
    /** Moves the padding step the parts default to: 3, 4, or 5. */
    density?: CardDensity;
    /** Adds the hover lift. Pair it with `interactive` only when the card links. */
    lift?: boolean;
    /** Adds the shared hover background shift and the focus-visible ring. */
    interactive?: boolean;
    /** The card parts, in the order they should stack. */
    children?: Snippet;
  }

  /* Tone splits in two: the background is the Surface's, the edge is the card's. */
  const SURFACE_TONE = {
    card: 'card',
    outlined: 'card',
    elevated: 'card',
    ghost: 'card',
    ink: 'card',
    muted: 'muted',
    filled: 'muted',
    paper: 'paper',
  } as const satisfies Record<CardTone, 'card' | 'muted' | 'paper'>;

  const EDGE: Partial<Record<CardTone, string>> = {
    elevated: 'helia-card--elevated',
    ghost: 'helia-card--ghost',
    ink: 'helia-card--ink',
  };

  const DENSITY: Partial<Record<CardDensity, string>> = {
    compact: 'helia-card--compact',
    comfortable: 'helia-card--comfortable',
  };
</script>

<script lang="ts">
  import Surface from './Surface.svelte';

  let {
    as = 'div',
    tone = 'card',
    media = 'top',
    density = 'default',
    lift = false,
    interactive = false,
    class: className,
    children,
    ...rest
  }: CardProps = $props();
</script>

<Surface
  {as}
  tone={SURFACE_TONE[tone]}
  padding="none"
  {interactive}
  class={[
    'helia-card',
    'not-content',
    EDGE[tone],
    /* A ghost card has nothing at rest, so the fill it gains on hover is part
       of the tone rather than something the caller has to remember to ask for. */
    tone === 'ghost' && 'helia-motion-surface',
    media !== 'top' && `helia-card--media-${media}`,
    DENSITY[density],
    lift && 'helia-motion-lift',
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</Surface>
