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
  }: WithElementRef<HTMLAttributes<HTMLParagraphElement>> = $props();
</script>

<p
  bind:this={ref}
  data-slot="popover-description"
  class={cn('text-muted-foreground', className)}
  {...restProps}
>
  {@render children?.()}
</p>
