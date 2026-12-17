// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { getContext, setContext } from 'svelte';

/*
 * What a `Tabs` hands its `TabItem`s. Starlight matches panels to tabs by
 * post-processing the rendered HTML; Svelte has no such pass, so each item
 * takes the next index as it initializes, which is document order.
 */
export interface TabsContext {
  readonly id: string;
  readonly selected: number;
  claim(): number;
}

const KEY = Symbol('helia-starlight-tabs');

export const setTabsContext = (context: TabsContext) =>
  setContext(KEY, context);
export const getTabsContext = () => getContext<TabsContext | undefined>(KEY);
