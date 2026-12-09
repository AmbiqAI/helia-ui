<script lang="ts">
  import { Dialog as SheetPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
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
    <p {...props}>{@render children?.()}</p>
  {/snippet}
</SheetPrimitive.Description>
