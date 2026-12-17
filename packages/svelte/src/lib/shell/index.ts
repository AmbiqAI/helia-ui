// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The documentation shell: helia-ui's Starlight plugin and the Starlight
 * frame it themed, as Svelte components. `Shell` is the whole page; the rest
 * are exported for a site that composes its own.
 */
export { default as Shell } from './Shell.svelte';
export { default as AmbiqLogo } from './AmbiqLogo.svelte';
export { default as ThemeMenu } from './ThemeMenu.svelte';
export { default as Header } from './Header.svelte';
export { default as Footer } from './Footer.svelte';
export { default as Sidebar } from './Sidebar.svelte';
export { default as Search } from './Search.svelte';
export { default as PageTitle } from './PageTitle.svelte';
export { default as Head } from './Head.svelte';
export { default as TableOfContents } from './TableOfContents.svelte';
export { default as Pagination } from './Pagination.svelte';

export type { AmbiqLogoTone } from './AmbiqLogo.svelte';
export type * from './config.ts';
export {
  resolveNav,
  resolveToc,
  flattenSidebar,
  PAGE_TITLE_ID,
} from './navigation.ts';
export type {
  RouteNav,
  SidebarEntry,
  Toc,
  TocItem,
  PageLink,
} from './navigation.ts';
export {
  matchSection,
  type HeliaSectionLink,
} from '@ambiqai/helia-ui-core/sections';
export {
  resolveHub,
  hubLabelParts,
  HUB_LABEL,
  type HeliaHeaderHub,
} from '@ambiqai/helia-ui-core/header-hub';
export { regularTitlePrefix } from '@ambiqai/helia-ui-core/header-title';
export {
  theme,
  themeScript,
  THEME_STORAGE_KEY,
  type ThemeChoice,
} from './theme.svelte.ts';
export { shellHandle, HTML_ATTRIBUTES_MARKER } from './html-attributes.ts';
export { isPublished, isSearchable } from './drafts.ts';
