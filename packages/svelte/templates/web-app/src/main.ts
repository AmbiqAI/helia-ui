// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The app is one Svelte component mounted into index.html's #app: no router,
 * no server rendering. Everything it uses (`navigator.usb`,
 * `navigator.bluetooth`, `localStorage`, the Worker) is in the browser anyway.
 */
import './app.css';

import { mount } from 'svelte';

import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('index.html has no #app element');

mount(App, { target });
