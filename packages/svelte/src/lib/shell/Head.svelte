<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The page head Starlight wrote, plus helia-ui's Head override: the title,
  description, canonical and Open Graph tags, the theme and accent set before
  first paint, and a preload for the brand face the token sheets ask for.
  After those, the discoverability tags (`discoverabilityHead`): the share
  card, the Twitter fields, the Markdown rendition link and the JSON-LD.
-->
<script lang="ts">
  import robotoLatin from '@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2?url';
  import { themeScript } from './theme.svelte.ts';
  import {
    discoverabilityHead,
    OG_IMAGE_SIZE,
    type TrailEntry,
  } from '../discoverability/head.ts';

  interface Props {
    title: string;
    siteTitle: string;
    description?: string;
    /** Absolute URL of the page, for canonical and og:url. */
    canonical?: string;
    base: string;
    accent?: string;
    /** The deploy origin, for the absolute card and structured data URLs. */
    site?: string;
    siteDescription?: string;
    pathname: string;
    /** The sidebar the page draws, for the breadcrumb trail. */
    sidebar: readonly TrailEntry[];
    draft?: boolean;
    notFound?: boolean;
  }

  let {
    title,
    siteTitle,
    description,
    canonical,
    base,
    accent,
    site,
    siteDescription,
    pathname,
    sidebar,
    draft,
    notFound,
  }: Props = $props();

  const found = $derived(
    discoverabilityHead({
      title,
      description,
      siteTitle,
      siteDescription,
      origin: site ? new URL(site).origin : undefined,
      pathname,
      base,
      sidebar,
      draft,
      notFound,
    }),
  );

  const fullTitle = $derived(
    title === siteTitle ? title : `${title} | ${siteTitle}`,
  );
  const root = $derived(base.replace(/\/$/, ''));
  const accentScript = $derived(
    accent
      ? `document.documentElement.dataset.heliaAccent=${JSON.stringify(accent)}`
      : '',
  );

  /* Vite's dependency scan reads the body of every script element it finds
     in a .svelte file as JavaScript, markup included, so an opening and
     closing tag written around an interpolation fails the scan. The closing
     tag is built from two parts, so no such pair appears in this file; the
     HTML written is the same. The opening tag is split as well:
     svelte-package strips a `type` written after a literal `<script` in
     the source, which dropped `application/ld+json` from the packaged file
     and left the browser running the structured data as JavaScript. */
  const SCRIPT_OPEN = '<' + 'script';
  const SCRIPT_CLOSE = '</' + 'script>';
  const inlineScript = (body: string, type = '') =>
    `${SCRIPT_OPEN}${type ? ` type="${type}"` : ''}>${body}${SCRIPT_CLOSE}`;
</script>

<svelte:head>
  <title>{fullTitle}</title>
  {#if canonical}<link rel="canonical" href={canonical} />{/if}
  <link rel="sitemap" href={`${root}/sitemap-index.xml`} />
  <link rel="shortcut icon" href={`${root}/favicon.svg`} type="image/svg+xml" />
  <meta property="og:title" content={title} />
  <meta property="og:type" content="article" />
  {#if canonical}<meta property="og:url" content={canonical} />{/if}
  <meta property="og:locale" content="en" />
  {#if description}<meta property="og:description" content={description} />{/if}
  <meta property="og:site_name" content={siteTitle} />
  <meta name="twitter:card" content="summary_large_image" />
  {#if description}<meta name="description" content={description} />{/if}
  <link
    rel="preload"
    href={robotoLatin}
    as="font"
    type="font/woff2"
    crossorigin=""
  />
  {#if found.noindex}<meta name="robots" content="noindex, nofollow" />{/if}
  <meta name="twitter:title" content={found.twitterTitle} />
  {#if found.twitterDescription}
    <meta name="twitter:description" content={found.twitterDescription} />
  {/if}
  {#if found.ogImage}
    <meta property="og:image" content={found.ogImage.url} />
    <meta property="og:image:type" content="image/svg+xml" />
    <meta property="og:image:width" content={String(OG_IMAGE_SIZE.width)} />
    <meta property="og:image:height" content={String(OG_IMAGE_SIZE.height)} />
    <meta property="og:image:alt" content={found.ogImage.alt} />
    <meta name="twitter:image" content={found.ogImage.url} />
  {/if}
  {#if found.markdown}
    <link
      rel="alternate"
      type="text/markdown"
      href={found.markdown.href}
      title={found.markdown.title}
    />
  {/if}
  {#if found.jsonLd}{@html inlineScript(
      found.jsonLd,
      'application/ld+json',
    )}{/if}
  {@html inlineScript(themeScript)}
  {#if accentScript}{@html inlineScript(accentScript)}{/if}
</svelte:head>
