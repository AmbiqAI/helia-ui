<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<script lang="ts">
  import { Badge, type BadgeVariant } from '@ambiqai/helia-ui-svelte/ui/badge';

  import type { ConnectionState } from '../connection.ts';
  import ThemeToggle from './ThemeToggle.svelte';

  /*
   * Badge has no semantic tones — the package leaves "what Connected looks
   * like" to the consumer on purpose — so the mapping is the app's.
   */
  const TONE: Record<ConnectionState, BadgeVariant> = {
    disconnected: 'outline',
    connecting: 'secondary',
    connected: 'default',
    error: 'destructive',
  };

  const LABEL: Record<ConnectionState, string> = {
    disconnected: 'Disconnected',
    connecting: 'Connecting',
    connected: 'Streaming',
    error: 'Error',
  };

  let { state }: { state: ConnectionState } = $props();
</script>

<header
  class="flex items-center gap-3 border-b border-hairline bg-surface-paper px-4 py-3"
>
  <h1 class="text-card-title font-semibold text-ink">Signal monitor</h1>
  <Badge
    variant={TONE[state]}
    data-testid="connection-badge"
    data-state={state}
  >
    {LABEL[state]}
  </Badge>
  <div class="ml-auto">
    <ThemeToggle />
  </div>
</header>
