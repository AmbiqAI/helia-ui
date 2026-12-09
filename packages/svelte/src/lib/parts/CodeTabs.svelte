<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  One code sample shown several ways: a tab per language or per toolchain,
  with only the selected panel visible.

  Each tab carries its own grammar, so the set is not limited to one language.
  The select variant exists for a narrow column, where a row of tabs would
  wrap or scroll.

  The panels are highlighted on the server with Shiki, the way Astro's own
  `<Code>` renders them in helia-ui, and kept as the server wrote them on
  hydration (see `CodeBlock`). The tabs, the select and the copy control are
  Svelte state. The root keeps the `<helia-code-tabs>` tag the Astro part
  renders, so selectors written against either find it.
-->
<script lang="ts" module>
  import type { CodeLanguage } from './CodeBlock.svelte';

  export interface CodeTab {
    /** The tab's text, and how the panel is named to assistive technology. */
    label: string;
    /** Grammar to highlight this tab's source with. */
    language: CodeLanguage;
    /** The source for this tab, verbatim. */
    code: string;
  }

  const KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      const legacyCopy = Reflect.get(document, 'execCommand') as (
        command: string,
      ) => boolean;
      const copied = legacyCopy.call(document, 'copy');
      textarea.remove();
      return copied;
    }
  }
</script>

<script lang="ts">
  import { CLIENT_PLACEHOLDER } from './CodeBlock.svelte';

  interface Props {
    /** The samples, in tab order. The first one renders selected. */
    tabs: readonly CodeTab[];
    /** Accessible name for the tab list or the select. */
    ariaLabel?: string;
    /** `tabs` is the row of tabs; `select` is the dropdown for a narrow column. */
    variant?: 'tabs' | 'select';
  }

  let { tabs, ariaLabel = 'Code examples', variant = 'tabs' }: Props = $props();

  const uid = $props.id();
  const groupId = `code-tabs-${uid}`;

  let selected = $state(0);
  let copied = $state(false);
  let status = $state('');
  const tabButtons = $state<HTMLButtonElement[]>([]);

  /* Read once, inside a function: the panels are highlighted once on the
     server and never again. */
  async function render(): Promise<string[]> {
    if (!import.meta.env.SSR) return tabs.map(() => CLIENT_PLACEHOLDER);
    const { renderAstroCode } = await import('./code-render.js');
    return Promise.all(
      tabs.map((tab) => renderAstroCode(tab.code, tab.language)),
    );
  }

  const panels = await render();

  function select(index: number, focus = false) {
    selected = index;
    if (focus) tabButtons[index]?.focus();
  }

  function onkeydown(event: KeyboardEvent, index: number) {
    if (!KEYS.includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) %
            tabs.length;
    select(next, true);
  }

  async function copy() {
    if (await copyText(tabs[selected]?.code ?? '')) {
      copied = true;
      status = 'Code copied to clipboard';
      window.setTimeout(() => {
        copied = false;
        status = '';
      }, 2400);
    } else {
      status = 'Unable to copy code';
    }
  }
</script>

<helia-code-tabs class={['code-tabs', 'helia-surface', `variant-${variant}`]}>
  <div class="tabs-toolbar">
    {#if variant === 'tabs'}
      <div class="tab-list" role="tablist" aria-label={ariaLabel}>
        {#each tabs as tab, index (index)}
          <button
            bind:this={tabButtons[index]}
            class="helia-focus-ring helia-focus-ring--inset"
            id="{groupId}-tab-{index}"
            type="button"
            role="tab"
            aria-controls="{groupId}-panel-{index}"
            aria-selected={index === selected ? 'true' : 'false'}
            tabindex={index === selected ? 0 : -1}
            data-tab-index={index}
            onclick={() => select(index)}
            onkeydown={(event) => onkeydown(event, index)}
          >
            {tab.label}
          </button>
        {/each}
      </div>
    {:else}
      <label class="select-control">
        <span>Language</span>
        <select
          class="helia-focus-ring"
          aria-label={ariaLabel}
          data-code-select
          value={String(selected)}
          onchange={(event) => select(Number(event.currentTarget.value))}
        >
          {#each tabs as tab, index (index)}
            <option value={String(index)}>{tab.label}</option>
          {/each}
        </select>
      </label>
    {/if}
    <button
      aria-label={copied ? 'Copied' : 'Copy code'}
      class="copy-button helia-focus-ring helia-focus-ring--inset"
      title={copied ? 'Copied' : 'Copy code'}
      type="button"
      data-copy-button
      data-copied={copied ? 'true' : undefined}
      onclick={copy}
    >
      <svg aria-hidden="true" class="copy-icon" viewBox="0 0 20 20">
        <path
          d="M6.25 6.25V4.5A1.75 1.75 0 0 1 8 2.75h7.5a1.75 1.75 0 0 1 1.75 1.75V12A1.75 1.75 0 0 1 15.5 13.75h-1.75"
        ></path>
        <rect x="2.75" y="6.25" width="11" height="11" rx="1.75"></rect>
      </svg>
      <svg aria-hidden="true" class="check-icon" viewBox="0 0 20 20">
        <path d="m4.25 10.25 3.5 3.5 8-8"></path>
      </svg>
    </button>
  </div>
  {#each tabs as tab, index (index)}
    <div
      id="{groupId}-panel-{index}"
      role={variant === 'tabs' ? 'tabpanel' : 'region'}
      aria-labelledby={variant === 'tabs'
        ? `${groupId}-tab-${index}`
        : undefined}
      aria-label={variant === 'select'
        ? `${tab.label} code example`
        : undefined}
      data-code-panel
      data-code={tab.code}
      hidden={index !== selected}
    >
      <!-- svelte-ignore hydration_html_changed -->
      {@html panels[index]}
    </div>
  {/each}
  <span class="sr-status" aria-live="polite" data-copy-status>{status}</span>
</helia-code-tabs>

<style>
  /* style-lint: allow-file global -- Shiki writes the pre.astro-code markup through {@html}, so it carries no component scope */
  .code-tabs {
    display: block;
    overflow: hidden;
  }

  /* The muted card surface rather than the nav chrome: this bar sits on the
     same row as an Expressive Code frame's tab bar, which the Starlight plugin
     paints with the same token. See AmbiqAI/helia-ui#17. */
  .tabs-toolbar {
    align-items: center;
    background: var(--helia-surface-card-muted);
    border-bottom: 1px solid var(--sl-color-gray-5);
    display: flex;
    gap: var(--helia-space-3);
    justify-content: space-between;
    min-height: var(--helia-control-md);
    padding: 0 var(--helia-space-2) 0 var(--helia-space-1);
  }

  .tab-list {
    align-items: stretch;
    display: flex;
    min-width: 0;
    overflow-x: auto;
  }

  .select-control {
    align-items: center;
    display: flex;
    gap: var(--helia-space-3);
    min-width: 0;
    position: relative;
  }

  .select-control::after {
    border-bottom: 1.4px solid currentColor;
    border-right: 1.4px solid currentColor;
    color: var(--sl-color-gray-3);
    content: '';
    height: 0.38rem;
    pointer-events: none;
    position: absolute;
    right: var(--helia-space-3);
    top: 50%;
    transform: translateY(-65%) rotate(45deg);
    width: 0.38rem;
  }

  .select-control span {
    color: var(--sl-color-gray-3);
    font-size: var(--helia-text-label);
    font-weight: var(--helia-weight-semibold);
    letter-spacing: var(--helia-tracking-label);
  }

  .select-control select {
    appearance: none;
    background: var(--sl-color-bg);
    border: 1px solid var(--sl-color-gray-5);
    border-radius: var(--helia-radius-sm);
    color: var(--sl-color-white);
    font: inherit;
    font-size: var(--helia-text-caption);
    font-weight: var(--helia-weight-medium);
    height: 2rem;
    min-width: 8rem;
    padding: 0 var(--helia-space-6) 0 var(--helia-space-3);
  }

  button {
    background: transparent;
    border: 0;
    color: var(--sl-color-gray-2);
    cursor: pointer;
    font: inherit;
    margin: 0;
  }

  [role='tab'] {
    align-items: center;
    border-bottom: 2px solid transparent;
    display: inline-flex;
    font-size: var(--helia-text-caption);
    font-weight: var(--helia-weight-medium);
    height: var(--helia-control-md);
    justify-content: center;
    line-height: 1;
    padding: 0 var(--helia-space-3);
    white-space: nowrap;
  }

  [role='tab']:hover {
    color: var(--sl-color-white);
  }

  [role='tab'][aria-selected='true'] {
    border-bottom-color: var(--sl-color-white);
    color: var(--sl-color-white);
  }

  .copy-button {
    align-items: center;
    border-radius: var(--helia-radius-sm);
    display: inline-flex;
    flex: 0 0 auto;
    height: 1.9rem;
    justify-content: center;
    padding: 0;
    width: 1.9rem;
  }

  .copy-button:hover {
    background: var(--sl-color-gray-6);
    color: var(--sl-color-white);
  }

  .copy-button svg {
    fill: none;
    height: 1rem;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.35;
    width: 1rem;
  }

  .copy-button .check-icon {
    display: none;
  }

  .copy-button[data-copied='true'] .copy-icon {
    display: none;
  }

  .copy-button[data-copied='true'] .check-icon {
    display: block;
  }

  [data-code-panel] {
    overflow-x: auto;
  }

  [data-code-panel][hidden] {
    display: none;
  }

  .code-tabs :global(pre.astro-code) {
    background: var(--helia-surface-card);
    border: 0;
    border-radius: 0;
    color: light-dark(var(--shiki-light), var(--shiki-dark));
    font-size: var(--helia-text-small);
    line-height: var(--helia-leading-body);
    margin: 0;
    min-width: max-content;
    overflow: visible;
    padding: var(--helia-space-3) var(--helia-space-4);
  }

  .code-tabs :global(pre.astro-code span) {
    color: light-dark(var(--shiki-light), var(--shiki-dark));
  }

  .sr-status {
    height: 1px;
    margin: calc(var(--helia-space-px) * -1);
    overflow: hidden;
    position: absolute;
    width: 1px;
  }
</style>
