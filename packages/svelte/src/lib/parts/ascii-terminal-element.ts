// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The `<helia-ascii-terminal>` custom element behind `AsciiTerminal.svelte`.
 *
 * Kept a custom element, with helia-ui's behavior carried over line for line,
 * because the element is the public surface: a page drives the transcript
 * through `play()`, and a terminal rendered by the Astro part and one rendered
 * here must behave the same on one page.
 *
 * The original shipped this as an inline script so a static transcript cost
 * nothing. Here the component calls `defineAsciiTerminal()` on mount only
 * when the instance is interactive, which keeps that property.
 */
export function defineAsciiTerminal(): void {
  if (
    typeof customElements === 'undefined' ||
    customElements.get('helia-ascii-terminal')
  )
    return;

  const copyText = async (text: string): Promise<boolean> => {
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
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    }
  };

  const wait = (duration: number) =>
    new Promise<void>((resolve) => window.setTimeout(resolve, duration));

  class HeliaAsciiTerminal extends HTMLElement {
    runId: number;
    hasPlayed: boolean;
    isReady: boolean;
    awaitingChildren: boolean;
    whenReady: Promise<void>;
    markReady!: () => void;
    run: () => Promise<void> = async () => {};

    constructor() {
      super();
      this.runId = 0;
      this.hasPlayed = false;
      this.isReady = false;
      this.awaitingChildren = false;
      /* A clone carries the ready attribute, and a consumer's own load
         listener can run before this one, so readiness is an instance fact and
         a promise rather than something anyone can copy or race. */
      this.whenReady = new Promise<void>((resolve) => {
        this.markReady = resolve;
      });
    }

    /*
     * The definition lives in an inline script after the first instance, so
     * every instance the parser reaches after it is upgraded on its opening
     * tag, with none of its children parsed yet. Setting up then would bind
     * nothing, and an upgrade happens once, so nothing would retry.
     */
    connectedCallback() {
      if (this.isReady || this.awaitingChildren) return;
      if (this.querySelector('[data-line]')) {
        this.setup();
        return;
      }

      this.awaitingChildren = true;
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.resume(), {
          once: true,
        });
        return;
      }

      /* Connected empty after the parse: a script that appends the transcript
         right after the frame gets the same setup as the parser does. */
      const observer = new MutationObserver(() => {
        if (!this.querySelector('[data-line]')) return;
        observer.disconnect();
        this.resume();
      });
      observer.observe(this, { childList: true, subtree: true });
    }

    resume() {
      this.awaitingChildren = false;
      this.setup();
    }

    async play() {
      await this.whenReady;
      return this.run();
    }

    setup() {
      if (this.isReady) return;
      this.isReady = true;
      this.dataset.ready = 'true';

      const lines = Array.from(
        this.querySelectorAll<HTMLElement>('[data-line]'),
      );
      const copyButton = this.querySelector<HTMLElement>('[data-copy-button]');
      const replayButton = this.querySelector<HTMLElement>(
        '[data-replay-button]',
      );
      const transcript =
        this.querySelector('[data-transcript]')?.textContent ?? '';
      const status = this.querySelector('[data-status]');
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );

      /* The commands mode copies what a reader pastes into a shell: the
         command lines alone, without prompts or the output between them. The
         lines carry their text as data, so the markup needs no second copy of
         the transcript. */
      const copyMode = copyButton?.dataset.copyMode ?? 'transcript';
      const commands = lines
        .filter((line) => line.dataset.kind === 'command')
        .map((line) => line.dataset.text ?? '')
        .join('\n');
      const clipboardText = copyMode === 'commands' ? commands : transcript;
      const subject =
        copyMode === 'commands' ? 'commands' : 'terminal transcript';
      const idleLabel = 'Copy ' + subject;
      const doneLabel =
        copyMode === 'commands'
          ? 'Commands copied'
          : 'Terminal transcript copied';

      copyButton?.addEventListener('click', async () => {
        const copied = await copyText(clipboardText);
        if (!status) return;
        if (!copied) {
          status.textContent = 'Unable to copy ' + subject;
          return;
        }

        copyButton!.dataset.copied = 'true';
        copyButton!.setAttribute('aria-label', doneLabel);
        copyButton!.title = doneLabel;
        status.textContent = doneLabel;
        window.setTimeout(() => {
          delete copyButton!.dataset.copied;
          copyButton!.setAttribute('aria-label', idleLabel);
          copyButton!.title = idleLabel;
          status.textContent = '';
        }, 2400);
      });

      const showCompleteTranscript = () => {
        this.runId += 1;
        this.removeAttribute('data-playing');
        lines.forEach((line) => {
          const text = line.querySelector('[data-line-text]');
          if (text) text.textContent = line.dataset.text || ' ';
          line.dataset.state = 'visible';
        });
      };

      const play = async () => {
        if (reducedMotion.matches || this.dataset.animate !== 'true') {
          showCompleteTranscript();
          return;
        }

        const currentRun = ++this.runId;
        const typingSpeed = Number(this.dataset.typingSpeed ?? 28);
        const lineDelay = Number(this.dataset.lineDelay ?? 130);
        this.dataset.enhanced = 'true';
        this.dataset.playing = 'true';
        this.hasPlayed = true;

        lines.forEach((line) => {
          const text = line.querySelector('[data-line-text]');
          if (text) text.textContent = '';
          line.dataset.state = 'pending';
        });

        for (const line of lines) {
          if (currentRun !== this.runId) return;
          const text = line.querySelector('[data-line-text]');
          const value = line.dataset.text ?? '';
          if (!text) continue;

          line.dataset.state = 'visible';
          if (line.dataset.kind === 'command') {
            line.dataset.active = 'true';
            for (const character of value) {
              if (currentRun !== this.runId) return;
              text.textContent += character;
              if (typingSpeed > 0) await wait(typingSpeed);
            }
            delete line.dataset.active;
          } else {
            text.textContent = value || ' ';
          }

          if (lineDelay > 0) await wait(lineDelay);
        }

        if (currentRun === this.runId) this.removeAttribute('data-playing');
      };

      /* The replay control is markup; a consumer driving the transcript from
         its own script reaches the same run through the play method, which
         waits on this. */
      this.run = play;
      this.markReady();

      replayButton?.addEventListener('click', () => {
        if (status) status.textContent = '';
        void play();
      });

      reducedMotion.addEventListener('change', (event) => {
        if (event.matches) showCompleteTranscript();
      });

      if (this.dataset.animate !== 'true') return;
      if (reducedMotion.matches) {
        showCompleteTranscript();
        return;
      }

      this.dataset.enhanced = 'true';
      if (this.dataset.autoplay !== 'true') return;

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting) || this.hasPlayed)
            return;
          observer.disconnect();
          void play();
        },
        { threshold: 0.35 },
      );
      observer.observe(this);
    }
  }

  customElements.define('helia-ascii-terminal', HeliaAsciiTerminal);
}
