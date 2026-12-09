<script lang="ts" module>
  import { type VariantProps } from 'tailwind-variants/lite';
  import { tv } from '../utils.ts';

  export const badgeVariants = tv({
    base: 'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-pill border border-transparent px-2 py-1 text-[length:var(--helia-text-label)] leading-none font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-[1em]',
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a&]:hover:bg-primary/82',
        secondary:
          'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/82',
        destructive:
          'bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/82',
        outline:
          'border-border text-foreground [a&]:hover:bg-subtle [a&]:hover:text-subtle-foreground',
        ghost: '[a&]:hover:bg-subtle [a&]:hover:text-subtle-foreground',
        link: 'text-primary underline-offset-4 [a&]:hover:underline',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  });

  export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { cn, type WithElementRef } from '../utils.js';

  let {
    ref = $bindable(null),
    href,
    class: className,
    variant = 'default',
    children,
    ...restProps
  }: WithElementRef<HTMLAnchorAttributes> & {
    variant?: BadgeVariant;
  } = $props();
</script>

<svelte:element
  this={href ? 'a' : 'span'}
  bind:this={ref}
  data-slot="badge"
  data-variant={variant}
  {href}
  class={cn(badgeVariants({ variant }), className)}
  {...restProps}
>
  {@render children?.()}
</svelte:element>
