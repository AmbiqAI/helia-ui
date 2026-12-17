// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The components of the markdown directives, by directive name. mdsvex reads
 * this through `components.ts`; an export here replaces the component of the
 * plugin that owns the name.
 */
import MarkdownCallout from './MarkdownCallout.svelte';

export {
  MarkdownCallout as note,
  MarkdownCallout as tip,
  MarkdownCallout as important,
  MarkdownCallout as warning,
  MarkdownCallout as caution,
  MarkdownCallout as danger,
};
