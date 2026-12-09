<script lang="ts">
  import { Dialog as DialogPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: DialogPrimitive.DescriptionProps = $props();
</script>

<!-- Rendered as a `<p>` through `child`, the element helia-ui's React
     version (Radix) renders, rather than bits-ui's `<div>`. -->
<DialogPrimitive.Description
  bind:ref
  data-slot="dialog-description"
  class={cn('text-muted-foreground text-sm', className)}
  {...restProps}
>
  {#snippet child({ props })}
    <p {...props}>{@render children?.()}</p>
  {/snippet}
</DialogPrimitive.Description>
