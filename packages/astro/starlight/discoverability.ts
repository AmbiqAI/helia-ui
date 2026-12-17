// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The Astro side of discoverability: the head override emits per-page
 * metadata, and this integration hands the built site to the framework-free
 * build step in `@ambiqai/helia-ui-core/discoverability` once Astro is done.
 */

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroConfig, AstroIntegration } from 'astro';
import {
  writeDiscoverability,
  type ResolvedDiscoverability,
  type SidebarItem,
} from '@ambiqai/helia-ui-core/discoverability';

export * from '@ambiqai/helia-ui-core/discoverability';

export function discoverabilityIntegration(options: {
  resolved: ResolvedDiscoverability;
  site: { title: string; description: string | undefined };
  sidebar: readonly SidebarItem[];
}): AstroIntegration {
  let config: AstroConfig;

  return {
    name: '@ambiqai/helia-ui/starlight:discoverability',
    hooks: {
      'astro:config:done': ({ config: resolvedConfig }) => {
        config = resolvedConfig;
      },
      'astro:build:done': ({ dir, logger }) => {
        if (!config.site) {
          throw new Error(
            'Discoverability needs an absolute `site` in astro.config: canonical URLs, ' +
              'Open Graph tags, llms.txt and the sitemap are all absolute.',
          );
        }
        const srcDir = fileURLToPath(config.srcDir);
        const { routes, rss } = writeDiscoverability({
          root: fileURLToPath(config.root),
          contentDir: join(srcDir, 'content', 'docs'),
          outDir: fileURLToPath(dir),
          site: config.site,
          base: config.base,
          siteTitle: options.site.title,
          siteDescription: options.site.description,
          sidebar: options.sidebar,
          resolved: options.resolved,
          /* No sitemap: Starlight installs @astrojs/sitemap itself when the
             site has not, and it runs after this hook, so a second writer
             would only be overwritten. */
          sitemap: false,
          blogDir: join(srcDir, 'content', 'blog'),
          warn: (message) => logger.warn(message),
        });
        logger.info(
          `discoverability: ${routes} routes indexed` +
            `${options.resolved.markdown ? ', markdown renditions written' : ''}` +
            `${rss ? ', rss.xml written' : ', no blog collection so no rss.xml'}.`,
        );
      },
    },
  };
}
