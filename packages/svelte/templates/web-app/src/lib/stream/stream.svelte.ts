// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { RingBuffer } from './ring-buffer.ts';
import { SAMPLE_RATE_MAX, type Source } from './source.ts';

/*
 * The whole responsiveness argument lives in this file.
 *
 * Two clocks are in play and they must not be joined. The sample clock runs at
 * 50-250 Hz in the worker or on the wire; the display clock runs at whatever
 * the monitor does. Writing reactive state per chunk joins them, and Svelte
 * then updates the DOM faster than the screen can show, so the extra updates
 * are pure cost: at 250 Hz with 16 ms packets that is a chart layout per
 * packet, on the same thread that has to stay free for the toggle and the
 * slider.
 *
 * So chunks are written straight into a ring buffer, which is not reactive
 * state and triggers nothing, and exactly one requestAnimationFrame is
 * scheduled to publish what is there. Everything that lands before the frame
 * fires is already in the buffer, so coalescing loses no samples — only
 * intermediate pictures nobody could have seen. Raising the sample rate then
 * costs more memcpy and no extra updates, which is the property that makes the
 * app feel the same at 250 Hz as at 50 Hz.
 */

/** Seconds of signal held. Also the chart's x-axis span. */
export const WINDOW_SECONDS = 4;

/**
 * Points handed to the chart per frame. Chosen against the chart's pixel width
 * rather than the sample rate: more points than the trace has pixels costs
 * layout time and draws nothing new.
 */
export const MAX_POINTS = 240;

export interface StreamPoint {
  /** Seconds relative to now, so the newest sample sits at 0. */
  t: number;
  value: number;
}

export interface StreamSnapshot {
  points: StreamPoint[];
  /** Samples received since the last reset. */
  samples: number;
  /** Chunks received since the last reset. */
  chunks: number;
  /** Frames published since the last reset. Never exceeds the display rate. */
  frames: number;
}

const EMPTY: StreamSnapshot = { points: [], samples: 0, chunks: 0, frames: 0 };

export class Stream {
  /**
   * The one piece of reactive state, replaced whole once per frame. `raw`
   * because nothing mutates a snapshot in place: deep proxies over 240 points
   * a frame would be cost with no reader.
   */
  snapshot = $state.raw<StreamSnapshot>(EMPTY);

  // Sized for the fastest rate the app offers, so retuning never reallocates.
  private readonly ring = new RingBuffer(WINDOW_SECONDS * SAMPLE_RATE_MAX);
  private readonly scratch = new Float32Array(MAX_POINTS);
  // Plain fields, not state: these change on every chunk and every frame, and
  // nothing renders from them directly — the published snapshot carries them.
  private chunks = 0;
  private frames = 0;
  private frameId = 0;

  reset(): void {
    this.ring.clear();
    this.chunks = 0;
    this.frames = 0;
    this.snapshot = EMPTY;
  }

  /**
   * Subscribes to `source` and publishes at display rate. Returns the
   * teardown, so it drops straight into an `$effect`.
   */
  attach(source: Source, sampleRate: number): () => void {
    const { ring, scratch } = this;

    const publish = (): void => {
      this.frameId = 0;
      this.frames += 1;

      const count = ring.readDecimated(scratch, MAX_POINTS);
      const span = ring.length / sampleRate;
      const points = new Array<StreamPoint>(count);
      for (let i = 0; i < count; i += 1) {
        // Oldest at -span, newest at 0, so the trace scrolls left without the
        // axis domain having to move.
        const t = count > 1 ? (i / (count - 1)) * span - span : 0;
        points[i] = { t, value: scratch[i] };
      }

      this.snapshot = {
        points,
        samples: ring.totalWritten,
        chunks: this.chunks,
        frames: this.frames,
      };
    };

    const unsubscribe = source.onChunk((chunk) => {
      ring.push(chunk.samples);
      this.chunks += 1;
      // One frame in flight at a time. A burst of BLE notifications between
      // two frames therefore costs one publish, not one per notification.
      if (this.frameId === 0) {
        this.frameId = requestAnimationFrame(publish);
      }
    });

    return () => {
      unsubscribe();
      if (this.frameId !== 0) {
        cancelAnimationFrame(this.frameId);
        this.frameId = 0;
      }
    };
  }
}
