<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    /* cmdk's default, which helia-ui's React list carries. */
    'aria-label': ariaLabel = 'Suggestions',
    ...restProps
  }: CommandPrimitive.ListProps = $props();
</script>

<CommandPrimitive.List
  bind:ref
  data-slot="command-list"
  aria-label={ariaLabel}
  class={cn(
    'max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto',
    className,
  )}
  {...restProps}
/>
