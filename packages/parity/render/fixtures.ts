// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * One props fixture per pair, rendered by both sides. A slot on the Astro side
 * is the snippet of the same name on the Svelte side (`default` is
 * `children`), and a React child is a Svelte `children` snippet. Slot content
 * is plain HTML, the same string on both sides.
 */
export interface PartFixture {
  /** The file name, the same in `packages/astro/astro` and `src/lib/parts`. */
  part: string;
  /** Tells two fixtures of one part apart. */
  variant?: string;
  props: Record<string, unknown>;
  slots?: Record<string, string>;
}

export interface UiFixture {
  /** The React file in `packages/astro/react` and the Svelte directory in `src/lib/ui`. */
  component: string;
  /** The React export, and the Svelte module's export of the same name. */
  name: string;
  variant?: string;
  props: Record<string, unknown>;
  children?: string;
}

const body = '<p>Body text.</p>';

export const PARTS: PartFixture[] = [
  { part: 'Badge', props: {}, slots: { default: 'Beta' } },
  {
    part: 'Badge',
    variant: 'tone',
    props: { tone: 'success', dot: true, size: 'md' },
    slots: { default: 'Ready' },
  },
  { part: 'Chip', props: {}, slots: { default: 'Python' } },
  { part: 'Eyebrow', props: {}, slots: { default: 'Section' } },
  { part: 'Callout', props: { title: 'Note' }, slots: { default: body } },
  {
    part: 'Callout',
    variant: 'tone',
    props: { title: 'Careful', tone: 'warning' },
    slots: { default: body },
  },
  {
    part: 'Surface',
    props: { tone: 'muted', padding: 4 },
    slots: { default: body },
  },
  {
    part: 'Surface',
    variant: 'link',
    props: { href: '/x/', interactive: true },
    slots: { default: body },
  },
  { part: 'Icon', props: { name: 'cube', label: 'Cube' } },
  {
    part: 'Icon',
    variant: 'text',
    props: { name: 'code', text: 'Code', size: 'lg' },
  },
  {
    part: 'IconTile',
    props: { name: 'palette', label: 'Palette', variant: 'tinted' },
  },
  {
    part: 'IconRow',
    props: { title: 'Layers', icon: 'layer-group', href: '/x/' },
    slots: { default: body },
  },
  { part: 'Card', props: {}, slots: { default: body } },
  {
    part: 'CardContent',
    props: { variant: 'prose' },
    slots: { default: body },
  },
  {
    part: 'CardActions',
    props: { align: 'between' },
    slots: { default: '<a href="/a/">A</a><a href="/b/">B</a>' },
  },
  {
    part: 'CardHeader',
    props: { eyebrow: 'Guide', step: 2 },
    slots: { default: 'Install' },
  },
  { part: 'CardList', props: { items: ['One', 'Two'], marker: 'check' } },
  {
    part: 'CardList',
    variant: 'number',
    props: { items: ['One', 'Two'], marker: 'number' },
  },
  {
    part: 'CardQuote',
    props: { attribution: 'A. Person', detail: 'Engineer', initials: 'AP' },
    slots: { default: 'It works.' },
  },
  {
    part: 'CardGrid',
    props: { columns: 3 },
    slots: { default: '<div>One</div><div>Two</div>' },
  },
  {
    part: 'LinkCard',
    props: { href: '/x/', title: 'Read more', eyebrow: 'Guide', meta: '5 min' },
    slots: { default: body },
  },
  {
    part: 'SectionHeader',
    props: {
      eyebrow: 'Why',
      title: 'Fast',
      description: 'On device.',
      href: '/x/',
      linkLabel: 'More',
    },
  },
  {
    part: 'StatCard',
    props: { label: 'Latency', delta: '-12%', deltaTone: 'success' },
    slots: { default: '4.2 ms' },
  },
  {
    part: 'BigNumber',
    props: {
      label: 'Power',
      unit: 'mW',
      delta: '+3%',
      direction: 'up',
      caption: 'At 96 MHz',
    },
    slots: { default: '12' },
  },
  {
    part: 'Bars',
    props: {
      rows: [
        { label: 'A', value: 3 },
        { label: 'B', value: 6, display: '6x' },
      ],
      caption: 'Speedup',
    },
  },
  {
    part: 'Block',
    props: {
      label: 'NPU',
      sublabel: 'Accelerator',
      tone: 'accent',
      emphasis: 'filled',
    },
  },
  { part: 'Band', props: { tone: 'muted' }, slots: { default: body } },
  { part: 'EditorialBand', props: { tone: 'paper' }, slots: { default: body } },
  {
    part: 'Masonry',
    props: { columns: 2 },
    slots: { default: '<div>One</div><div>Two</div>' },
  },
  {
    part: 'Mosaic',
    props: { pattern: 'feature-end' },
    slots: { default: '<div>One</div><div>Two</div><div>Three</div>' },
  },
  { part: 'Reveal', props: { stagger: true }, slots: { default: body } },
  {
    part: 'SplitPanel',
    props: { tone: 'muted', ratio: '2:3' },
    slots: {
      eyebrow: 'Try it',
      title: 'Run it',
      body,
      actions: '<a href="/go/">Go</a>',
    },
  },
  {
    part: 'Stack',
    props: {
      ariaLabel: 'Stack',
      layers: [
        { label: 'Apps', chips: [{ label: 'Vision' }] },
        {
          label: 'Runtime',
          accent: true,
          chips: [{ label: 'heliaRT', accent: true }],
        },
      ],
    },
  },
  {
    part: 'Timeline',
    props: {
      heading: 'Updates',
      groups: [
        {
          label: 'May 2026',
          datetime: '2026-05',
          items: [{ title: 'Shipped' }],
        },
      ],
    },
  },
];

export const UI: UiFixture[] = [
  { component: 'badge', name: 'Badge', props: {}, children: 'New' },
  {
    component: 'badge',
    name: 'Badge',
    variant: 'secondary',
    props: { variant: 'secondary' },
    children: 'New',
  },
  { component: 'button', name: 'Button', props: {}, children: 'Save' },
  {
    component: 'button',
    name: 'Button',
    variant: 'outline-sm',
    props: { variant: 'outline', size: 'sm' },
    children: 'Save',
  },
  { component: 'card', name: 'Card', props: {}, children: body },
  { component: 'card', name: 'CardHeader', props: {}, children: 'Header' },
  { component: 'card', name: 'CardTitle', props: {}, children: 'Title' },
  {
    component: 'card',
    name: 'CardDescription',
    props: {},
    children: 'Description',
  },
  { component: 'card', name: 'CardContent', props: {}, children: body },
  { component: 'card', name: 'CardFooter', props: {}, children: 'Footer' },
  { component: 'alert', name: 'Alert', props: {}, children: body },
  {
    component: 'alert',
    name: 'Alert',
    variant: 'destructive',
    props: { variant: 'destructive' },
    children: body,
  },
  { component: 'alert', name: 'AlertTitle', props: {}, children: 'Heads up' },
  { component: 'alert', name: 'AlertDescription', props: {}, children: body },
  {
    component: 'input',
    name: 'Input',
    props: { type: 'email', placeholder: 'you@example.com' },
  },
  { component: 'textarea', name: 'Textarea', props: { placeholder: 'Notes' } },
  {
    component: 'label',
    name: 'Label',
    props: { for: 'field' },
    children: 'Email',
  },
  { component: 'skeleton', name: 'Skeleton', props: { class: 'h-4 w-24' } },
  { component: 'progress', name: 'Progress', props: { value: 40 } },
  { component: 'checkbox', name: 'Checkbox', props: { checked: true } },
  { component: 'switch', name: 'Switch', props: { checked: true } },
];
