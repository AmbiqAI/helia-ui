// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
// Generated from the JSDoc in the module beside it by `pnpm run declarations`.
/**
 * The reading text of a slot a part has already rendered.
 *
 * A part reads its own children back as HTML, because that is the only form
 * Astro hands it, and a sidecar carries text. What the page hides from a
 * screen reader it hides from an agent too, which is what keeps `LinkCard`'s
 * motion cue out of a card's title.
 *
 * @param {string} html
 * @returns {string}
 */
export function renditionText(html: string): string;
/**
 * What a sidecar stands for, which is what the splice matches it on.
 *
 * @typedef {'terminal' | 'link-card' | 'card' | 'button' | 'reference-browser'} RenditionKind
 */
export const RENDITION_ATTRIBUTE: "data-helia-rendition";
export function stripBlockControl(value: string): string;
export function stripControl(value: string): string;
export function linkText(value: string): string;
export function escapeMarkup(value: string): string;
export function linkTarget(value: string): string;
export function codeFence(body: string, language?: string): string;
export function linkItem(title: string, href: string, description?: string): string;
export function inlineLink(label: string, href: string): string;
export function escapeRendition(markdown: string): string;
export function unescapeRendition(raw: string): string;
export function renditionAttributes(kind: RenditionKind): {
    type: string;
    "data-helia-rendition": RenditionKind;
    'data-pagefind-ignore': boolean;
};
/**
 * What a sidecar stands for, which is what the splice matches it on.
 */
export type RenditionKind = "terminal" | "link-card" | "card" | "button" | "reference-browser";
