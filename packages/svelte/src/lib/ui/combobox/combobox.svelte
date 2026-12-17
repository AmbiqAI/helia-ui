<!--
  shadcn ships Combobox as a documentation recipe rather than a registry item:
  a Popover holding a Command. It is written out here, as helia-ui's React
  `combobox.tsx` does, so the composition is one component with one contract
  instead of a pattern re-derived at each use site.
-->
<script lang="ts" module>
  export interface ComboboxOption {
    value: string;
    label: string;
  }
</script>

<script lang="ts">
  import CheckIcon from '@lucide/svelte/icons/check';
  import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
  import { Button } from '../button/index.js';
  import * as Command from '../command/index.js';
  import * as Popover from '../popover/index.js';
  import { cn } from '../utils.js';

  interface Props {
    options: readonly ComboboxOption[];
    /** The selected option's value; empty when nothing is selected. */
    value?: string;
    onValueChange?: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    class?: string;
    'aria-label'?: string;
  }

  let {
    options,
    value = $bindable(''),
    onValueChange,
    placeholder = 'Select an option',
    searchPlaceholder = 'Search',
    emptyMessage = 'No match found.',
    class: className,
    'aria-label': ariaLabel,
  }: Props = $props();

  let open = $state(false);
  const selected = $derived(options.find((option) => option.value === value));

  function choose(option: ComboboxOption) {
    /* Choosing the selected option again clears it, as in the React recipe. */
    value = option.value === value ? '' : option.value;
    onValueChange?.(value);
    open = false;
  }
</script>

<Popover.Root bind:open>
  <Popover.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        variant="outline"
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel}
        class={cn('w-full justify-between font-normal', className)}
      >
        <span class={cn(!selected && 'text-muted-foreground')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronsUpDownIcon class="opacity-50" />
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content class="w-(--bits-popover-anchor-width) p-0">
    <Command.Root>
      <Command.Input placeholder={searchPlaceholder} />
      <Command.List>
        <Command.Empty>{emptyMessage}</Command.Empty>
        <Command.Group>
          {#each options as option (option.value)}
            <Command.Item value={option.label} onSelect={() => choose(option)}>
              {option.label}
              <CheckIcon
                class={cn(
                  'ml-auto',
                  option.value === value ? 'opacity-100' : 'opacity-0',
                )}
              />
            </Command.Item>
          {/each}
        </Command.Group>
      </Command.List>
    </Command.Root>
  </Popover.Content>
</Popover.Root>
