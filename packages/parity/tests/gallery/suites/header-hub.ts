// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * `header.hub`: the link back to the Dev Hub, at the end of the bar above the
 * collapse point and at the end of the menu below it. This site sets the
 * option; the unconfigured case is asserted at the option, in
 * scripts/header-hub.test.mjs. See AmbiqAI/helia-ui#98.
 */
import type { Site } from '../../site';

export default function suite(site: Site): void {
  const { test, expect } = site;

  const base = site.base;
  const hub = 'https://ambiqai.github.io/helia-developer-hub/';

  for (const width of [375, 1440]) {
    for (const theme of ['light', 'dark'] as const) {
      test(`configured title prefix keeps the complete link name at ${width} in ${theme}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(site.path('/gallery/'));
        await page.evaluate(
          (value) => (document.documentElement.dataset.theme = value),
          theme,
        );
        const title = page.getByRole('link', { name: 'helia-ui', exact: true });
        await expect(title).toBeVisible();
        await expect(title).toHaveText('helia-ui');
        const prefix = title.locator('.helia-site-header__prefix');
        await expect(prefix).toHaveText('helia');
        const weights = await title.evaluate((node) => ({
          title: Number(getComputedStyle(node).fontWeight),
          prefix: Number(
            getComputedStyle(node.querySelector('.helia-site-header__prefix')!)
              .fontWeight,
          ),
        }));
        expect(weights.prefix).toBeLessThan(weights.title);
      });
    }
  }

  test('the bar carries the outlined hub destination', async ({ page }) => {
    await page.goto(site.path('/gallery/'));

    const link = page.locator('.helia-site-header__hub');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', hub);
    await expect(link).toHaveText('HELIA HUB');
    await expect(link.locator('svg')).toHaveCount(0);
    const colors = await link.evaluate((node) => ({
      color: getComputedStyle(node).color,
      border: getComputedStyle(node).borderTopColor,
    }));
    expect(colors.color).toBe(colors.border);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test('the bar gives the link to the menu', async ({ page }) => {
      await page.goto(site.path('/gallery/'));

      /* No room for it beside the name and the button at this width. */
      await expect(page.locator('.helia-site-header__hub')).toBeHidden();

      const menuLink = page.locator('#starlight__sidebar .helia-sidebar-hub');
      await expect(menuLink).toBeHidden();

      await page.locator('[data-helia-sidebar-toggle]').click();
      await expect(menuLink).toBeVisible();
      await expect(menuLink).toHaveAttribute('href', hub);
      await expect(menuLink).toHaveText('HELIA HUB');
    });
  });

  test('hub stays in the bar after sections become a dropdown', async ({
    page,
  }) => {
    const hubLink = page.locator('.helia-site-header__hub');
    const dropdown = page.locator('.helia-section-dropdown');
    for (const width of [800, 672]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(site.path('/gallery/'));
      await expect(page.locator('.helia-site-header__nav')).toBeHidden();
      await expect(dropdown).toBeVisible();
      await expect(hubLink).toBeVisible();
      await expect(
        page.locator('#starlight__sidebar .helia-sidebar-hub'),
      ).toBeHidden();
      const dropdownBox = await dropdown.boundingBox();
      const hubBox = await hubLink.boundingBox();
      expect(dropdownBox!.x + dropdownBox!.width).toBeLessThan(hubBox!.x);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }

    await page.setViewportSize({ width: 671, height: 900 });
    await expect(hubLink).toBeHidden();
    await page.locator('[data-helia-sidebar-toggle]').click();
    await expect(
      page.locator('#starlight__sidebar .helia-sidebar-hub'),
    ).toBeVisible();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`desktop hub aligns with navigation in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1218, height: 900 });
      await page.goto(site.path('/'));
      await page.evaluate(
        (theme) => (document.documentElement.dataset.theme = theme),
        theme,
      );
      const link = page.locator('.helia-site-header__hub');
      const nav = page.locator('.helia-site-header__nav > a').first();
      const box = await link.boundingBox();
      const neighbor = await nav.boundingBox();
      expect(Math.abs(box!.height - neighbor!.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(box!.y - neighbor!.y)).toBeLessThanOrEqual(1);
      expect(box!.height).toBeGreaterThanOrEqual(24);
      await page.keyboard.press('Tab');
      await link.focus();
      await expect(link).toHaveCSS('outline-style', 'solid');
    });

    test(`mobile hub retains its larger target in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 900 });
      await page.goto(site.path('/'));
      await page.evaluate(
        (theme) => (document.documentElement.dataset.theme = theme),
        theme,
      );
      await page.locator('[data-helia-sidebar-toggle]').click();
      const link = page.locator('.helia-sidebar-hub');
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    });
  }

  test('theme controls agree between the header and mobile navigation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(site.path('/gallery/'));
    const trigger = page.locator('.helia-site-header [data-theme-trigger]');
    await trigger.click();
    await page
      .locator('.helia-site-header [data-theme-choice="light"]')
      .click();
    await page.locator('[data-helia-sidebar-toggle]').click();
    const sidebar = page.locator('#starlight__sidebar [data-theme-trigger]');
    await expect(sidebar).toHaveAttribute(
      'aria-label',
      'Color theme: light. Choose color theme',
    );
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`hub remains reachable in the no-sidebar layout on a phone in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(site.path('/gallery/'));
      await page.evaluate(() => {
        document.documentElement.removeAttribute('data-has-sidebar');
        document.querySelector('#starlight__sidebar')?.remove();
        document.querySelector('[data-helia-sidebar-toggle]')?.remove();
      });
      await page.evaluate(
        (value) => (document.documentElement.dataset.theme = value),
        theme,
      );
      await expect(page.locator('[data-helia-sidebar-toggle]')).toHaveCount(0);
      await page.locator('[data-helia-section-dropdown] summary').click();
      const link = page
        .locator('[data-helia-section-dropdown]')
        .getByRole('link', { name: 'HELIA AI DEV Hub' });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', hub);
      await expect(link.locator('svg[aria-hidden="true"]')).toBeVisible();
      await link.focus();
      await expect(link).toBeFocused();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(375);
    });
  }
}
