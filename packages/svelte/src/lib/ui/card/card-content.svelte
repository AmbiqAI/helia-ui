<script lang="ts">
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
  data-slot="card-content"
  class={cn(
    'text-base leading-body text-ink-secondary px-(--helia-card-pad) pb-(--helia-card-pad)',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
