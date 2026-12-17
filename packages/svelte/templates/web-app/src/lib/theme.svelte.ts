// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Outside the docs shell nothing sets `data-theme`, and the package's tokens
 * flip on `:root[data-theme='light']` while its `dark:` variant keys on
 * `[data-theme='dark']`. So the app has to own the attribute: with it missing,
 * the tokens give the dark palette but every `dark:` utility in the ui layer
 * evaluates false, and the two disagree.
 *
 * That is also why 'system' resolves to a concrete value rather than clearing
 * the attribute. index.html applies the same logic before first paint; keep
 * the two in step.
 */

export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'helia-theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function isChoice(value: string | null): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readThemeChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isChoice(stored) ? stored : 'system';
  } catch {
    // Storage throws rather than returning null when the browser blocks it.
    return 'system';
  }
}

function resolveTheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice !== 'system') return choice;
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

class Theme {
  #choice = $state<ThemeChoice>(readThemeChoice());

  get choice(): ThemeChoice {
    return this.#choice;
  }

  set choice(next: ThemeChoice) {
    this.#choice = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  }

  /** Keeps `data-theme` in step with the choice. Call once, from the root. */
  follow(): void {
    $effect(() => {
      const choice = this.#choice;
      document.documentElement.dataset['theme'] = resolveTheme(choice);
      if (choice !== 'system') return;

      // Only 'system' tracks the OS; a chosen theme must survive the OS
      // flipping at sunset.
      const media = window.matchMedia(DARK_QUERY);
      const onChange = (): void => {
        document.documentElement.dataset['theme'] = resolveTheme('system');
      };
      media.addEventListener('change', onChange);
      return () => {
        media.removeEventListener('change', onChange);
      };
    });
  }
}

export const theme = new Theme();
