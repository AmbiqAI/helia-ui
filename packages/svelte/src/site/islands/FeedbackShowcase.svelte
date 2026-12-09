<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Feedback page demo: alerts by tone, and a toast. Port of helia-ui's
  React `FeedbackShowcase` island.
-->
<script lang="ts">
  import InfoIcon from '@lucide/svelte/icons/info';
  import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
  import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
  import { toast } from 'svelte-sonner';
  import * as Alert from '#lib/ui/alert/index.js';
  import { Button } from '#lib/ui/button/index.js';
  import { Toaster } from '#lib/ui/sonner/index.js';
</script>

<div class="not-content flex flex-col gap-2">
  <Alert.Root>
    <InfoIcon />
    <Alert.Title>Toolchain required</Alert.Title>
    <Alert.Description>
      This workflow requires the Arm GNU Toolchain and SEGGER J-Link.
    </Alert.Description>
  </Alert.Root>
  <Alert.Root>
    <InfoIcon />
    <Alert.Title>Results written</Alert.Title>
    <Alert.Description>
      Results are written to the selected output directory.
    </Alert.Description>
  </Alert.Root>
  <Alert.Root>
    <TriangleAlertIcon />
    <Alert.Title>Interface may change</Alert.Title>
    <Alert.Description>
      This interface may change before the next stable release.
    </Alert.Description>
  </Alert.Root>
  <Alert.Root variant="destructive">
    <OctagonXIcon />
    <Alert.Title>Probe disconnected</Alert.Title>
    <Alert.Description>
      The probe disconnected before the profile completed.
    </Alert.Description>
  </Alert.Root>
  <div>
    <Button onclick={() => toast('Example notification triggered')}>
      Trigger notification
    </Button>
  </div>
  <Toaster />
</div>
