<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's UI icon: a 24-unit glyph, 1em square unless sized.
-->
<script lang="ts">
  import { SHELL_ICONS, type ShellIconName } from './icons.ts';

  interface Props {
    name: ShellIconName;
    label?: string;
    size?: string;
    color?: string;
    class?: string;
  }

  let { name, label, size = '1em', color, class: className }: Props = $props();
</script>

<svg
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
  class={className}
  width="16"
  height="16"
  viewBox="0 0 24 24"
  fill="currentColor"
  style:--sl-icon-color={color}
  style:--sl-icon-size={size}
>
  {@html SHELL_ICONS[name]}
</svg>

<style>
  @layer starlight.components {
    svg {
      color: var(--sl-icon-color);
      font-size: var(--sl-icon-size, 1em);
      width: 1em;
      height: 1em;
    }
  }
</style>
