// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { cn } from 'cn';
import { createTV } from 'tailwind-variants/lite';

export { cn };

export const tv = createTV({ twMerge: (classes) => cn(classes) });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any }
  ? Omit<T, 'children'>
  : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & {
  ref?: U | null;
};
