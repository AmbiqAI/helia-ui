// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import type { Site } from '../../site';

export default function suite(site: Site): void {
  const { test, expect } = site;

  const gallery = site.path('/gallery/');

  const contrast = '.helia-hero--contrast';
  const plain = '.helia-hero:not(.helia-hero--contrast)';

  /**
   * The accent as the browser resolves it here, read by painting a probe inside
   * the hero rather than by reading the custom property back. A `color-mix()`
   * serializes one way as a property value and another as a computed color, so
   * comparing the two strings would compare two spellings of the same color.
   */
  async function accentOf(
    scope: import('@playwright/test').Locator,
  ): Promise<string> {
    return scope.evaluate((element) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--helia-product-accent)';
      element.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
  }

  test('both hero variants render on the gallery', async ({ page }) => {
    await page.goto(gallery);

    await expect(page.locator(contrast)).toHaveCount(1);
    await expect(page.locator(plain)).toHaveCount(1);

    /* The side column is what the two variants differ in: it renders only when
     something was slotted into it, so the plain example must have none. */
    await expect(page.locator(`${contrast} .helia-hero__side`)).toHaveCount(1);
    await expect(page.locator(`${plain} .helia-hero__side`)).toHaveCount(0);

    await expect(page.locator(`${contrast} .helia-hero__aside`)).toBeVisible();
    await expect(page.locator(`${contrast} .helia-hero__media`)).toBeVisible();
  });

  test('the emphasized word is drawn in the product accent', async ({
    page,
  }) => {
    await page.goto(gallery);

    for (const selector of [contrast, plain]) {
      const hero = page.locator(selector);
      const word = hero.locator('.helia-hero__headline em');
      await expect(word).toBeVisible();

      const accent = await accentOf(hero);
      await expect(word).toHaveCSS('color', accent);

      /* An accent that has collapsed onto the headline's own ink is the token
       not resolving, which the equality above would still pass. */
      const headline = await hero
        .locator('.helia-hero__headline')
        .evaluate((element) => getComputedStyle(element).color);
      expect(accent).not.toBe(headline);
    }
  });

  test('the summary slot carries markup the prop could not', async ({
    page,
  }) => {
    await page.goto(gallery);

    const summary = page.locator(`${plain} .helia-hero__summary`);
    await expect(summary).toHaveCount(1);
    await expect(summary.locator('strong')).toBeVisible();
    await expect(summary.locator('code')).toBeVisible();

    /* The prop still renders the sentence it was given, as a paragraph. */
    const propSummary = page.locator(`${contrast} p.helia-hero__summary`);
    await expect(propSummary).toHaveCount(1);
    await expect(propSummary.locator('strong')).toHaveCount(0);
  });

  /*
   * The MDX trap the examples are written around: a headline that is bare text
   * takes the line after it into its own paragraph, and the action inside that
   * paragraph is no longer a child Astro can read a `slot` off.
   */
  test('every action is in the actions row rather than the headline', async ({
    page,
  }) => {
    await page.goto(gallery);

    for (const [selector, count] of [
      [contrast, 3],
      [plain, 2],
    ] as const) {
      const hero = page.locator(selector);
      await expect(hero.locator('.helia-hero__headline a')).toHaveCount(0);
      await expect(hero.locator('.helia-hero__headline p')).toHaveCount(0);
      await expect(hero.locator('.helia-hero__actions > a')).toHaveCount(count);
      await expect(
        hero.locator('.helia-hero__actions > a').first(),
      ).toBeVisible();
    }
  });

  test('the side column stacks under the lede on a narrow viewport', async ({
    page,
  }) => {
    await page.goto(gallery);

    const lede = page.locator(`${contrast} .helia-hero__lede`);
    const side = page.locator(`${contrast} .helia-hero__side`);

    await page.setViewportSize({ width: 1280, height: 900 });
    const wideLede = await lede.boundingBox();
    const wideSide = await side.boundingBox();
    expect(wideLede, 'the lede is laid out').not.toBeNull();
    expect(wideSide, 'the side column is laid out').not.toBeNull();
    expect(wideSide!.x).toBeGreaterThan(wideLede!.x + wideLede!.width - 1);

    await page.setViewportSize({ width: 700, height: 900 });
    const narrowLede = await lede.boundingBox();
    const narrowSide = await side.boundingBox();
    expect(narrowSide!.y).toBeGreaterThanOrEqual(
      narrowLede!.y + narrowLede!.height - 1,
    );
    expect(Math.abs(narrowSide!.x - narrowLede!.x)).toBeLessThanOrEqual(1);
  });

  test('product eyebrow icon replaces the decorative dot', async ({ page }) => {
    await page.goto(site.path('/landing/'));
    const label = page.locator('.helia-hero__eyebrow--icon');
    await expect(label).toHaveText('Official product mark');
    const image = label.locator('img');
    await expect(image).toHaveAttribute('alt', '');
    expect(
      await image.evaluate(
        (element: HTMLImageElement) =>
          element.complete && element.naturalWidth > 0,
      ),
    ).toBe(true);
    expect(
      await label.evaluate(
        (element) => getComputedStyle(element, '::before').content,
      ),
    ).toBe('none');
  });

  test('buttons separate labels from trailing icons', async ({ page }) => {
    await page.goto(site.path('/starlight-plugin/hero-page/'));
    const button = page.locator('.helia-hero__actions .helia-button').first();
    expect(
      await button.evaluate((element) =>
        parseFloat(getComputedStyle(element).columnGap),
      ),
    ).toBeGreaterThanOrEqual(8);
  });

  for (const theme of ['light', 'dark']) {
    test(`brand eyebrows follow the responsive identity scale in ${theme}`, async ({
      page,
    }) => {
      await page.goto(site.path('/landing/'));
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      const brand = page.locator('.helia-hero__brand');
      for (const [width, fontSize] of [
        [390, 28],
        [1280, 38.4],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        const dimensions = await brand.evaluate((element) => ({
          fontSize: parseFloat(getComputedStyle(element).fontSize),
          iconWidth: element.querySelector('img')!.getBoundingClientRect()
            .width,
          iconHeight: element.querySelector('img')!.getBoundingClientRect()
            .height,
          scrollWidth: element.scrollWidth,
          width: element.getBoundingClientRect().width,
        }));
        expect(dimensions.fontSize).toBeCloseTo(fontSize, 1);
        expect(dimensions.iconWidth).toBe(32);
        expect(dimensions.iconHeight).toBe(32);
        expect(dimensions.scrollWidth).toBeLessThanOrEqual(
          Math.ceil(dimensions.width),
        );
      }
      await page.goto(gallery);
      const label = page.locator(`${contrast} .helia-hero__eyebrow`);
      await expect(label).not.toHaveClass(/helia-hero__brand/);
      expect(
        await label.evaluate((element) =>
          parseFloat(getComputedStyle(element).fontSize),
        ),
      ).toBeLessThan(20);
    });
  }
}
