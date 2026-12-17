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
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="popover-header"
  class={cn('flex flex-col gap-1 text-sm', className)}
  {...restProps}
>
  {@render children?.()}
</div>
