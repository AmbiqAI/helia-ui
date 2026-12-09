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
}

export const ALLOWLIST: readonly AllowEntry[] = [
  {
    check: 'server-render',
    id: 'part:LinkCard',
    reason:
      'A Svelte snippet cannot be read back during SSR, so LinkCard writes its rendition sidecar empty when the description comes as children, and the discoverability build fills it from the prerendered page (svelte/src/lib/discoverability/fill-sidecars.ts). The built page carries the same sidecar.',
  },
];

export function allowed(check: Check, id: string): AllowEntry | undefined {
  return ALLOWLIST.find((entry) => entry.check === check && entry.id === id);
}
