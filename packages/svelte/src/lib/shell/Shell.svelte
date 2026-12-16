<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The whole documentation page: what Starlight's Page.astro drew with the
  helia-ui plugin's overrides installed. The page body is the children,
  rendered inside the markdown wrapper above the footer.

  Mount it in the root `+layout.svelte` with the site's `ShellConfig` and the
  route's `PageMeta`, and add `shellHandle` to `hooks.server.ts` so the
  server-rendered `<html>` carries the frame's attributes.
-->
<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import type { PageMeta, ShellConfig } from './config.ts';
  import ContentPanel from './ContentPanel.svelte';
  import Footer from './Footer.svelte';
  import Head from './Head.svelte';
  import Header from './Header.svelte';
  import { resolveHub } from '@ambiqai/helia-ui-core/header-hub';
  import { isSearchable } from './drafts.ts';
  import { HTML_ATTRIBUTES_MARKER } from './html-attributes.ts';
  import MarkdownContent from './MarkdownContent.svelte';
  import { resolveNav, resolveToc } from './navigation.ts';
  import PageFrame from './PageFrame.svelte';
  import PageSidebar from './PageSidebar.svelte';
  import PageTitle from './PageTitle.svelte';
  import Sidebar from './Sidebar.svelte';
  import SkipLink from './SkipLink.svelte';
  import SplashHero from './SplashHero.svelte';
  import TwoColumnContent from './TwoColumnContent.svelte';
  import type { ShellIconName } from './icons.ts';
  import '../styles/starlight/print.css';
  import './shell.css';

  interface Props {
    config: ShellConfig;
    meta: PageMeta;
    /** Social links for the narrow menu footer, as Starlight's `social` option. */
    social?: { label: string; href: string; icon: ShellIconName }[];
    children?: Snippet;
  }

  let { config, meta, social = [], children }: Props = $props();

  const pathname = $derived(page.url.pathname);
  const nav = $derived(resolveNav(config, pathname, meta));
  const toc = $derived(resolveToc(meta));
  const hub = $derived(resolveHub(config.header?.hub));
  const sectionLinks = $derived(
    (config.sections ?? []).map(({ label, href, match, sidebar }) => ({
      label,
      href,
      match,
      ...(sidebar === false ? { sidebar: false as const } : {}),
    })),
  );
  /* Not `header`: the frame's snippet of that name would shadow it. */
  const headerOptions = $derived(
    config.header
      ? {
          ...config.header,
          title: config.header.title ?? config.title,
          links: config.header.links ?? sectionLinks,
        }
      : undefined,
  );
  const footer = $derived({
    ...config.footer,
    tagline: config.footer.tagline ?? 'Part of the Ambiq HELIA AI platform',
  });
  const hasHero = $derived(Boolean(meta.hero));
  const titleHref = $derived(
    config.titleHref ?? (config.base ? `${config.base}/` : '/'),
  );
  /* The not-found page is served at whatever path missed, so it names the
     route it was built as, the way Starlight did. */
  const canonical = $derived(
    config.site
      ? new URL(meta.notFound ? `${config.base}/404/` : pathname, config.site)
          .href
      : undefined,
  );
  const editUrl = $derived(
    config.editLink && meta.sourcePath
      ? config.editLink.baseUrl.replace(/\/?$/, '/') + meta.sourcePath
      : undefined,
  );
  const lastUpdated = $derived(
    meta.lastUpdated ? new Date(meta.lastUpdated) : undefined,
  );
  const pagefind = $derived(isSearchable(meta));

  const htmlAttributes = $derived(
    [
      toc && 'data-has-toc',
      nav.hasSidebar && 'data-has-sidebar',
      hasHero && 'data-has-hero',
    ].filter(Boolean) as string[],
  );

  $effect(() => {
    const root = document.documentElement;
    for (const name of ['data-has-toc', 'data-has-sidebar', 'data-has-hero']) {
      root.toggleAttribute(name, htmlAttributes.includes(name));
    }
  });
</script>

<Head
  title={meta.title}
  siteTitle={config.title}
  description={meta.description ?? config.description}
  {canonical}
  base={config.base}
  accent={config.accent}
  site={config.site}
  siteDescription={config.description}
  {pathname}
  sidebar={nav.sidebar}
  draft={meta.draft}
  notFound={meta.notFound}
/>

<svelte:head>
  <meta name={HTML_ATTRIBUTES_MARKER} content={htmlAttributes.join(' ')} />
</svelte:head>

<SkipLink />
<PageFrame hasSidebar={nav.hasSidebar}>
  {#snippet header()}
    {#if headerOptions}
      <Header
        header={headerOptions}
        {hub}
        sections={sectionLinks}
        {pathname}
        base={config.base}
        {titleHref}
        hasSidebar={nav.hasSidebar}
      />
    {/if}
  {/snippet}
  {#snippet sidebar()}
    <Sidebar {nav} hasHeader={Boolean(config.header)} {hub} {social} />
  {/snippet}
  <TwoColumnContent hasToc={Boolean(toc)}>
    {#snippet rightSidebar()}
      <PageSidebar {toc} />
    {/snippet}
    <main data-pagefind-body={pagefind ? '' : undefined} lang="en" dir="ltr">
      {#if meta.hero}
        <ContentPanel>
          <SplashHero
            title={meta.hero.title ?? meta.title}
            tagline={meta.hero.tagline}
          />
          <MarkdownContent>{@render children?.()}</MarkdownContent>
          <Footer
            {footer}
            prev={nav.prev}
            next={nav.next}
            {editUrl}
            {lastUpdated}
          />
        </ContentPanel>
      {:else}
        <ContentPanel>
          <PageTitle title={meta.title} pageTitle={meta.helia?.pageTitle} />
        </ContentPanel>
        <ContentPanel>
          <MarkdownContent>{@render children?.()}</MarkdownContent>
          <Footer
            {footer}
            prev={nav.prev}
            next={nav.next}
            {editUrl}
            {lastUpdated}
          />
        </ContentPanel>
      {/if}
    </main>
  </TwoColumnContent>
</PageFrame>
