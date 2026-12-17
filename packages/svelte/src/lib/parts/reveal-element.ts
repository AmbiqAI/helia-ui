// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The `<helia-reveal>` custom element behind `Reveal.svelte`.
 *
 * Kept a custom element rather than rewritten as a Svelte action because the
 * element is the public surface: pages and tests call `replay()` on it, and a
 * reveal rendered by the Astro part and one rendered here must behave the same
 * on one page.
 */

/*
 * Where the cascade stops. Past the sixth child the wait is longer than the
 * arrival itself, and a grid that is still filling in after the reader has
 * started on it reads as a page that has not finished loading.
 */
const MAX_STEP = 5;

export function defineReveal(): void {
  if (
    typeof customElements === 'undefined' ||
    customElements.get('helia-reveal')
  )
    return;

  class HeliaReveal extends HTMLElement {
    #observer: IntersectionObserver | null = null;

    connectedCallback() {
      const scale = Number.parseFloat(
        getComputedStyle(this).getPropertyValue('--helia-motion-scale'),
      );
      // NaN means the token never resolved, which is a site without the
      // stylesheets. Nothing would animate anyway, so leave the content alone.
      if (!(scale > 0)) return;

      const threshold = Number.parseFloat(this.dataset.threshold ?? '');

      if (this.dataset.stagger !== undefined) {
        // The index is the only per-child value: the delay itself stays a
        // multiple of the token, in the sheet.
        Array.from(this.children).forEach((child, index) => {
          (child as HTMLElement).style.setProperty(
            '--helia-motion-reveal-step',
            String(Math.min(index, MAX_STEP)),
          );
        });
      }

      this.classList.add('helia-motion-reveal--armed');

      this.#observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('helia-motion-reveal--in');
            this.#observer?.unobserve(entry.target);
          }
        },
        { threshold: Number.isFinite(threshold) ? threshold : 0.15 },
      );

      this.#observer.observe(this);
    }

    disconnectedCallback() {
      this.#observer?.disconnect();
    }

    /**
     * Hide the content again and wait for the next arrival. Does nothing on an
     * element that never armed, so a visitor with motion off cannot be handed
     * a reveal by a control that replays one.
     */
    replay() {
      if (!this.#observer) return;
      this.#observer.unobserve(this);
      this.classList.remove('helia-motion-reveal--in');
      // The hidden state has to be painted before the observer may put it
      // back: re-observing in this frame resolves against the same style
      // recalculation and the transition never starts.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => this.#observer?.observe(this));
      });
    }
  }

  customElements.define('helia-reveal', HeliaReveal);
}
