<script lang="ts">
  import { Dialog as SheetPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    child: callerChild,
    ...restProps
  }: SheetPrimitive.TitleProps = $props();
</script>

<!-- Rendered as an `<h2>` through `child` rather than bits-ui's
     `<div role="heading">`: helia-ui's React version is a Radix `<h2>`, and a
     title that sets no size of its own takes the page's h2 step from it. -->
<SheetPrimitive.Title
  bind:ref
  data-slot="sheet-title"
  class={cn('text-foreground font-semibold', className)}
  {...restProps}
>
  {#snippet child({ props })}
    {#if callerChild}
      {@render callerChild({ props })}
    {:else}
      <h2 {...props}>{@render children?.()}</h2>
    {/if}
  {/snippet}
</SheetPrimitive.Title>
