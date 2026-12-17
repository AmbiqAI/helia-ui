// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The accuracy scatter in long format, the shape `Chart` and
 * `ChartInteractive` take, so the candidate rows draw it from the same rows
 * rather than each restating the numbers.
 */
import { accuracySeries } from './chart-data.js';

export const accuracyLong = accuracySeries.map((point) => ({
  sizeMb: point.sizeMb,
  accuracy: point.accuracy,
  precision: point.precision,
}));
