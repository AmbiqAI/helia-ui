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
  /** The check's own id, as its failure names it. */
  id: string;
  /** Why the two may differ here. Required. */
  reason: string;
  /**
   * Server render only: what may differ, and nothing else. Both sides are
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
];

export function allowed(check: Check, id: string): AllowEntry | undefined {
  return ALLOWLIST.find((entry) => entry.check === check && entry.id === id);
}
