<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The content footer: the page meta (edit link, last updated), the previous
  and next links, and the brand footer with the Ambiq lockup and the site's
  links.
-->
<script lang="ts">
  import AmbiqLogo from './AmbiqLogo.svelte';
  import type { FooterOptions } from './config.ts';
  import EditLink from './EditLink.svelte';
  import LastUpdated from './LastUpdated.svelte';
  import type { PageLink } from './navigation.ts';
  import Pagination from './Pagination.svelte';

  interface Props {
    footer: FooterOptions;
    prev?: PageLink;
    next?: PageLink;
    editUrl?: string;
    lastUpdated?: Date;
  }

  let { footer, prev, next, editUrl, lastUpdated }: Props = $props();

  const year = new Date().getFullYear();
</script>

<footer class="helia-content-footer">
  <div class="page-meta">
    <EditLink href={editUrl} />
    <LastUpdated date={lastUpdated} />
  </div>

  <Pagination {prev} {next} />

  <div class="brand-footer">
    <div class="brand-lockup">
      {#if footer.logo !== false}
        <a class="ambiq-link" href="https://ambiq.com/" aria-label="Ambiq home">
          <AmbiqLogo
            tone="adaptive"
            lightTone={footer.logoLightTone ?? 'blue'}
          />
        </a>
      {/if}
      {#if footer.tagline}<p>{footer.tagline}</p>{/if}
      <p class="copyright">© {year} Ambiq Micro, Inc.</p>
    </div>

    <nav class="footer-links" aria-label="Footer">
      {#each footer.links as link (link.href)}
        <a href={link.href}>{link.label}</a>
      {/each}
    </nav>
  </div>
</footer>

<style>
  .helia-content-footer {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--helia-space-5);
  }

  .page-meta {
    color: var(--sl-color-gray-3);
    display: flex;
    flex-wrap: wrap;
    font-size: var(--sl-text-sm);
    gap: var(--helia-space-3) calc(var(--helia-space-6) + var(--helia-space-4));
    justify-content: space-between;
    margin-top: calc(var(--helia-space-6) + var(--helia-space-4));
  }

  .page-meta > :global(p:only-child) {
    margin-inline-start: auto;
  }

  .brand-footer {
    align-items: start;
    border-top: 1px solid var(--sl-color-hairline);
    display: grid;
    gap: var(--helia-space-6);
    grid-template-columns: minmax(14rem, 1fr) minmax(12rem, 1fr);
    margin-top: var(--helia-space-4);
    padding-top: var(--helia-space-6);
  }

  .brand-lockup {
    display: grid;
    gap: var(--helia-space-2);
    justify-items: start;
  }

  .ambiq-link {
    color: inherit;
    display: inline-flex;
    margin-bottom: var(--helia-space-2);
    text-decoration: none;
  }

  .ambiq-link:focus-visible,
  .footer-links a:focus-visible {
    border-radius: var(--helia-radius-xs);
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }

  .brand-lockup p,
  .copyright {
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    line-height: var(--helia-leading-body);
    margin: 0;
  }

  .brand-lockup p {
    max-width: 25rem;
  }

  .footer-links {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--helia-space-2) var(--helia-space-4);
    justify-content: end;
  }

  .footer-links a {
    align-items: center;
    color: var(--sl-color-gray-2);
    display: inline-flex;
    font-size: var(--sl-text-xs);
    font-weight: var(--helia-weight-medium);
    min-height: 2rem;
    text-decoration: none;
  }

  .footer-links a:hover {
    color: var(--sl-color-white);
  }

  .copyright {
    padding-bottom: var(--helia-space-3);
  }

  @container (max-width: 40rem) {
    .brand-footer {
      grid-template-columns: 1fr;
    }

    .footer-links {
      justify-content: start;
    }
  }
</style>
