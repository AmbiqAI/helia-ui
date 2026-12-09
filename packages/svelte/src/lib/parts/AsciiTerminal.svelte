<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A terminal transcript: a fixed set of lines, optionally typed out on entry,
  with optional copy and replay controls.

  The transcript is data, not children, because the component reconstructs the
  plain-text form for the clipboard and for the typing animation, and it can
  only do that if it knows where each line starts and what kind it is.

  The default form is inert and ships no behavior. Setting `animated`, `copy`
  or `replay` defines the `<helia-ascii-terminal>` element on mount.

  An interactive instance exposes `play()`, which starts the animation the way
  the replay control does and resolves when the run ends.
-->
<script lang="ts" module>
  export type AsciiTerminalLineKind =
    'command' | 'muted' | 'output' | 'success' | 'warning' | 'error';

  export interface AsciiTerminalLine {
    /** The line as it is read and as it is copied, without the prompt. */
    text: string;
    /** What the line is. Only `command` is typed out and given a prompt. */
    kind?: AsciiTerminalLineKind;
    /** Prompt in front of a `command` line. Ignored on every other kind. */
    prompt?: string;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { codeFence } from '@ambiqai/helia-ui-core/rendition';
  import Rendition from './Rendition.svelte';
  import { defineAsciiTerminal } from './ascii-terminal-element.js';

  interface Props {
    /** The transcript, in order. */
    lines: readonly AsciiTerminalLine[];
    /** Optional decorative window frame; the default retains the plain transcript. */
    frame?: 'plain' | 'window';
    /** The frame's caption. */
    title?: string;
    /** Accessible name for the frame. Defaults to the title plus `transcript`. */
    ariaLabel?: string;
    /** Types the command lines out on entry. Reduced motion shows them at once. */
    animated?: boolean;
    /** Starts the animation when the frame scrolls into view. Needs `animated`. */
    autoplay?: boolean;
    /**
     * Adds the copy control. `true` or `'transcript'` copies the whole transcript
     * as plain text, prompts included; `'commands'` copies only the command
     * lines, without prompts, which is what a reader pastes into a shell.
     */
    copy?: boolean | 'transcript' | 'commands';
    /** Adds the replay control. Defaults to whatever `animated` is. */
    replay?: boolean;
    /** `adaptive` follows the site theme; `light` and `dark` are fixed. */
    tone?: 'adaptive' | 'light' | 'dark';
    /** Milliseconds per typed character. 0 types a command line instantly. */
    typingSpeed?: number;
    /** Milliseconds of pause after each line. 0 runs the lines together. */
    lineDelay?: number;
  }

  const {
    lines,
    title = 'Terminal',
    frame = 'plain',
    ariaLabel,
    animated = false,
    autoplay = true,
    copy = false,
    replay: replayProp,
    tone = 'adaptive',
    typingSpeed = 28,
    lineDelay = 130,
  }: Props = $props();

  const label = $derived(ariaLabel ?? `${title} transcript`);
  const replay = $derived(replayProp ?? animated);

  /* `true` keeps the original meaning of the flag; the string forms name it. A
     value outside the contract renders no control rather than a control that
     quietly copies the wrong thing. */
  const copyMode = $derived(
    copy === true || copy === 'transcript'
      ? 'transcript'
      : copy === 'commands'
        ? 'commands'
        : null,
  );
  const copyLabel = $derived(
    copyMode === 'commands' ? 'Copy commands' : 'Copy terminal transcript',
  );
  /* A commands control on a transcript with no command lines would copy an
     empty string and report success, so it is not rendered. */
  const hasCopy = $derived(
    copyMode === 'transcript' ||
      (copyMode === 'commands' &&
        lines.some((line) => line.kind === 'command')),
  );
  const interactive = $derived(animated || hasCopy || replay);

  const normalizedLines = $derived(
    lines.map((line) => ({
      kind: line.kind ?? 'output',
      prompt: line.kind === 'command' ? (line.prompt ?? '$') : '',
      text: line.text,
    })),
  );
  const transcript = $derived(
    normalizedLines
      .map((line) =>
        line.kind === 'command'
          ? `${line.prompt}${line.prompt ? ' ' : ''}${line.text}`
          : line.text,
      )
      .join('\n'),
  );

  onMount(() => {
    if (interactive) defineAsciiTerminal();
  });
</script>

<helia-ascii-terminal
  aria-label={label}
  class={[
    'ascii-terminal',
    'helia-surface',
    'not-content',
    `tone-${tone}`,
    `frame-${frame}`,
  ]}
  data-animate={animated ? 'true' : 'false'}
  data-autoplay={autoplay ? 'true' : 'false'}
  data-line-delay={Math.max(0, lineDelay)}
  data-typing-speed={Math.max(0, typingSpeed)}
  role="region"
>
  <div class="ascii-terminal__toolbar">
    {#if frame === 'window'}
      <span class="ascii-terminal__lights" aria-hidden="true">
        <i></i><i></i><i></i>
      </span>
    {/if}
    <span class="ascii-terminal__title">{title}</span>
    <div class="ascii-terminal__actions">
      {#if replay}
        <button
          aria-label="Replay terminal animation"
          class="helia-focus-ring"
          title="Replay terminal animation"
          type="button"
          data-replay-button
        >
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <path d="M16.5 7.25A7 7 0 1 0 17 11" />
            <path d="M16.5 3.5v3.75h-3.75" />
          </svg>
        </button>
      {/if}
      {#if hasCopy}
        <button
          aria-label={copyLabel}
          class="helia-focus-ring"
          title={copyLabel}
          type="button"
          data-copy-button
          data-copy-mode={copyMode}
        >
          <svg aria-hidden="true" class="copy-icon" viewBox="0 0 20 20">
            <path
              d="M6.25 6.25V4.5A1.75 1.75 0 0 1 8 2.75h7.5a1.75 1.75 0 0 1 1.75 1.75V12A1.75 1.75 0 0 1 15.5 13.75h-1.75"
            />
            <rect x="2.75" y="6.25" width="11" height="11" rx="1.75" />
          </svg>
          <svg aria-hidden="true" class="check-icon" viewBox="0 0 20 20">
            <path d="m4.25 10.25 3.5 3.5 8-8" />
          </svg>
        </button>
      {/if}
    </div>
  </div>

  <div class="ascii-terminal__viewport">
    <!-- prettier-ignore -->
    <pre aria-hidden="true"><code>{#each normalizedLines as line, index (index)}<span class={['ascii-terminal__line', `is-${line.kind}`]} data-kind={line.kind} data-line data-text={line.text}>{#if line.kind === 'command'}<span class="ascii-terminal__prompt" data-prompt>{line.prompt}</span>{/if}<span data-line-text>{line.text || ' '}</span></span>{/each}</code></pre>
  </div>

  <!-- The <pre> is aria-hidden so the caret and per-line reveal are not
       announced; this carries the reading order instead, and doubles as the
       clipboard source. -->
  <span class="helia-sr-only" data-transcript>{transcript}</span>
  {#if interactive}<span class="helia-sr-only" aria-live="polite" data-status
    ></span>{/if}

  <!-- The transcript is the whole of what this part is worth to a reader, and
       a page that imports its lines states none of it in its source. -->
  <Rendition kind="terminal" markdown={codeFence(transcript)} />
</helia-ascii-terminal>

<style>
  /* Attribute selectors the custom element sets at runtime are wrapped in
     `:global()`: the template never writes them, so Svelte would otherwise
     prune the rules as unused. The class beside each keeps the scope. */
  /* style-lint: allow-file color -- the light and dark tones are fixed terminal palettes that must not follow the site theme */
  .ascii-terminal {
    --ascii-bg: var(--helia-surface-card);
    --ascii-border: var(--helia-surface-border);
    --ascii-ink: var(--helia-ink-primary);
    --ascii-muted: var(--helia-ink-muted);
    --ascii-prompt: var(--helia-product-accent, var(--helia-accent-cyan));
    --ascii-success: var(--helia-tone-success-ink);
    --ascii-warning: var(--helia-tone-warning-ink);
    --ascii-error: var(--helia-tone-critical-ink);
    --helia-surface-border-color: var(--ascii-border);
    /* A fixed tone keeps its backdrop in both themes, so the ring follows the
       terminal ink rather than the page's. */
    --helia-focus-ring-color: var(--ascii-ink);

    background: var(--ascii-bg);
    color: var(--ascii-ink);
    display: block;
    overflow: hidden;
  }

  .frame-window {
    border-radius: var(--helia-radius-lg);
    box-shadow: var(--helia-shadow-1);
    padding: var(--helia-space-4);
    position: relative;
  }

  .frame-window .ascii-terminal__toolbar {
    background: transparent;
    border: 0;
    gap: var(--helia-space-3);
    padding: 0 0 var(--helia-space-4);
  }

  .frame-window .ascii-terminal__title {
    margin-inline-start: auto;
    overflow-wrap: anywhere;
    text-align: end;
  }

  .frame-window .ascii-terminal__viewport {
    background: var(--ascii-toolbar-bg, var(--helia-surface-card-muted));
    border: 1px solid var(--ascii-border);
    border-radius: var(--helia-radius);
  }

  .frame-window pre {
    background: transparent;
  }

  .frame-window button {
    color: var(--ascii-ink);
  }

  .ascii-terminal__lights {
    display: flex;
    flex: none;
    gap: var(--helia-space-2);
  }

  .ascii-terminal__lights i {
    background: var(--helia-tone-critical-ink);
    border-radius: var(--helia-radius-pill);
    height: var(--helia-space-3);
    width: var(--helia-space-3);
  }

  .ascii-terminal__lights i:nth-child(2) {
    background: var(--helia-tone-warning-ink);
  }

  .ascii-terminal__lights i:nth-child(3) {
    background: var(--helia-tone-success-ink);
  }

  /* The status inks restate the theme tokens rather than reading them: a
     pinned backdrop keeps its palette when the reader switches themes, and a
     theme-following ink on it would slide to the pair meant for the other
     surface and lose its contrast. */
  .tone-dark {
    --ascii-prompt: var(--ascii-ink);
    --ascii-bg: #0d1017;
    --ascii-border: #2b303b;
    --ascii-toolbar-bg: #11151d;
    --ascii-ink: #f5f6f7;
    --ascii-muted: #9ca3af;
    --ascii-success: #2fb878;
    --ascii-warning: #e9a445;
    --ascii-error: #ff7b86;
  }

  .tone-light {
    --ascii-prompt: var(--ascii-ink);
    --ascii-bg: var(--helia-paper-white);
    --ascii-border: #d7dade;
    --ascii-toolbar-bg: #f5f5f7;
    --ascii-ink: var(--helia-ink-black);
    --ascii-muted: #626870;
    --ascii-success: #0b7048;
    --ascii-warning: #8f5300;
    --ascii-error: #c0273a;
  }

  /* A title bar is the muted step of the surface under it, the way an
     Expressive Code frame's is. The fixed tones carry their own pair, because
     a theme-following token on a pinned palette would drift off it. */
  .ascii-terminal__toolbar {
    align-items: center;
    background: var(--ascii-toolbar-bg, var(--helia-surface-card-muted));
    border-bottom: 1px solid var(--ascii-border);
    display: flex;
    justify-content: space-between;
    min-height: 2.65rem;
    padding: var(--helia-space-1) var(--helia-space-2) var(--helia-space-1)
      var(--helia-space-3);
  }

  .ascii-terminal__title {
    color: var(--ascii-ink);
    font-size: var(--helia-text-small);
    font-weight: var(--helia-weight-semibold);
    line-height: var(--helia-leading-heading);
  }

  .ascii-terminal__actions {
    align-items: center;
    display: flex;
    gap: var(--helia-space-px);
    margin: 0;
  }

  button {
    align-items: center;
    appearance: none;
    background: transparent;
    border: 0;
    border-radius: var(--helia-radius-sm);
    color: var(--ascii-muted);
    cursor: pointer;
    display: inline-flex;
    height: 1.9rem;
    justify-content: center;
    margin: 0;
    padding: 0;
    transition:
      background-color var(--helia-motion-fast) var(--helia-ease-out),
      color var(--helia-motion-fast) var(--helia-ease-out);
    width: 1.9rem;
  }

  button:hover {
    background: color-mix(in srgb, var(--ascii-ink) 8%, transparent);
    color: var(--ascii-ink);
  }

  button svg {
    fill: none;
    height: 1rem;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.35;
    width: 1rem;
  }

  button .check-icon {
    display: none;
  }

  button:global([data-copied='true']) .copy-icon {
    display: none;
  }

  button:global([data-copied='true']) .check-icon {
    display: block;
  }

  .ascii-terminal__viewport {
    margin: 0;
    overflow: auto;
  }

  pre {
    background: var(--ascii-bg);
    border: 0;
    border-radius: 0;
    color: var(--ascii-ink);
    font-family: var(--helia-font-mono);
    /* style-lint: allow font-size -- monospace terminal ramp, not the prose scale */
    font-size: clamp(0.76rem, 1.4vw, 0.86rem);
    line-height: var(--helia-leading-body);
    margin: 0;
    min-width: max-content;
    padding: var(--helia-space-4);
  }

  code {
    color: inherit;
    font: inherit;
  }

  .ascii-terminal__line {
    align-items: baseline;
    display: flex;
    min-height: 1.55em;
    white-space: pre;
  }

  .ascii-terminal:global([data-enhanced='true'])
    .ascii-terminal__line:global([data-state='pending']) {
    visibility: hidden;
  }

  .ascii-terminal__line.is-muted {
    color: var(--ascii-muted);
  }

  .ascii-terminal__line.is-success {
    color: var(--ascii-success);
  }

  .ascii-terminal__line.is-warning {
    color: var(--ascii-warning);
  }

  .ascii-terminal__line.is-error {
    color: var(--ascii-error);
  }

  .ascii-terminal__prompt {
    color: var(--ascii-prompt);
    /* style-lint: allow spacing -- em nudge, tracks the monospace glyph width */
    margin-right: 0.6em;
  }

  .ascii-terminal__line:global([data-active='true']) [data-line-text]::after {
    /* A blink is a cadence rather than a transition, so it multiplies the slow
       step: a site that turns the dial to 0 gets a caret that holds still. */
    animation: ascii-caret calc(var(--helia-motion-slow) * 2.5) steps(1, end)
      infinite;
    background: currentColor;
    content: '';
    display: inline-block;
    height: 1.05em;
    /* style-lint: allow spacing -- em nudge, tracks the monospace glyph width */
    margin-left: 0.16em;
    transform: translateY(0.15em);
    width: 0.5em;
  }

  @keyframes ascii-caret {
    0%,
    48% {
      opacity: 1;
    }

    49%,
    100% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ascii-terminal__line:global([data-active='true']) [data-line-text]::after {
      display: none;
    }
  }
</style>
