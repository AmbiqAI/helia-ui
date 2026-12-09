<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Versioning page's demo: a version picker whose choice drives the detail
  below it, and the deprecation notice that pairs with it.
-->
<script lang="ts">
  import * as Alert from '#lib/ui/alert/index.js';
  import { Badge } from '#lib/ui/badge/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import { Label } from '#lib/ui/label/index.js';
  import * as Select from '#lib/ui/select/index.js';

  const versions = {
    '1.4': {
      label: '1.4',
      option: '1.4 — current',
      status: 'Current',
      released: 'July 2026',
      summary: 'Recommended for new heliaRT integrations.',
      boards: ['Apollo510', 'Apollo4 Plus'],
    },
    '1.3': {
      label: '1.3',
      option: '1.3 — maintenance',
      status: 'Maintenance',
      released: 'April 2026',
      summary: 'Receives critical fixes through October 2026.',
      boards: ['Apollo510', 'Apollo4 Plus'],
    },
    '2.0-beta': {
      label: '2.0 beta',
      option: '2.0 beta — preview',
      status: 'Preview',
      released: 'July 2026',
      summary: 'Evaluation release; APIs may change before stable.',
      boards: ['Apollo510'],
    },
  } as const;

  type VersionKey = keyof typeof versions;

  let selected = $state<VersionKey>('1.4');
  const version = $derived(versions[selected]);
</script>

<div class="not-content flex flex-col gap-4">
  <Card.Root>
    <Card.Header>
      <Card.Title>Documentation version</Card.Title>
      <Card.Description>
        Keep the selected version visible and preserve it while navigating.
      </Card.Description>
      <div class="flex flex-col gap-2 self-end">
        <Label for="version-select">heliaRT version</Label>
        <Select.Root type="single" bind:value={selected}>
          <Select.Trigger id="version-select">{version.option}</Select.Trigger>
          <Select.Content>
            {#each Object.entries(versions) as [key, entry] (key)}
              <Select.Item value={key} label={entry.option}>
                {entry.option}
              </Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
      </div>
    </Card.Header>
    <Card.Content
      data-version-detail
      class="grid gap-5 border-t border-border pt-5 md:grid-cols-2"
    >
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-xl font-bold">heliaRT {version.label}</h3>
          <Badge variant="outline">{version.status}</Badge>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">{version.summary}</p>
      </div>
      <dl class="m-0">
        <dt class="text-xs text-muted-foreground">Released</dt>
        <dd class="mt-1 mb-4 ml-0 text-sm font-semibold">{version.released}</dd>
        <dt class="text-xs text-muted-foreground">Supported boards</dt>
        <dd class="mt-2 ml-0 flex flex-wrap gap-1">
          {#each version.boards as board (board)}
            <Badge variant="secondary">{board}</Badge>
          {/each}
        </dd>
      </dl>
    </Card.Content>
  </Card.Root>

  <Alert.Root>
    <Alert.Title>Deprecation notice</Alert.Title>
    <Alert.Description>
      State the replacement, migration path, and support end date together.
    </Alert.Description>
  </Alert.Root>
</div>
