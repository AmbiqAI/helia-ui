<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  Re-arms every `Reveal` on the page so the entry can be watched without
  scrolling away and back. Documentation furniture, not a part: a control that
  replays an animation belongs on the page that demonstrates the animation.
-->
<script lang="ts">
  import Button from '#lib/parts/Button.svelte';

  type Replayable = Element & { replay?: () => void };

  /* The control replays every reveal on the page, not only its neighbor: the
     page demonstrating the entry is where all of them should rerun. */
  function replayAll() {
    for (const reveal of document.querySelectorAll<Replayable>(
      'helia-reveal',
    )) {
      reveal.replay?.();
    }
  }
</script>

<div class="reveal-replay not-content">
  <Button variant="secondary" size="sm" data-reveal-replay onclick={replayAll}>
    Replay
  </Button>
</div>

<style>
  .reveal-replay {
    margin-block: var(--helia-space-4);
  }
</style>
