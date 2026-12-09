// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Code blocks, rendered the way a helia-ui Starlight site rendered them:
 * Expressive Code with Starlight's defaults (its `starlight.components`
 * cascade layer, the `[data-theme]` selectors that follow the theme toggle,
 * the `not-content` class on every block) under the package's own theme and
 * surface settings from starlight/index.ts.
 *
 * Server and build only. The page-independent CSS and JS are written once to
 * `styles/expressive-code.css` and `markdown/expressive-code-client.js` by
 * `npm run generate:code-assets`, and a block carries only its markup.
 */
import {
  ExpressiveCode,
  ExpressiveCodeBlock,
  loadShikiTheme,
  type ExpressiveCodeBlockOptions,
} from 'expressive-code';
import { addClassName } from 'expressive-code/hast';
import type { Element, Root } from 'hast';
import { toHtml } from 'hast-util-to-html';

const CODE_THEMES = [
  'github-dark-high-contrast',
  'github-light-high-contrast',
] as const;

/** The `url("data:image/svg+xml,...")` form Expressive Code expects for icons. */
const inlineSvgUrl = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/*
 * Painted as a mask, so only the artwork's alpha reaches the page; the stroke
 * color below is inert. Same outline as the icon buttons in the Svelte parts.
 */
const COPY_ICON = inlineSvgUrl(
  [
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='black' stroke-width='1.35' stroke-linecap='round' stroke-linejoin='round'>`,
    `<path d='M6.25 6.25V4.5A1.75 1.75 0 0 1 8 2.75h7.5a1.75 1.75 0 0 1 1.75 1.75V12A1.75 1.75 0 0 1 15.5 13.75h-1.75'/>`,
    `<rect x='2.75' y='6.25' width='11' height='11' rx='1.75'/>`,
    `</svg>`,
  ].join(''),
);

/*
 * The package surface restated in Expressive Code's vocabulary. Two settings
 * are deliberately absent. `codeBackground` stays whatever the Shiki theme
 * declares, because Expressive Code runs contrast maths against it and a
 * custom property cannot be parsed as a color; the background the rendered
 * `pre` actually paints is `frames.editorBackground`, which is where the token
 * goes instead. `codeForeground` stays with the theme for the same reason, and
 * because the unhighlighted ink should match the highlighted ink around it.
 */
const CODE_STYLE_OVERRIDES = {
  borderColor: 'var(--helia-surface-border)',
  borderRadius: 'var(--helia-radius-md)',
  borderWidth: '1px',
  codeFontFamily: 'var(--helia-font-mono)',
  codeFontSize: 'var(--helia-text-small)',
  codeLineHeight: '1.65',
  codePaddingBlock: 'var(--helia-space-3)',
  codePaddingInline: 'var(--helia-space-4)',
  uiFontFamily: 'var(--helia-font-sans)',
  uiFontSize: 'var(--helia-text-small)',
  uiPaddingBlock: 'var(--helia-space-2)',
  uiPaddingInline: 'var(--helia-space-3)',
};

/*
 * A highlight is emphasis, not a color: the syntax theme's own marker blue
 * competes with the code it is drawing attention to. A wash of the page ink
 * reads on either theme and leaves the accent to mean one thing.
 */
const CODE_MARKER_OVERRIDES = {
  markBackground:
    'color-mix(in srgb, var(--helia-ink-primary) 8%, transparent)',
  markBorderColor:
    'color-mix(in srgb, var(--helia-ink-primary) 28%, transparent)',
};

/*
 * The frame. The three window dots and the colored tab brim are both dropped:
 * the package's frames carry a plain bar, and a tinted edge on a panel is ruled
 * out by the surface hierarchy in docs/design-system.md. With the tab and the
 * bar sharing one color and no indicator line, the editor frame reads as the
 * flat toolbar the parts draw rather than as a VS Code tab.
 */
const CODE_FRAME_OVERRIDES = {
  // The filename must not cover the separator painted by the tab bar.
  editorActiveTabBackground: 'transparent',
  editorActiveTabForeground: 'var(--helia-ink-primary)',
  editorActiveTabIndicatorBottomColor: 'transparent',
  editorActiveTabIndicatorHeight: '0px',
  editorActiveTabIndicatorTopColor: 'transparent',
  editorBackground: 'var(--helia-surface-card)',
  editorTabBarBackground: 'var(--helia-surface-card-muted)',
  editorTabBarBorderBottomColor: 'var(--helia-surface-border)',
  editorTabBarBorderColor: 'var(--helia-surface-border)',
  /*
   * The tab is the first thing drawn in the tab bar, so its inline-start
   * corner sits exactly on the frame's. Squaring it left that corner painted
   * outside the frame's curve; matching `borderRadius` keeps it inside, and
   * the tab still reads flat because it shares the bar's color.
   */
  editorTabBorderRadius: 'var(--helia-radius-md)',
  frameBoxShadowCssValue: 'none',
  terminalBackground: 'var(--helia-surface-card)',
  terminalTitlebarBackground: 'var(--helia-surface-card-muted)',
  terminalTitlebarBorderBottomColor: 'var(--helia-surface-border)',
  terminalTitlebarDotsOpacity: '0',
  terminalTitlebarForeground: 'var(--helia-ink-primary)',
  /* An icon button: no border, no idle fill, and a wash on hover. */
  copyIcon: COPY_ICON,
  inlineButtonBackground: 'var(--helia-ink-primary)',
  inlineButtonBackgroundActiveOpacity: '0.12',
  inlineButtonBackgroundHoverOrFocusOpacity: '0.08',
  inlineButtonBackgroundIdleOpacity: '0',
  inlineButtonBorderOpacity: '0',
  inlineButtonForeground: 'var(--helia-ink-muted)',
  tooltipSuccessBackground: 'var(--helia-ink-primary)',
  tooltipSuccessForeground: 'var(--helia-surface-card)',
};

/* Starlight's own style defaults, which the helia overrides then refine. */
const STARLIGHT_STYLE_DEFAULTS = {
  borderRadius: '0px',
  borderWidth: '1px',
  codePaddingBlock: '0.75rem',
  codePaddingInline: '1rem',
  codeFontFamily: 'var(--__sl-font-mono)',
  codeFontSize: 'var(--sl-text-code)',
  codeLineHeight: 'var(--sl-line-height)',
  uiFontFamily: 'var(--__sl-font)',
};

/** `muted` puts code on the recessed fill site-wide, as the plugin's `code.tone` did. */
export type CodeTone = 'default' | 'muted';

async function createEngine(tone: CodeTone) {
  const themes = await Promise.all(
    CODE_THEMES.map((name) => loadShikiTheme(name)),
  );
  return new ExpressiveCode({
    themes,
    defaultLocale: 'en',
    cascadeLayer: 'starlight.components',
    themeCssSelector: (theme, { styleVariants }) => {
      if (styleVariants.length >= 2) {
        const baseTheme = styleVariants[0]?.theme;
        const altTheme = styleVariants.find(
          (v) => v.theme.type !== baseTheme?.type,
        )?.theme;
        if (theme === baseTheme || theme === altTheme)
          return `[data-theme='${theme.type}']`;
      }
      return `[data-theme='${theme.name}']`;
    },
    styleOverrides: {
      ...STARLIGHT_STYLE_DEFAULTS,
      textMarkers: {
        lineDiffIndicatorMarginLeft: '0.25rem',
        defaultChroma: '45',
        backgroundOpacity: '60%',
        ...CODE_MARKER_OVERRIDES,
      },
      ...CODE_STYLE_OVERRIDES,
      frames: {
        ...CODE_FRAME_OVERRIDES,
        ...(tone === 'muted'
          ? {
              editorBackground: 'var(--helia-surface-card-muted)',
              terminalBackground: 'var(--helia-surface-card-muted)',
            }
          : {}),
      },
    },
    plugins: [
      {
        name: 'Starlight Plugin',
        hooks: {
          postprocessRenderedBlock: ({ renderData }) => {
            addClassName(renderData.blockAst, 'not-content');
          },
        },
      },
    ],
  });
}

const engines = new Map<CodeTone, Promise<ExpressiveCode>>();

export function getEngine(tone: CodeTone = 'default'): Promise<ExpressiveCode> {
  let engine = engines.get(tone);
  if (!engine) {
    engine = createEngine(tone);
    engines.set(tone, engine);
  }
  return engine;
}

export interface RenderedCode {
  /** The block's markup, an `.expressive-code` wrapper. */
  ast: Element;
  /** Styles this block needs beyond the shared sheet, usually none. */
  styles: string[];
}

/** One code block, as a hast element. */
export async function renderCodeToHast(
  input: ExpressiveCodeBlockOptions,
  tone: CodeTone = 'default',
): Promise<RenderedCode> {
  const engine = await getEngine(tone);
  const block = new ExpressiveCodeBlock(input);
  const { renderedGroupAst, styles } = await engine.render(block);
  return { ast: renderedGroupAst as Element, styles: [...styles] };
}

/** One code block, as HTML, with any block-specific styles inlined in front. */
export async function renderCodeToHtml(
  input: ExpressiveCodeBlockOptions,
  tone: CodeTone = 'default',
  className?: string,
): Promise<string> {
  const { ast, styles } = await renderCodeToHast(input, tone);
  /* Classes on the group wrapper, as astro-expressive-code's `<Code class>`
     adds them: that is the hook the tone and gutter rules key off. */
  for (const name of className?.split(/\s+/).filter(Boolean) ?? [])
    addClassName(ast, name);
  const style = styles.length ? `<style>${styles.join('')}</style>` : '';
  return style + toHtml(ast as unknown as Root);
}

/** The shared stylesheet and client modules every page with a block needs. */
export async function codeAssets(): Promise<{ css: string; js: string[] }> {
  const engine = await getEngine('default');
  const css = (await engine.getBaseStyles()) + (await engine.getThemeStyles());
  return { css, js: await engine.getJsModules() };
}
