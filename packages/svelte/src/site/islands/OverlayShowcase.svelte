<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Overlays page demo: one trigger per overlay kind, from the lightest to
  the heaviest. Port of helia-ui's React `OverlayShowcase` island.
-->
<script lang="ts">
  import InfoIcon from '@lucide/svelte/icons/info';
  import { Button } from '#lib/ui/button/index.js';
  import * as Command from '#lib/ui/command/index.js';
  import * as Dialog from '#lib/ui/dialog/index.js';
  import * as DropdownMenu from '#lib/ui/dropdown-menu/index.js';
  import { Label } from '#lib/ui/label/index.js';
  import * as Popover from '#lib/ui/popover/index.js';
  import * as Sheet from '#lib/ui/sheet/index.js';
  import { Switch } from '#lib/ui/switch/index.js';
  import * as Tooltip from '#lib/ui/tooltip/index.js';

  const products = ['heliaAOT', 'heliaRT', 'heliaEDGE', 'heliaCORE'];

  let paletteOpen = $state(false);

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      paletteOpen = !paletteOpen;
    }
  }
</script>

<svelte:document {onkeydown} />

<Tooltip.Provider>
  <div class="not-content rounded-xl border border-border p-4">
    <h3 class="text-lg font-semibold">Overlay triggers</h3>
    <p class="mt-1 text-sm text-muted-foreground">
      Use the lightest overlay that gives the task enough room.
    </p>
    <div class="mt-4 flex flex-wrap items-center gap-2">
      <Tooltip.Root>
        <Tooltip.Trigger>
          {#snippet child({ props })}
            <Button
              {...props}
              variant="ghost"
              size="icon"
              aria-label="Tooltip example"
            >
              <InfoIcon />
            </Button>
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Content>Shows a short, non-essential label</Tooltip.Content>
      </Tooltip.Root>

      <Popover.Root>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button {...props} variant="outline">Open popover</Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content>
          <h4 class="text-sm font-semibold">Target memory</h4>
          <p class="mt-1 text-sm text-muted-foreground">
            Peak tensor arena usage is measured after model initialization.
          </p>
        </Popover.Content>
      </Popover.Root>

      <!-- The trigger is a Dialog.Trigger rather than a Button driving state:
           the dialog restores focus to the element it opened from, and with
           bare state there is no such element. -->
      <Dialog.Root>
        <Dialog.Trigger>
          {#snippet child({ props })}
            <Button {...props} variant="outline">Open dialog</Button>
          {/snippet}
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Generate deployment bundle?</Dialog.Title>
            <Dialog.Description>
              This replaces the generated files in the selected output
              directory.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close>
              {#snippet child({ props })}
                <Button {...props} variant="secondary">Cancel</Button>
              {/snippet}
            </Dialog.Close>
            <Dialog.Close>
              {#snippet child({ props })}
                <Button {...props}>Generate</Button>
              {/snippet}
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>

      <Sheet.Root>
        <Sheet.Trigger>
          {#snippet child({ props })}
            <Button {...props}>Open side sheet</Button>
          {/snippet}
        </Sheet.Trigger>
        <Sheet.Content>
          <Sheet.Header>
            <Sheet.Title>Build settings</Sheet.Title>
            <Sheet.Description>
              The sheet keeps the page behind it in view, so a longer supporting
              task does not lose its context.
            </Sheet.Description>
          </Sheet.Header>
          <div class="flex flex-col gap-4 px-4">
            <div>
              <h4 class="text-sm font-semibold">Deployment engine</h4>
              <p class="mt-1 text-sm text-muted-foreground">
                heliaRT with Apollo510-optimized kernels.
              </p>
            </div>
            <div class="flex items-center gap-2">
              <Switch id="sheet-manifest" checked />
              <Label for="sheet-manifest">Write a manifest</Label>
            </div>
          </div>
          <Sheet.Footer>
            <Sheet.Close>
              {#snippet child({ props })}
                <Button {...props}>Apply settings</Button>
              {/snippet}
            </Sheet.Close>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet.Root>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button {...props} variant="outline">Open menu</Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="start">
          <DropdownMenu.Label>Actions</DropdownMenu.Label>
          <DropdownMenu.Separator />
          <DropdownMenu.Item>Copy configuration</DropdownMenu.Item>
          <DropdownMenu.Item>Export results</DropdownMenu.Item>
          <DropdownMenu.Item variant="destructive">
            Discard run
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <Button variant="outline" onclick={() => (paletteOpen = true)}>
        Open command palette
      </Button>
    </div>

    <!-- The package's own palette wrapper rather than a dialog with a command
         inside it: the wrapper carries the close button's inset for a surface
         that has no content padding of its own. -->
    <Command.Dialog
      bind:open={paletteOpen}
      title="Command palette"
      description="Search the product list by name."
    >
      <Command.Input placeholder="Search products" />
      <Command.List>
        <Command.Empty>No product found.</Command.Empty>
        <Command.Group heading="Products">
          {#each products as product (product)}
            <Command.Item onSelect={() => (paletteOpen = false)}>
              {product}
            </Command.Item>
          {/each}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  </div>
</Tooltip.Provider>
