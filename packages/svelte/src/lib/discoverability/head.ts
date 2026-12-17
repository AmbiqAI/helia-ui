// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The per-page half of discoverability: the tags only the rendering route can
 * supply. This is helia-ui's Discoverability.astro as a pure function, so the
 * shell's `Head` can render it in SvelteKit or in Astro alike. It lives apart
 * from `discoverability.ts` because that module reads the file system and
 * this one is bundled for the browser.
 *
 * The head already carries the title, the canonical link, `og:title`,
 * `og:type`, `og:url`, `og:locale`, `og:description`, `og:site_name`,
 * `twitter:card` and the description, so none of those is restated here.
 * What is added is the image a share card needs, the two Twitter fields Open
 * Graph does not give, the structured data, the crawl directive for a page
 * that should not be found, and the link to the page's Markdown rendition.
 */

import {
  markdownHref,
  ogImageHref,
  serializeJsonLd,
} from '@ambiqai/helia-ui-core/discoverability-head';

export {
  OG_IMAGE_SIZE,
  markdownHref,
  ogImageHref,
  serializeJsonLd,
} from '@ambiqai/helia-ui-core/discoverability-head';

/** The shape of the shell's resolved sidebar this reads. */
export type TrailEntry =
  | { type: 'link'; label: string; href: string; isCurrent?: boolean }
  | { type: 'group'; label: string; entries: readonly TrailEntry[] };

interface Crumb {
  label: string;
  href: string | undefined;
}

/** The first link anywhere under a group: the URL the group's name stands for. */
function firstHref(entries: readonly TrailEntry[]): string | undefined {
  for (const entry of entries) {
    if (entry.type === 'link') return entry.href;
    const nested = firstHref(entry.entries);
    if (nested) return nested;
  }
  return undefined;
}

/** The group path down to the current page, which is the sidebar's own trail. */
function trailTo(entries: readonly TrailEntry[]): Crumb[] | null {
  for (const entry of entries) {
    if (entry.type === 'link') {
      if (entry.isCurrent) return [];
      continue;
    }
    const nested = trailTo(entry.entries);
    if (nested)
      return [
        { label: entry.label, href: firstHref(entry.entries) },
        ...nested,
      ];
  }
  return null;
}

export interface DiscoverabilityHeadInput {
  title: string;
  description?: string;
  siteTitle: string;
  siteDescription?: string;
  /** The deploy origin, `https://example.com`. Without it nothing absolute is written. */
  origin?: string;
  /** The page's path, with the base. */
  pathname: string;
  /** The base path, `/helia-ui`. */
  base: string;
  /** The sidebar the page draws, with its current entry marked. */
  sidebar: readonly TrailEntry[];
  draft?: boolean;
  /** The not-found page: no card, no rendition, no structured data, not indexed. */
  notFound?: boolean;
  locale?: string;
}

export interface DiscoverabilityHead {
  noindex: boolean;
  twitterTitle: string;
  twitterDescription?: string;
  ogImage?: { url: string; alt: string };
  markdown?: { href: string; title: string };
  /** The serialized JSON-LD, or nothing when the graph is empty. */
  jsonLd?: string;
}

export function discoverabilityHead(
  input: DiscoverabilityHeadInput,
): DiscoverabilityHead {
  const { origin, pathname, siteTitle, title, notFound = false } = input;
  const homePath = `${input.base.replace(/\/+$/, '')}/`;
  const pageUrl = origin ? new URL(pathname, origin).href : pathname;
  const isHome = pathname === homePath || pathname === homePath.slice(0, -1);
  const description = input.description ?? input.siteDescription;
  const ogImage =
    origin && !notFound
      ? new URL(ogImageHref(pathname), origin).href
      : undefined;
  const absolute = (href: string | undefined) =>
    href && origin ? new URL(href, origin).href : href;

  /* A workspace and its only section often carry the same label, and a crumb
     trail that says one name twice describes nothing the second time. */
  const crumbs: Crumb[] = [
    { label: siteTitle, href: homePath },
    ...(isHome
      ? []
      : [...(trailTo(input.sidebar) ?? []), { label: title, href: pageUrl }]),
  ]
    .map((crumb) => ({ label: crumb.label, href: absolute(crumb.href) }))
    .filter(
      (crumb, index, all) =>
        index === 0 || crumb.label !== all[index - 1]!.label,
    );

  const graph: Record<string, unknown>[] = [];
  if (!notFound) {
    const publisher = {
      '@type': 'Organization',
      name: 'Ambiq',
      url: 'https://www.ambiq.com',
    };
    if (isHome) {
      graph.push({
        '@type': 'WebSite',
        '@id': `${origin ?? ''}${homePath}#website`,
        name: siteTitle,
        url: `${origin ?? ''}${homePath}`,
        ...(input.siteDescription
          ? { description: input.siteDescription }
          : {}),
        publisher,
      });
      graph.push({ ...publisher, '@id': 'https://www.ambiq.com#organization' });
    } else {
      graph.push({
        '@type': 'TechArticle',
        '@id': `${pageUrl}#article`,
        headline: title,
        ...(description ? { description } : {}),
        url: pageUrl,
        ...(ogImage ? { image: ogImage } : {}),
        inLanguage: input.locale ?? 'en',
        isPartOf: {
          '@type': 'WebSite',
          name: siteTitle,
          url: `${origin ?? ''}${homePath}`,
        },
        publisher,
      });
    }
    if (crumbs.length > 1) {
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumbs`,
        itemListElement: crumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.label,
          ...(crumb.href ? { item: crumb.href } : {}),
        })),
      });
    }
  }

  return {
    noindex: Boolean(input.draft) || notFound,
    twitterTitle: title,
    twitterDescription: description,
    ogImage: ogImage
      ? { url: ogImage, alt: `${title} — ${siteTitle}` }
      : undefined,
    markdown: notFound
      ? undefined
      : { href: markdownHref(pathname), title: `${title} as markdown` },
    jsonLd:
      graph.length > 0
        ? serializeJsonLd({ '@context': 'https://schema.org', '@graph': graph })
        : undefined,
  };
}
