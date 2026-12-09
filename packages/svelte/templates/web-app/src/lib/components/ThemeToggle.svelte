<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<script lang="ts">
  import * as Select from '@ambiqai/helia-ui-svelte/ui/select';

  import { theme, type ThemeChoice } from '../theme.svelte.ts';

  const LABELS: Record<ThemeChoice, string> = {
    system: 'System',
    light: 'Light',
    dark: 'Dark',
  };
</script>

<Select.Root
  type="single"
  value={theme.choice}
  onValueChange={(next) => {
    theme.choice = next as ThemeChoice;
  }}
>
  <Select.Trigger
    size="sm"
    aria-label="Theme"
    data-testid="theme-select"
    class="w-[7.5rem]"
  >
    {LABELS[theme.choice]}
  </Select.Trigger>
  <Select.Content>
    {#each Object.entries(LABELS) as [value, label] (value)}
      <Select.Item {value} {label}>{label}</Select.Item>
    {/each}
  </Select.Content>
</Select.Root>
