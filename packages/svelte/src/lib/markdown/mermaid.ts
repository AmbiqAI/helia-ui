// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Mermaid fences, drawn at build as inline SVG, so a page ships no diagram
 * runtime. This is what helia-ui got from `rehype-mermaid` with the
 * `inline-svg` strategy, done on the same renderer (`mermaid-isomorphic`,
 * which lays a diagram out in a headless Chromium).
 *
 * The diagram's own `<style>` element is dropped. In helia-ui, Astro wrote
 * that element out as `<style set:html="...">`, so mermaid's default theme
 * never applied and `mermaid.css` is the only styling the diagrams were ever
 * designed against; dropping it reproduces that look on purpose.
 *
 * CHROMIUM_PATH points at a system Chromium where Playwright's own download is
 * not installed, as in a container.
 */
import {
  createMermaidRenderer,
  type MermaidRenderer,
} from 'mermaid-isomorphic';

let renderer: MermaidRenderer | undefined;

function getRenderer(): MermaidRenderer {
  renderer ??= createMermaidRenderer(
    process.env.CHROMIUM_PATH
      ? {
          launchOptions: {
            executablePath: process.env.CHROMIUM_PATH,
            args: ['--no-sandbox'],
          },
        }
      : {},
  );
  return renderer;
}

/**
 * One diagram as an `<svg>` string. `index` is the diagram's position on the
 * page, which names it `mermaid-<index>` as rehype-mermaid did, so ids stay
 * unique when a page has several.
 */
export async function renderMermaidToSvg(
  diagram: string,
  index: number,
): Promise<string> {
  const [result] = await getRenderer()([diagram], { prefix: 'mermaid' });
  if (!result || result.status === 'rejected') {
    throw new Error(`mermaid: ${result ? String(result.reason) : 'no result'}`);
  }
  return (
    result.value.svg
      .replace(/<style>[\s\S]*?<\/style>/, '')
      /* rehype-mermaid printed a label's line break as `<br></br>`, which an
         HTML parser reads as two breaks, so every two-line label in helia-ui
         stands a blank line apart. The XML serializer here writes one; the
         original's spacing is what the port keeps. */
      .replace(/<br\s*\/>/g, '<br></br>')
      .replace(/mermaid-0(?!\d)/g, `mermaid-${index}`)
  );
}
