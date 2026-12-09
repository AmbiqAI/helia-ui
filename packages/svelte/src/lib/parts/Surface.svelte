<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The card surface: hairline border, shared radius, one of three backgrounds.

  The recipe itself is `.helia-surface` in `recipes.css`. Reach for the class
  directly when the element cannot be produced by this component. The bare
  class carries no padding, so an element that already owns its layout keeps
  it.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  /**
   * Spacing scale step names, plus `none` for a surface that pads its own
   * children and `card` for the density-aware step the card parts default to.
   */
  export type PaddingStep =
    'none' | 'card' | 'px' | '1' | '2' | '3' | '4' | '5' | '6';

  export interface SurfaceProps extends Omit<HTMLAnchorAttributes, 'href'> {
    /** Element to render. Ignored when `href` is set. */
    as?: string;
    /** Background: the raised card, the recessed muted fill, or paper. */
    tone?: 'card' | 'muted' | 'paper';
    /** Inner padding, named by spacing step. */
    padding?: PaddingStep;
    /** Adds the shared hover background shift and the focus-visible ring. */
    interactive?: boolean;
    /** Renders an `<a>` regardless of `as`. */
    href?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  let {
    as = 'div',
    tone = 'card',
    padding = '4',
    interactive = false,
    href,
    class: className,
    children,
    ...rest
  }: SurfaceProps = $props();
</script>

<svelte:element
  this={href ? 'a' : as}
  class={[
    'helia-surface',
    tone !== 'card' && `helia-surface--${tone}`,
    padding !== 'none' && `helia-surface--pad-${padding}`,
    interactive && ['helia-motion-surface', 'helia-focus-ring'],
    className,
  ]}
  {...href ? { href } : {}}
  {...rest}
>
  {@render children?.()}
</svelte:element>

<style>
  /*
   * A surface with an href is a frame that happens to link, not a run of link
   * text, so it reads as the prose around it. Scoped here rather than stated on
   * the recipe because the class is also worn by frames that set a color of
   * their own.
   */
  a.helia-surface {
    color: inherit;
  }
</style>
