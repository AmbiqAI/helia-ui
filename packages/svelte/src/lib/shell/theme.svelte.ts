// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The color theme, shared by every control that shows or sets it.
 *
 * Same contract as Starlight's, which helia-ui's ThemeMenu kept: the choice is
 * stored under `starlight-theme` ('' for auto), and the resolved theme is
 * `data-theme` on `<html>`. `themeScript` sets it before first paint; this
 * store takes over once the page is interactive.
 */
import { browser } from '$app/env';

export type ThemeChoice = 'auto' | 'dark' | 'light';

export const THEME_STORAGE_KEY = 'starlight-theme';

/**
 * The inline script for `<head>`, before any stylesheet paints: the stored
 * choice, else the system preference, else dark.
 */
export const themeScript = `(()=>{try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var t=s==='light'||s==='dark'?s:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t}catch(e){}})()`;

function load(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

const system = (): 'dark' | 'light' =>
  matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

class ThemeState {
  /** What the reader picked. */
  choice = $state<ThemeChoice>('auto');
  /** What the document shows. */
  resolved = $state<'dark' | 'light'>('dark');

  constructor() {
    if (!browser) return;
    this.choice = load();
    this.resolved =
      document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    matchMedia('(prefers-color-scheme: light)').addEventListener(
      'change',
      () => {
        if (this.choice === 'auto') this.set('auto');
      },
    );
    /* Another tab, or a control outside this store, can change it too. */
    new MutationObserver(() => {
      this.resolved =
        document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  set(choice: ThemeChoice) {
    this.choice = choice;
    this.resolved = choice === 'auto' ? system() : choice;
    document.documentElement.dataset.theme = this.resolved;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, choice === 'auto' ? '' : choice);
    } catch {
      /* private window: the choice lasts for this page */
    }
  }
}

export const theme = new ThemeState();
