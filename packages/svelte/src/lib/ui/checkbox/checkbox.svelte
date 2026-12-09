<script lang="ts">
  import { Checkbox as CheckboxPrimitive } from 'bits-ui';
  import CheckIcon from '@lucide/svelte/icons/check';
  import MinusIcon from '@lucide/svelte/icons/minus';
  import { cn, type WithoutChildrenOrChild } from '../utils.js';

  let {
    ref = $bindable(null),
    checked = $bindable(false),
    indeterminate = $bindable(false),
    class: className,
    ...restProps
  }: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> = $props();
</script>

<CheckboxPrimitive.Root
  bind:ref
  data-slot="checkbox"
  class={cn(
    'peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground bg-secondary dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary',
    className,
  )}
  bind:checked
  bind:indeterminate
  {...restProps}
>
  {#snippet children({ checked, indeterminate })}
    <!-- Radix's indicator, which helia-ui's React checkbox renders: a span
         present only while there is a mark to show, carrying the state. -->
    {#if checked || indeterminate}
      <span
        data-slot="checkbox-indicator"
        data-state={checked ? 'checked' : 'indeterminate'}
        class="grid place-content-center text-current transition-none"
        style="pointer-events: none"
      >
        {#if checked}
          <CheckIcon class="size-3.5" />
        {:else}
          <MinusIcon class="size-3.5" />
        {/if}
      </span>
    {/if}
  {/snippet}
</CheckboxPrimitive.Root>
