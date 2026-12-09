<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A hosted video, held behind its poster until someone asks for it.

  Nothing is requested from YouTube on load: the page ships a poster and a
  play control, and the first click swaps in a nocookie iframe. That keeps the
  third party out of the page for every visitor who never plays the video, and
  it is why the component takes an ID rather than an embed URL.

  Without scripting the figure falls back to a link out to the video.
-->
<script lang="ts">
  interface Props {
    /** What the video is. Names the frame, the play control, and the fallback link. */
    title: string;
    /** The YouTube video ID, not a URL. Validated at render. */
    videoId: string;
    /** Poster image. A bare path is resolved against the site's base; an absolute
     * path, a URL, or a data URI is used as given. Omit it for the abstract placeholder. */
    posterSrc?: string;
    /** Alternative text for the poster. Leave it empty where the title already says the same thing. */
    posterAlt?: string;
    /** Caption under the figure. Omit it and no figcaption renders. */
    caption?: string;
    /** Running time, shown over the poster. Free text, for example `4:12`. */
    duration?: string;
    /** Where the fallback and caption links go. Defaults to the watch URL for `videoId`. */
    href?: string;
    /** Forwarded to the figure, so a layout can size it without reaching inside. */
    class?: string;
  }

  const {
    title,
    videoId,
    posterSrc,
    posterAlt = '',
    caption,
    duration,
    href = `https://www.youtube.com/watch?v=${videoId}`,
    class: className,
  }: Props = $props();

  // svelte-ignore state_referenced_locally -- the ID is fixed for the page; a bad one is an authoring error
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
    throw new Error('MediaEmbed requires a valid YouTube video ID.');
  }

  /* The site define wins when the host is this SvelteKit app; any other Vite
     host (the Astro rebuild) falls back to its own BASE_URL. */
  const siteBase =
    typeof __HELIA_BASE__ === 'string'
      ? `${__HELIA_BASE__}/`
      : import.meta.env.BASE_URL;

  const resolvedPoster = $derived(
    posterSrc && !/^(?:https?:|data:|\/)/.test(posterSrc)
      ? `${siteBase.replace(/\/?$/, '/')}${posterSrc}`
      : posterSrc,
  );
  const embedUrl = $derived(
    `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
  );

  /* The iframe exists only after a click, so YouTube never sees a visitor who
     does not play. The tag stays `youtube-embed` so the original's selectors
     and tests still find it. */
  let loaded = $state(false);
</script>

<figure class={['media-embed', 'not-content', className]}>
  <youtube-embed
    aria-label={title}
    class="media-embed__frame"
    data-embed-url={embedUrl}
    data-title={title}
    data-ready="true"
    data-loaded={loaded ? 'true' : undefined}
  >
    {#if resolvedPoster}
      <img
        src={resolvedPoster}
        alt={posterAlt}
        loading="lazy"
        decoding="async"
      />
    {:else}
      <div class="media-embed__abstract" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
    {/if}
    <button
      class="helia-focus-ring"
      type="button"
      aria-label={`Play ${title}`}
      data-play
      onclick={() => (loaded = true)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="m9 7 8 5-8 5z"></path>
      </svg>
    </button>
    {#if duration}<span class="media-embed__duration">{duration}</span>{/if}
    <noscript>
      <a {href}>Watch {title} on YouTube</a>
    </noscript>
    {#if loaded}
      <iframe
        src={embedUrl}
        title={title || 'Video player'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      ></iframe>
    {/if}
  </youtube-embed>
  {#if caption}
    <figcaption>
      <span>{caption}</span>
      <a {href}>Watch on YouTube ↗</a>
    </figcaption>
  {/if}
</figure>

<style>
  /* style-lint: allow-file global -- the embed script creates the iframe at runtime, so it carries no scope */
  /* style-lint: allow-file color -- catalog-only embed mock; the artwork is decorative */
  .media-embed {
    height: var(--media-embed-height, auto);
    margin: 0;
    width: var(--media-embed-width, auto);
  }

  /*
   * The frame's proportions are the one thing a surrounding layout needs to
   * change -- a viewer fills its column instead of holding a ratio -- so they
   * are custom properties an ancestor can set rather than markup to reach into.
   */
  .media-embed__frame {
    /* Fixed dark frame in both themes, so the ring cannot follow theme ink. */
    --helia-focus-ring-color: var(--helia-paper-white);

    aspect-ratio: var(--media-embed-ratio, 16 / 9);
    background: #0d1017;
    display: block;
    height: var(--media-embed-height, auto);
    min-height: var(--media-embed-min-height, 0);
    overflow: hidden;
    position: relative;
    width: var(--media-embed-width, auto);
  }

  img,
  .media-embed__abstract,
  :global(iframe) {
    height: 100%;
    inset: 0;
    position: absolute;
    width: 100%;
  }

  img {
    object-fit: cover;
  }

  .media-embed__abstract {
    background: #1a2130;
  }

  .media-embed__abstract span {
    border-radius: 50%;
    filter: blur(4.5rem);
    position: absolute;
  }

  .media-embed__abstract span:nth-child(1) {
    background: #1769e0;
    height: 80%;
    left: -8%;
    top: -20%;
    width: 62%;
  }

  .media-embed__abstract span:nth-child(2) {
    background: #6e5ae6;
    bottom: -25%;
    height: 78%;
    right: -5%;
    width: 70%;
  }

  .media-embed__abstract span:nth-child(3) {
    background: #00a7b5;
    height: 38%;
    left: 42%;
    top: 27%;
    width: 34%;
  }

  button {
    align-items: center;
    appearance: none;
    background: #ffffff;
    border: 0;
    border-radius: 50%;
    color: #111318;
    cursor: pointer;
    display: flex;
    height: 3.5rem;
    inset: 50% auto auto 50%;
    justify-content: center;
    position: absolute;
    transform: translate(-50%, -50%);
    transition: transform var(--helia-motion-base) var(--helia-ease-out);
    width: 3.5rem;
    z-index: var(--helia-layer-content);
  }

  button:hover {
    transform: translate(-50%, -50%) scale(1.06);
  }

  button svg {
    fill: currentColor;
    height: 1.45rem;
    stroke: currentColor;
    stroke-linejoin: round;
    width: 1.45rem;
  }

  .media-embed__duration {
    background: color-mix(in srgb, #090b10 82%, transparent);
    border-radius: var(--helia-radius-xs);
    bottom: var(--helia-space-3);
    color: #ffffff;
    font-size: var(--helia-text-label);
    padding: var(--helia-space-1) var(--helia-space-2);
    position: absolute;
    right: var(--helia-space-3);
    z-index: var(--helia-layer-content);
  }

  youtube-embed[data-loaded='true'] > :not(iframe) {
    display: none;
  }

  :global(iframe) {
    border: 0;
    z-index: var(--helia-layer-overlay);
  }

  figcaption {
    align-items: start;
    color: var(--helia-ink-muted);
    display: flex;
    font-size: var(--helia-text-small);
    gap: var(--helia-space-4);
    justify-content: space-between;
    line-height: var(--helia-leading-body);
    padding-top: var(--helia-space-3);
  }

  figcaption a {
    color: var(--helia-ink-primary);
    flex: 0 0 auto;
    text-decoration: none;
  }

  @media (prefers-reduced-motion: reduce) {
    /* Zeroing the dial collapses the duration, but a scale factor is not one
       of the distance tokens, so the growth itself has to go. */
    button:hover {
      transform: translate(-50%, -50%);
    }
  }
</style>
