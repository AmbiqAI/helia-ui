<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Inputs page demo: buttons, text and selection, choice controls and a
  segmented control. Port of helia-ui's React `InputShowcase` island.
-->
<script lang="ts">
  import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
  import CodeIcon from '@lucide/svelte/icons/code';
  import { toast } from 'svelte-sonner';
  import { Badge } from '#lib/ui/badge/index.js';
  import { Button } from '#lib/ui/button/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import { Checkbox } from '#lib/ui/checkbox/index.js';
  import { Combobox } from '#lib/ui/combobox/index.js';
  import { Input } from '#lib/ui/input/index.js';
  import { Label } from '#lib/ui/label/index.js';
  import * as RadioGroup from '#lib/ui/radio-group/index.js';
  import * as Select from '#lib/ui/select/index.js';
  import { Slider } from '#lib/ui/slider/index.js';
  import { Toaster } from '#lib/ui/sonner/index.js';
  import { Switch } from '#lib/ui/switch/index.js';
  import * as Tabs from '#lib/ui/tabs/index.js';
  import { Textarea } from '#lib/ui/textarea/index.js';
  import * as Tooltip from '#lib/ui/tooltip/index.js';

  const boards = [
    { value: 'apollo510', label: 'Apollo510 EVB' },
    { value: 'apollo4', label: 'Apollo4 Plus EVB' },
    { value: 'apollo3', label: 'Apollo3 Blue EVB' },
  ];

  const models = [
    { value: 'speech-enhancement', label: 'speech_enhancement.tflite' },
    { value: 'vital-signs', label: 'vital_signs.tflite' },
    { value: 'keyword-spotting', label: 'keyword_spotting.tflite' },
  ];

  let density = $state('comfortable');
  let model = $state('speech-enhancement');
  let board = $state('apollo510');
  let arena = $state([192]);

  /* shadcn-svelte's select has no `SelectValue`; the trigger shows the label. */
  const boardLabel = $derived(
    boards.find((item) => item.value === board)?.label ?? '',
  );
</script>

<Tooltip.Provider>
  <div class="not-content flex flex-col gap-4">
    <Card.Root>
      <Card.Header>
        <Card.Title>Buttons</Card.Title>
      </Card.Header>
      <Card.Content class="flex flex-wrap items-center gap-2">
        <Button onclick={() => toast('Primary button triggered')}>
          Primary
        </Button>
        <Button
          variant="outline"
          onclick={() => toast('Secondary button triggered')}
        >
          Secondary
        </Button>
        <Button variant="ghost" onclick={() => toast('Text button triggered')}>
          Text
        </Button>
        <Button
          variant="destructive"
          onclick={() => toast('Danger button triggered')}
        >
          Danger
        </Button>
        <Button disabled>Disabled</Button>
        <Tooltip.Root>
          <Tooltip.Trigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="icon"
                aria-label="View source"
                onclick={() => toast('Icon button triggered')}
              >
                <CodeIcon />
              </Button>
            {/snippet}
          </Tooltip.Trigger>
          <Tooltip.Content>View source</Tooltip.Content>
        </Tooltip.Root>
        <Button
          variant="outline"
          onclick={() => toast('Icon and text button triggered')}
        >
          <ArrowRightIcon />
          View docs
        </Button>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="outline">Outline</Badge>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>Text and selection</Card.Title>
      </Card.Header>
      <Card.Content class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-2">
          <Label for="project-name">Project name</Label>
          <Input id="project-name" value="apollo-voice" />
        </div>
        <div class="flex flex-col gap-2">
          <Label for="target-board">Target board</Label>
          <Select.Root type="single" bind:value={board}>
            <Select.Trigger id="target-board" class="w-full">
              {boardLabel}
            </Select.Trigger>
            <Select.Content>
              {#each boards as item (item.value)}
                <Select.Item value={item.value} label={item.label}>
                  {item.label}
                </Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        </div>
        <div class="flex flex-col gap-2">
          <Label>Model artifact</Label>
          <!-- A combobox rather than a select: the list is searchable and the
               file names are long enough that scanning beats scrolling. -->
          <Combobox
            aria-label="Model artifact"
            options={models}
            bind:value={model}
            searchPlaceholder="Search models"
          />
        </div>
        <div class="flex flex-col gap-2 sm:col-span-2">
          <Label for="release-note">Release note</Label>
          <Textarea
            id="release-note"
            placeholder="What changed in this build"
          />
        </div>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>Choice controls</Card.Title>
      </Card.Header>
      <Card.Content class="grid gap-4 md:grid-cols-3">
        <fieldset class="flex flex-col gap-2">
          <legend class="text-sm font-medium">Deployment engine</legend>
          <RadioGroup.Root value="rt">
            <div class="flex items-center gap-2">
              <RadioGroup.Item value="rt" id="engine-rt" />
              <Label for="engine-rt">heliaRT</Label>
            </div>
            <div class="flex items-center gap-2">
              <RadioGroup.Item value="aot" id="engine-aot" />
              <Label for="engine-aot">heliaAOT</Label>
            </div>
            <div class="flex items-center gap-2">
              <RadioGroup.Item value="tflm" id="engine-tflm" />
              <Label for="engine-tflm">TFLM</Label>
            </div>
          </RadioGroup.Root>
        </fieldset>

        <fieldset class="flex flex-col gap-2">
          <legend class="text-sm font-medium">Measurements</legend>
          <div class="flex items-center gap-2">
            <Checkbox id="measure-performance" checked />
            <Label for="measure-performance">Performance</Label>
          </div>
          <div class="flex items-center gap-2">
            <Checkbox id="measure-memory" checked />
            <Label for="measure-memory">Memory</Label>
          </div>
          <div class="flex items-center gap-2">
            <Checkbox id="measure-power" />
            <Label for="measure-power">Power</Label>
          </div>
        </fieldset>

        <fieldset class="flex flex-col gap-4">
          <legend class="text-sm font-medium">Settings</legend>
          <div class="flex items-center gap-2">
            <Switch id="per-layer" checked />
            <Label for="per-layer">Include per-layer data</Label>
          </div>
          <div class="flex flex-col gap-2">
            <Label for="arena-budget">Arena budget</Label>
            <Slider
              type="multiple"
              id="arena-budget"
              bind:value={arena}
              min={64}
              max={512}
              step={8}
            />
          </div>
        </fieldset>
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title>Segmented control</Card.Title>
      </Card.Header>
      <Card.Content>
        <!-- Tabs standing in for a segmented control: the same one-of-many
             choice, and the only compound primitive that carries the roving
             focus this pattern needs. -->
        <Tabs.Root bind:value={density}>
          <Tabs.List aria-label="View density">
            <Tabs.Trigger value="comfortable">Comfortable</Tabs.Trigger>
            <Tabs.Trigger value="compact">Compact</Tabs.Trigger>
            <Tabs.Trigger value="dense">Dense</Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </Card.Content>
    </Card.Root>

    <Toaster />
  </div>
</Tooltip.Provider>
