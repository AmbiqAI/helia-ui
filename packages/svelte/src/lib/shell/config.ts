// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The site shell's configuration: what helia-ui's Starlight plugin took as
 * `heliaStarlight({ header, footer, sections, sidebar })` plus the Starlight
 * `sidebar` array it extended, as one plain object a SvelteKit site passes to
 * `Shell`. Every href is final: internal links carry the site's base path,
 * which the site resolves (SvelteKit's `resolve()`), not the shell.
 */
import type { HeliaHeaderHub } from '@ambiqai/helia-ui-core/header-hub';
import type { HeliaSectionLink } from '@ambiqai/helia-ui-core/sections';

export interface SidebarBadge {
  text: string;
  variant?: 'note' | 'danger' | 'success' | 'caution' | 'tip' | 'default';
  class?: string;
}

/** A page in the sidebar. */
export interface SidebarLinkConfig {
  label: string;
  href: string;
  badge?: SidebarBadge;
  attrs?: Record<string, string>;
}

/** A labeled group of pages; open unless `collapsed`, and always open around the current page. */
export interface SidebarGroupConfig {
  label: string;
  items: SidebarItemConfig[];
  collapsed?: boolean;
  badge?: SidebarBadge;
}

export type SidebarItemConfig = SidebarLinkConfig | SidebarGroupConfig;

export const isGroupConfig = (
  item: SidebarItemConfig,
): item is SidebarGroupConfig => 'items' in item;

export interface HeaderLink {
  label: string;
  href: string;
  /** Path prefix that marks the link current. Defaults to the `href`. */
  match?: string;
}

export interface HeaderOptions {
  /** The name at the top-left. Defaults to the site title. */
  title?: string;
  /** Initial title text set at regular weight. Defaults to "helia" for HELIA product names. */
  titleRegularPrefix?: string;
  links?: HeaderLink[];
  /** A link out to the HELIA Dev Hub. Unset, the bar carries none. */
  hub?: HeliaHeaderHub;
  /** The search trigger. Default `true`. */
  search?: boolean;
  /** The theme menu. Default `true`. */
  themeToggle?: boolean;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterOptions {
  links: FooterLink[];
  /** One-line description printed under the logo. */
  tagline?: string;
  /** `false` drops the brand lockup. */
  logo?: 'ambiq' | false;
  /** Light-mode artwork color; dark mode uses white. */
  logoLightTone?: 'blue' | 'black';
}

export interface SectionConfig extends Omit<HeliaSectionLink, 'sidebar'> {
  /** The section's pages, or `false` for a section with none of its own. */
  sidebar: SidebarItemConfig[] | false;
}

export interface ShellConfig {
  /** The site title, used for `<title>` and the header. */
  title: string;
  description?: string;
  /** The site's base path, e.g. `/helia-ui`, or `''` at the root. */
  base: string;
  /** Absolute origin, e.g. `https://ambiqai.github.io`, for canonical URLs. */
  site?: string;
  /** The href of the site title link. Defaults to the base. */
  titleHref?: string;
  header?: HeaderOptions;
  footer: FooterOptions;
  sidebar: SidebarItemConfig[];
  sections?: SectionConfig[];
  /** `'always'` keeps the sidebar on splash pages too. Default `'docs'`. */
  sidebarMode?: 'docs' | 'always';
  /** The product accent id put on `<html data-helia-accent>`. */
  accent?: string;
  /** `{ baseUrl }` turns on the "Edit page" link: the page's source path is appended. */
  editLink?: { baseUrl: string };
}

/** Per-page data, Starlight's frontmatter fields the shell reads. */
export interface PageMeta {
  title: string;
  description?: string;
  /** `splash` drops the table of contents and, outside `sidebarMode: 'always'`, the sidebar. */
  template?: 'doc' | 'splash';
  /** `false` hides the table of contents; an object narrows its levels. */
  tableOfContents?:
    boolean | { minHeadingLevel?: number; maxHeadingLevel?: number };
  /** Starlight's splash hero. */
  hero?: { title?: string; tagline?: string };
  /** helia's frontmatter: `pageTitle: false` drops the `<h1>`. */
  helia?: { pageTitle?: boolean };
  /** The page's headings in document order, for the table of contents. */
  headings?: { depth: number; slug: string; text: string }[];
  /** The source file, relative to the docs root, for the edit link. */
  sourcePath?: string;
  lastUpdated?: Date | string;
  prev?: boolean | string | { label?: string; link?: string };
  next?: boolean | string | { label?: string; link?: string };
  /** `false` keeps the page out of search. */
  pagefind?: boolean;
  /** A draft that does get served must not be indexed. */
  draft?: boolean;
  /** The not-found page: it has no card, no rendition and no structured data, and is not indexed. */
  notFound?: boolean;
}
