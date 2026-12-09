<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn, type WithElementRef } from '../utils.js';

  /*
   * Written out rather than over Bits UI's progress, which writes attributes
   * of its own (`data-min`, `data-progress-root`, a `value` on the div) and
   * none on the indicator. This is Radix's progressbar, which helia-ui's
   * React component renders: the value on the root and the indicator alike,
   * `aria-valuetext` as a percentage, and `indeterminate` when there is no
   * value in range.
   */
  let {
    ref = $bindable(null),
    class: className,
    max = 100,
    value = null,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    value?: number | null;
    max?: number;
  } = $props();

  const valid = $derived(
    typeof value === 'number' && value >= 0 && value <= max ? value : null,
  );
  const state = $derived(
    valid === null ? 'indeterminate' : valid === max ? 'complete' : 'loading',
  );
</script>

<div
  bind:this={ref}
  data-slot="progress"
  role="progressbar"
  aria-valuemax={max}
  aria-valuemin={0}
  aria-valuenow={valid ?? undefined}
  aria-valuetext={valid === null
    ? undefined
    : `${Math.round((valid / max) * 100)}%`}
  data-state={state}
  data-value={valid ?? undefined}
  data-max={max}
  class={cn(
    'relative h-2 w-full overflow-hidden rounded-full bg-primary/20',
    className,
  )}
  {...restProps}
>
  <div
    data-slot="progress-indicator"
    data-state={state}
    data-value={valid ?? undefined}
    data-max={max}
    class="h-full w-full flex-1 bg-primary transition-all"
    style="transform: translateX(-{100 - (100 * (value ?? 0)) / (max ?? 1)}%)"
  ></div>
</div>
