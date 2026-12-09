<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's search: a trigger, a modal dialog, and Pagefind's UI loaded into
  it when the page goes idle. The index is built over the static output by
  `pagefind --site build` after `vite build`; in dev there is none, and the
  dialog says so, as Starlight's does.

  Ported from @astrojs/starlight's Search.astro (MIT).
-->
<script lang="ts">
  import { dev } from '$app/env';
  import { onMount } from 'svelte';
  import ShellIcon from './ShellIcon.svelte';
  import './search.css';

  interface Props {
    /** The site's base path, where `/pagefind/` is served from. */
    base: string;
    class?: string;
  }

  let { base, class: className }: Props = $props();

  let dialog: HTMLDialogElement;
  let frame: HTMLElement;
  let openButton: HTMLButtonElement;
  let ready = $state(false);
  let apple = $state(false);
  let shortcutVisible = $state(false);

  function onWindowClick(event: MouseEvent) {
    const isLink = 'href' in (event.target || {});
    if (
      isLink ||
      (document.body.contains(event.target as Node) &&
        !frame.contains(event.target as Node))
    ) {
      close();
    }
  }

  function open(event?: MouseEvent) {
    dialog.showModal();
    document.body.toggleAttribute('data-search-modal-open', true);
    dialog.querySelector('input')?.focus();
    event?.stopPropagation();
    window.addEventListener('click', onWindowClick);
  }

  function close() {
    dialog.close();
  }

  function onClose() {
    document.body.toggleAttribute('data-search-modal-open', false);
    window.removeEventListener('click', onWindowClick);
  }

  function onKeydown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
      if (dialog.open) close();
      else open();
      event.preventDefault();
    }
  }

  onMount(() => {
    /* The deprecated `navigator.platform`, as Starlight reads it: the user
       agent is spoofed by some browsers with the devtools open. */
    apple = /(Mac|iPhone|iPod|iPad)/i.test(navigator.platform);
    shortcutVisible = true;
    ready = true;
    if (dev) return;
    const onIdle =
      window.requestIdleCallback || ((cb: () => void) => setTimeout(cb, 1));
    onIdle(async () => {
      const bundlePath = base.replace(/\/$/, '') + '/pagefind/';
      // @ts-expect-error -- @pagefind/default-ui ships no types.
      const { PagefindUI } = await import('@pagefind/default-ui');
      new PagefindUI({
        element: '#starlight__search',
        baseUrl: base.endsWith('/') ? base : `${base}/`,
        bundlePath,
        showImages: false,
        translations: { placeholder: 'Search' },
        showSubResults: true,
      });
    });
  });
</script>

<svelte:window onkeydown={onKeydown} />

<site-search class={className}>
  <button
    bind:this={openButton}
    data-open-modal
    disabled={!ready}
    aria-label="Search"
    aria-keyshortcuts={apple ? 'Meta+K' : 'Control+K'}
    onclick={open}
  >
    <ShellIcon name="magnifier" />
    <span class="sl-hidden md:sl-block" aria-hidden="true">Search</span>
    <kbd
      class="sl-hidden md:sl-flex"
      style:display={shortcutVisible ? undefined : 'none'}
    >
      <kbd>{apple ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd>
    </kbd>
  </button>

  <dialog
    bind:this={dialog}
    style="padding:0"
    aria-label="Search"
    onclose={onClose}
  >
    <div bind:this={frame} class="dialog-frame sl-flex">
      <button data-close-modal class="sl-flex md:sl-hidden" onclick={close}>
        Cancel
      </button>
      {#if dev}
        <div
          style="margin: auto; text-align: center; white-space: pre-line;"
          dir="ltr"
        >
          <p>
            Search is only available in production builds. Try building and
            previewing the site to test it out locally.
          </p>
        </div>
      {:else}
        <div class="search-container">
          <div id="starlight__search"></div>
        </div>
      {/if}
    </div>
  </dialog>
</site-search>

<style>
  @layer starlight.core {
    site-search {
      display: contents;
    }
    button[data-open-modal] {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      border: 0;
      background-color: transparent;
      color: var(--sl-color-gray-1);
      cursor: pointer;
      height: 2.5rem;
      font-size: var(--sl-text-xl);
    }

    @media (min-width: 50rem) {
      button[data-open-modal] {
        border: 1px solid var(--sl-color-gray-5);
        border-radius: 0.5rem;
        padding-inline-start: 0.75rem;
        padding-inline-end: 0.5rem;
        background-color: var(--sl-color-black);
        color: var(--sl-color-gray-2);
        font-size: var(--sl-text-sm);
        width: 100%;
        max-width: 22rem;
      }
      button[data-open-modal]:hover {
        border-color: var(--sl-color-gray-2);
        color: var(--sl-color-white);
      }

      button[data-open-modal] > :last-child {
        margin-inline-start: auto;
      }
    }

    button > kbd {
      border-radius: 0.25rem;
      font-size: var(--sl-text-2xs);
      gap: 0.25em;
      padding-inline: 0.375rem;
      background-color: var(--sl-color-gray-6);
    }

    kbd {
      font-family: var(--__sl-font);
    }

    dialog {
      margin: 0;
      background-color: var(--sl-color-gray-6);
      border: 1px solid var(--sl-color-gray-5);
      width: 100%;
      max-width: 100%;
      height: 100%;
      max-height: 100%;
      box-shadow: var(--sl-shadow-lg);
    }
    dialog[open] {
      display: flex;
    }

    dialog::backdrop {
      background-color: var(--sl-color-backdrop-overlay);
      -webkit-backdrop-filter: blur(0.25rem);
      backdrop-filter: blur(0.25rem);
    }

    .dialog-frame {
      position: relative;
      overflow: auto;
      flex-direction: column;
      flex-grow: 1;
      gap: 1rem;
      padding: 1rem;
    }

    button[data-close-modal] {
      position: absolute;
      z-index: 1;
      align-items: center;
      align-self: flex-end;
      height: calc(64px * var(--pagefind-ui-scale));
      padding: 0.25rem;
      border: 0;
      background: transparent;
      cursor: pointer;
      color: var(--sl-color-text-accent);
    }

    #starlight__search {
      --pagefind-ui-primary: var(--sl-color-text);
      --pagefind-ui-text: var(--sl-color-gray-2);
      --pagefind-ui-font: var(--__sl-font);
      --pagefind-ui-background: var(--sl-color-black);
      --pagefind-ui-border: var(--sl-color-gray-5);
      --pagefind-ui-border-width: 1px;
      --pagefind-ui-tag: var(--sl-color-gray-5);
      --sl-search-cancel-space: 5rem;
    }

    :global(:root[data-theme='light']) #starlight__search {
      --pagefind-ui-tag: var(--sl-color-gray-6);
    }

    @media (min-width: 50rem) {
      #starlight__search {
        --sl-search-cancel-space: 0px;
      }

      dialog {
        margin: 4rem auto auto;
        border-radius: 0.5rem;
        width: 90%;
        max-width: 40rem;
        height: max-content;
        min-height: 15rem;
        max-height: calc(100% - 8rem);
      }

      .dialog-frame {
        padding: 1.5rem;
      }
    }
  }
</style>
