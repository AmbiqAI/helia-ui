<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The theme menu: a trigger and a three-item menu of Light, Dark and Auto.
  The choice is stored the way Starlight stores it (see `theme.svelte.ts`).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { theme, type ThemeChoice } from './theme.svelte.ts';

  const CHOICES: { value: ThemeChoice; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];

  let open = $state(false);
  /* Rendered before the stored choice is known, so nothing reads as checked
     until the store has applied it, as the custom element did. */
  let ready = $state(false);
  let root: HTMLElement;
  let trigger: HTMLButtonElement;
  const items = $state<HTMLButtonElement[]>([]);

  /* The head script already resolved `data-theme` from the same stored
     choice, so mounting only reveals the state. Re-applying it here would run
     after the load event (hydration is asynchronous, unlike the custom
     element's connectedCallback) and could undo a theme set in between. */
  onMount(() => {
    ready = true;
  });

  function toggle() {
    open = !open;
    if (open) {
      queueMicrotask(() =>
        items[CHOICES.findIndex((c) => c.value === theme.choice)]?.focus(),
      );
    }
  }

  function choose(choice: ThemeChoice) {
    theme.set(choice);
    open = false;
    trigger.focus();
  }

  function onDocumentClick(event: MouseEvent) {
    if (event.target instanceof Node && !root.contains(event.target))
      open = false;
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      open = false;
      trigger.focus();
    }
  }
</script>

<svelte:document onclick={onDocumentClick} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<theme-menu bind:this={root} onkeydown={onKeydown}>
  <button
    bind:this={trigger}
    class="theme-trigger"
    type="button"
    aria-label={ready
      ? `Color theme: ${theme.choice}. Choose color theme`
      : 'Choose color theme'}
    aria-haspopup="menu"
    aria-expanded={open}
    data-theme-trigger
    data-theme={ready ? theme.choice : undefined}
    onclick={toggle}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8"></circle>
      <path d="M12 4a8 8 0 0 0 0 16V4Z"></path>
    </svg>
  </button>

  <div class="theme-menu" role="menu" hidden={!open} data-theme-menu>
    {#each CHOICES as choice, i (choice.value)}
      <button
        bind:this={items[i]}
        type="button"
        role="menuitemradio"
        aria-checked={ready ? theme.choice === choice.value : undefined}
        data-theme-choice={choice.value}
        onclick={() => choose(choice.value)}
      >
        <span>{choice.label}</span>
        <span class="check" aria-hidden="true">✓</span>
      </button>
    {/each}
  </div>
</theme-menu>

<style>
  theme-menu {
    display: block;
    position: relative;
  }

  .theme-trigger {
    align-items: center;
    background: transparent;
    border: 0;
    border-radius: var(--helia-radius-sm);
    color: var(--sl-color-gray-1);
    cursor: pointer;
    display: flex;
    height: 2.25rem;
    justify-content: center;
    padding: 0;
    width: 2.25rem;
  }

  .theme-trigger:hover,
  .theme-trigger[aria-expanded='true'] {
    background: var(--sl-color-gray-6);
  }

  .theme-trigger svg {
    fill: none;
    height: 1.2rem;
    stroke: currentColor;
    stroke-width: 1.7;
    width: 1.2rem;
  }

  .theme-trigger path {
    fill: currentColor;
    opacity: var(--helia-opacity-muted);
  }

  .theme-menu {
    background: var(--sl-color-bg-nav);
    border: 1px solid var(--sl-color-gray-5);
    border-radius: var(--helia-radius-md);
    box-shadow: 0 0.5rem 1.5rem var(--helia-shadow-color-strong);
    min-width: 8rem;
    padding: var(--helia-space-1);
    position: absolute;
    right: 0;
    top: calc(100% + var(--helia-space-2));
    z-index: var(--helia-layer-menu);
  }

  .theme-menu[hidden] {
    display: none;
  }

  .theme-menu button {
    align-items: center;
    background: transparent;
    border: 0;
    border-radius: var(--helia-radius-sm);
    color: var(--sl-color-gray-1);
    cursor: pointer;
    display: flex;
    font: inherit;
    font-size: var(--helia-text-caption);
    justify-content: space-between;
    padding: var(--helia-space-2) var(--helia-space-3);
    width: 100%;
  }

  .theme-menu button:hover,
  .theme-menu button:focus-visible {
    background: var(--sl-color-gray-6);
    outline: none;
  }

  .check {
    opacity: 0;
  }

  [aria-checked='true'] .check {
    opacity: 1;
  }
</style>
