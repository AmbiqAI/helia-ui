<script lang="ts">
  import { Accordion as AccordionPrimitive } from 'bits-ui';
  import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
  import { cn, type WithoutChild } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    level = 3,
    children,
    ...restProps
  }: WithoutChild<AccordionPrimitive.TriggerProps> & {
    level?: AccordionPrimitive.HeaderProps['level'];
  } = $props();
</script>

<AccordionPrimitive.Header {level} class="flex">
  <AccordionPrimitive.Trigger
    data-slot="accordion-trigger"
    bind:ref
    class={cn(
      'flex flex-1 justify-between gap-4 text-start disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180 min-h-(--helia-control-lg) items-center px-4 py-3 text-base font-semibold transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ring',
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
    <ChevronDownIcon
      class="text-muted-foreground pointer-events-none size-[1em] shrink-0 transition-transform duration-200"
    />
  </AccordionPrimitive.Trigger>
</AccordionPrimitive.Header>
