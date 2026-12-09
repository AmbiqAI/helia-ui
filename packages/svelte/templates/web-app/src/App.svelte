<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { Toaster } from '@ambiqai/helia-ui-svelte/ui/sonner';

  import ControlPanel from '#lib/components/ControlPanel.svelte';
  import SignalChart from '#lib/components/SignalChart.svelte';
  import StatusFooter from '#lib/components/StatusFooter.svelte';
  import TopBar from '#lib/components/TopBar.svelte';
  import type { ConnectionState } from '#lib/connection.ts';
  import { BluetoothSource } from '#lib/stream/bluetooth-source.ts';
  import { SimulatedSource } from '#lib/stream/simulated-source.ts';
  import { clampSampleRate, type SourceId } from '#lib/stream/source.ts';
  import { Stream } from '#lib/stream/stream.svelte.ts';
  import { WebUsbSource } from '#lib/stream/webusb-source.ts';
  import { theme } from '#lib/theme.svelte.ts';

  const DEFAULT_SAMPLE_RATE = 100;

  function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  theme.follow();

  // Built once and kept: a source owns a worker or a USB handle, so rebuilding
  // one would leak the transport it was holding.
  const sources = [
    new SimulatedSource(),
    new WebUsbSource(),
    new BluetoothSource(),
  ];
  const stream = new Stream();

  let sourceId = $state<SourceId>('simulated');
  let sampleRate = $state(DEFAULT_SAMPLE_RATE);
  let connection = $state<ConnectionState>('disconnected');

  const source = $derived(
    sources.find((candidate) => candidate.id === sourceId) ?? sources[0],
  );
  const support = $derived(source.support());

  // Resubscribes when the source or the rate changes, as the React hook did.
  $effect(() => stream.attach(source, sampleRate));

  // Releases a source when it stops being the current one, and on unmount.
  $effect(() => {
    const current = source;
    return () => {
      void current.disconnect();
    };
  });

  function connect(): void {
    connection = 'connecting';
    stream.reset();
    const current = source;
    const rate = sampleRate;
    current
      .connect(rate)
      .then(() => {
        connection = 'connected';
        toast.success(`${current.label} connected`, {
          description: `Streaming at ${String(rate)} Hz.`,
        });
      })
      .catch((error: unknown) => {
        connection = 'error';
        toast.error(`${current.label} did not connect`, {
          description: messageOf(error),
        });
      });
  }

  function disconnect(): void {
    const current = source;
    current
      .disconnect()
      .catch(() => {
        /* the transport is gone either way; the UI must still settle */
      })
      .finally(() => {
        connection = 'disconnected';
        stream.reset();
        toast(`${current.label} disconnected`);
      });
  }

  function changeSource(next: SourceId): void {
    void source.disconnect();
    connection = 'disconnected';
    stream.reset();
    sourceId = next;
  }

  function changeSampleRate(next: number): void {
    const rate = clampSampleRate(next);
    sampleRate = rate;
    // Retuning invalidates the window's time base, so the held samples would
    // be plotted against the wrong span until they scrolled out.
    source.setSampleRate(rate);
    stream.reset();
  }
</script>

<div class="flex min-h-dvh flex-col bg-surface-canvas text-ink">
  <TopBar state={connection} />

  <main class="grid flex-1 gap-4 p-4 lg:grid-cols-[20rem_1fr]">
    <ControlPanel
      {sources}
      {sourceId}
      onSourceChange={changeSource}
      {sampleRate}
      onSampleRateChange={changeSampleRate}
      state={connection}
      unsupportedReason={support.supported ? undefined : support.reason}
      onConnect={connect}
      onDisconnect={disconnect}
    />

    <section
      class="min-h-[24rem] rounded-lg border border-hairline bg-surface-card p-4"
      data-testid="chart-panel"
    >
      <SignalChart points={stream.snapshot.points} />
    </section>
  </main>

  <StatusFooter
    snapshot={stream.snapshot}
    {sampleRate}
    sourceLabel={source.label}
  />
  <Toaster />
</div>
