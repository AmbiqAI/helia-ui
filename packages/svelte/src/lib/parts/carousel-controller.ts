// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/**
 * The rail's behavior, lifted verbatim from helia-ui's `<showcase-carousel>`
 * element so the Svelte port moves exactly as the original does. It works on
 * the rendered DOM rather than on component state because the cards are
 * whatever the consumer passes in, known only by position in the track.
 *
 * Returns a cleanup that removes every listener, for a component unmount.
 */
export function mountCarousel(root: HTMLElement): () => void {
  const track = root.querySelector<HTMLElement>('[data-carousel-track]');
  const previous = root.querySelector<HTMLButtonElement>('[data-previous]');
  const next = root.querySelector<HTMLButtonElement>('[data-next]');
  const tabs = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-slide-index]'),
  );
  if (!track || !previous || !next) return () => {};
  // The cards are slotted, so they are known by position, not by a marker.
  const cards = Array.from(track.children) as HTMLElement[];
  /*
   * The glide reads the same dial the CSS transitions do. A site that has
   * turned motion off, and a visitor who has, both get the jump rather
   * than the slide; the rail is otherwise identical.
   */
  const motionScale = Number.parseFloat(
    getComputedStyle(root).getPropertyValue('--helia-motion-scale'),
  );
  const scrollBehavior =
    motionScale === 0 ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';

  // Tolerance for sub-pixel scroll offsets and fractional card widths.
  const epsilon = 2;
  // Card start position in the track's own scroll coordinates.
  const cardStart = (card: HTMLElement) => card.offsetLeft - track.offsetLeft;

  const firstCard = cards[0];
  const lastCard = cards[cards.length - 1];
  // Where the rail rests at either end: the first card's leading edge on
  // the visible left edge, the last card's trailing edge on the right.
  // With the give on, neither is a scroll boundary.
  const restStart = () => (firstCard ? cardStart(firstCard) : 0);
  const restEnd = () =>
    lastCard
      ? cardStart(lastCard) + lastCard.offsetWidth - track.clientWidth
      : 0;
  const clampToRest = (left: number) =>
    Math.min(Math.max(left, restStart()), restEnd());

  // The give exists only while the cards overflow, measured from the
  // cards rather than the track so the spacers do not count themselves.
  // With it on, a card snaps by whichever edge can land between the two
  // rests, and a card that reaches neither snaps by none: a snap position
  // past the end of the range is clamped onto the boundary, and the
  // boundary is the one place the rail must not come to rest.
  const settle = () => {
    const extent =
      firstCard && lastCard
        ? cardStart(lastCard) + lastCard.offsetWidth - cardStart(firstCard)
        : 0;
    const overflows = extent > track.clientWidth + epsilon;
    if (overflows !== track.hasAttribute('data-give')) {
      track.toggleAttribute('data-give', overflows);
      if (overflows) track.scrollLeft = restStart();
    }
    const start = restStart();
    const end = restEnd();
    for (const card of cards) {
      const leading = cardStart(card);
      const trailing = leading + card.offsetWidth - track.clientWidth;
      const align = !overflows
        ? ''
        : leading <= end + epsilon
          ? 'start'
          : trailing >= start - epsilon
            ? 'end'
            : 'none';
      if (card.style.scrollSnapAlign !== align) {
        card.style.scrollSnapAlign = align;
      }
    }
  };

  const updateControls = () => {
    settle();
    previous.disabled = track.scrollLeft <= restStart() + epsilon;
    next.disabled = track.scrollLeft >= restEnd() - epsilon;
    // The active tab tracks the first card whose leading edge is at or
    // past the visible left edge, so a track at rest (scrollLeft 0, with
    // or without overflow) always marks the first card.
    const firstVisible = cards.findIndex(
      (card) => cardStart(card) >= track.scrollLeft - epsilon,
    );
    const activeIndex = firstVisible === -1 ? cards.length - 1 : firstVisible;
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-pressed', String(index === activeIndex));
    });
  };

  const move = (direction: -1 | 1) => {
    track.scrollTo({
      left: clampToRest(
        track.scrollLeft + direction * track.clientWidth * 0.72,
      ),
      behavior: scrollBehavior,
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const card = cards[index];
      if (!card) return;
      track.scrollTo({
        left: clampToRest(cardStart(card)),
        behavior: scrollBehavior,
      });
    });
  });
  const onPrevious = () => move(-1);
  const onNext = () => move(1);
  previous.addEventListener('click', onPrevious);
  next.addEventListener('click', onNext);
  track.addEventListener('scroll', updateControls, { passive: true });
  window.addEventListener('resize', updateControls);
  const observer = new ResizeObserver(updateControls);
  observer.observe(track);
  const frame = window.requestAnimationFrame(updateControls);

  return () => {
    previous.removeEventListener('click', onPrevious);
    next.removeEventListener('click', onNext);
    track.removeEventListener('scroll', updateControls);
    window.removeEventListener('resize', updateControls);
    observer.disconnect();
    window.cancelAnimationFrame(frame);
  };
}
