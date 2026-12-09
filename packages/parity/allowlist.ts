// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The known differences between the Svelte side and the Astro and React side,
 * reviewed one by one. Every parity check consults this list: an entry turns
 * that one check's failure into an expected one, and it fails instead when the
 * difference is gone, so a fixed difference has its entry removed rather than
 * left behind. An entry without a reason is refused.
 *
 * An entry is a decision that the difference is acceptable as it stands, not
 * a way to quiet a check. Anything that is a bug stays failing until fixed.
 */
export type Check =
  'server-render' | 'computed-style' | 'screenshot' | 'behavior';

export interface AllowEntry {
  check: Check;
  /** The check's own id, as its failure names it. `*` matches any run of
      characters, so one entry can cover a component on every page. */
  id: string;
  /** Why the two may differ here. Required. */
  reason: string;
  /**
   * What may differ, and nothing else. Both sides are
   * compared with these left out, and have to match; without it the whole
   * fixture may differ. Prefer this: a difference beside the reviewed one
   * still fails.
   */
  only?: Ignore;
}

export interface Ignore {
  /** Attribute names, on any element. */
  attributes?: readonly string[];
  /** Class tokens, on any element. */
  classes?: readonly string[];
  /** Elements, with what they hold, as `tag` or `tag[attribute]`. */
  elements?: readonly string[];
  /** Computed style: element keys as the failure names them. With its
      `#index`, one element; without, every element with those classes. */
  keys?: readonly string[];
  /** Behavior: fields of a step's state (`focused`, `current`, `open`,
      `attributes`) that may differ. */
  fields?: readonly string[];
}

export const ALLOWLIST: readonly AllowEntry[] = [
  {
    check: 'server-render',
    id: 'part:LinkCard',
    reason:
      'A Svelte snippet cannot be read back during SSR, so LinkCard writes its rendition sidecar empty when the description comes as children, and the discoverability build fills it from the prerendered page (svelte/src/lib/discoverability/fill-sidecars.ts). The built page carries the same sidecar.',
  },
  {
    check: 'server-render',
    id: 'ui:checkbox:Checkbox',
    reason:
      'Bits UI\'s checkbox root always writes `id` (generated), `aria-required`, `aria-readonly` and `data-checkbox-root`, and takes `value` as a prop for its own form input rather than writing it on the button; none can be turned off from outside. Radix writes a hidden `<input type="checkbox">` beside the button when it cannot see whether it is in a form, which on the server is always, and drops it on the client outside one; Bits UI writes its input only when given a `name`. @lucide/svelte adds a `lucide-icon` class to every icon. The roles, checked state, indicator and icon otherwise match.',
    only: {
      attributes: [
        'id',
        'aria-required',
        'aria-readonly',
        'data-checkbox-root',
        'value',
      ],
      classes: ['lucide-icon'],
      elements: ['input[aria-hidden]'],
    },
  },
  {
    check: 'server-render',
    id: 'ui:switch:Switch',
    reason:
      'Bits UI\'s switch writes a generated `id` and a marker attribute on the root (`data-switch-root`) and thumb (`data-switch-thumb`), always writes `aria-required`, and takes `value` as a prop for its own form input rather than writing it on the button; none can be turned off from outside. Radix writes a hidden `<input type="checkbox">` beside the button when it cannot see whether it is in a form, which on the server is always; Bits UI writes its input only when given a `name`. Role, state, size and thumb otherwise match.',
    only: {
      attributes: [
        'id',
        'aria-required',
        'data-switch-root',
        'data-switch-thumb',
        'value',
      ],
      elements: ['input[aria-hidden]'],
    },
  },
  {
    check: 'computed-style',
    id: '/react/data-display/ *',
    reason:
      "The interactive chart is ECharts on the React side and LayerChart on the Svelte side. ECharts draws its point symbols and its zoom slider into a canvas, so the React page has no element to compare with LayerChart's SVG points and its slider; both draw a point per observation and a slider below the plot. The rest of the page's helia elements still have to match.",
    only: {
      keys: [
        'helia-chart-interactive__point',
        'helia-chart-interactive__slider',
      ],
    },
  },
  {
    check: 'computed-style',
    id: '/ *',
    reason:
      "The home page's second callout is about each renderer's own rule for composing components in a page, so the text differs and so does its tone: Astro's React islands cannot be assembled in an .mdx page, which is a warning, while an mdsvex page can assemble Svelte components directly, which leaves only a note about where the gallery keeps its showcases. Making the Svelte one a warning would warn about nothing. Both callouts are the same part; only that one callout's tone may differ.",
    only: {
      keys: [
        'helia-callout.helia-callout--warning.helia-surface.helia-surface--pad-4#0',
        'helia-callout.helia-callout--note.helia-surface.helia-surface--pad-4#1',
        'helia-callout__icon#1',
      ],
    },
  },
  {
    check: 'behavior',
    id: '* select-trigger *',
    reason:
      'Radix moves DOM focus into the open listbox, onto the selected option. Bits UI keeps DOM focus on the trigger and points at the highlighted option with aria-activedescendant, which is how its keyboard handling works, so moving focus would mean forking it. Assistive technology reports the same option as focused either way, and that, the `current` field, still has to match, as do the open state and the listbox.',
    only: { fields: ['focused'] },
  },
];

export function allowed(check: Check, id: string): AllowEntry | undefined {
  return ALLOWLIST.find(
    (entry) =>
      entry.check === check &&
      new RegExp(
        `^${entry.id
          .split('*')
          .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
          .join('.*')}$`,
      ).test(id),
  );
}
