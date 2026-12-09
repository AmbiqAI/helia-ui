<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<script lang="ts">
  import { Button } from '@ambiqai/helia-ui-svelte/ui/button';
  import * as Card from '@ambiqai/helia-ui-svelte/ui/card';
  import * as Select from '@ambiqai/helia-ui-svelte/ui/select';
  import { Slider } from '@ambiqai/helia-ui-svelte/ui/slider';

  import type { ConnectionState } from '../connection.ts';
  import {
    SAMPLE_RATE_MAX,
    SAMPLE_RATE_MIN,
    type Source,
    type SourceId,
  } from '../stream/source.ts';

  interface Props {
    sources: readonly Source[];
    sourceId: SourceId;
    onSourceChange: (next: SourceId) => void;
    sampleRate: number;
    onSampleRateChange: (next: number) => void;
    state: ConnectionState;
    unsupportedReason: string | undefined;
    onConnect: () => void;
    onDisconnect: () => void;
  }

  let {
    sources,
    sourceId,
    onSourceChange,
    sampleRate,
    onSampleRateChange,
    state,
    unsupportedReason,
    onConnect,
    onDisconnect,
  }: Props = $props();

  const connected = $derived(state === 'connected');
  const busy = $derived(state === 'connecting');
  const sourceLabel = $derived(
    sources.find((source) => source.id === sourceId)?.label,
  );
</script>

<Card.Root class="h-full">
  <Card.Header>
    <Card.Title>Source</Card.Title>
    <Card.Description>
      Pick a transport, then start the stream.
    </Card.Description>
  </Card.Header>
  <Card.Content class="flex flex-col gap-5">
    <div class="flex flex-col gap-2">
      <span class="text-label font-medium text-ink-secondary" id="source-label">
        Transport
      </span>
      <Select.Root
        type="single"
        value={sourceId}
        disabled={connected || busy}
        onValueChange={(next) => onSourceChange(next as SourceId)}
      >
        <Select.Trigger
          aria-labelledby="source-label"
          data-testid="source-select"
          class="w-full"
        >
          {sourceLabel}
        </Select.Trigger>
        <Select.Content>
          {#each sources as source (source.id)}
            <Select.Item value={source.id} label={source.label}>
              {source.label}
            </Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
      {#if unsupportedReason}
        <p
          class="text-caption text-destructive"
          role="status"
          data-testid="unsupported-reason"
        >
          {unsupportedReason}
        </p>
      {/if}
    </div>

    <div class="flex flex-col gap-3">
      <div class="flex items-baseline justify-between">
        <span class="text-label font-medium text-ink-secondary" id="rate-label">
          Sample rate
        </span>
        <span
          class="text-label tabular-nums text-ink"
          data-testid="sample-rate"
        >
          {sampleRate} Hz
        </span>
      </div>
      <Slider
        type="single"
        aria-labelledby="rate-label"
        value={sampleRate}
        min={SAMPLE_RATE_MIN}
        max={SAMPLE_RATE_MAX}
        step={10}
        onValueChange={(next: number) => onSampleRateChange(next)}
      />
    </div>

    <Button
      variant={connected ? 'outline' : 'default'}
      disabled={busy || unsupportedReason !== undefined}
      onclick={connected ? onDisconnect : onConnect}
      data-testid="connect-button"
      class="w-full"
    >
      {connected ? 'Disconnect' : busy ? 'Connecting…' : 'Connect'}
    </Button>
  </Card.Content>
</Card.Root>
