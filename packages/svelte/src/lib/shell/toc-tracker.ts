// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Which heading the reader is in, for the table of contents. A port of
 * Starlight's `starlight-toc` element (MIT): every heading and every block
 * between headings is observed, and the block crossing a band just under the
 * header names the heading above it.
 */
import { PAGE_TITLE_ID, type Toc } from './navigation.ts';

const onIdle = (cb: () => void) =>
  (window.requestIdleCallback || ((fn: () => void) => setTimeout(fn, 1)))(cb);

/** Starts tracking; returns the teardown. */
export function trackHeadings(
  host: HTMLElement,
  toc: Toc,
  setCurrent: (slug: string) => void,
): () => void {
  const levels = Array.from(
    { length: 1 + toc.maxHeadingLevel - toc.minHeadingLevel },
    (_, index) => `h${toc.minHeadingLevel + index}`,
  );
  const tocHeadingSelector = `h1#${PAGE_TITLE_ID},:where(${levels.join()})[id]`;
  const slugs = new Set<string>();
  const collect = (items: Toc['items']) =>
    items.forEach((item) => {
      slugs.add(item.slug);
      collect(item.children);
    });
  collect(toc.items);

  const isHeading = (el: Element) => el.matches(tocHeadingSelector);
  const getElementHeading = (el: Element | null): Element | null => {
    if (!el) return null;
    const origin = el;
    while (el) {
      if (el.matches('.sl-markdown-content, main > *'))
        return document.getElementById(PAGE_TITLE_ID);
      if (isHeading(el)) return el;
      const childHeading = el.querySelector(tocHeadingSelector);
      if (childHeading) return childHeading;
      el = el.previousElementSibling;
      while (el?.lastElementChild) el = el.lastElementChild;
      const h = getElementHeading(el);
      if (h) return h;
    }
    return getElementHeading(origin.parentElement);
  };

  const onIntersect = (entries: IntersectionObserverEntry[]) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      const heading = getElementHeading(target);
      if (!heading || !slugs.has(heading.id)) continue;
      setCurrent(heading.id);
      break;
    }
  };

  const rootMargin = () => {
    const top =
      (document.querySelector('header')?.getBoundingClientRect().height || 0) +
      (host.querySelector('summary')?.getBoundingClientRect().height || 0) +
      32;
    return `-${top}px 0% ${top + 53 - document.documentElement.clientHeight}px`;
  };

  let observer: IntersectionObserver | undefined;
  let stopped = false;
  const observe = () => {
    if (observer || stopped) return;
    const targets = document.querySelectorAll(
      [
        `main :where(${tocHeadingSelector})`,
        `main :where(${tocHeadingSelector}, .sl-heading-wrapper) ~ *:not(:has(${tocHeadingSelector}))`,
        `main .sl-markdown-content > *:not(:has(${tocHeadingSelector}))`,
        `main > *:not(:has(${tocHeadingSelector}))`,
      ].join(),
    );
    observer = new IntersectionObserver(onIntersect, {
      rootMargin: rootMargin(),
    });
    targets.forEach((target) => observer!.observe(target));
  };

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    observer?.disconnect();
    observer = undefined;
    clearTimeout(timeout);
    timeout = setTimeout(() => onIdle(observe), 200);
  };

  onIdle(observe);
  window.addEventListener('resize', onResize);
  return () => {
    stopped = true;
    observer?.disconnect();
    clearTimeout(timeout);
    window.removeEventListener('resize', onResize);
  };
}
