// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The gallery's shell configuration: the sidebar, and the shell's `header`,
 * `sections` (the fixture under mdsvex-plugin/sections/) and `footer`.
 */
import type { ShellConfig, SidebarItemConfig } from '#lib/shell/config.ts';

/* The configured base path, absolute. SvelteKit 3 has no `base` export, and
   `resolve()` is relative during a server render; the shell's links and
   section matching want the absolute path, so vite.config.ts defines it. */
const base = __HELIA_BASE__;
const p = (path: string) => `${base}/${path.replace(/^\//, '')}`;
const GITHUB = 'https://github.com/AmbiqAI/helia-developer-hub';

const link = (label: string, slug: string): SidebarItemConfig => ({
  label,
  href: p(slug ? `${slug}/` : ''),
});

export const social = [
  { label: 'GitHub', href: GITHUB, icon: 'github' as const },
];

export const shellConfig: ShellConfig = {
  title: 'helia-ui',
  description:
    'Design tokens, Svelte parts and components, and the mdsvex docs theme for HELIA sites.',
  base,
  site: 'https://ambiqai.github.io',
  sidebarMode: 'always',
  header: {
    titleRegularPrefix: 'helia',
    links: [
      { label: 'Foundations', href: p('foundations/') },
      { label: 'Gallery', href: p('gallery/') },
      { label: 'mdsvex plugin', href: p('mdsvex-plugin/') },
      {
        label: 'Svelte components',
        href: p('components/inputs/'),
        match: p('components/'),
      },
      { label: 'GitHub', href: GITHUB },
    ],
    hub: { href: 'https://ambiqai.github.io/helia-developer-hub/' },
  },
  sections: [
    { label: 'Demo home', href: p('mdsvex-plugin/sections/'), sidebar: false },
    {
      label: 'Demo guide',
      href: p('mdsvex-plugin/sections/guide/first-steps/'),
      match: p('mdsvex-plugin/sections/guide/'),
      sidebar: [
        link('First steps', 'mdsvex-plugin/sections/guide/first-steps'),
        link('Next steps', 'mdsvex-plugin/sections/guide/next-steps'),
      ],
    },
    {
      label: 'Demo reference',
      href: p('mdsvex-plugin/sections/reference/widget/'),
      match: p('mdsvex-plugin/sections/reference/'),
      /* The directory's pages, alphabetical by slug. */
      sidebar: [
        link('Gadget API', 'mdsvex-plugin/sections/reference/gadget'),
        link('Widget API', 'mdsvex-plugin/sections/reference/widget'),
      ],
    },
  ],
  footer: {
    links: [
      { label: 'Overview', href: p('') },
      { label: 'Foundations', href: p('foundations/') },
      { label: 'Primitives', href: p('primitives/') },
      { label: 'mdsvex plugin', href: p('mdsvex-plugin/') },
      { label: 'GitHub', href: GITHUB },
    ],
    tagline: 'The shared design system behind the HELIA developer surfaces.',
    logo: 'ambiq',
  },
  sidebar: [
    link('Overview', ''),
    {
      label: 'Foundations',
      items: [
        link('Tokens and scales', 'foundations'),
        link('Color tokens', 'foundations/tokens'),
        link('Site theme', 'foundations/site-theme'),
        link('Typeface candidates', 'foundations/typeface-candidates'),
      ],
    },
    link('Gallery', 'gallery'),
    {
      label: 'mdsvex plugin',
      items: [
        link('Adopting the plugin', 'mdsvex-plugin'),
        link('Discoverability', 'mdsvex-plugin/discoverability'),
        link('Landing page example', 'mdsvex-plugin/landing-example'),
        link('Hero page example', 'mdsvex-plugin/hero-page'),
      ],
    },
    {
      label: 'Migrating from MkDocs',
      items: [
        link('Feature mapping', 'migrating-from-mkdocs'),
        link('Python API reference', 'python-api-reference'),
        link('C and C++ API reference', 'c-api-reference'),
        link('TypeScript API reference', 'typescript-api-reference'),
      ],
    },
    {
      /* Written before dev and build by scripts/reference/samples.mjs. */
      label: 'Sample API references',
      collapsed: true,
      items: [
        link('Python', 'api-samples/python/helia_sample'),
        link('C', 'api-samples/c/helia-sample'),
        link('C++', 'api-samples/cpp/helia-runtime'),
        link('TypeScript', 'api-samples/typescript/ambiqai-helia-sample'),
      ],
    },
    {
      label: 'Svelte parts',
      items: [
        link('Primitives', 'primitives'),
        link('Cards', 'cards'),
        link('Media', 'media'),
        link('Code', 'code'),
        link('Callouts', 'callouts'),
        link('Disclosure', 'disclosure'),
        link('Timeline', 'timeline'),
        link('Diagrams', 'diagrams'),
        link('Block diagrams', 'block-diagrams'),
        link('Layout', 'layout'),
        link('Landing pages', 'landing'),
      ],
    },
    {
      label: 'Reference',
      items: [link('Svelte part contracts', 'reference/svelte-parts')],
    },
    {
      label: 'Templates',
      items: [
        link('Docs sites', 'templates/docs-sites'),
        link('Web apps', 'templates/web-apps'),
      ],
    },
    {
      label: 'Svelte components',
      items: [
        link('Inputs', 'components/inputs'),
        link('Form depth', 'components/form-depth'),
        link('Overlays', 'components/overlays'),
        link('Feedback', 'components/feedback'),
        link('Data display', 'components/data-display'),
        link('Reference browser', 'components/reference-browser'),
        link('Navigation', 'components/navigation'),
        link('Versioning', 'components/versioning'),
        link('Charting candidates', 'components/charts-candidates'),
        link('Cohesion', 'components/cohesion'),
      ],
    },
  ],
};
