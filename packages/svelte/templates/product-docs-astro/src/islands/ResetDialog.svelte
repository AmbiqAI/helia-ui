<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  A dialog island. The trigger is a Dialog.Trigger rather than a Button
  driving state: the dialog returns focus to the element it opened from.
-->
<script lang="ts">
  import { Button } from '@ambiqai/helia-ui-svelte/ui/button';
  import * as Dialog from '@ambiqai/helia-ui-svelte/ui/dialog';
</script>

<Dialog.Root>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="outline">Reset the board</Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Reset the board?</Dialog.Title>
      <Dialog.Description>
        This erases the application image. The bootloader stays.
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
          <Button {...props}>Reset</Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
