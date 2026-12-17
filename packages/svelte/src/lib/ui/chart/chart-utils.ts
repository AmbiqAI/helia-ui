// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import type { TooltipSeries } from 'layerchart';
import { getContext, setContext, type Component, type Snippet } from 'svelte';

/* Upstream keys dark on `.dark`, which nothing in this package sets: the theme
   flips on the attribute the shell owns, the same one `@custom-variant dark`
   keys on in shadcn.css. */
export const THEMES = { light: '', dark: "[data-theme='dark']" } as const;

export type ChartConfig = {
  [k in string]: {
    label?: string;
    icon?: Component;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  );
};

export type ExtractSnippetParams<T> = T extends Snippet<[infer P]> ? P : never;

/*
 * LayerChart 2's stable release moved the tooltip's rows onto the chart state
 * (`tooltip.series`) and dropped the `payload` list the registry was written
 * against. A row here is that series entry, given back the `name` and the
 * hovered datum (`payload`) the rest of this file reads.
 */
export type TooltipPayload = TooltipSeries & {
  name?: string;
  payload?: Record<string, unknown> | null;
};

// Helper to extract item config from a payload.
export function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: TooltipPayload,
  key: string,
) {
  if (typeof payload !== 'object' || payload === null) return undefined;

  const payloadPayload =
    'payload' in payload &&
    typeof payload.payload === 'object' &&
    payload.payload !== null
      ? payload.payload
      : undefined;

  let configLabelKey: string = key;

  if (payload.key === key) {
    configLabelKey = payload.key;
  } else if (payload.name === key) {
    configLabelKey = payload.name;
  } else if (
    key in payload &&
    typeof payload[key as keyof typeof payload] === 'string'
  ) {
    configLabelKey = payload[key as keyof typeof payload] as string;
  } else if (
    payloadPayload !== undefined &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === 'string'
  ) {
    configLabelKey = payloadPayload[
      key as keyof typeof payloadPayload
    ] as string;
  }

  return configLabelKey in config
    ? config[configLabelKey]
    : config[key as keyof typeof config];
}

type ChartContextValue = {
  config: ChartConfig;
};

const chartContextKey = Symbol('chart-context');

export function setChartContext(value: ChartContextValue) {
  return setContext(chartContextKey, value);
}

export function useChart() {
  return getContext<ChartContextValue>(chartContextKey);
}
