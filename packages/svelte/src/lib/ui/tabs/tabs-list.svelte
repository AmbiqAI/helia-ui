<script lang="ts" module>
  import { type VariantProps } from 'tailwind-variants/lite';
  import { tv } from '../utils.ts';

  /* helia-ui's list variants: `line` is the underlined row, `default` the
     filled track shadcn ships. */
  export const tabsListVariants = tv({
    base: 'group/tabs-list inline-flex w-fit items-center justify-center rounded-base p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:min-h-(--helia-control-md) group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none',
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  });

  export type TabsListVariant = VariantProps<
    typeof tabsListVariants
  >['variant'];
</script>

<script lang="ts">
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    class: className,
    variant = 'default',
    ...restProps
  }: TabsPrimitive.ListProps & { variant?: TabsListVariant } = $props();
</script>

<TabsPrimitive.List
  bind:ref
  data-slot="tabs-list"
  data-variant={variant}
  class={cn(tabsListVariants({ variant }), className)}
  {...restProps}
/>
