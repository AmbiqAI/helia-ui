// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
export type { Toc, TocItem } from './navigation.ts';
import type { TocItem } from './navigation.ts';

export const flattenToc = (items: TocItem[]): TocItem[] =>
  items.flatMap((item) => [item, ...flattenToc(item.children)]);
