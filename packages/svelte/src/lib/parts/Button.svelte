<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The call to action: a pill-shaped link or button.

  The recipe itself is `.helia-button` in `recipes.css`. With `href` this is an
  anchor; without it a `<button>` (type `button` unless one is given).

  The Astro part writes a rendition sidecar holding `[label](href)` for the
  discoverability pass. A Svelte snippet cannot be read back as text at render
  time, so the sidecar is filled here only when the label is given as the
  `label` string; a label passed as children leaves it empty, and the build's
  discoverability pass fills it from the prerendered button
  (`fill-sidecars.ts`).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from 'svelte/elements';
  import { inlineLink } from '@ambiqai/helia-ui-core/rendition';
  import Rendition from './Rendition.svelte';

  type Props = Omit<HTMLAnchorAttributes, 'href' | 'type'> &
    Omit<HTMLButtonAttributes, 'type'> & {
      /** `primary` is the filled ink pill, `secondary` outlined, `ghost` bare, `danger` the destructive fill. */
      variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
      /** `md` is the hero and page-level size, `sm` the in-content one. */
      size?: 'sm' | 'md';
      /** Where it goes. Its presence is what makes this an anchor. */
      href?: string;
      type?: 'button' | 'submit' | 'reset';
      /** The label as plain text, an alternative to children that also feeds the rendition. */
      label?: string;
      /** The label, and the accessible name of the control. */
      children?: Snippet;
    };

  let {
    variant = 'primary',
    size = 'md',
    href,
    type,
    label,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const stated = $derived(label?.trim() ?? '');
</script>

<svelte:element
  this={href ? 'a' : 'button'}
  class={[
    'helia-button',
    `helia-button--${variant}`,
    `helia-button--${size}`,
    'helia-focus-ring',
    className,
  ]}
  {href}
  type={href ? undefined : (type ?? 'button')}
  {...rest}
>
  {#if children}{@render children()}{:else}{label}{/if}
  {#if href}
    <Rendition
      kind="button"
      markdown={stated === '' ? '' : inlineLink(stated, href)}
    />
  {/if}
</svelte:element>
