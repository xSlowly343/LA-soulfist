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
 * Zero-tolerance runtime error collector.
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
      if (
        ALLOW_OFFLINE_FONTS &&
        /fonts\.(googleapis|gstatic)\.com|ERR_FAILED|ERR_NAME_NOT_RESOLVED/i.test(text)
      ) {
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
 * Condition-based readiness helper (zero arbitrary waitForTimeout hacks).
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

/**
 * Normalizes non-breaking spaces to regular spaces for reliable numeric matching.
 */
function normalizeSpaces(value: string): string {
  return value.replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Parses a Russian decimal seconds string like "14,95 с" or "206,7 с" into a number.
 */
function parseRuSeconds(text: string): number {
  const normalized = normalizeSpaces(text);
  const match = normalized.match(/(\d+(?:[.,]\d+)?)\s*с/);
  if (!match) {
    throw new Error(`Could not parse seconds from "${normalized}"`);
  }
  return Number(match[1].replace(',', '.'));
}

const BANNED_EN_TERMS = [
  'Robust',
  'Supreme',
  'Energy',
  'Force',
  'Martial',
  'Burst',
  'Sustain',
  'Order',
  'Chaos',
  'Lost Ark',
  'Codex',
  'Astrogem',
  'Adrenaline',
  'Grudge',
  'Destiny',
  'Hype',
  'Opener',
  '10P',
  '14P',
  '17P',
  '18P',
  '20P',
  'ex-Медитация',
  'Soulfist',
  'Spirit',
  'Overflow',
  'Engraving',
  'Tripod',
  'Astrogems',
  'BiS',
  'QoL',
  'AoE',
  'APM',
  'CPM',
] as const;

function findLanguageLeaks(text: string): {
  korean: string[];
  chinese: string[];
  english: string[];
} {
  const korean: string[] = [];
  const chinese: string[] = [];
  const english: string[] = [];

  for (const match of text.matchAll(/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+/g)) {
    const start = Math.max(0, (match.index ?? 0) - 20);
    const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 20);
    korean.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
  }

  for (const match of text.matchAll(/[\u4E00-\u9FFF]+/g)) {
    const start = Math.max(0, (match.index ?? 0) - 20);
    const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 20);
    chinese.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
  }

  for (const term of BANNED_EN_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![A-Za-zА-Яа-яЁё0-9])${escaped}(?![A-Za-zА-Яа-яЁё0-9])`, 'gi');
    for (const match of text.matchAll(regex)) {
      const start = Math.max(0, (match.index ?? 0) - 25);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 25);
      english.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
    }
  }

  return { korean, chinese, english };
}

test.describe('Lost Ark RU Soulfist v3 Pure-Russian, Accurate Math & Visual Verification', () => {
  test('1. Pure Russian & Zero RU+EN Toggle across all 6 builds (#rs-111..333, #eo-111..333) + Glossary + 11/11 Gem Icons', async ({
    browser,
  }) => {
    const buildsToAudit = [
      { hash: '#rs-111', expectedSpec: 'rs' },
      { hash: '#rs-222', expectedSpec: 'rs' },
      { hash: '#rs-333', expectedSpec: 'rs' },
      { hash: '#eo-111', expectedSpec: 'eo' },
      { hash: '#eo-222', expectedSpec: 'eo' },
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

        // Requirement #5: Zero RU / RU+EN toggle in header
        await expect(
          page.getByRole('button', { name: /Переключить отображение английских терминов|RU\+EN/i }),
        ).toHaveCount(0);
        await expect(
          page.locator('header button').filter({ hasText: /^(RU|RU\+EN)$/ }),
        ).toHaveCount(0);

        // Expand interactive disclosures so collapsed Russian copy is also audited
        await page.locator('#skills article[role="button"]').first().click();
        await page.locator('#ark-passive ul button[aria-expanded]').first().click();
        await page.locator('#ark-grid ul button[aria-expanded]').first().click();
        const synergyBtn = page
          .locator('#ark-grid')
          .getByRole('button', { name: /Синергия комплекта, плюсы и минусы/ });
        if ((await synergyBtn.getAttribute('aria-expanded')) === 'false') {
          await synergyBtn.click();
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

          // 11/11 Gem tiles inside "Самоцветы Т4"
          const gemsHeading = Array.from(document.querySelectorAll('#skills h3')).find(
            (h) => h.textContent?.trim() === 'Самоцветы Т4',
          );
          const gemsPanel = gemsHeading?.closest('.anikka-panel');
          const gemTiles = gemsPanel
            ? Array.from(gemsPanel.querySelectorAll('[role="button"][aria-expanded]'))
            : [];

          const gemTileChecks = gemTiles.map((tile, idx) => {
            const skillImg = tile.querySelector<HTMLImageElement>('img[src*="icons/skills/"]');
            const gemImg = tile.querySelector<HTMLImageElement>('img[src*="icons/gems/"]');
            return {
              index: idx,
              text: tile.textContent?.trim().slice(0, 60) ?? '',
              hasLoadedSkillIcon: Boolean(
                skillImg && skillImg.complete && skillImg.naturalWidth > 0,
              ),
              skillSrc: skillImg?.getAttribute('src') ?? null,
              hasLoadedGemBadge: Boolean(gemImg && gemImg.complete && gemImg.naturalWidth > 0),
              gemSrc: gemImg?.getAttribute('src') ?? null,
            };
          });

          return {
            totalImages: imgs.length,
            broken,
            hasHeroArt,
            hasStanceRs,
            hasStanceEo,
            bodyText,
            title: document.title,
            hasNaN,
            hasInfinity,
            gemTileCount: gemTiles.length,
            gemTileChecks,
          };
        });

        // Requirement #1: Pure Russian audit (0 Korean, 0 Chinese, 0 leaked English gameplay terms)
        const leaks = findLanguageLeaks(`${audit.title}\n${audit.bodyText}`);
        expect(leaks.korean, `[${item.hash}] Korean Hangul leaked into DOM`).toEqual([]);
        expect(leaks.chinese, `[${item.hash}] Chinese Hanzi leaked into DOM`).toEqual([]);
        expect(leaks.english, `[${item.hash}] English gameplay terms leaked into DOM`).toEqual([]);

        // Asset integrity & 11/11 Gem skill icons
        expect(audit.totalImages, `[${item.hash}] full icon + art set`).toBeGreaterThanOrEqual(45);
        expect(audit.hasHeroArt, `[${item.hash}] hero key art missing`).toBe(true);
        expect(audit.hasStanceRs, `[${item.hash}] RS stance banner missing`).toBe(true);
        expect(audit.hasStanceEo, `[${item.hash}] SA stance banner missing`).toBe(true);
        expect(audit.broken, `[${item.hash}] broken images`).toEqual([]);
        expect(audit.hasNaN, `[${item.hash}] NaN in DOM`).toBe(false);
        expect(audit.hasInfinity, `[${item.hash}] Infinity in DOM`).toBe(false);

        expect(audit.gemTileCount, `[${item.hash}] must render 11 T4 gem tiles`).toBe(11);
        for (const tile of audit.gemTileChecks) {
          expect(
            tile.hasLoadedSkillIcon,
            `[${item.hash}] Gem tile #${tile.index} ("${tile.text}") missing icons/skills/ (got ${tile.skillSrc})`,
          ).toBe(true);
          expect(
            tile.hasLoadedGemBadge,
            `[${item.hash}] Gem tile #${tile.index} ("${tile.text}") missing icons/gems/ (got ${tile.gemSrc})`,
          ).toBe(true);
        }

        // Audit GlossaryModal once on #rs-111 for pure Russian + clean search/close
        if (item.hash === '#rs-111') {
          await page.locator('header').getByRole('button', { name: 'Словарь' }).click();
          const dialog = page.getByRole('dialog');
          await expect(dialog).toBeVisible();
          const glossaryText = await dialog.innerText();
          const glossaryLeaks = findLanguageLeaks(glossaryText);
          expect(glossaryLeaks.korean, '[glossary] Korean Hangul leaked').toEqual([]);
          expect(glossaryLeaks.chinese, '[glossary] Chinese Hanzi leaked').toEqual([]);
          expect(glossaryLeaks.english, '[glossary] English gameplay terms leaked').toEqual([]);

          const searchInput = dialog.getByLabel('Поиск по названию, сокращению или описанию');
          await searchInput.fill('Шэнь');
          await expect(dialog.getByRole('status')).toContainText(/Найдено терминов: [1-9]/);
          await expect(dialog).toContainText(/Шэнь/i);

          await page.keyboard.press('Escape');
          await expect(dialog).toBeHidden();
        }

        collectors.assertClean(item.hash);
      } finally {
        await context.close();
      }
    }
  });

  test('2. Navbar Dual Interactive Switcher (RS|SA + 111|222|333) while scrolled + Hero Switcher + Mobile Drawer (zero RU+EN)', async ({
    browser,
  }) => {
    // 2a. Legacy #rs-base / #eo-base redirects remain intact
    for (const legacy of [
      { hash: '#rs-base', expectedSpec: 'rs', expectedHash: '#rs-111', titleRe: /Воплощение Силы.*ядра 111/i },
      { hash: '#eo-base', expectedSpec: 'eo', expectedHash: '#eo-111', titleRe: /Путь Отрешения.*ядра 111/i },
    ] as const) {
      const run = await openIsolatedContext(browser, { width: 1280, height: 800 });
      try {
        await run.page.goto(`${BASE_URL}/${legacy.hash}`, { waitUntil: 'networkidle' });
        await waitForStableApp(run.page);
        await expect(run.page.locator('html')).toHaveAttribute('data-spec', legacy.expectedSpec);
        await expect.poll(() => new URL(run.page.url()).hash).toBe(legacy.expectedHash);
        await expect(run.page).toHaveTitle(legacy.titleRe);
        run.collectors.assertClean(`legacy-${legacy.hash}`);
      } finally {
        await run.context.close();
      }
    }

    // 2b. Desktop sticky Navbar dual interactive switcher while scrolled down + Hero switcher
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });
    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Scroll down to Calculator section so Hero is well above the viewport
      await page.locator('#calculator').scrollIntoViewIfNeeded();
      const scrollYAfterJump = await page.evaluate(() => window.scrollY);
      expect(scrollYAfterJump).toBeGreaterThan(600);

      // Sticky Navbar must remain pinned at top
      const headerTop = await page.locator('header').evaluate((el) => el.getBoundingClientRect().top);
      expect(Math.round(headerTop)).toBe(0);

      // Click SA and 222 / 333 directly in the sticky Navbar dual switcher
      const navSpecGroup = page.locator('header').getByRole('group', {
        name: 'Выбор стойки Ки-мастера',
      });
      const navCoreGroup = page.locator('header').getByRole('group', {
        name: 'Выбор ядер Порядка',
      });

      await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-111');
      await expect(page.locator('#build-sheet-heading')).toContainText('Путь Отрешения — 111');

      await navCoreGroup.getByRole('button', { name: 'Ядра 222' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-222');
      await expect(page.locator('#build-sheet-heading')).toContainText('Путь Отрешения — 222');
      await expect(page).toHaveTitle(/Путь Отрешения, ядра 222/);

      await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-333');
      await expect(page.locator('#build-sheet-heading')).toContainText('Путь Отрешения — 333');
      await expect(page).toHaveTitle(/Путь Отрешения, ядра 333/);

      // Scroll back to Hero and verify Hero stance/core switcher is intact & interactive
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
      const coreTablist = page.getByRole('tablist', {
        name: 'Выбор набора ядер Созвездий А.Р.К.',
      });
      await expect(coreTablist.getByRole('tab')).toHaveCount(3);
      await expect(coreTablist.getByRole('tab')).toHaveText(['111', '222', '333']);
      await expect(page.locator('#overview').getByRole('tab', { name: /База/i })).toHaveCount(0);

      await page.locator('#stance-tab-rs').click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'rs');
      await expect.poll(() => new URL(page.url()).hash).toBe('#rs-333');

      await coreTablist.getByRole('tab', { name: '111' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#rs-111');
      await expect(page.locator('#build-sheet-heading')).toContainText('Воплощение Силы — 111');

      collectors.assertClean('navbar-dual-and-hero-switcher');
    } finally {
      await context.close();
    }

    // 2c. Mobile menu check: interactive RS/SA + 111/222/333 and ZERO RU+EN toggle
    const mob = await openIsolatedContext(browser, { width: 375, height: 812, hasTouch: true });
    try {
      await mob.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mob.page);

      await mob.page.getByRole('button', { name: 'Открыть меню навигации' }).click();
      const mobileNav = mob.page.locator('#mobile-guide-nav');
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.getByRole('button', { name: /RU\+EN|английских/i })).toHaveCount(0);
      await expect(mobileNav.locator('button').filter({ hasText: /^(RU|RU\+EN)$/ })).toHaveCount(0);

      await mobileNav.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await mobileNav.getByRole('button', { name: 'Ядра 222' }).click();
      await expect(mob.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(mob.page.url()).hash).toBe('#eo-222');

      await mob.page.keyboard.press('Escape');
      await expect(mobileNav).toBeHidden();
      mob.collectors.assertClean('mobile-drawer-no-ru-en');
    } finally {
      await mob.context.close();
    }
  });

  test('3. Relic-Only Engravings (#6), T4 Accessories w/o combat stats & Evolution 140 (#7), plus Build Sheet interactivity', async ({
    browser,
  }) => {
    // Verify both RS 111 and SA 222
    const cases = [
      {
        hash: '#rs-111',
        expectedRelicValues: ['+21%', '+52%', '+20%', '+17%', '+19%'],
      },
      {
        hash: '#eo-222',
        expectedRelicValues: ['+21%', '+20%', '+52%', '+19,2%', '+19%'],
      },
    ] as const;

    for (const tc of cases) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1280,
        height: 800,
      });

      try {
        await page.goto(`${BASE_URL}/${tc.hash}`, { waitUntil: 'networkidle' });
        await waitForStableApp(page);

        const skillsSection = page.locator('#skills');

        // Requirement #6: Relic-only Engravings with exact Relic 4/4 values and ZERO Основная/Гибкая/Древний badges
        const engravingPanel = skillsSection
          .locator('.anikka-panel')
          .filter({ has: page.getByRole('heading', { name: 'Гравировки', exact: true }) });
        await expect(engravingPanel).toContainText('Т4, 20/20 книг');

        const engRows = engravingPanel.locator('ul > li');
        await expect(engRows).toHaveCount(5);

        const engravingTexts = await engRows.allInnerTexts();
        for (let i = 0; i < engravingTexts.length; i += 1) {
          const rowText = normalizeSpaces(engravingTexts[i]);
          expect(rowText, `[${tc.hash}] Engraving row #${i} must show "Реликт"`).toContain('Реликт');
          expect(rowText, `[${tc.hash}] Engraving row #${i} must show ${tc.expectedRelicValues[i]}`).toContain(
            tc.expectedRelicValues[i],
          );
          expect(rowText, `[${tc.hash}] Engraving row #${i} must NOT show legacy tier badges`).not.toMatch(
            /Основная|Гибкая|Древний|Обязательная/i,
          );
        }

        // Assert zero engraving name truncation at 1280x800
        const truncatedEngravings = await engravingPanel.evaluate((panel) => {
          return Array.from(panel.querySelectorAll('ul button span.truncate'))
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.textContent?.trim() ?? '');
        });
        expect(
          truncatedEngravings,
          `[${tc.hash}] Engraving names must not truncate at 1280x800`,
        ).toEqual([]);

        // Expand first engraving -> verify Relic 4/4 detail & Escape close
        const firstEngBtn = engravingPanel.locator('ul button[aria-expanded]').first();
        await firstEngBtn.click();
        const engRegion = engravingPanel.getByRole('region', { name: /^Подробности гравировки/ });
        await expect(engRegion).toBeVisible();
        await expect(engRegion).toContainText('Реликт 4/4 (20/20 книг)');
        await page.keyboard.press('Escape');
        await expect(engRegion).toBeHidden();

        // Requirement #7: T4 Accessories (Ожерелье, Серьги, Кольца) show ONLY polish lines, ZERO combat stats
        const statsPanel = skillsSection
          .locator('.anikka-panel')
          .filter({
            has: page.getByRole('heading', { name: 'Характеристики и бижутерия', exact: true }),
          });
        await expect(statsPanel).toContainText('Экспансия 140 оч.');
        await expect(statsPanel).toContainText('Линии бижутерии Т4');

        const accCheck = await statsPanel.evaluate((panel) => {
          const dts = Array.from(panel.querySelectorAll('dl dt'));
          const map: Record<string, string> = {};
          for (const dt of dts) {
            const label = dt.textContent?.trim() ?? '';
            const dd = dt.nextElementSibling?.textContent?.trim() ?? '';
            map[label] = dd;
          }
          return map;
        });

        expect(accCheck['Ожерелье'], `[${tc.hash}] Necklace polish line`).toMatch(/Урон по врагам/i);
        expect(accCheck['Серьги'], `[${tc.hash}] Earrings polish line`).toMatch(/Сила оружия/i);
        expect(accCheck['Кольца'], `[${tc.hash}] Rings polish line`).toMatch(
          /(Шанс крит|Крит\. урон)/i,
        );

        for (const slot of ['Ожерелье', 'Серьги', 'Кольца'] as const) {
          expect(
            accCheck[slot],
            `[${tc.hash}] T4 ${slot} must NOT contain combat stats`,
          ).not.toMatch(/Мастерств|Смертоносност|Сноровк/i);
        }

        // Requirement #7: Evolution displays 140 in ArkPassiveSection
        const arkPassive = page.locator('#ark-passive');
        const evoPointsText = await arkPassive.evaluate((section) => {
          const cells = Array.from(section.querySelectorAll('.grid.grid-cols-3 > div'));
          const result: Record<string, string> = {};
          for (const cell of cells) {
            const divs = cell.querySelectorAll('div');
            if (divs.length >= 2) {
              result[divs[0].textContent?.trim() ?? ''] = divs[1].textContent?.trim() ?? '';
            }
          }
          return result;
        });
        expect(evoPointsText['Экспансия'], `[${tc.hash}] Evolution points must be 140`).toBe('140');
        expect(evoPointsText['Становление'], `[${tc.hash}] Enlightenment points`).toBe('101');
        expect(evoPointsText['Прогресс'], `[${tc.hash}] Leap points`).toBe('70');

        // Verify Breakpoints disclosure, 2x4 skills grid, skill filter & inspector on #rs-111
        if (tc.hash === '#rs-111') {
          const bpBtn = skillsSection.getByRole('button', {
            name: /Пороги характеристик и браслет/,
          });
          await bpBtn.click();
          await expect(bpBtn).toHaveAttribute('aria-expanded', 'true');
          await expect(
            skillsSection.getByRole('region', {
              name: 'Ключевые пороги характеристик и браслета',
            }),
          ).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(bpBtn).toHaveAttribute('aria-expanded', 'false');

          // 2x4 skills grid & filter pills
          await expect(skillsSection.locator('article[role="button"]')).toHaveCount(8);
          await skillsSection.getByRole('button', { name: /^Контратака/ }).click();
          const filteredCount = await skillsSection.locator('article[role="button"]').count();
          expect(filteredCount).toBeGreaterThanOrEqual(1);
          expect(filteredCount).toBeLessThan(8);
          await skillsSection.getByRole('button', { name: /^Все/ }).click();
          await expect(skillsSection.locator('article[role="button"]')).toHaveCount(8);

          // Skill inspector open/close
          const firstSkillRow = skillsSection.locator('article[role="button"]').first();
          await firstSkillRow.click();
          await expect(
            skillsSection.getByRole('region', { name: /^Подробности умения/ }),
          ).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(firstSkillRow).toHaveAttribute('aria-expanded', 'false');

          // Right-rail Ark Grid threshold filter buttons (strictly pure Russian "оч.", zero "10P/14P/17P")
          const arkGrid = page.locator('#ark-grid');
          const firstCoreBtn = arkGrid.locator('ul button[aria-expanded]').first();
          await firstCoreBtn.click();
          const thresholdGroup = arkGrid.getByRole('group', { name: 'Пороги очков Рунитов' });
          await expect(thresholdGroup).toBeVisible();
          const thresholdLabels = await thresholdGroup.getByRole('button').allInnerTexts();
          expect(thresholdLabels.join(' ')).toContain('10 оч.');
          expect(thresholdLabels.join(' ')).not.toMatch(/\b(10|14|17|18|20)P\b/);
          await page.keyboard.press('Escape');
        }

        collectors.assertClean(`relic-t4-evo140-${tc.hash}`);
      } finally {
        await context.close();
      }
    }
  });

  test('4. Simulators & Rotations (#2): 3-State RS Hype (no 1/2), 30 000 Shen SA, Adrenaline 0/6..6/6 & Предназначение', async ({
    browser,
  }) => {
    // Part A: RS Hype 3 (strictly 3 states, -20s, +3s in 333, Exhaustion ~10.4s -> decreases on Martial cast)
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);

      const rotSection = rsRun.page.locator('#rotations');
      await rotSection.scrollIntoViewIfNeeded();

      const hypeBox = rotSection.locator('#hype');

      // Strictly 3 states in RS tablist: NO "1 ступень" / "2 ступень"
      const stateTablist = hypeBox.getByRole('tablist', {
        name: 'Состояния Воплощения Силы',
      });
      await expect(stateTablist.getByRole('tab')).toHaveCount(3);
      await expect(stateTablist.getByRole('tab')).toHaveText([
        'Обычное состояние',
        '3-я ступень Силы',
        'Усталость',
      ]);
      const tabText = await stateTablist.innerText();
      expect(tabText).not.toMatch(/1[- ]?(я )?ступен|2[- ]?(я )?ступен/i);

      // Test RS -20s budget & RS 333 +3s refund
      await expect(hypeBox).toContainText('200,0 с / 200,0 с');
      await hypeBox.getByRole('button', { name: /Умение Силы \(−20 с\)/ }).click();
      await expect(hypeBox).toContainText('178,6 с / 200,0 с');

      await hypeBox.getByRole('button', { name: 'Тройная вспышка (+3 с)' }).click();
      await expect(hypeBox).toContainText('181,6 с / 200,0 с');

      // Enter Exhaustion via "Отмена Силы": at 1850 Spec base is 10,36 с / 10,4 с
      await hypeBox.getByRole('button', { name: 'Отмена Силы' }).click();
      await expect(hypeBox).toContainText('10,36 с / 10,4 с');

      // Click Martial Art (-3,5%) -> Exhaustion decreases strictly (10,36 -> 9,99 -> 9,64)
      const martialBtn = hypeBox.getByRole('button', { name: /Боевое искусство \(−3,5%\)/ });
      await martialBtn.click();
      await expect(hypeBox).toContainText('9,99 с / 10,4 с');
      await martialBtn.click();
      await expect(hypeBox).toContainText('9,64 с / 10,4 с');

      // RotationTimelinePlayer: Adrenaline stacks (0/6..6/6) & Предназначение on step pills + active inspector
      const timeline = rotSection.locator('#rotation-timeline');

      // Assert zero visual overlap between timeline cast blocks
      const overlappingBlocks = await timeline.evaluate((root) => {
        const trackRegion = root.querySelector('[role="region"][aria-label*="Шкала ротации"]');
        if (!trackRegion) return [];
        const buttons = Array.from(trackRegion.querySelectorAll('button')).map((b) => ({
          label: b.getAttribute('aria-label') ?? b.textContent?.trim() ?? '',
          rect: b.getBoundingClientRect(),
        }));
        const overlaps: string[] = [];
        for (let i = 0; i < buttons.length; i += 1) {
          for (let j = i + 1; j < buttons.length; j += 1) {
            const a = buttons[i].rect;
            const b = buttons[j].rect;
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 2 && oy > 2) {
              overlaps.push(`${buttons[i].label.slice(0, 28)} <-> ${buttons[j].label.slice(0, 28)}`);
            }
          }
        }
        return overlaps;
      });
      expect(overlappingBlocks, 'Timeline cast blocks must not overlap visually').toEqual([]);
      const stepPills = timeline
        .getByRole('group', {
          name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
        })
        .getByRole('button');
      const pillCount = await stepPills.count();
      expect(pillCount).toBeGreaterThanOrEqual(8);

      const allPillTexts = await stepPills.allInnerTexts();
      // Every pill must display an Adrenaline stack ratio X/6
      for (let i = 0; i < allPillTexts.length; i += 1) {
        expect(allPillTexts[i], `RS 333 pill #${i} missing Adrenaline stack X/6`).toMatch(
          /[0-6]\/6/,
        );
      }
      // At least one step reaches 6/6 and shows active Предназначение (e.g. Сила)
      expect(allPillTexts.join(' ')).toContain('6/6');
      expect(allPillTexts.join(' ')).toContain('Сила');

      // Active inspector shows Стаки Адреналина + Предназначение and updates when stepping through
      await expect(timeline).toContainText('Стаки Адреналина');
      await expect(timeline).toContainText('Предназначение');
      await expect(timeline.locator('[role="img"][aria-label^="Стаки Адреналина:"]')).toBeVisible();

      // Play/Pause + Reset + Next + Keyboard scrub
      const playBtn = timeline.getByRole('button', { name: 'Запуск' });
      await playBtn.click();
      const pauseBtn = timeline.getByRole('button', { name: 'Пауза' });
      await expect(pauseBtn).toBeVisible();
      await pauseBtn.click();
      await expect(playBtn).toBeVisible();

      await timeline.getByRole('button', { name: 'Сбросить ротацию к началу' }).click();
      await expect(timeline).toContainText(/Шаг 1 из/);
      await timeline.getByRole('button', { name: 'Следующий шаг ротации' }).click();
      await expect(timeline).toContainText(/Шаг 2 из/);

      // Click step 7 (first RS 333 Destiny proc step) -> verify 6 / 6 Adrenaline & active Предназначение in inspector
      await stepPills.nth(6).click();
      await expect(timeline.locator('[role="img"][aria-label="Стаки Адреналина: 6 из 6"]')).toBeVisible();
      await expect(timeline).toContainText(/Сила/i);

      const timelineRegion = timeline.getByRole('region', { name: /Шкала ротации/ });
      await timelineRegion.focus();
      await rsRun.page.keyboard.press('ArrowRight');
      await expect(timeline).toContainText(/Шаг 8 из/);
      await rsRun.page.keyboard.press('ArrowLeft');
      await expect(timeline).toContainText(/Шаг 7 из/);

      rsRun.collectors.assertClean('rs-3-state-and-rotations');
    } finally {
      await rsRun.context.close();
    }

    // Part B: SA 30 000 Shen Simulator (10 000 / 20 000 / 30 000) + skill gain buttons + Z-finishers + Rotations
    const saRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await saRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(saRun.page);

      const rotSection = saRun.page.locator('#rotations');
      await rotSection.scrollIntoViewIfNeeded();
      const shenBox = rotSection.locator('#hype');

      // Assert 30 000 cap & 10 000 / 20 000 / 30 000 tier markers
      const initialShenText = normalizeSpaces(await shenBox.innerText());
      expect(initialShenText).toContain('Шкала энергии шэнь (30 000)');
      expect(initialShenText).toContain('11 365 / 30 000');
      expect(initialShenText).toContain('Шаг отступника: 10 000');
      expect(initialShenText).toContain('Касание: 20 000');
      expect(initialShenText).toContain('Венец: 30 000');

      // Click skill gain button: Взмах Богомола (+2 268) -> 13 633 / 30 000
      await shenBox.getByRole('button', { name: /Взмах/ }).click();
      await expect
        .poll(async () => normalizeSpaces(await shenBox.innerText()))
        .toContain('13 633 / 30 000');

      // Click Awakening button: Призрак Силы (+5 000) -> 18 633 / 30 000
      await shenBox.getByRole('button', { name: /Призрак Силы/ }).click();
      await expect
        .poll(async () => normalizeSpaces(await shenBox.innerText()))
        .toContain('18 633 / 30 000');

      // Fill to 30 000 and run all 3 sequential Z-finishers
      await shenBox.getByRole('button', { name: 'Заполнить 30 000' }).click();
      await expect
        .poll(async () => normalizeSpaces(await shenBox.innerText()))
        .toContain('30 000 / 30 000');

      const zStep1 = shenBox.getByRole('button', { name: 'Шаг отступника', exact: true });
      await expect(zStep1).toBeEnabled();
      await zStep1.click();

      const zStep2 = shenBox.getByRole('button', { name: 'Касание отступника', exact: true });
      await expect(zStep2).toBeEnabled();
      await zStep2.click();

      const zStep3 = shenBox.getByRole('button', { name: 'Венец отступника', exact: true });
      await expect(zStep3).toBeEnabled();
      await zStep3.click();

      await expect
        .poll(async () => normalizeSpaces(await shenBox.innerText()))
        .toContain('0 / 30 000');
      await expect(
        shenBox.getByRole('button', { name: 'Накопите 10 000 шэнь' }),
      ).toBeDisabled();

      // SA RotationTimelinePlayer: verify Adrenaline & Предназначение + 30 000 Shen readout
      const timeline = rotSection.locator('#rotation-timeline');
      const saPills = timeline
        .getByRole('group', {
          name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
        })
        .getByRole('button');
      expect(await saPills.count()).toBeGreaterThanOrEqual(8);
      const saPillText = (await saPills.allInnerTexts()).join(' ');
      expect(saPillText).toContain('6/6');
      expect(saPillText).toMatch(/Высш\. эн\.|Отрешение|Фокус/);

      saRun.collectors.assertClean('sa-30000-shen-and-rotations');
    } finally {
      await saRun.context.close();
    }
  });

  test('5. Accurate Cooldown Math (#8) in RS (#rs-111) & SA (#eo-222, #eo-333) + Core Matrix & Raid Tips', async ({
    browser,
  }) => {
    // 5a. RS 111 Cooldown Audit (450 Crit, 1850 Spec, 200 Swift, CD gem lv 9 = 22%, Hype 3 = 33.25%)
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);

      const calc = rsRun.page.locator('#calculator');
      await calc.scrollIntoViewIfNeeded();

      const rsRows = await calc.locator('table tbody tr').evaluateAll((rows) =>
        rows.map((row) => {
          const cells = Array.from(row.querySelectorAll('td'));
          return {
            skillCol: cells[0]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
            hasGemIcon: Boolean(cells[0]?.querySelector('img[src*="icons/gems/"]')),
            baseCol: cells[1]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
            outsideCol: cells[2]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
            cycleCol: cells[3]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
          };
        }),
      );

      const findRow = (name: string) => {
        const found = rsRows.find((r) => r.skillCol.includes(name));
        expect(found, `Missing skill row "${name}" in RS 111 CooldownsPanel`).toBeTruthy();
        return found!;
      };

      // Verify zero fake CD gems on Flash Step, T-skill (Спирали Силы), Awakening (Абсолютная Сила), Hyper (Творец звезд)
      expect(findRow('Мерцающий шаг').hasGemIcon, 'Flash Step must NOT have CD gem').toBe(false);
      expect(findRow('Мерцающий шаг').skillCol).toContain('Без камня КД');
      expect(findRow('Спирали Силы').hasGemIcon, 'T-skill must NOT have CD gem').toBe(false);
      expect(findRow('Спирали Силы').skillCol).toContain('Архиумение');
      expect(findRow('Абсолютная Сила').hasGemIcon, 'Awakening must NOT have CD gem').toBe(false);
      expect(findRow('Абсолютная Сила').skillCol).toContain('Пробуждение');
      expect(findRow('Творец звезд').hasGemIcon, 'Hyper Awakening must NOT have CD gem').toBe(false);
      expect(findRow('Творец звезд').skillCol).toContain('Архипробуждение');

      // Verify realistic, audit-verified RS 111 effective cooldowns
      const stormCd = parseRuSeconds(findRow('Кармическая буря').cycleCol);
      expect(stormCd, 'Кармическая буря CD in RS 111 Hype 3 (lv 9 gem, 200 swift)').toBeGreaterThanOrEqual(14.5);
      expect(stormCd).toBeLessThanOrEqual(15.5);

      const tempestCd = parseRuSeconds(findRow('Нить смерти').cycleCol);
      expect(tempestCd, 'Нить смерти CD in RS 111 Hype 3').toBeGreaterThanOrEqual(11.5);
      expect(tempestCd).toBeLessThanOrEqual(12.5);

      const orbCd = parseRuSeconds(findRow('Алая хризантема').cycleCol);
      expect(orbCd, 'Алая хризантема CD (18s w/ tripod) in RS 111 Hype 3').toBeGreaterThanOrEqual(8.5);
      expect(orbCd).toBeLessThanOrEqual(9.5);

      const flashCd = parseRuSeconds(findRow('Мерцающий шаг').cycleCol);
      expect(flashCd, 'Мерцающий шаг CD (12s, no gem) in RS 111 Hype 3').toBeGreaterThanOrEqual(7.3);
      expect(flashCd).toBeLessThanOrEqual(8.1);

      const tSkillCd = parseRuSeconds(findRow('Спирали Силы').cycleCol);
      expect(tSkillCd, 'Спирали Силы CD (50s, -10% Leap, no gem) in RS 111 Hype 3').toBeGreaterThanOrEqual(28.0);
      expect(tSkillCd).toBeLessThanOrEqual(29.5);

      const awakeCd = parseRuSeconds(findRow('Абсолютная Сила').cycleCol);
      expect(awakeCd, 'Абсолютная Сила CD in RS 111 (300s * 0.9571 * 0.72 ≈ 206.7s)').toBeGreaterThanOrEqual(205);
      expect(awakeCd).toBeLessThanOrEqual(208.5);

      const hyperCd = parseRuSeconds(findRow('Творец звезд').cycleCol);
      expect(hyperCd, 'Творец звезд CD in RS 111 (300s * 0.72 = 216.0s, no swift)').toBeGreaterThanOrEqual(215);
      expect(hyperCd).toBeLessThanOrEqual(217);

      // Test interactive calculator updates (Crit, CD gem 9 -> 10, Party synergy, Feast)
      const critReadout = calc.locator('div.font-tabular.text-2xl').first();
      const initialCrit = (await critReadout.innerText()).trim();
      await calc.getByLabel('Смертоносность', { exact: true }).fill('1200');
      await expect(critReadout).not.toHaveText(initialCrit);

      const cdSelect = calc.getByLabel(/Предвечного огня/);
      const firstCdCell = calc.locator('table tbody tr').first().locator('td').nth(3);
      const beforeGemCd = (await firstCdCell.innerText()).trim();
      await cdSelect.selectOption('10');
      await expect(calc).toContainText('Огонь ур. 10 (−24%)');
      await expect(firstCdCell).not.toHaveText(beforeGemCd);

      const synGroup = calc.getByRole('group', { name: 'Крит-синергия группы' });
      const beforeSyn = (await critReadout.innerText()).trim();
      await synGroup.getByRole('button', { name: '+20% (2)' }).click();
      await expect(critReadout).not.toHaveText(beforeSyn);

      const feastBtn = calc.getByRole('button', { name: 'Пир (+5% ск.)' });
      const wasPressed = await feastBtn.getAttribute('aria-pressed');
      await feastBtn.click();
      await expect(feastBtn).toHaveAttribute('aria-pressed', wasPressed === 'true' ? 'false' : 'true');

      expect(await calc.innerText()).not.toMatch(/\bNaN\b|\bInfinity\b/);

      // CoreComparisonMatrix & RaidTipsSection checks
      const matrix = rsRun.page.locator('#cores');
      await matrix.scrollIntoViewIfNeeded();
      await expect(matrix.locator('article')).toHaveCount(3);
      await matrix.getByRole('tab', { name: 'Все 6 сборок' }).click();
      await expect(matrix.locator('article')).toHaveCount(6);

      const tips = rsRun.page.locator('#raid-tips');
      await tips.scrollIntoViewIfNeeded();
      const allTipsCount = await tips.locator('article').count();
      expect(allTipsCount).toBeGreaterThanOrEqual(4);
      const filterBar = tips.getByRole('group', {
        name: 'Фильтр рейдовых советов по категории',
      });
      await filterBar.getByRole('button', { name: /^Ошибки/ }).click();
      const mistakesCount = await tips.locator('article').count();
      expect(mistakesCount).toBeGreaterThanOrEqual(1);
      expect(mistakesCount).toBeLessThan(allTipsCount);
      await filterBar.getByRole('button', { name: /^Все/ }).click();
      await expect(tips.locator('article')).toHaveCount(allTipsCount);

      rsRun.collectors.assertClean('rs-111-cooldowns-matrix-tips');
    } finally {
      await rsRun.context.close();
    }

    // 5b. SA 222 Cooldown Audit (1580 Swift, CD gem lv 9 = 22%, 4x -5% + 3x -3.0s Z)
    const sa222Run = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await sa222Run.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(sa222Run.page);

      const calc = sa222Run.page.locator('#calculator');
      await calc.scrollIntoViewIfNeeded();

      const saRows = await calc.locator('table tbody tr').evaluateAll((rows) =>
        rows.map((row) => {
          const cells = Array.from(row.querySelectorAll('td'));
          return {
            skillCol: cells[0]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
            hasGemIcon: Boolean(cells[0]?.querySelector('img[src*="icons/gems/"]')),
            outsideCol: cells[2]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
            cycleCol: cells[3]?.textContent?.replace(/[\u00A0\u202F]/g, ' ').trim() ?? '',
          };
        }),
      );

      const findSaRow = (name: string) => {
        const found = saRows.find((r) => r.skillCol.includes(name));
        expect(found, `Missing skill row "${name}" in SA 222 CooldownsPanel`).toBeTruthy();
        return found!;
      };

      expect(findSaRow('Мерцающий шаг').hasGemIcon, 'SA Flash Step must NOT have CD gem').toBe(false);
      expect(findSaRow('Властная поступь').hasGemIcon, 'SA T-skill must NOT have CD gem').toBe(false);
      expect(findSaRow('Призрак Силы').hasGemIcon, 'SA Awakening must NOT have CD gem').toBe(false);

      const sealBefore = parseRuSeconds(findSaRow('Печать Двух Начал').outsideCol);
      const sealCycle = parseRuSeconds(findSaRow('Печать Двух Начал').cycleCol);
      expect(sealBefore, 'SA 222 Печать Двух Начал base CD (~18.55s)').toBeGreaterThanOrEqual(18.0);
      expect(sealBefore).toBeLessThanOrEqual(19.1);
      expect(sealCycle, 'SA 222 Печать Двух Начал cycle CD (~6.11s)').toBeGreaterThanOrEqual(5.5);
      expect(sealCycle).toBeLessThanOrEqual(6.8);

      const pummelBefore = parseRuSeconds(findSaRow('Пламенный танец').outsideCol);
      const pummelCycle = parseRuSeconds(findSaRow('Пламенный танец').cycleCol);
      expect(pummelBefore, 'SA 222 Пламенный танец base CD (35s w/ +5s tripod ≈ 18.04s)').toBeGreaterThanOrEqual(17.5);
      expect(pummelBefore).toBeLessThanOrEqual(18.6);
      expect(pummelCycle, 'SA 222 Пламенный танец cycle CD (~5.69s)').toBeGreaterThanOrEqual(5.1);
      expect(pummelCycle).toBeLessThanOrEqual(6.3);

      const flashBefore = parseRuSeconds(findSaRow('Мерцающий шаг').outsideCol);
      expect(flashBefore, 'SA 222 Мерцающий шаг base CD (12s, no gem ≈ 7.93s)').toBeGreaterThanOrEqual(7.5);
      expect(flashBefore).toBeLessThanOrEqual(8.3);

      const ruleBefore = parseRuSeconds(findSaRow('Властная поступь').outsideCol);
      const ruleCycle = parseRuSeconds(findSaRow('Властная поступь').cycleCol);
      expect(ruleBefore, 'SA 222 Властная поступь base CD (72s, no gem ≈ 47.57s)').toBeGreaterThanOrEqual(46.5);
      expect(ruleBefore).toBeLessThanOrEqual(48.6);
      expect(ruleCycle, 'SA 222 Властная поступь cycle CD (-12s from 3 Z ≈ 35.57s)').toBeGreaterThanOrEqual(34.5);
      expect(ruleCycle).toBeLessThanOrEqual(36.8);

      sa222Run.collectors.assertClean('sa-222-cooldowns');
    } finally {
      await sa222Run.context.close();
    }

    // 5c. SA 333 6-second Печать Двух Начал Cycle Verification (1850 Swift, lv 10 CD gem = 24%)
    const sa333Run = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await sa333Run.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(sa333Run.page);
      const calc = sa333Run.page.locator('#calculator');
      await calc.scrollIntoViewIfNeeded();

      const sealRow = calc.locator('table tbody tr').filter({ hasText: 'Печать Двух Начал' }).first();
      const sealCycleText = await sealRow.locator('td').nth(3).innerText();
      const seal333Cd = parseRuSeconds(sealCycleText);
      expect(seal333Cd, 'SA 333 Печать Двух Начал cycle CD (~6.75s)').toBeGreaterThanOrEqual(6.3);
      expect(seal333Cd).toBeLessThanOrEqual(7.3);

      sa333Run.collectors.assertClean('sa-333-cooldowns');
    } finally {
      await sa333Run.context.close();
    }
  });

  test('6. Zero horizontal overflow & responsive layout across 320/375/768/1280/1440/1920px in RS and SA', async ({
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

            // Check desktop header nav links & controls never wrap to 2 lines (Hallmark Gate 49a)
            const wrappedDesktopNav = Array.from(
              document.querySelectorAll('header nav a, header button'),
            )
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return false;
                const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
                return r.height > lh * 1.9;
              })
              .map((el) => el.textContent?.trim() ?? '');

            const buildSection = document.querySelector('#skills');
            const sectionWidth = buildSection?.getBoundingClientRect().width ?? 0;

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
              `[${spec}/${vp.name}] Wrapped desktop header controls`,
            ).toEqual([]);
          }

          if (vp.width === 1280) {
            expect(layout.h1Bottom, `[${spec}/1280px] h1 crosses 1280x800 fold`).toBeLessThanOrEqual(
              800,
            );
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

  test('7. Hallmark runtime DOM audit (no blur/text-clip/pure #000/#fff, zero duplicate dividers, active nav, contrast, fonts, focus ring)', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);
      await revealAndLoadAllImages(page);

      const measureSpecAudit = async () =>
        page.evaluate(() => {
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });

          const toRgba = (cssColor: string): [number, number, number, number] => {
            if (!ctx || !cssColor) return [0, 0, 0, 0];
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = cssColor;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3]];
          };

          const relLum = ([r, g, b]: [number, number, number, number]) => {
            const c = [r, g, b].map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          };

          const contrastRatio = (c1: string, c2: string) => {
            const l1 = relLum(toRgba(c1));
            const l2 = relLum(toRgba(c2));
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          };

          const html = document.documentElement;
          const styles = getComputedStyle(html);
          const lang = html.getAttribute('lang');
          const h1Count = document.querySelectorAll('h1').length;
          const activeNavText =
            document.querySelector('header nav a[aria-current="location"]')?.textContent?.trim() ??
            '';
          const landmarks = {
            header: Boolean(document.querySelector('header')),
            nav: Boolean(document.querySelector('nav')),
            main: Boolean(document.querySelector('main#main')),
            footer: Boolean(document.querySelector('footer')),
            skipLink: Boolean(document.querySelector('a.skip-link[href="#main"]')),
          };

          const paper = styles.getPropertyValue('--color-paper').trim();
          const paper2 = styles.getPropertyValue('--color-paper-2').trim();
          const ink = styles.getPropertyValue('--color-ink').trim();
          const ink2 = styles.getPropertyValue('--color-ink-2').trim();
          const muted = styles.getPropertyValue('--color-muted').trim();
          const accent = styles.getPropertyValue('--color-accent').trim();
          const accentInk = styles.getPropertyValue('--color-accent-ink').trim();

          const contrast = {
            inkOnPaper: Number(contrastRatio(ink, paper).toFixed(2)),
            ink2OnPaper2: Number(contrastRatio(ink2, paper2).toFixed(2)),
            mutedOnPaper: Number(contrastRatio(muted, paper).toFixed(2)),
            accentInkOnAccent: Number(contrastRatio(accentInk, accent).toFixed(2)),
          };

          const blurViolations: string[] = [];
          const clipTextViolations: string[] = [];
          const pureBlackWhiteViolations: string[] = [];

          for (const el of Array.from(document.querySelectorAll('*'))) {
            const st = getComputedStyle(el);
            const bf = st.backdropFilter || '';
            if (bf && bf !== 'none' && /blur/i.test(bf)) {
              blurViolations.push(`${el.tagName}.${el.className}: ${bf}`);
            }
            const bgClip = st.backgroundClip || st.webkitBackgroundClip || '';
            if (bgClip === 'text') {
              clipTextViolations.push(`${el.tagName}.${el.className}`);
            }
            const [cr, cg, cb, ca] = toRgba(st.color);
            if (ca === 255 && cr === 255 && cg === 255 && cb === 255) {
              pureBlackWhiteViolations.push(`${el.tagName}: pure #fff text`);
            }
            const [br, bg, bb, ba] = toRgba(st.backgroundColor);
            if (ba === 255 && br === 0 && bg === 0 && bb === 0) {
              pureBlackWhiteViolations.push(`${el.tagName}: pure #000 bg`);
            }
          }

          const loadedFonts = Array.from(document.fonts)
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family.replace(/^["']|["']$/g, ''));

          const dividers = Array.from(document.querySelectorAll('.anikka-divider')).map((el) =>
            Math.round(el.getBoundingClientRect().top),
          );
          const stackedDividers: Array<[number, number]> = [];
          for (let i = 1; i < dividers.length; i += 1) {
            if (Math.abs(dividers[i] - dividers[i - 1]) < 120) {
              stackedDividers.push([dividers[i - 1], dividers[i]]);
            }
          }

          // Check single-row filter bars at 1280px
          const skillFilterRows = new Set(
            Array.from(
              document.querySelectorAll('[aria-label="Фильтр умений по назначению"] button'),
            ).map((el) => Math.round(el.getBoundingClientRect().top / 12)),
          ).size;
          const tipFilterRows = new Set(
            Array.from(
              document.querySelectorAll(
                '[aria-label="Фильтр рейдовых советов по категории"] button',
              ),
            ).map((el) => Math.round(el.getBoundingClientRect().top / 12)),
          ).size;

          return {
            lang,
            h1Count,
            activeNavText,
            landmarks,
            accent,
            paper,
            contrast,
            blurViolations,
            clipTextViolations,
            pureBlackWhiteViolations,
            loadedFonts: Array.from(new Set(loadedFonts)),
            stackedDividers,
            skillFilterRows,
            tipFilterRows,
          };
        });

      const rsAudit = await measureSpecAudit();
      expect(rsAudit.lang).toBe('ru');
      expect(rsAudit.h1Count).toBe(1);
      expect(rsAudit.activeNavText).toBe('Сборка');
      expect(rsAudit.landmarks).toEqual({
        header: true,
        nav: true,
        main: true,
        footer: true,
        skipLink: true,
      });
      expect(rsAudit.blurViolations, 'Hallmark: backdrop-filter blur').toEqual([]);
      expect(rsAudit.clipTextViolations, 'Hallmark: background-clip: text').toEqual([]);
      expect(rsAudit.pureBlackWhiteViolations, 'Hallmark Gate 7a/7b: pure #000/#fff').toEqual([]);
      expect(rsAudit.stackedDividers, 'Duplicate consecutive .anikka-divider').toEqual([]);
      expect(rsAudit.skillFilterRows, 'Skills filter pills should sit on 1 row').toBe(1);
      expect(rsAudit.tipFilterRows, 'RaidTips filter pills should sit on 1 row').toBe(1);

      expect(rsAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(rsAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      if (!ALLOW_OFFLINE_FONTS) {
        expect(rsAudit.loadedFonts).toEqual(
          expect.arrayContaining(['Alegreya', 'Golos Text', 'JetBrains Mono']),
        );
      }

      // Switch to SA (eo) via Navbar switcher and verify dynamic token switch + contrast
      await page
        .locator('header')
        .getByRole('button', { name: /Путь Отрешения \(SA\)/ })
        .click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      const eoAudit = await measureSpecAudit();

      expect(eoAudit.accent).not.toBe(rsAudit.accent);
      expect(eoAudit.paper).not.toBe(rsAudit.paper);
      expect(eoAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(eoAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      // Keyboard Tab focus-visible outline check
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focusCheck = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active) return null;
        const st = getComputedStyle(active);
        return {
          tag: active.tagName,
          outlineStyle: st.outlineStyle,
          outlineWidth: parseFloat(st.outlineWidth) || 0,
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

  test('8. Visual Screenshot Capture for v3 QA Review (1280x800 & 375x812)', async ({
    browser,
  }) => {
    test.skip(!SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture visual verification screenshots');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (EXTRA_SCREENSHOT_DIR) {
      fs.mkdirSync(EXTRA_SCREENSHOT_DIR, { recursive: true });
    }

    // 1. RS 111: Navbar dual switcher + Hero + Relic Engravings + T4 Polish Lines + Evolution 140
    const rs111Run = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rs111Run.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(rs111Run.page);
      await revealAndLoadAllImages(rs111Run.page);

      await rs111Run.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(rs111Run.page);
      await rs111Run.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v3-rs-navbar-sheet-1280x800.png'),
        fullPage: false,
      });

      // Minimalist Core Matrix & Raid Tips
      await rs111Run.page.evaluate(() => {
        const el = document.getElementById('cores-heading');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rs111Run.page);
      await rs111Run.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v3-minimal-sections-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        // Extra frame: Raid Tips & Footer
        await rs111Run.page.evaluate(() => {
          const el = document.getElementById('raid-tips-heading');
          if (el) {
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(rs111Run.page);
        await rs111Run.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v3-raid-tips-1280x800.png'),
          fullPage: false,
        });

        // Extra frame: RS 111 Breakpoint Calculator & Cooldowns table
        await rs111Run.page.evaluate(() => {
          const tbl = document.querySelector('#calculator table');
          const panel = tbl?.closest('.anikka-panel');
          if (panel) {
            const top = Math.max(0, panel.getBoundingClientRect().top + window.scrollY - 76);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(rs111Run.page);
        await rs111Run.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v3-rs-cooldowns-table-1280x800.png'),
          fullPage: false,
        });
      }

      rs111Run.collectors.assertClean('screenshots-rs-111');
    } finally {
      await rs111Run.context.close();
    }

    // 2. RS 333: Actualized 3-state RS Hype simulator + Rotation with Adrenaline stacks & Предназначение
    const rs333Run = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rs333Run.page.goto(`${BASE_URL}/#rs-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(rs333Run.page);
      await revealAndLoadAllImages(rs333Run.page);

      // Select step 7 so inspector showcases 6/6 Adrenaline + active Предназначение proc
      const pills = rs333Run.page
        .locator('#rotation-timeline')
        .getByRole('group', {
          name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
        })
        .getByRole('button');
      await pills.nth(6).click();

      await rs333Run.page.evaluate(() => {
        const el = document.getElementById('hype');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rs333Run.page);
      await rs333Run.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v3-rs-hype-rotation-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        await rs333Run.page.evaluate(() => {
          const el = document.getElementById('rotation-timeline');
          if (el) {
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(rs333Run.page);
        await rs333Run.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v3-rs-rotation-inspector-1280x800.png'),
          fullPage: false,
        });
      }

      rs333Run.collectors.assertClean('screenshots-rs-333');
    } finally {
      await rs333Run.context.close();
    }

    // 3. SA 222: 30 000 Shen simulator + minimal Breakpoint Calculator with fixed cooldowns
    const eo222Run = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await eo222Run.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(eo222Run.page);
      await revealAndLoadAllImages(eo222Run.page);

      // Frame SA 30 000 Shen simulator
      await eo222Run.page.evaluate(() => {
        const el = document.getElementById('hype');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(eo222Run.page);
      await eo222Run.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v3-eo-shen-calc-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        // Extra frame: SA 222 Cooldowns table directly framed
        await eo222Run.page.evaluate(() => {
          const tbl = document.querySelector('#calculator table');
          const panel = tbl?.closest('.anikka-panel');
          if (panel) {
            const top = Math.max(0, panel.getBoundingClientRect().top + window.scrollY - 76);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(eo222Run.page);
        await eo222Run.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v3-eo-cooldowns-table-1280x800.png'),
          fullPage: false,
        });

        // Extra frame: SA 222 Build Sheet (Jade theme check)
        await eo222Run.page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
        );
        await waitForStableApp(eo222Run.page);
        await eo222Run.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v3-eo-navbar-sheet-1280x800.png'),
          fullPage: false,
        });
      }

      eo222Run.collectors.assertClean('screenshots-eo-222');
    } finally {
      await eo222Run.context.close();
    }

    // 4. Mobile 375x812 responsive check
    const mobRun = await openIsolatedContext(browser, {
      width: 375,
      height: 812,
      hasTouch: true,
    });
    try {
      await mobRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mobRun.page);
      await revealAndLoadAllImages(mobRun.page);

      await mobRun.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(mobRun.page);
      await mobRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v3-mobile-375x812.png'),
        fullPage: false,
      });

      mobRun.collectors.assertClean('screenshots-mobile');
    } finally {
      await mobRun.context.close();
    }
  });
});
