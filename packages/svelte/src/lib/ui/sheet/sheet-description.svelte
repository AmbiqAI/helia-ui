<script lang="ts">
  import { Dialog as SheetPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    child: callerChild,
    ...restProps
  }: SheetPrimitive.DescriptionProps = $props();
</script>

<!-- Rendered as a `<p>` through `child`, the element helia-ui's React
     version (Radix) renders, rather than bits-ui's `<div>`. -->
<SheetPrimitive.Description
  bind:ref
  data-slot="sheet-description"
  class={cn('text-muted-foreground text-sm', className)}
  {...restProps}
>
  {#snippet child({ props })}
    {#if callerChild}
      {@render callerChild({ props })}
    {:else}
      <p {...props}>{@render children?.()}</p>
    {/if}
  {/snippet}
</SheetPrimitive.Description>
