<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A form rendered from one typed object schema, with the JSON it produces
  beside it: the shape a CLI, an API or a CI job would take.
-->
<script lang="ts">
  import { Badge } from '#lib/ui/badge/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import { Input } from '#lib/ui/input/index.js';
  import { Label } from '#lib/ui/label/index.js';
  import * as Select from '#lib/ui/select/index.js';
  import { Switch } from '#lib/ui/switch/index.js';

  type SchemaValue = string | number | boolean;

  interface SchemaProperty {
    type: 'string' | 'number' | 'boolean';
    title: string;
    description: string;
    default: SchemaValue;
    enum?: readonly string[];
  }

  interface ObjectSchema {
    $schema: string;
    additionalProperties: boolean;
    type: 'object';
    properties: Record<string, SchemaProperty>;
    required: readonly string[];
  }

  const deploymentSchema: ObjectSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    additionalProperties: false,
    type: 'object',
    required: ['model', 'engine', 'target'],
    properties: {
      model: {
        type: 'string',
        title: 'Model artifact',
        description: 'LiteRT/TFLite file to compile or profile.',
        default: 'speech_enhancement.tflite',
      },
      engine: {
        type: 'string',
        title: 'Deployment engine',
        description: 'Runtime selected for this configuration.',
        default: 'heliaAOT',
        enum: ['heliaRT', 'heliaAOT', 'TFLM reference'],
      },
      target: {
        type: 'string',
        title: 'Target board',
        description: 'Hardware target used by the build or profiling run.',
        default: 'Apollo510 EVB',
        enum: ['Apollo510 EVB', 'Apollo4 Plus EVB'],
      },
      arena_kb: {
        type: 'number',
        title: 'Arena budget (KB)',
        description: 'Optional memory constraint for an early design check.',
        default: 192,
      },
      include_per_layer: {
        type: 'boolean',
        title: 'Include per-layer measurements',
        description:
          'Retain detailed operator measurements in the result bundle.',
        default: true,
      },
    },
  };

  let values = $state<Record<string, SchemaValue>>(
    Object.fromEntries(
      Object.entries(deploymentSchema.properties).map(([key, property]) => [
        key,
        property.default,
      ]),
    ),
  );

  const serialized = $derived(JSON.stringify(values, null, 2));
</script>

<div class="not-content">
  <Card.Root>
    <Card.Header>
      <Card.Title>Schema-driven configuration</Card.Title>
      <Card.Description>
        Render a consistent form from one typed object schema, then pass the
        resulting JSON to a CLI, API, or CI job.
      </Card.Description>
      <Badge variant="outline" class="row-span-2 self-start">JSON schema</Badge>
    </Card.Header>
    <Card.Content class="grid gap-4 md:grid-cols-2">
      <div class="grid gap-4 sm:grid-cols-2">
        {#each Object.entries(deploymentSchema.properties) as [key, property] (key)}
          {@const fieldId = `schema-${key}`}
          {#if property.type === 'boolean'}
            <div class="flex flex-col gap-2 sm:col-span-2">
              <div class="flex items-center gap-2">
                <Switch
                  id={fieldId}
                  checked={Boolean(values[key])}
                  onCheckedChange={(checked) => (values[key] = checked)}
                />
                <Label for={fieldId}>{property.title}</Label>
              </div>
              <p class="text-xs text-muted-foreground">
                {property.description}
              </p>
            </div>
          {:else}
            <div
              class={key === 'model'
                ? 'flex flex-col gap-2 sm:col-span-2'
                : 'flex flex-col gap-2'}
            >
              <Label for={fieldId}>
                {property.title}{deploymentSchema.required.includes(key)
                  ? ' *'
                  : ''}
              </Label>
              {#if property.enum}
                <Select.Root
                  type="single"
                  value={String(values[key])}
                  onValueChange={(value) => (values[key] = value)}
                >
                  <Select.Trigger id={fieldId} class="w-full">
                    {String(values[key])}
                  </Select.Trigger>
                  <Select.Content>
                    {#each property.enum as option (option)}
                      <Select.Item value={option} label={option}>
                        {option}
                      </Select.Item>
                    {/each}
                  </Select.Content>
                </Select.Root>
              {:else}
                <Input
                  id={fieldId}
                  type={property.type === 'number' ? 'number' : 'text'}
                  value={String(values[key])}
                  oninput={(event) =>
                    (values[key] =
                      property.type === 'number'
                        ? Number(event.currentTarget.value)
                        : event.currentTarget.value)}
                />
              {/if}
              <p class="text-xs text-muted-foreground">
                {property.description}
              </p>
            </div>
          {/if}
        {/each}
      </div>
      <section class="self-start rounded-lg border border-border bg-muted p-3">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-semibold">Generated configuration</h4>
          <span class="text-xs text-muted-foreground">
            {deploymentSchema.required.length} required fields
          </span>
        </div>
        <pre
          class="mt-2 overflow-x-auto font-mono text-xs whitespace-pre-wrap">{serialized}</pre>
      </section>
    </Card.Content>
  </Card.Root>
</div>
