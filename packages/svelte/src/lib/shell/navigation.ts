// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The resolved navigation for one route: the sidebar with its current entry,
 * the previous and next links, and the section scoping helia-ui's route
 * middleware applied. Pure, so the server render and the client agree.
 */
import {
  isGroupConfig,
  type PageMeta,
  type SidebarBadge,
  type SidebarItemConfig,
  type ShellConfig,
} from './config.ts';
import { matchSection } from '@ambiqai/helia-ui-core/sections';

export interface SidebarLink {
  type: 'link';
  label: string;
  href: string;
  isCurrent: boolean;
  badge?: SidebarBadge;
  attrs: Record<string, string>;
}

export interface SidebarGroup {
  type: 'group';
  label: string;
  entries: SidebarEntry[];
  collapsed: boolean;
  badge?: SidebarBadge;
}

export type SidebarEntry = SidebarLink | SidebarGroup;

export interface PageLink {
  label: string;
  href: string;
}

export interface TocItem {
  depth: number;
  slug: string;
  text: string;
  children: TocItem[];
}

export interface Toc {
  minHeadingLevel: number;
  maxHeadingLevel: number;
  items: TocItem[];
}

/** Starlight's `PAGE_TITLE_ID`: the anchor the skip link and the overview entry point at. */
export const PAGE_TITLE_ID = '_top';

/** Paths compare without their trailing slash, as Starlight's never-formatter does. */
const bare = (path: string) =>
  path.length > 1 ? path.replace(/\/+$/, '') : path;

function toEntries(items: SidebarItemConfig[]): SidebarEntry[] {
  return items.map((item) =>
    isGroupConfig(item)
      ? {
          type: 'group',
          label: item.label,
          entries: toEntries(item.items),
          collapsed: item.collapsed ?? false,
          badge: item.badge,
        }
      : {
          type: 'link',
          label: item.label,
          href: item.href,
          isCurrent: false,
          badge: item.badge,
          attrs: item.attrs ?? {},
        },
  );
}

export function flattenSidebar(sidebar: SidebarEntry[]): SidebarLink[] {
  return sidebar.flatMap((entry) =>
    entry.type === 'group' ? flattenSidebar(entry.entries) : entry,
  );
}

function markCurrent(sidebar: SidebarEntry[], pathname: string) {
  const target = bare(pathname);
  const entry = flattenSidebar(sidebar).find(
    (link) => bare(encodeURI(link.href)) === target,
  );
  if (entry) entry.isCurrent = true;
}

/** Starlight's sidebar hash: the persisted open state is only restored onto the same tree. */
export function sidebarHash(sidebar: SidebarEntry[]): string {
  const identity = (entries: SidebarEntry[]): string =>
    entries
      .flatMap((entry) =>
        entry.type === 'group'
          ? entry.label + identity(entry.entries)
          : entry.label + entry.href,
      )
      .join('');
  const text = identity(sidebar);
  let hash = 0;
  for (let i = 0; i < text.length; i++)
    hash = (hash << 5) - hash + text.charCodeAt(i);
  return (hash >>> 0).toString(36).padStart(7, '0');
}

function applyPageLink(
  link: SidebarLink | undefined,
  setting: PageMeta['prev'],
): PageLink | undefined {
  if (setting === false) return undefined;
  if (setting === true || setting === undefined) return link;
  if (typeof setting === 'string')
    return link ? { ...link, label: setting } : undefined;
  if (link)
    return {
      label: setting.label ?? link.label,
      href: setting.link ?? link.href,
    };
  if (setting.link && setting.label)
    return { label: setting.label, href: setting.link };
  return undefined;
}

export interface RouteNav {
  /** The sidebar the pane draws. */
  sidebar: SidebarEntry[];
  /** Whether the frame has a sidebar column at all. */
  hasSidebar: boolean;
  /** Every section with its pages, for the narrow menu; null without sections. */
  sectionNav: SidebarEntry[] | null;
  /** The section the route sits in. */
  section: ReturnType<
    typeof matchSection<NonNullable<ShellConfig['sections']>[number]>
  >;
  prev?: PageLink;
  next?: PageLink;
  hash: string;
}

/**
 * The navigation for `pathname`, with helia-ui's `sections` and `sidebar:
 * 'always'` behavior applied the way its route middlewares applied it: the
 * pagination is read from the whole sidebar before any scoping, as Starlight
 * computes it before middleware runs.
 */
export function resolveNav(
  config: ShellConfig,
  pathname: string,
  meta: PageMeta,
): RouteNav {
  const sections = config.sections ?? [];
  const paned = sections.filter((section) => section.sidebar !== false);
  const own = toEntries(config.sidebar);
  const appended = toEntries(
    paned.map((section) => ({
      label: section.label,
      collapsed: false,
      items: section.sidebar as SidebarItemConfig[],
    })),
  );
  const full = [...own, ...appended];
  markCurrent(full, pathname);

  const flat = flattenSidebar(full);
  const index = flat.findIndex((entry) => entry.isCurrent);
  const prev = applyPageLink(flat[index - 1], meta.prev);
  const next = applyPageLink(
    index > -1 ? flat[index + 1] : undefined,
    meta.next,
  );

  let hasSidebar =
    meta.template !== 'splash' || config.sidebarMode === 'always';
  let sidebar = full;
  let sectionNav: SidebarEntry[] | null = null;
  const section = matchSection(sections, pathname, config.base || '/');

  if (sections.length > 0) {
    if (!section) {
      if (own.length > 0) sidebar = own;
    } else {
      sectionNav = sections.map((each) => {
        const group = appended[paned.indexOf(each)];
        if (group?.type !== 'group') {
          return {
            type: 'link',
            label: each.label,
            href: each.href,
            isCurrent: each === section,
            attrs: {},
          } satisfies SidebarLink;
        }
        return { ...group, collapsed: each !== section };
      });
      if (section.sidebar === false) {
        hasSidebar = !config.header;
        sidebar = [];
      } else {
        const group = appended[paned.indexOf(section)];
        if (group?.type === 'group') sidebar = group.entries;
      }
    }
  }

  return {
    sidebar,
    hasSidebar,
    sectionNav,
    section,
    prev,
    next,
    hash: sidebarHash(sidebar),
  };
}

/** Starlight's table of contents: levels 2-3, an overview entry first, none on splash pages. */
export function resolveToc(meta: PageMeta): Toc | undefined {
  if (meta.template === 'splash') return undefined;
  const setting = meta.tableOfContents ?? true;
  if (setting === false) return undefined;
  const minHeadingLevel =
    (typeof setting === 'object' && setting.minHeadingLevel) || 2;
  const maxHeadingLevel =
    (typeof setting === 'object' && setting.maxHeadingLevel) || 3;
  const items: TocItem[] = [
    { depth: 2, slug: PAGE_TITLE_ID, text: 'Overview', children: [] },
  ];
  const inject = (list: TocItem[], item: TocItem): void => {
    const last = list.at(-1);
    if (!last || last.depth >= item.depth) list.push(item);
    else inject(last.children, item);
  };
  for (const heading of meta.headings ?? []) {
    if (heading.depth < minHeadingLevel || heading.depth > maxHeadingLevel)
      continue;
    inject(items, { ...heading, children: [] });
  }
  return { minHeadingLevel, maxHeadingLevel, items };
}
