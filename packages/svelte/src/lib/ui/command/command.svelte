<script lang="ts">
  import { cn } from '../utils.js';
  import { Command as CommandPrimitive } from 'bits-ui';

  export type CommandRootApi = CommandPrimitive.Root;

  let {
    api = $bindable(null),
    ref = $bindable(null),
    value = $bindable(''),
    class: className,
    children,
    ...restProps
  }: CommandPrimitive.RootProps & {
    api?: CommandRootApi | null;
  } = $props();
</script>

<CommandPrimitive.Root
  bind:this={api}
  bind:value
  bind:ref
  data-slot="command"
  class={cn(
    'bg-popover text-popover-foreground flex h-full w-full flex-col overflow-hidden rounded-md',
    className,
  )}
  {...restProps}
>
  <!-- Bits UI gives the root `role="application"`, which cmdk's root under
       helia-ui's React command does not have; it puts the list inside an
       application region that screen readers announce and treat apart. -->
  {#snippet child({ props })}
    <div {...props} role={undefined}>
      {@render children?.()}
    </div>
  {/snippet}
</CommandPrimitive.Root>
