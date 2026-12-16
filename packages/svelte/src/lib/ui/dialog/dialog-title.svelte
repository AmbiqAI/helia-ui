<script lang="ts">
  import { Dialog as DialogPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    child: callerChild,
    ...restProps
  }: DialogPrimitive.TitleProps = $props();
</script>

<!-- Rendered as an `<h2>` through `child` rather than bits-ui's
     `<div role="heading">`: helia-ui's React version is a Radix `<h2>`, and a
     title that sets no size of its own takes the page's h2 step from it. -->
<DialogPrimitive.Title
  bind:ref
  data-slot="dialog-title"
  class={cn('text-lg leading-none font-semibold', className)}
  {...restProps}
>
  {#snippet child({ props })}
    {#if callerChild}
      {@render callerChild({ props })}
    {:else}
      <h2 {...props}>{@render children?.()}</h2>
    {/if}
  {/snippet}
</DialogPrimitive.Title>
