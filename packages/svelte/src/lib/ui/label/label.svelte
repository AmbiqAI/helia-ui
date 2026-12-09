<script lang="ts">
  import type { HTMLLabelAttributes } from 'svelte/elements';
  import { cn, type WithElementRef } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    onmousedown,
    ...restProps
  }: WithElementRef<HTMLLabelAttributes> = $props();

  /* helia-ui's React label is Radix's, which is a plain label that keeps a
     double click on its text from selecting it, unless the click lands on
     the control it wraps. The same here, without a wrapper of its own: Bits
     UI's adds an id and a data attribute the React one does not have. */
  function handleMouseDown(
    event: MouseEvent & { currentTarget: HTMLLabelElement },
  ) {
    const target = event.target as HTMLElement;
    if (target.closest('button, input, select, textarea')) return;
    onmousedown?.(event);
    if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
  }
</script>

<label
  bind:this={ref}
  data-slot="label"
  class={cn(
    'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
    className,
  )}
  onmousedown={handleMouseDown}
  {...restProps}
>
  {@render children?.()}
</label>
