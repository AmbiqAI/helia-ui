// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Server-render parity. Each Astro part and its Svelte part, and each React
 * component and its Svelte component, render one props fixture on the server
 * (Astro's container API, react-dom/server, svelte/server); the normalized
 * trees have to be the same: elements, classes, ARIA and data attributes, and
 * text.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { allowed } from '../allowlist.ts';
import { record, type Outcome } from '../report.ts';
import { PARTS, UI } from './fixtures.ts';
import { normalizeHtml } from './normalize.ts';

type Loader<T> = Record<string, () => Promise<T>>;
const astroParts = import.meta.glob('../../astro/astro/*.astro') as Loader<{
  default: unknown;
}>;
const svelteParts = import.meta.glob(
  '../../svelte/src/lib/parts/*.svelte',
) as Loader<{ default: Component }>;
const reactUi = import.meta.glob('../../astro/react/*.tsx') as Loader<
  Record<string, ComponentType<object>>
>;
const svelteUi = import.meta.glob(
  '../../svelte/src/lib/ui/*/index.ts',
) as Loader<Record<string, Component>>;

const snippet = (html: string) =>
  createRawSnippet(() => ({
    /* A snippet renders one root; a wrapper the normalizer unwraps. */
    render: () => `<astro-slot>${html}</astro-slot>`,
  }));

const REACT_NAMES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
};

let container: AstroContainer;
const outcomes: Outcome[] = [];

beforeAll(async () => {
  container = await AstroContainer.create();
});

afterAll(() => record('server-render', String(process.pid), outcomes));

function compare(id: string, astro: string, svelte: string) {
  const left = normalizeHtml(astro);
  const right = normalizeHtml(svelte);
  const entry = allowed('server-render', id);
  if (entry?.only) {
    /* Only the reviewed difference may remain: with it left out, the two
       have to match, and without it they have to differ. */
    const leftRest = normalizeHtml(astro, entry.only);
    const rightRest = normalizeHtml(svelte, entry.only);
    const stale = left === right;
    const rest = leftRest !== rightRest;
    outcomes.push({
      id,
      status: stale || rest ? 'fail' : 'allowed',
      detail: rest
        ? `beyond the allowlisted difference:\nastro:\n${leftRest}\n\nsvelte:\n${rightRest}`
        : entry.reason,
    });
    expect(
      stale,
      `${id} is allowlisted but now matches; remove its entry`,
    ).toBe(false);
    expect(rightRest).toBe(leftRest);
    return;
  }
  if (entry) {
    outcomes.push({
      id,
      status: left === right ? 'fail' : 'allowed',
      detail: entry.reason,
    });
    expect(
      right,
      `${id} is allowlisted but now matches; remove its entry`,
    ).not.toBe(left);
    return;
  }
  outcomes.push(
    left === right
      ? { id, status: 'pass' }
      : { id, status: 'fail', detail: `astro:\n${left}\n\nsvelte:\n${right}` },
  );
  expect(right).toBe(left);
}

describe('parts', () => {
  for (const fixture of PARTS) {
    const id = `part:${fixture.part}${fixture.variant ? `:${fixture.variant}` : ''}`;
    test(id, async () => {
      const astro = (
        await astroParts[`../../astro/astro/${fixture.part}.astro`]!()
      ).default;
      const svelte = (
        await svelteParts[
          `../../svelte/src/lib/parts/${fixture.part}.svelte`
        ]!()
      ).default;
      const astroHtml = await container.renderToString(astro as never, {
        props: fixture.props,
        slots: fixture.slots ?? {},
      });
      const snippets = Object.fromEntries(
        Object.entries(fixture.slots ?? {}).map(([name, html]) => [
          name === 'default' ? 'children' : name,
          snippet(html),
        ]),
      );
      const svelteHtml = (
        await render(svelte, { props: { ...fixture.props, ...snippets } })
      ).body;
      compare(id, astroHtml, svelteHtml);
    });
  }
});

describe('components', () => {
  for (const fixture of UI) {
    const id = `ui:${fixture.component}:${fixture.name}${fixture.variant ? `:${fixture.variant}` : ''}`;
    test(id, async () => {
      const react = (
        await reactUi[`../../astro/react/${fixture.component}.tsx`]!()
      )[fixture.name]!;
      const svelte = (
        await svelteUi[
          `../../svelte/src/lib/ui/${fixture.component}/index.ts`
        ]!()
      )[fixture.name]!;
      const reactProps = Object.fromEntries(
        Object.entries(fixture.props).map(([name, value]) => [
          REACT_NAMES[name] ?? name,
          value,
        ]),
      );
      const reactHtml = renderToStaticMarkup(
        fixture.children === undefined
          ? createElement(react, reactProps)
          : createElement(react, {
              ...reactProps,
              dangerouslySetInnerHTML: undefined,
              children: createElement('astro-slot', {
                dangerouslySetInnerHTML: { __html: fixture.children },
              }),
            }),
      );
      const svelteHtml = (
        await render(svelte, {
          props: {
            ...fixture.props,
            ...(fixture.children === undefined
              ? {}
              : { children: snippet(fixture.children) }),
          },
        })
      ).body;
      compare(id, reactHtml, svelteHtml);
    });
  }
});

test('every allowlist entry has a reason', async () => {
  const { ALLOWLIST } = await import('../allowlist.ts');
  for (const entry of ALLOWLIST)
    expect(entry.reason.trim(), `${entry.check} ${entry.id}`).not.toBe('');
});
