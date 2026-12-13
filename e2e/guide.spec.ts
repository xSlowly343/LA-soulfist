import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';
const ALLOW_OFFLINE_FONTS = process.env.ALLOW_OFFLINE_FONTS === '1';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
const EXTRA_SCREENSHOT_DIR = process.env.EXTRA_SCREENSHOT_DIR || '';

interface RuntimeCollectors {
  pageErrors: string[];
  consoleErrors: string[];
  httpErrors: string[];
  failedRequests: string[];
  assertClean: (label: string) => void;
}

function isGoogleFontUrl(url: string): boolean {
  return /^https:\/\/fonts\.(googleapis|gstatic)\.com\//i.test(url);
}

/**
 * Zero-tolerance runtime error collector (adapted from go-playwright § 2 + Hallmark).
 * Attaches listeners before navigation so no uncaught error, console.error,
 * failed network request, or HTTP >= 400 response slips past silently.
 */
function attachZeroToleranceCollectors(page: Page): RuntimeCollectors {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const httpErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (ALLOW_OFFLINE_FONTS && /fonts\.(googleapis|gstatic)\.com|ERR_FAILED|ERR_NAME_NOT_RESOLVED/i.test(text)) {
        return;
      }
      consoleErrors.push(text);
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      if (ALLOW_OFFLINE_FONTS && isGoogleFontUrl(res.url())) return;
      httpErrors.push(`HTTP ${res.status()} ${res.url()}`);
    }
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    if (ALLOW_OFFLINE_FONTS && isGoogleFontUrl(url)) return;
    const reason = req.failure()?.errorText ?? 'unknown';
    // Ignore aborted requests triggered only during intentional navigation teardown
    if (reason === 'net::ERR_ABORTED') return;
    failedRequests.push(`${url} (${reason})`);
  });

  return {
    pageErrors,
    consoleErrors,
    httpErrors,
    failedRequests,
    assertClean(label: string) {
      expect(pageErrors, `[${label}] uncaught pageerror`).toEqual([]);
      expect(consoleErrors, `[${label}] console.error`).toEqual([]);
      expect(httpErrors, `[${label}] HTTP >= 400 responses`).toEqual([]);
      expect(failedRequests, `[${label}] failed requests`).toEqual([]);
    },
  };
}

/**
 * Condition-based readiness helper (zero waitForTimeout hacks).
 * Waits for manifest icons, font settlement, and two animation frames.
 */
async function waitForStableApp(page: Page): Promise<void> {
  await expect(page.locator('#hero-title')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('img[src*="icons/"]').first()).toBeVisible({ timeout: 10_000 });
  await page.evaluate(async () => {
    if (document.fonts) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 4000)),
      ]);
    }
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

/**
 * Scrolls cleanly through the full document so all RevealSection blocks settle
 * and all `loading="lazy"` game icons finish decoding.
 */
async function revealAndLoadAllImages(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Force all lazy images to eager so below-the-fold icons decode deterministically
    for (const img of Array.from(document.images)) {
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }
    }

    const totalHeight = document.documentElement.scrollHeight;
    const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
    for (let y = 0; y <= totalHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    window.scrollTo({ top: totalHeight, behavior: 'instant' as ScrollBehavior });
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    await Promise.all(
      Array.from(document.images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 5000);
        });
      }),
    );

    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

async function openIsolatedContext(
  browser: Browser,
  options: { width: number; height: number; hasTouch?: boolean },
): Promise<{ context: BrowserContext; page: Page; collectors: RuntimeCollectors }> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    hasTouch: options.hasTouch ?? false,
    locale: 'ru-RU',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const collectors = attachZeroToleranceCollectors(page);
  return { context, page, collectors };
}

test.describe('Lost Ark RU Soulfist Interactive Raid Guide — E2E & Hallmark Verification', () => {
  test('1. Zero broken images (art + all icons) and zero NaN across RS and SA builds', async ({
    browser,
  }) => {
    const buildsToAudit = [
      { hash: '#rs-111', expectedSpec: 'rs' },
      { hash: '#rs-333', expectedSpec: 'rs' },
      { hash: '#eo-111', expectedSpec: 'eo' },
      { hash: '#eo-333', expectedSpec: 'eo' },
    ] as const;

    for (const item of buildsToAudit) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1280,
        height: 800,
      });

      try {
        await page.goto(`${BASE_URL}/${item.hash}`, { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-spec', item.expectedSpec);
        await waitForStableApp(page);
        await revealAndLoadAllImages(page);

        // Also visit all 3 Ark Passive branches so every branch's Ark icons load & get audited
        const arkSection = page.locator('#ark-passive');
        for (const branchLabel of ['Экспансия', 'Становление', 'Прогресс']) {
          await arkSection.getByRole('tab', { name: new RegExp(branchLabel) }).click();
          await revealAndLoadAllImages(page);
        }

        const audit = await page.evaluate(() => {
          const imgs = Array.from(document.images);
          const broken = imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || img.src);

          const hasHeroArt = imgs.some((img) => img.src.includes('hero-soulfist'));
          const hasStanceRs = imgs.some((img) => img.src.includes('stance-rs'));
          const hasStanceEo = imgs.some((img) => img.src.includes('stance-eo'));

          const bodyText = document.body.innerText;
          const hasNaN = /\bNaN\b/.test(bodyText);
          const hasInfinity = /\bInfinity\b/.test(bodyText);

          return {
            totalImages: imgs.length,
            broken,
            hasHeroArt,
            hasStanceRs,
            hasStanceEo,
            hasNaN,
            hasInfinity,
          };
        });

        expect(audit.totalImages, `[${item.hash}] should render full icon set`).toBeGreaterThanOrEqual(
          25,
        );
        expect(audit.hasHeroArt, `[${item.hash}] hero key art missing`).toBe(true);
        expect(audit.hasStanceRs, `[${item.hash}] RS stance banner missing`).toBe(true);
        expect(audit.hasStanceEo, `[${item.hash}] EO/SA stance banner missing`).toBe(true);
        expect(audit.broken, `[${item.hash}] broken images detected`).toEqual([]);
        expect(audit.hasNaN, `[${item.hash}] NaN found in rendered DOM`).toBe(false);
        expect(audit.hasInfinity, `[${item.hash}] Infinity found in rendered DOM`).toBe(false);

        collectors.assertClean(item.hash);
      } finally {
        await context.close();
      }
    }
  });

  test('2. Zero horizontal overflow & layout checks across 320/375/768/1280/1440/1920px in RS and SA', async ({
    browser,
  }) => {
    const viewports = [
      { name: '320px', width: 320, height: 640, hasTouch: true },
      { name: '375px', width: 375, height: 812, hasTouch: true },
      { name: '768px', width: 768, height: 1024, hasTouch: true },
      { name: '1280px', width: 1280, height: 800, hasTouch: false },
      { name: '1440px', width: 1440, height: 900, hasTouch: false },
      { name: '1920px', width: 1920, height: 1080, hasTouch: false },
    ] as const;

    for (const spec of ['rs', 'eo'] as const) {
      for (const vp of viewports) {
        const { context, page, collectors } = await openIsolatedContext(browser, vp);
        try {
          await page.goto(`${BASE_URL}/#${spec}-111`, { waitUntil: 'networkidle' });
          await expect(page.locator('html')).toHaveAttribute('data-spec', spec);
          await waitForStableApp(page);

          const layout = await page.evaluate(() => {
            const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
            const scrollWidth = document.documentElement.scrollWidth;
            const innerWidth = window.innerWidth;

            const h1Rect = document.querySelector('h1')?.getBoundingClientRect();
            const stanceListRect = document
              .querySelector('[aria-label="Выбор классовой стойки Ки-мастера"]')
              ?.getBoundingClientRect();

            // Check desktop header nav links never wrap to 2 lines (Hallmark Gate 49a)
            const wrappedDesktopNav = Array.from(
              document.querySelectorAll('header nav a'),
            )
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return false;
                const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
                return r.height > lh * 1.9;
              })
              .map((el) => el.textContent?.trim() ?? '');

            // Check ultrawide max-width cap on main sections (Hallmark Gate 44d)
            const firstSection = document.querySelector('#cores');
            const sectionWidth = firstSection?.getBoundingClientRect().width ?? 0;

            return {
              overflow,
              scrollWidth,
              innerWidth,
              h1Bottom: h1Rect?.bottom ?? 0,
              stanceBottom: stanceListRect?.bottom ?? 0,
              wrappedDesktopNav,
              sectionWidth,
            };
          });

          expect(
            layout.overflow,
            `[${spec}/${vp.name}] Horizontal overflow: scrollWidth=${layout.scrollWidth} > innerWidth=${layout.innerWidth}`,
          ).toBe(false);

          if (vp.width >= 1280) {
            expect(
              layout.wrappedDesktopNav,
              `[${spec}/${vp.name}] Wrapped desktop nav links`,
            ).toEqual([]);
          }

          if (vp.width === 1280) {
            expect(
              layout.h1Bottom,
              `[${spec}/1280px] h1 crosses 1280x800 fold`,
            ).toBeLessThanOrEqual(800);
            expect(
              layout.stanceBottom,
              `[${spec}/1280px] stance switcher crosses 1280x800 fold`,
            ).toBeLessThanOrEqual(800);
          }

          if (vp.width === 1920) {
            expect(
              layout.sectionWidth,
              `[${spec}/1920px] container exceeded ultrawide cap`,
            ).toBeLessThanOrEqual(1520);
          }

          collectors.assertClean(`${spec}/${vp.name}`);
        } finally {
          await context.close();
        }
      }
    }
  });

  test('3. Hallmark runtime DOM audit (spec accent switch, no blur/text-clip, fonts, semantics, focus ring)', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const rsAudit = await page.evaluate(() => {
        const html = document.documentElement;
        const lang = html.getAttribute('lang');
        const h1Count = document.querySelectorAll('h1').length;
        const landmarks = {
          header: Boolean(document.querySelector('header')),
          nav: Boolean(document.querySelector('nav')),
          main: Boolean(document.querySelector('main#main')),
          footer: Boolean(document.querySelector('footer')),
          skipLink: Boolean(document.querySelector('a.skip-link[href="#main"]')),
        };

        const rsAccent = getComputedStyle(html).getPropertyValue('--color-accent').trim();
        const rsPaper = getComputedStyle(html).getPropertyValue('--color-paper').trim();

        const blurViolations: string[] = [];
        const clipTextViolations: string[] = [];
        const pureBlackWhiteViolations: string[] = [];

        for (const el of Array.from(document.querySelectorAll('*'))) {
          const style = getComputedStyle(el);
          const bf = style.backdropFilter || '';
          if (bf && bf !== 'none' && /blur/i.test(bf)) {
            blurViolations.push(`${el.tagName}.${el.className}: ${bf}`);
          }
          const bgClip = style.backgroundClip || style.webkitBackgroundClip || '';
          if (bgClip === 'text') {
            clipTextViolations.push(`${el.tagName}.${el.className}`);
          }
          if (style.color === 'rgb(255, 255, 255)' || style.backgroundColor === 'rgb(0, 0, 0)') {
            pureBlackWhiteViolations.push(`${el.tagName}: color=${style.color} bg=${style.backgroundColor}`);
          }
        }

        const loadedFonts = Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/^["']|["']$/g, ''));

        // Check for consecutive stacked dividers (visual polish check)
        const dividers = Array.from(document.querySelectorAll('.anikka-divider')).map((el) =>
          Math.round(el.getBoundingClientRect().top),
        );
        const stackedDividers: Array<[number, number]> = [];
        for (let i = 1; i < dividers.length; i += 1) {
          if (Math.abs(dividers[i] - dividers[i - 1]) < 120) {
            stackedDividers.push([dividers[i - 1], dividers[i]]);
          }
        }

        return {
          lang,
          h1Count,
          landmarks,
          rsAccent,
          rsPaper,
          blurViolations,
          clipTextViolations,
          pureBlackWhiteViolations,
          loadedFonts: Array.from(new Set(loadedFonts)),
          stackedDividers,
        };
      });

      expect(rsAudit.lang).toBe('ru');
      expect(rsAudit.h1Count).toBe(1);
      expect(rsAudit.landmarks).toEqual({
        header: true,
        nav: true,
        main: true,
        footer: true,
        skipLink: true,
      });
      expect(rsAudit.blurViolations, 'Hallmark violation: backdrop-filter blur detected').toEqual([]);
      expect(
        rsAudit.clipTextViolations,
        'Hallmark violation: background-clip: text detected',
      ).toEqual([]);
      expect(
        rsAudit.pureBlackWhiteViolations,
        'Hallmark Gate 7a/7b: pure #000 or #fff detected',
      ).toEqual([]);
      expect(
        rsAudit.stackedDividers,
        'Duplicate consecutive .anikka-divider elements stacked within 120px',
      ).toEqual([]);

      if (!ALLOW_OFFLINE_FONTS) {
        expect(rsAudit.loadedFonts).toEqual(
          expect.arrayContaining(['Alegreya', 'Golos Text', 'JetBrains Mono']),
        );
      }

      // Switch to SA (eo) and verify CSS custom properties switch dynamically
      await page.locator('#stance-tab-eo').click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');

      const eoTokens = await page.evaluate(() => {
        const html = document.documentElement;
        return {
          eoAccent: getComputedStyle(html).getPropertyValue('--color-accent').trim(),
          eoPaper: getComputedStyle(html).getPropertyValue('--color-paper').trim(),
        };
      });

      expect(eoTokens.eoAccent).not.toBe(rsAudit.rsAccent);
      expect(eoTokens.eoPaper).not.toBe(rsAudit.rsPaper);

      // Verify keyboard Tab focus-visible outline
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focusCheck = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active) return null;
        const style = getComputedStyle(active);
        return {
          tag: active.tagName,
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth) || 0,
        };
      });
      expect(focusCheck).not.toBeNull();
      expect(focusCheck?.outlineStyle).not.toBe('none');
      expect(focusCheck?.outlineWidth ?? 0).toBeGreaterThanOrEqual(2);

      collectors.assertClean('hallmark-runtime-audit');
    } finally {
      await context.close();
    }
  });

  test('4. Spec/Core switcher + URL hash sync + RU/RU+EN toggle + Glossary modal', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Default is #rs-111
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'rs');
      await expect.poll(() => new URL(page.url()).hash).toBe('#rs-111');

      // Switch to SA (eo) and core 333
      await page.locator('#stance-tab-eo').click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-111');

      const coreTablist = page.getByRole('tablist', {
        name: 'Выбор набора ядер Созвездий А.Р.К.',
      });
      await coreTablist.getByRole('tab', { name: '333' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-333');
      await expect(page).toHaveTitle(/Путь Отрешения.*Ядра 333/);

      // Switch back to RS and Base
      await page.locator('#stance-tab-rs').click();
      await coreTablist.getByRole('tab', { name: 'База' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#rs-base');

      // RU / RU+EN terminology toggle
      const langToggle = page.getByRole('button', {
        name: 'Переключить отображение английских терминов',
      });
      await expect(langToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(langToggle).toContainText('RU');
      await langToggle.click();
      await expect(langToggle).toHaveAttribute('aria-pressed', 'true');
      await expect(langToggle).toContainText('RU+EN');
      await expect(page.locator('#stance-tab-rs')).toContainText('Robust Spirit');
      await expect(page.locator('#stance-tab-eo')).toContainText('Supreme Art');

      // Glossary modal open, search, and Escape close
      await page.locator('header').getByRole('button', { name: 'Словарь' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      const searchInput = dialog.getByLabel(
        'Поиск по русскому, английскому или сленговому названию',
      );
      await searchInput.fill('Шэнь');
      await expect(dialog.getByRole('status')).toContainText(/Найдено терминов: [1-9]/);
      await expect(dialog).toContainText(/Шэнь/i);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      collectors.assertClean('spec-core-lang-glossary');
    } finally {
      await context.close();
    }
  });

  test('5. CoreComparisonMatrix: scope toggle, metric sort, and one-click build activation', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const matrix = page.locator('#cores');
      await matrix.scrollIntoViewIfNeeded();

      // Default scope = Текущий спек (4 rows)
      await expect(matrix.locator('article')).toHaveCount(4);

      // Switch to Все 8 сборок
      await matrix.getByRole('tab', { name: 'Все 8 сборок' }).click();
      await expect(matrix.locator('article')).toHaveCount(8);

      // Sort by Бурст then Сложность
      const burstSortBtn = matrix.getByRole('button', { name: 'Бурст' });
      await burstSortBtn.click();
      await expect(burstSortBtn).toHaveAttribute('aria-pressed', 'true');

      const firstBurstTitle = await matrix.locator('article h3').first().innerText();
      expect(firstBurstTitle.length).toBeGreaterThan(2);

      const diffSortBtn = matrix.getByRole('button', { name: 'Сложность' });
      await diffSortBtn.click();
      await expect(diffSortBtn).toHaveAttribute('aria-pressed', 'true');

      // Click a build from the opposite spec to activate it
      const eoRow = matrix.locator('article').filter({ hasText: 'Путь Отрешения' }).first();
      await eoRow.getByRole('button', { name: 'Выбрать сборку' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(page.url()).hash).toMatch(/^#eo-/);

      collectors.assertClean('core-comparison-matrix');
    } finally {
      await context.close();
    }
  });

  test('6. SkillsGemsSection: filter pills, tripod & rune inspector open and Escape close', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const skills = page.locator('#skills');
      await skills.scrollIntoViewIfNeeded();

      const totalCards = await skills.locator('article').count();
      expect(totalCards).toBeGreaterThanOrEqual(8);

      // Filter by Контратака -> fewer cards
      const counterBtn = skills.getByRole('button', { name: /^Контратака/ });
      await counterBtn.click();
      await expect(counterBtn).toHaveAttribute('aria-pressed', 'true');
      const counterCount = await skills.locator('article').count();
      expect(counterCount).toBeGreaterThanOrEqual(1);
      expect(counterCount).toBeLessThan(totalCards);

      // Reset to Все
      await skills.getByRole('button', { name: /^Все/ }).click();
      await expect(skills.locator('article')).toHaveCount(totalCards);

      // Open tripod inspector on first skill card, then close via Escape
      const firstSkill = skills.locator('article').first();
      const firstTripodBtn = firstSkill.locator('button[aria-expanded]').first();
      await firstTripodBtn.click();
      await expect(firstTripodBtn).toHaveAttribute('aria-expanded', 'true');
      const tripodRegion = firstSkill.getByRole('region', { name: /Подробности трипода/ });
      await expect(tripodRegion).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(tripodRegion).toBeHidden();
      await expect(firstTripodBtn).toHaveAttribute('aria-expanded', 'false');

      // Open rune inspector on first skill card that has a rune button, then close via Escape
      const runeBtn = firstSkill.locator('button[aria-expanded]').last();
      await runeBtn.click();
      await expect(runeBtn).toHaveAttribute('aria-expanded', 'true');
      const runeRegion = firstSkill.getByRole('region', { name: /Подробности руны/ });
      await expect(runeRegion).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(runeRegion).toBeHidden();

      collectors.assertClean('skills-gems-section');
    } finally {
      await context.close();
    }
  });

  test('7. ArkPassiveSection & ArkGridSection: branch switching, node selection, cores & threshold tabs', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Ark Passive: switch Evolution / Enlightenment / Leap and click nodes
      const arkPassive = page.locator('#ark-passive');
      await arkPassive.scrollIntoViewIfNeeded();
      const inspector = arkPassive.locator(
        'aside[aria-label="Инспектор выбранного узла Системы А.Р.К."]',
      );

      for (const branch of ['Экспансия', 'Прогресс', 'Становление']) {
        const tab = arkPassive.getByRole('tab', { name: new RegExp(branch) });
        await tab.click();
        await expect(tab).toHaveAttribute('aria-selected', 'true');

        const nodeButtons = arkPassive.locator('[role="tabpanel"] [role="button"][aria-pressed]');
        const nodeCount = await nodeButtons.count();
        expect(nodeCount).toBeGreaterThanOrEqual(2);

        const targetNode = nodeButtons.nth(1);
        const nodeLabel = (await targetNode.locator('span').first().innerText()).trim();
        await targetNode.click();
        await expect(targetNode).toHaveAttribute('aria-pressed', 'true');
        await expect(inspector.locator('h3')).toContainText(nodeLabel);
      }

      // Ark Grid: click Order & Chaos cores and 10P/14P/17P/18-20P threshold tabs
      const arkGrid = page.locator('#ark-grid');
      await arkGrid.scrollIntoViewIfNeeded();
      const coreInspector = arkGrid.locator(
        'aside[aria-label="Детали выбранного ядра Созвездий А.Р.К."]',
      );

      const coreSockets = arkGrid.locator('[role="button"][aria-pressed]');
      const coreCount = await coreSockets.count();
      expect(coreCount).toBeGreaterThanOrEqual(4); // Order + Chaos cores

      // Select second Order core and verify inspector updates
      const secondCore = coreSockets.nth(1);
      await secondCore.click();
      await expect(secondCore).toHaveAttribute('aria-pressed', 'true');
      await expect(coreInspector.locator('h3')).toBeVisible();

      // Click threshold tabs (10P, 14P, 17P, 18–20P if present, Все пороги)
      const thresholdGroup = coreInspector.getByRole('group', {
        name: 'Симуляция порога очков Рунитов',
      });
      await expect(thresholdGroup).toBeVisible();
      const thresholdButtons = thresholdGroup.getByRole('button');
      const thresholdCount = await thresholdButtons.count();
      expect(thresholdCount).toBeGreaterThanOrEqual(4);

      for (let i = 1; i < thresholdCount; i += 1) {
        const btn = thresholdButtons.nth(i);
        await btn.click();
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
      }

      // Click a Chaos core (last socket)
      const chaosCore = coreSockets.last();
      await chaosCore.click();
      await expect(chaosCore).toHaveAttribute('aria-pressed', 'true');
      await expect(coreInspector).toContainText('Ядро Хаоса');

      collectors.assertClean('ark-passive-and-grid');
    } finally {
      await context.close();
    }
  });

  test('8. HypeRotationSimulator (RS Force/Exhaustion + SA Shen Z-finishers + Rotation Timeline)', async ({
    browser,
  }) => {
    // Part A: RS Hype 3 200s Simulator & Rotation Timeline
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);

      const rotSection = rsRun.page.locator('#rotations');
      await rotSection.scrollIntoViewIfNeeded();

      // Verify 200.0s initial budget -> cast Force skill (-20s) -> budget drops
      const hypeBox = rotSection.locator('#hype');
      await expect(hypeBox).toContainText('200.0 с / 200.0 с');
      await hypeBox.getByRole('button', { name: /Умение Силы/ }).click();
      await expect(hypeBox).toContainText('178.6 с / 200.0 с');

      // RS 333 Triple Flash (+3s) refund
      await hypeBox.getByRole('button', { name: 'Тройная вспышка (+3 с)' }).click();
      await expect(hypeBox).toContainText('181.6 с / 200.0 с');

      // Enter Exhaustion (X) -> Martial Art (-3.5%) reduces 50.0s -> 48.3s
      await hypeBox.getByRole('button', { name: 'Усталость (X)' }).click();
      await expect(hypeBox).toContainText('50.0 с / 50.0 с');
      await hypeBox.getByRole('button', { name: /Обычное \(−3\.5%\)/ }).click();
      await expect(hypeBox).toContainText('48.3 с / 50.0 с');

      // Rotation Timeline Player: Play/Pause, Next, ArrowRight scrub
      const playBtn = rotSection.getByRole('button', { name: 'Запуск' });
      await playBtn.click();
      const pauseBtn = rotSection.getByRole('button', { name: 'Пауза' });
      await expect(pauseBtn).toBeVisible();
      await pauseBtn.click();
      await expect(playBtn).toBeVisible();

      // Reset to step 1, click Next -> Step 2, then ArrowRight -> Step 3
      await rotSection.getByRole('button', { name: 'Сбросить ротацию к началу' }).click();
      await expect(rotSection).toContainText(/Шаг 1 из/);
      await rotSection.getByRole('button', { name: 'Следующий шаг ротации' }).click();
      await expect(rotSection).toContainText(/Шаг 2 из/);

      const timelineRegion = rotSection.getByRole('region', { name: /Шкала ротации/ });
      await timelineRegion.focus();
      await rsRun.page.keyboard.press('ArrowRight');
      await expect(rotSection).toContainText(/Шаг 3 из/);
      await rsRun.page.keyboard.press('ArrowLeft');
      await expect(rotSection).toContainText(/Шаг 2 из/);

      rsRun.collectors.assertClean('hype-simulator-rs');
    } finally {
      await rsRun.context.close();
    }

    // Part B: SA (eo) Shen Gauge & 1/2/3-star Z-finishers
    const saRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await saRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(saRun.page);

      const rotSection = saRun.page.locator('#rotations');
      await rotSection.scrollIntoViewIfNeeded();

      // Starts at 1200 / 3000 -> cast Martial Art (+520) -> 1720 / 3000
      await expect(rotSection).toContainText('1200 / 3000');
      await rotSection.getByRole('button', { name: 'Обычное (+шэнь)' }).click();
      await expect(rotSection).toContainText('1720 / 3000');

      // Fill full gauge -> 3000 / 3000 -> execute Z (I), Z (II), Z (III) sequentially
      await rotSection.getByRole('button', { name: 'Полная шкала (III)' }).click();
      await expect(rotSection).toContainText('3000 / 3000');

      await rotSection.getByRole('button', { name: 'Удар Z (I)' }).click();
      await expect(rotSection.getByRole('button', { name: 'Удар Z (II)' })).toBeVisible();

      await rotSection.getByRole('button', { name: 'Удар Z (II)' }).click();
      await expect(rotSection.getByRole('button', { name: 'Удар Z (III)' })).toBeVisible();

      await rotSection.getByRole('button', { name: 'Удар Z (III)' }).click();
      // 3-star finisher resets Shen gauge to 0 / 3000
      await expect(rotSection).toContainText('0 / 3000');
      await expect(rotSection.getByRole('button', { name: 'Накопите шэнь для Z' })).toBeDisabled();

      saRun.collectors.assertClean('shen-simulator-sa');
    } finally {
      await saRun.context.close();
    }
  });

  test('9. BreakpointCalculator: live stat/gem/synergy recalculation with zero NaN', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const calc = page.locator('#calculator');
      await calc.scrollIntoViewIfNeeded();

      const critReadout = calc.locator('div.font-tabular.text-3xl').first();
      const initialCritText = (await critReadout.innerText()).trim();

      // Increase Crit stat -> Crit % rises
      const critInput = calc.getByLabel('Смертоносность', { exact: true });
      await critInput.fill('1200');
      await expect(critReadout).not.toHaveText(initialCritText);

      // Change CD Gem level to 10 -> CooldownsPanel badge & values update
      const cdSelect = calc.getByLabel(/Предвечного огня/);
      const firstCdCell = calc.locator('table tbody tr').first().locator('td').nth(3);
      const beforeGemCd = (await firstCdCell.innerText()).trim();
      await cdSelect.selectOption('10');
      await expect(calc).toContainText('КД-камень ур. 10');
      await expect(firstCdCell).not.toHaveText(beforeGemCd);

      // Toggle party crit synergy & speed buff chips
      const synGroup = calc.getByRole('group', { name: 'Крит-синергия группы' });
      const beforeSynCrit = (await critReadout.innerText()).trim();
      await synGroup.getByRole('button', { name: '+20% (2)' }).click();
      await expect(critReadout).not.toHaveText(beforeSynCrit);

      const feastBtn = calc.getByRole('button', { name: 'Пир (+5% ск.)' });
      const wasPressed = await feastBtn.getAttribute('aria-pressed');
      await feastBtn.click();
      await expect(feastBtn).toHaveAttribute('aria-pressed', wasPressed === 'true' ? 'false' : 'true');

      // Assert zero NaN / Infinity inside calculator
      const calcText = await calc.innerText();
      expect(calcText).not.toMatch(/\bNaN\b|\bInfinity\b/);

      collectors.assertClean('breakpoint-calculator');
    } finally {
      await context.close();
    }
  });

  test('10. RaidTipsSection: category filtering', async ({ browser }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const tips = page.locator('#raid-tips');
      await tips.scrollIntoViewIfNeeded();

      const allCount = await tips.locator('article').count();
      expect(allCount).toBeGreaterThanOrEqual(4);

      const filterBar = tips.getByRole('group', {
        name: 'Фильтр рейдовых советов по категории',
      });
      const mistakesBtn = filterBar.getByRole('button', { name: /^Частые ошибки/ });
      await mistakesBtn.click();
      await expect(mistakesBtn).toHaveAttribute('aria-pressed', 'true');

      const mistakesCount = await tips.locator('article').count();
      expect(mistakesCount).toBeGreaterThanOrEqual(1);
      expect(mistakesCount).toBeLessThan(allCount);

      await filterBar.getByRole('button', { name: /^Все/ }).click();
      await expect(tips.locator('article')).toHaveCount(allCount);

      collectors.assertClean('raid-tips');
    } finally {
      await context.close();
    }
  });

  test('11. Visual Screenshot Capture for Art Direction Inspection (1280x800 & 375x812)', async ({
    browser,
  }) => {
    test.skip(!SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture visual verification screenshots');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (EXTRA_SCREENSHOT_DIR) {
      fs.mkdirSync(EXTRA_SCREENSHOT_DIR, { recursive: true });
    }

    // 1. RS Hero 1280x800 + Ark/Cores + Simulator/Calc (+ optional extra section views)
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);
      await revealAndLoadAllImages(rsRun.page);

      await rsRun.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'rs-hero-1280x800.png'),
        fullPage: false,
      });

      // Scroll cleanly to #ark-grid heading (offset for sticky nav + breathing room)
      await rsRun.page.evaluate(() => {
        const el = document.getElementById('ark-grid-heading');
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 96;
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'ark-and-cores-1280x800.png'),
        fullPage: false,
      });

      // Scroll cleanly to #hype simulator panel for simulator-calc-1280x800.png
      await rsRun.page.evaluate(() => {
        const el = document.getElementById('hype');
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 88;
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'simulator-calc-1280x800.png'),
        fullPage: false,
      });

      // Extra diagnostic views into scratch for thorough art-direction review
      if (EXTRA_SCREENSHOT_DIR) {
        const scrollTargets: Array<{ name: string; selector: string; offset: number }> = [
          { name: 'rs-stats', selector: '#stats-engravings-heading', offset: 96 },
          { name: 'rs-cores', selector: '#cores-heading', offset: 96 },
          { name: 'rs-skills', selector: '#skills-gems-heading', offset: 96 },
          { name: 'rs-ark-passive', selector: '#ark-passive-heading', offset: 96 },
          { name: 'rs-timeline', selector: '[aria-label*="Шкала ротации"]', offset: 220 },
          { name: 'rs-calculator', selector: '#calculator-heading', offset: 96 },
          { name: 'rs-cooldowns', selector: '#calculator table', offset: 160 },
          { name: 'rs-raid-tips', selector: '#raid-tips-heading', offset: 96 },
          { name: 'rs-footer', selector: 'footer', offset: 200 },
        ];
        for (const target of scrollTargets) {
          await rsRun.page.evaluate(({ selector, offset }) => {
            const el = document.querySelector(selector);
            if (el) {
              const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
              window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
            }
          }, target);
          await waitForStableApp(rsRun.page);
          await rsRun.page.screenshot({
            path: path.join(EXTRA_SCREENSHOT_DIR, `${target.name}-1280x800.png`),
            fullPage: false,
          });
        }
      }

      rsRun.collectors.assertClean('screenshots-rs');
    } finally {
      await rsRun.context.close();
    }

    // 2. EO/SA Jade Hero 1280x800 (+ extra SA Shen simulator view)
    const eoRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await eoRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(eoRun.page);
      await revealAndLoadAllImages(eoRun.page);

      await eoRun.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
      await waitForStableApp(eoRun.page);
      await eoRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'eo-hero-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        await eoRun.page.evaluate(() => {
          const el = document.getElementById('rotations');
          if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY - 64;
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(eoRun.page);
        await eoRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'eo-rotations-1280x800.png'),
          fullPage: false,
        });
      }

      eoRun.collectors.assertClean('screenshots-eo');
    } finally {
      await eoRun.context.close();
    }

    // 3. Mobile RS 375x812
    const mobRun = await openIsolatedContext(browser, {
      width: 375,
      height: 812,
      hasTouch: true,
    });
    try {
      await mobRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mobRun.page);
      await revealAndLoadAllImages(mobRun.page);
      await mobRun.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
      await waitForStableApp(mobRun.page);

      await mobRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'mobile-rs-375x812.png'),
        fullPage: false,
      });

      mobRun.collectors.assertClean('screenshots-mobile');
    } finally {
      await mobRun.context.close();
    }
  });
});
