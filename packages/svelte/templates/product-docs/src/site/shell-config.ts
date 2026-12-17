// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The docs shell: title, header, sidebar and footer. Every href is final, so
 * internal links go through `p()`, which puts the base path in front.
 *
 * The sidebar lists pages by hand. Add an entry when you add a page under
 * src/content/docs/, or the page builds but nothing links to it.
 */
import type {
  ShellConfig,
  SidebarItemConfig,
} from '@ambiqai/helia-ui-svelte/shell';
import { base, site } from './site.ts';

const p = (path: string) => `${base}/${path.replace(/^\//, '')}`;
const link = (label: string, slug: string): SidebarItemConfig => ({
  label,
  href: p(slug ? `${slug}/` : ''),
});

export const social = [
  {
    label: 'GitHub',
    href: 'https://github.com/AmbiqAI/PRODUCT-REPO-NAME',
    icon: 'github' as const,
  },
];

export const shellConfig: ShellConfig = {
  title: 'PRODUCT NAME',
  description: 'One line describing what the product does.',
  base,
  site,
  header: {
    hub: { href: 'https://ambiqai.github.io/helia-developer-hub/' },
  },
  footer: {
    links: [
      { label: 'Overview', href: p('') },
      { label: 'Install', href: p('install/') },
      { label: 'Reference', href: p('reference/') },
      {
        label: 'HELIA developer hub',
        href: 'https://ambiqai.github.io/helia-developer-hub/',
      },
    ],
    tagline: 'Part of the Ambiq HELIA developer ecosystem.',
    logo: 'ambiq',
  },
  sidebar: [
    link('Overview', ''),
    link('Install', 'install'),
    {
      label: 'How-to',
      items: [link('Take a first measurement', 'how-to/first-measurement')],
    },
    { label: 'Reference', items: [link('Reference', 'reference')] },
    { label: 'Guides', items: [link('Guides', 'guides')] },
  ],
};
