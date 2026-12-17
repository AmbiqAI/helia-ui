// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The attributes the shell puts on <html>, which the frame's widths key on
 * (`data-has-sidebar`, `data-has-toc`, `data-has-hero`). A component cannot
 * write the document element during a server render, so `Shell` states them
 * in a marker in the head and `shellHandle` copies them onto the tag; on the
 * client, `Shell` keeps them current as the reader navigates.
 */
import type { Handle } from '@sveltejs/kit/hooks';

export const HTML_ATTRIBUTES_MARKER = 'helia-shell-html';

const MARKER = new RegExp(
  `<meta name="${HTML_ATTRIBUTES_MARKER}" content="([^"]*)"\\s*/?>`,
);

/** Moves the shell's marker onto `<html>`. Compose it into `src/hooks.server.ts`. */
export const shellHandle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) => {
      const match = html.match(MARKER);
      if (!match) return html;
      const attributes = match[1]!
        .split(' ')
        .filter(Boolean)
        .map((name) => ` ${name}`)
        .join('');
      /* The marker itself stays: it is part of the head Svelte hydrates, and
         taking it out shifts every head node by one, which fails hydration
         and remounts the whole page over the prerendered markup. */
      return html.replace(/<html([^>]*)>/, `<html$1${attributes}>`);
    },
  });
