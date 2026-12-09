<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Ambiq wordmark, drawn as a mask so it takes the color of its tone.

  The artwork travels with the component: a mask whose image 404s renders
  nothing, so it is imported rather than resolved from the site.
-->
<script lang="ts" module>
  export type AmbiqLogoTone = 'adaptive' | 'blue' | 'black' | 'white';
</script>

<script lang="ts">
  import logoUrl from './ambiq-logo.svg?url';
  import whiteLogoUrl from './ambiq-logo-white.svg?url';

  interface Props {
    tone?: AmbiqLogoTone;
    lightTone?: 'blue' | 'black';
    label?: string;
    class?: string;
  }

  let {
    tone = 'blue',
    lightTone = 'black',
    label = 'Ambiq',
    class: className,
  }: Props = $props();
</script>

<span
  class={[
    'ambiq-logo',
    `ambiq-logo--${tone}`,
    `ambiq-logo--light-${lightTone}`,
    className,
  ]}
  style={`--ambiq-logo-image: url("${logoUrl}"); --ambiq-logo-white-image: url("${whiteLogoUrl}")`}
  role="img"
  aria-label={label}
></span>

<style>
  /*
   * The width is a default, not a decision, and it has to be settable from
   * outside without a specificity contest. A consumer that writes `width` on
   * the element lands at the same specificity as this rule, so which one wins
   * depends on where the bundler chunks the two stylesheets rather than on what the
   * consumer asked for. `--ambiq-logo-width` inherits and always wins.
   */
  .ambiq-logo {
    aspect-ratio: 1280 / 368.633667;
    background: currentColor;
    display: inline-block;
    flex: none;
    mask: var(--ambiq-logo-image) center / contain no-repeat;
    width: var(--ambiq-logo-width, 8rem);
  }

  .ambiq-logo--blue {
    color: var(--helia-brand-ambiq-blue);
  }

  .ambiq-logo--black {
    color: var(--helia-ink-black);
  }

  .ambiq-logo--white {
    color: var(--helia-paper-white);
  }

  .ambiq-logo--adaptive {
    color: var(--helia-ink-black);
  }

  .ambiq-logo--adaptive.ambiq-logo--light-blue {
    color: var(--helia-brand-ambiq-blue);
  }

  .ambiq-logo--white {
    mask-image: var(--ambiq-logo-white-image);
  }

  :global([data-theme='dark']) .ambiq-logo--adaptive {
    color: var(--helia-paper-white);
    mask-image: var(--ambiq-logo-white-image);
  }
</style>
