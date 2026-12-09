<script lang="ts">
  import { Tooltip as TooltipPrimitive } from 'bits-ui';

  /* helia-ui's React provider sets no delay, where Bits UI's default is
     700ms. Radix still opens a hovered tooltip through its delay timer at
     zero, as `delayed-open`, and keeps `instant-open` for focus and for a
     tooltip reached while another was just open; Bits UI treats zero as no
     timer at all. One millisecond takes Bits UI's timer path, so a hover
     reads the same state as in React. */
  let { delayDuration = 1, ...restProps }: TooltipPrimitive.ProviderProps =
    $props();
</script>

<TooltipPrimitive.Provider {delayDuration} {...restProps} />
