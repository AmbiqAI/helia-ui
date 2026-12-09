<script lang="ts">
  /*
   * Not in the shadcn-svelte registry yet; upstream shadcn and helia-ui's
   * React popover carry it, so it is written here in the registry's shape.
   */
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn, type WithElementRef } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLHeadingElement>> = $props();
</script>

<h2
  bind:this={ref}
  data-slot="popover-title"
  class={cn('font-medium', className)}
  {...restProps}
>
  {@render children?.()}
</h2>
