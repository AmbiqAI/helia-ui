// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * What is known about each charting candidate, as opposed to what is visible
 * on the page.
 *
 * License and version are the installed package's own, read from
 * node_modules; the byte figure is the island's share of the built page,
 * summed from the client chunks the page loads for that row, without the
 * shared Svelte runtime, and reported minified rather than compressed, because
 * it is the parse cost that differs between the two. Re-measure with
 * `pnpm run build` and `scripts/measure-chart-bytes.mjs`. Both move with the pinned range, so they
 * are stated next to the version they were taken from.
 *
 * The interaction column is a claim about the library, not about the island:
 * `native` means the library does it from options or props, `byHand` means the
 * island writes it, and `none` means neither the library nor a reasonable
 * amount of island code gets there. Every entry was checked against the
 * installed package's own type declarations rather than its marketing.
 */

export type InteractionKey =
  'tooltip' | 'zoom' | 'legendToggle' | 'selection' | 'animation' | 'streaming';

export type InteractionSupport = 'native' | 'byHand' | 'none';

export interface InteractionFact {
  support: InteractionSupport;
  /** The API that does it, or what stands in the way. */
  note: string;
}

export interface ChartCandidate {
  id: string;
  /** How the library is referred to in prose. */
  name: string;
  /** The specifier the island imports. */
  pkg: string;
  version: string;
  license: string;
  /** Minified JavaScript the page loads for this island, in bytes. */
  bytes: number;
  /** What the server render contains. */
  serverRender: string;
  /** What it takes to put the library in the site's colors and type. */
  theming: string;
  interactions: Record<InteractionKey, InteractionFact>;
}

/** The interaction columns, in the order the table prints them. */
export const interactionKeys: {
  key: InteractionKey;
  label: string;
  /** What the column is asking, since several of these names are overloaded. */
  question: string;
}[] = [
  {
    key: 'tooltip',
    label: 'Tooltip',
    question: 'A value readout that follows the pointer.',
  },
  {
    key: 'zoom',
    label: 'Zoom',
    question: 'Narrowing the domain by wheel, drag or slider.',
  },
  {
    key: 'legendToggle',
    label: 'Legend toggle',
    question: 'Clicking a legend entry removes that series.',
  },
  {
    key: 'selection',
    label: 'Selection',
    question: 'Dragging over marks selects them and reports which.',
  },
  {
    key: 'animation',
    label: 'Animation',
    question: 'Marks are drawn in rather than appearing.',
  },
  {
    key: 'streaming',
    label: 'Streaming',
    question: 'Appending points without rebuilding the chart.',
  },
];

/** How the table prints a support level. */
export const interactionLabels: Record<InteractionSupport, string> = {
  native: 'Native',
  byHand: 'By hand',
  none: 'No',
};

export const candidates: ChartCandidate[] = [
  {
    id: 'd3',
    name: 'd3',
    pkg: 'd3-scale, d3-shape, d3-array',
    version: '4.0.3, 3.2.1, 3.2.5',
    license: 'ISC',
    bytes: 6955,
    serverRender:
      'Yes, and nothing else. chart-svg.ts builds the figure as a string with no document, so the HTML holds the finished SVG and d3 never reaches the browser.',
    theming:
      'Every color in the SVG is a var() on a --helia-chart token, so the figure follows the theme toggle without a redraw.',
    interactions: {
      tooltip: {
        support: 'byHand',
        note: "d3.pointer and a bisector find the mark; the readout is the page's to draw.",
      },
      zoom: {
        support: 'byHand',
        note: "d3-zoom reports a transform; rescaling the axis and redrawing is the page's.",
      },
      legendToggle: {
        support: 'byHand',
        note: 'There is no legend in d3; filter the rows and draw again.',
      },
      selection: {
        support: 'byHand',
        note: 'd3-brush reports an extent; the page picks the marks inside it.',
      },
      animation: {
        support: 'byHand',
        note: 'd3-transition tweens attributes the page names, on elements it owns.',
      },
      streaming: {
        support: 'byHand',
        note: 'A data join updates marks in place, but the page writes the join.',
      },
    },
  },
  {
    id: 'layerchart',
    name: 'LayerChart',
    pkg: 'layerchart',
    version: '2.10.0',
    license: 'MIT',
    bytes: 542544,
    serverRender:
      'In part. The frame (title, legend, caption) is in the HTML, but the plot measures its container before it draws, so the marks arrive with the script.',
    theming:
      'Series colors are props and the rest is classes, so the package passes var() tokens and the chart follows the theme.',
    interactions: {
      tooltip: {
        support: 'native',
        note: 'The tooltip snippet, reading the hovered series off the chart context.',
      },
      zoom: {
        support: 'native',
        note: "transform with mode 'domain' zooms on the wheel; a brush on a second chart is the slider.",
      },
      legendToggle: {
        support: 'byHand',
        note: "The series prop is the visible set; the frame's legend buttons edit it.",
      },
      selection: {
        support: 'byHand',
        note: 'brush reports the x and y extents; the package picks the rows inside them.',
      },
      animation: {
        support: 'native',
        note: 'motion on a mark, tweened or sprung, reduced-motion aware in the package.',
      },
      streaming: {
        support: 'native',
        note: 'A new data prop updates the marks in place; Svelte diffs, nothing rebuilds.',
      },
    },
  },
];

/** Bytes as the table prints them. */
export function formatBytes(bytes: number): string {
  return `${Math.round(bytes / 1024).toLocaleString('en-US')} KB`;
}
