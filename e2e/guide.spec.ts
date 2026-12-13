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

test.describe('Lost Ark RU Soulfist v2 Minimalist Full-Build Sheet — E2E & Hallmark Verification', () => {
  test('1. All 6 builds: zero broken images, zero NaN, and ALL 11 T4 Gems render loaded skill + gem icons', async ({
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

          // Critical Skill-Icon check on ALL 11 Gem tiles inside "Самоцветы Т4"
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
            hasNaN,
            hasInfinity,
            gemTileCount: gemTiles.length,
            gemTileChecks,
          };
        });

        expect(
          audit.totalImages,
          `[${item.hash}] should render full art + icon set`,
        ).toBeGreaterThanOrEqual(45);
        expect(audit.hasHeroArt, `[${item.hash}] hero key art missing`).toBe(true);
        expect(audit.hasStanceRs, `[${item.hash}] RS stance banner missing`).toBe(true);
        expect(audit.hasStanceEo, `[${item.hash}] EO/SA stance banner missing`).toBe(true);
        expect(audit.broken, `[${item.hash}] broken images detected`).toEqual([]);
        expect(audit.hasNaN, `[${item.hash}] NaN found in rendered DOM`).toBe(false);
        expect(audit.hasInfinity, `[${item.hash}] Infinity found in rendered DOM`).toBe(false);

        // Assert ALL 11 gem tiles pair a loaded skill icon + loaded T4 gem badge
        expect(audit.gemTileCount, `[${item.hash}] must render 11 T4 gem tiles`).toBe(11);
        for (const tile of audit.gemTileChecks) {
          expect(
            tile.hasLoadedSkillIcon,
            `[${item.hash}] Gem tile #${tile.index} ("${tile.text}") missing loaded icons/skills/ image (got ${tile.skillSrc})`,
          ).toBe(true);
          expect(
            tile.hasLoadedGemBadge,
            `[${item.hash}] Gem tile #${tile.index} ("${tile.text}") missing loaded icons/gems/ badge (got ${tile.gemSrc})`,
          ).toBe(true);
        }

        collectors.assertClean(item.hash);
      } finally {
        await context.close();
      }
    }
  });

  test('2. Strictly 111 / 222 / 333 (zero "База"), legacy #rs-base/#eo-base redirect, RU/RU+EN & Glossary', async ({
    browser,
  }) => {
    // 2a. Visiting legacy #rs-base normalizes cleanly to #rs-111
    const legacyRs = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await legacyRs.page.goto(`${BASE_URL}/#rs-base`, { waitUntil: 'networkidle' });
      await waitForStableApp(legacyRs.page);
      await expect(legacyRs.page.locator('html')).toHaveAttribute('data-spec', 'rs');
      await expect.poll(() => new URL(legacyRs.page.url()).hash).toBe('#rs-111');
      await expect(legacyRs.page).toHaveTitle(/Воплощение Силы.*Ядра 111/);
      legacyRs.collectors.assertClean('legacy-rs-base');
    } finally {
      await legacyRs.context.close();
    }

    // 2b. Visiting legacy #eo-base normalizes cleanly to #eo-111
    const legacyEo = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await legacyEo.page.goto(`${BASE_URL}/#eo-base`, { waitUntil: 'networkidle' });
      await waitForStableApp(legacyEo.page);
      await expect(legacyEo.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(legacyEo.page.url()).hash).toBe('#eo-111');
      await expect(legacyEo.page).toHaveTitle(/Путь Отрешения.*Ядра 111/);
      legacyEo.collectors.assertClean('legacy-eo-base');
    } finally {
      await legacyEo.context.close();
    }

    // 2c. Main interactive flow: strictly 111/222/333 everywhere, zero "База", RU/EN toggle, Glossary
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

      // Core switcher has strictly 3 tabs: 111, 222, 333 (NO "База")
      const coreTablist = page.getByRole('tablist', {
        name: 'Выбор набора ядер Созвездий А.Р.К.',
      });
      await expect(coreTablist.getByRole('tab')).toHaveCount(3);
      await expect(coreTablist.getByRole('tab')).toHaveText(['111', '222', '333']);

      // Assert NO "База" button/tab exists in Hero, CoreSwitcher, Matrix, or Footer
      await expect(page.locator('#overview').getByRole('tab', { name: /База/i })).toHaveCount(0);
      await expect(page.locator('#overview').getByRole('button', { name: /База/i })).toHaveCount(0);
      await expect(page.locator('#cores').getByRole('button', { name: /База/i })).toHaveCount(0);
      await expect(page.locator('footer').getByRole('button', { name: /База/i })).toHaveCount(0);

      // Footer quick-jump has 3 RS buttons + 3 SA buttons = 6 core buttons (111/222/333)
      const footerCoreButtons = page
        .locator('footer button')
        .filter({ hasText: /^(111|222|333)$/ });
      await expect(footerCoreButtons).toHaveCount(6);

      // Switch to SA (eo) and core 222, then 333
      await page.locator('#stance-tab-eo').click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-111');

      await coreTablist.getByRole('tab', { name: '222' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-222');
      await expect(page).toHaveTitle(/Путь Отрешения.*Ядра 222/);

      await coreTablist.getByRole('tab', { name: '333' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#eo-333');
      await expect(page).toHaveTitle(/Путь Отрешения.*Ядра 333/);

      // Switch back to RS 111
      await page.locator('#stance-tab-rs').click();
      await coreTablist.getByRole('tab', { name: '111' }).click();
      await expect.poll(() => new URL(page.url()).hash).toBe('#rs-111');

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

      collectors.assertClean('strict-cores-lang-glossary');
    } finally {
      await context.close();
    }
  });

  test('3. Asymmetric 2-column Full Build Sheet at 1280x800: Stats, Engravings, 2x4 Skills, 11 Gems, Right-rail Ark', async ({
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

      // Verify asymmetric 2-column geometry + 2x4 skills grid + compact right-rail Ark
      const sheetMetrics = await page.evaluate(() => {
        const hero = document.querySelector('#overview')?.getBoundingClientRect();
        const buildSheet = document.querySelector('#skills');
        const buildHeading = document.querySelector('#build-sheet-heading')?.getBoundingClientRect();
        const arkPassive = document.querySelector('#ark-passive')?.getBoundingClientRect();
        const arkGrid = document.querySelector('#ark-grid')?.getBoundingClientRect();

        const leftColumn = document
          .querySelector('#skills > .grid > div:first-child')
          ?.getBoundingClientRect();
        const rightColumn = document
          .querySelector('#skills > .grid > div:last-child')
          ?.getBoundingClientRect();

        // Check active nav indicator at scrollY=0 after full-page scroll
        const activeNavText =
          document.querySelector('header nav a[aria-current="location"]')?.textContent?.trim() ??
          '';

        // Check skill filter pills sit cleanly on 1 horizontal row at 1280px (zero orphan pill)
        const skillFilterTops = Array.from(
          document.querySelectorAll('[aria-label="Фильтр умений по назначению"] button'),
        ).map((el) => Math.round(el.getBoundingClientRect().top));
        const skillFilterRowCount = new Set(skillFilterTops.map((t) => Math.round(t / 12))).size;

        // Check raid-tips filter pills sit cleanly on 1 horizontal row at 1280px (zero orphan pill)
        const tipFilterTops = Array.from(
          document.querySelectorAll('[aria-label="Фильтр рейдовых советов по категории"] button'),
        ).map((el) => Math.round(el.getBoundingClientRect().top));
        const tipFilterRowCount = new Set(tipFilterTops.map((t) => Math.round(t / 12))).size;

        // Skills rows inside 2x4 grid
        const skillRows = Array.from(document.querySelectorAll('#skills article[role="button"]'));
        const rowLefts = Array.from(
          new Set(skillRows.map((el) => Math.round(el.getBoundingClientRect().left / 10) * 10)),
        );
        const skillsWithLevelAndTripods = skillRows.map((row) => {
          const skillImg = row.querySelector<HTMLImageElement>('img[src*="icons/skills/"]');
          const levelBadge = row.querySelector('[aria-label^="Уровень "]');
          const tripodChips = row.querySelectorAll('[title^="Ряд "]');
          const runeImg = row.querySelector<HTMLImageElement>('img[src*="icons/runes/"]');
          const inlineGems = row.querySelectorAll('img[src*="icons/gems/"]');
          return {
            hasSkillImg: Boolean(skillImg && skillImg.complete && skillImg.naturalWidth > 0),
            hasLevelBadge: Boolean(levelBadge?.textContent?.trim()),
            tripodCount: tripodChips.length,
            hasRuneImg: Boolean(runeImg && runeImg.complete && runeImg.naturalWidth > 0),
            inlineGemCount: inlineGems.length,
          };
        });

        return {
          heroHeight: Math.round(hero?.height ?? 0),
          buildHeadingTop: Math.round(buildHeading?.top ?? 0),
          leftColLeft: Math.round(leftColumn?.left ?? 0),
          leftColRight: Math.round(leftColumn?.right ?? 0),
          leftColWidth: Math.round(leftColumn?.width ?? 0),
          rightColLeft: Math.round(rightColumn?.left ?? 0),
          rightColWidth: Math.round(rightColumn?.width ?? 0),
          arkPassiveTop: Math.round(arkPassive?.top ?? 0),
          arkGridTop: Math.round(arkGrid?.top ?? 0),
          activeNavText,
          skillFilterRowCount,
          tipFilterRowCount,
          skillCount: skillRows.length,
          skillColumns: rowLefts.length,
          skillsWithLevelAndTripods,
          totalInlineGemsOnSkills: skillsWithLevelAndTripods.reduce(
            (sum, s) => sum + s.inlineGemCount,
            0,
          ),
        };
      });

      // Compact Hero allows Full Build Sheet to begin inside the 1280x800 fold
      expect(sheetMetrics.heroHeight, 'Hero should stay compact (~240-310px)').toBeLessThanOrEqual(
        340,
      );
      expect(
        sheetMetrics.buildHeadingTop,
        'Full Build Sheet heading must appear above 1280x800 fold',
      ).toBeLessThan(600);

      // Asymmetric 2-column layout: right column sits strictly to the right of left column (~62% / ~38%)
      expect(sheetMetrics.rightColLeft).toBeGreaterThanOrEqual(sheetMetrics.leftColRight);
      expect(sheetMetrics.leftColWidth).toBeGreaterThan(sheetMetrics.rightColWidth);
      expect(sheetMetrics.arkGridTop).toBeGreaterThan(sheetMetrics.arkPassiveTop);

      // Navbar highlights "Билд" at top of page & filter pill bars stay single-row at 1280px
      expect(
        sheetMetrics.activeNavText,
        'Sticky navbar must highlight "Билд" at top of page (scrollY=0)',
      ).toBe('Билд');
      expect(
        sheetMetrics.skillFilterRowCount,
        'Skills filter pills must stay on 1 row at 1280px (zero orphan pill)',
      ).toBe(1);
      expect(
        sheetMetrics.tipFilterRowCount,
        'RaidTips filter pills must stay on 1 row at 1280px (zero orphan pill)',
      ).toBe(1);

      // Iconic 2x4 Skills Grid: 8 skills arranged in 2 columns
      expect(sheetMetrics.skillCount).toBe(8);
      expect(sheetMetrics.skillColumns).toBe(2);
      expect(sheetMetrics.totalInlineGemsOnSkills).toBeGreaterThanOrEqual(8);
      for (const sk of sheetMetrics.skillsWithLevelAndTripods) {
        expect(sk.hasSkillImg).toBe(true);
        expect(sk.hasLevelBadge).toBe(true);
        expect(sk.tripodCount).toBeGreaterThanOrEqual(2);
        expect(sk.hasRuneImg).toBe(true);
      }

      // Interactive: Stats breakpoints disclosure + Engraving row expand & Escape close
      const skillsSection = page.locator('#skills');
      const bpBtn = skillsSection.getByRole('button', { name: /Пороги статов и браслет/ });
      await bpBtn.click();
      await expect(bpBtn).toHaveAttribute('aria-expanded', 'true');
      await expect(
        skillsSection.getByRole('region', { name: 'Ключевые пороги характеристик и браслета' }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(bpBtn).toHaveAttribute('aria-expanded', 'false');

      const engravingPanel = skillsSection
        .locator('.anikka-panel')
        .filter({ has: page.getByRole('heading', { name: 'Гравировки', exact: true }) });
      const firstEngravingBtn = engravingPanel.locator('ul button[aria-expanded]').first();
      await expect(engravingPanel.locator('ul > li')).toHaveCount(5);
      await firstEngravingBtn.click();
      await expect(firstEngravingBtn).toHaveAttribute('aria-expanded', 'true');
      const engRegion = engravingPanel.getByRole('region', { name: /^Подробности гравировки/ });
      await expect(engRegion).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(engRegion).toBeHidden();

      // Interactive: Skills filter pills + clicking a skill row opens & Escape closes Skill Inspector
      const counterFilter = skillsSection.getByRole('button', { name: /^Контратака/ });
      await counterFilter.click();
      await expect(counterFilter).toHaveAttribute('aria-pressed', 'true');
      const filteredCount = await skillsSection.locator('article[role="button"]').count();
      expect(filteredCount).toBeGreaterThanOrEqual(1);
      expect(filteredCount).toBeLessThan(8);

      await skillsSection.getByRole('button', { name: /^Все/ }).click();
      await expect(skillsSection.locator('article[role="button"]')).toHaveCount(8);

      const firstSkillRow = skillsSection.locator('article[role="button"]').first();
      await firstSkillRow.click();
      await expect(firstSkillRow).toHaveAttribute('aria-expanded', 'true');
      const skillInspector = skillsSection.getByRole('region', { name: /^Подробности умения/ });
      await expect(skillInspector).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(skillInspector).toBeHidden();
      await expect(firstSkillRow).toHaveAttribute('aria-expanded', 'false');

      // Interactive: Click a Gem tile in Самоцветы Т4 to expand & Escape close
      const gemsPanel = skillsSection
        .locator('.anikka-panel')
        .filter({ has: page.getByRole('heading', { name: 'Самоцветы Т4', exact: true }) });
      const firstGemTile = gemsPanel.locator('[role="button"][aria-expanded]').first();
      await firstGemTile.click();
      await expect(firstGemTile).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(firstGemTile).toHaveAttribute('aria-expanded', 'false');

      collectors.assertClean('full-build-sheet-1280');
    } finally {
      await context.close();
    }
  });

  test('4. Right-rail ArkPassiveSection & ArkGridSection: inline node expand, cores, threshold tabs & synergy', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Ark Passive compact card: all 3 branches visible simultaneously (Экспансия, Становление, Прогресс)
      const arkPassive = page.locator('#ark-passive');
      await arkPassive.scrollIntoViewIfNeeded();
      await expect(arkPassive).toContainText('Экспансия');
      await expect(arkPassive).toContainText('Становление');
      await expect(arkPassive).toContainText('Прогресс');

      const passiveNodeBtns = arkPassive.locator('ul button[aria-expanded]');
      const passiveCount = await passiveNodeBtns.count();
      expect(passiveCount).toBeGreaterThanOrEqual(8);

      // Click first node -> inline detail expands, Escape collapses
      const firstNode = passiveNodeBtns.first();
      await firstNode.click();
      await expect(firstNode).toHaveAttribute('aria-expanded', 'true');
      const firstDetailId = await firstNode.getAttribute('aria-controls');
      expect(firstDetailId).toBeTruthy();
      await expect(page.locator(`[id="${firstDetailId}"]`)).toBeVisible();

      // Click another node -> switches cleanly, then Escape collapses
      const thirdNode = passiveNodeBtns.nth(2);
      await thirdNode.click();
      await expect(thirdNode).toHaveAttribute('aria-expanded', 'true');
      await expect(firstNode).toHaveAttribute('aria-expanded', 'false');

      await page.keyboard.press('Escape');
      await expect(thirdNode).toHaveAttribute('aria-expanded', 'false');

      // Ark Grid compact card: 3 Order cores + 3 Chaos cores (6 rows total)
      const arkGrid = page.locator('#ark-grid');
      await arkGrid.scrollIntoViewIfNeeded();
      await expect(arkGrid).toContainText('Ядра Порядка');
      await expect(arkGrid).toContainText('Ядра Хаоса');

      const coreBtns = arkGrid.locator('ul button[aria-expanded]');
      await expect(coreBtns).toHaveCount(6);

      // Expand first Order core -> inspect 10P / 14P / 17P / 18–20P thresholds
      const firstOrderCore = coreBtns.first();
      await firstOrderCore.click();
      await expect(firstOrderCore).toHaveAttribute('aria-expanded', 'true');

      const thresholdGroup = arkGrid.getByRole('group', { name: 'Пороги очков Рунитов' });
      await expect(thresholdGroup).toBeVisible();
      const thresholdBtns = thresholdGroup.getByRole('button');
      const thresholdCount = await thresholdBtns.count();
      expect(thresholdCount).toBeGreaterThanOrEqual(4);

      for (let i = 1; i < thresholdCount; i += 1) {
        const btn = thresholdBtns.nth(i);
        await btn.click();
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
      }

      // Expand last Chaos core -> verify content, then Escape closes
      const lastChaosCore = coreBtns.last();
      await lastChaosCore.click();
      await expect(lastChaosCore).toHaveAttribute('aria-expanded', 'true');
      await expect(firstOrderCore).toHaveAttribute('aria-expanded', 'false');

      await page.keyboard.press('Escape');
      await expect(lastChaosCore).toHaveAttribute('aria-expanded', 'false');

      // Toggle collapsible Synergy + Pros/Cons disclosure
      const synergyBtn = arkGrid.getByRole('button', {
        name: /Синергия комплекта, плюсы и минусы/,
      });
      await expect(synergyBtn).toHaveAttribute('aria-expanded', 'false');
      await synergyBtn.click();
      await expect(synergyBtn).toHaveAttribute('aria-expanded', 'true');
      await expect(arkGrid).toContainText('Сильные стороны');
      await expect(arkGrid).toContainText('Риски и ограничения');

      collectors.assertClean('ark-passive-and-grid-minimal');
    } finally {
      await context.close();
    }
  });

  test('5. CoreComparisonMatrix: 3 builds (111/222/333), Все 6 сборок toggle & one-click activation', async ({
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

      // Default scope = Текущий спек (strictly 3 builds: 111, 222, 333)
      await expect(matrix.locator('article')).toHaveCount(3);
      await expect(matrix).not.toContainText('База');

      // Switch to Все 6 сборок
      await matrix.getByRole('tab', { name: 'Все 6 сборок' }).click();
      await expect(matrix.locator('article')).toHaveCount(6);

      // Click a build from the opposite spec (SA Путь Отрешения) to activate it
      const eoCard = matrix.locator('article').filter({ hasText: 'Путь Отрешения' }).first();
      await eoCard.getByRole('button', { name: /Выбрать\s+(111|222|333)/ }).click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(page.url()).hash).toMatch(/^#eo-(111|222|333)$/);

      collectors.assertClean('core-comparison-matrix-6');
    } finally {
      await context.close();
    }
  });

  test('6. HypeRotationSimulator (RS 200s Hype 3 + SA Shen Z-finishers + Rotation Timeline)', async ({
    browser,
  }) => {
    // Part A: RS Hype 3 200s Simulator & Rotation Timeline
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);

      const rotSection = rsRun.page.locator('#rotations');
      await rotSection.scrollIntoViewIfNeeded();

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

      // Rotation Timeline Player: Play/Pause, Reset, Next, ArrowRight/ArrowLeft scrub
      const playBtn = rotSection.getByRole('button', { name: 'Запуск' });
      await playBtn.click();
      const pauseBtn = rotSection.getByRole('button', { name: 'Пауза' });
      await expect(pauseBtn).toBeVisible();
      await pauseBtn.click();
      await expect(playBtn).toBeVisible();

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

      await expect(rotSection).toContainText('1200 / 3000');
      await rotSection.getByRole('button', { name: 'Обычное (+шэнь)' }).click();
      await expect(rotSection).toContainText('1720 / 3000');

      await rotSection.getByRole('button', { name: 'Полная шкала (III)' }).click();
      await expect(rotSection).toContainText('3000 / 3000');

      await rotSection.getByRole('button', { name: 'Удар Z (I)' }).click();
      await expect(rotSection.getByRole('button', { name: 'Удар Z (II)' })).toBeVisible();

      await rotSection.getByRole('button', { name: 'Удар Z (II)' }).click();
      await expect(rotSection.getByRole('button', { name: 'Удар Z (III)' })).toBeVisible();

      await rotSection.getByRole('button', { name: 'Удар Z (III)' }).click();
      await expect(rotSection).toContainText('0 / 3000');
      await expect(rotSection.getByRole('button', { name: 'Накопите шэнь для Z' })).toBeDisabled();

      saRun.collectors.assertClean('shen-simulator-sa');
    } finally {
      await saRun.context.close();
    }
  });

  test('7. BreakpointCalculator & RaidTipsSection: live math, zero NaN, and category filtering', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Breakpoint Calculator
      const calc = page.locator('#calculator');
      await calc.scrollIntoViewIfNeeded();

      const critReadout = calc.locator('div.font-tabular.text-3xl').first();
      const initialCritText = (await critReadout.innerText()).trim();

      const critInput = calc.getByLabel('Смертоносность', { exact: true });
      await critInput.fill('1200');
      await expect(critReadout).not.toHaveText(initialCritText);

      const cdSelect = calc.getByLabel(/Предвечного огня/);
      const firstCdCell = calc.locator('table tbody tr').first().locator('td').nth(3);
      const beforeGemCd = (await firstCdCell.innerText()).trim();
      await cdSelect.selectOption('10');
      await expect(calc).toContainText('КД-камень ур. 10');
      await expect(firstCdCell).not.toHaveText(beforeGemCd);

      const synGroup = calc.getByRole('group', { name: 'Крит-синергия группы' });
      const beforeSynCrit = (await critReadout.innerText()).trim();
      await synGroup.getByRole('button', { name: '+20% (2)' }).click();
      await expect(critReadout).not.toHaveText(beforeSynCrit);

      const feastBtn = calc.getByRole('button', { name: 'Пир (+5% ск.)' });
      const wasPressed = await feastBtn.getAttribute('aria-pressed');
      await feastBtn.click();
      await expect(feastBtn).toHaveAttribute('aria-pressed', wasPressed === 'true' ? 'false' : 'true');

      const calcText = await calc.innerText();
      expect(calcText).not.toMatch(/\bNaN\b|\bInfinity\b/);

      // Raid Tips Section
      const tips = page.locator('#raid-tips');
      await tips.scrollIntoViewIfNeeded();

      const allCount = await tips.locator('article').count();
      expect(allCount).toBeGreaterThanOrEqual(4);

      const filterBar = tips.getByRole('group', {
        name: 'Фильтр рейдовых советов по категории',
      });
      const mistakesBtn = filterBar.getByRole('button', { name: /^Ошибки/ });
      await mistakesBtn.click();
      await expect(mistakesBtn).toHaveAttribute('aria-pressed', 'true');

      const mistakesCount = await tips.locator('article').count();
      expect(mistakesCount).toBeGreaterThanOrEqual(1);
      expect(mistakesCount).toBeLessThan(allCount);

      await filterBar.getByRole('button', { name: /^Все/ }).click();
      await expect(tips.locator('article')).toHaveCount(allCount);

      collectors.assertClean('calculator-and-raid-tips');
    } finally {
      await context.close();
    }
  });

  test('8. Zero horizontal overflow & responsive layout across 320/375/768/1280/1440/1920px in RS and SA', async ({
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
            const wrappedDesktopNav = Array.from(document.querySelectorAll('header nav a'))
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return false;
                const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
                return r.height > lh * 1.9;
              })
              .map((el) => el.textContent?.trim() ?? '');

            // Check ultrawide max-width cap on main build sheet (Hallmark Gate 44d)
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
              `[${spec}/${vp.name}] Wrapped desktop nav links`,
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

  test('9. Hallmark runtime DOM audit (no blur/text-clip/pure #000/#fff, zero duplicate dividers, fonts, contrast, focus ring)', async ({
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

          return {
            lang,
            h1Count,
            landmarks,
            accent,
            paper,
            contrast,
            blurViolations,
            clipTextViolations,
            pureBlackWhiteViolations,
            loadedFonts: Array.from(new Set(loadedFonts)),
            stackedDividers,
          };
        });

      const rsAudit = await measureSpecAudit();
      expect(rsAudit.lang).toBe('ru');
      expect(rsAudit.h1Count).toBe(1);
      expect(rsAudit.landmarks).toEqual({
        header: true,
        nav: true,
        main: true,
        footer: true,
        skipLink: true,
      });
      expect(rsAudit.blurViolations, 'Hallmark violation: backdrop-filter blur').toEqual([]);
      expect(rsAudit.clipTextViolations, 'Hallmark violation: background-clip: text').toEqual([]);
      expect(
        rsAudit.pureBlackWhiteViolations,
        'Hallmark Gate 7a/7b: pure #000 or #fff detected',
      ).toEqual([]);
      expect(
        rsAudit.stackedDividers,
        'Duplicate consecutive .anikka-divider elements stacked within 120px',
      ).toEqual([]);

      // WCAG AA contrast thresholds in RS
      expect(rsAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(rsAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      if (!ALLOW_OFFLINE_FONTS) {
        expect(rsAudit.loadedFonts).toEqual(
          expect.arrayContaining(['Alegreya', 'Golos Text', 'JetBrains Mono']),
        );
      }

      // Switch to SA (eo) and verify dynamic token switch + contrast
      await page.locator('#stance-tab-eo').click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      const eoAudit = await measureSpecAudit();

      expect(eoAudit.accent).not.toBe(rsAudit.accent);
      expect(eoAudit.paper).not.toBe(rsAudit.paper);
      expect(eoAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(eoAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      // Verify keyboard Tab focus-visible outline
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

  test('10. Visual Screenshot Capture for v2 Minimalist Review (1280x800 & 375x812)', async ({
    browser,
  }) => {
    test.skip(!SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture visual verification screenshots');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (EXTRA_SCREENSHOT_DIR) {
      fs.mkdirSync(EXTRA_SCREENSHOT_DIR, { recursive: true });
    }

    // 1. RS 111 Desktop 1280x800 views
    const rsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rsRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsRun.page);
      await revealAndLoadAllImages(rsRun.page);

      // 1a. Compact Hero + upper Full Build Sheet on RS 111
      await rsRun.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v2-rs-build-sheet-1280x800.png'),
        fullPage: false,
      });

      // 1b. 2x4 Skills Grid + 11 Gems with Skill Icons + Right-rail Ark Passive & Ark Grid
      await rsRun.page.evaluate(() => {
        const heading = Array.from(document.querySelectorAll('#skills h3')).find(
          (h) => h.textContent?.trim() === 'Навыки и самоцветы',
        );
        const card = heading?.closest('.anikka-panel');
        if (card) {
          const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 76);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v2-rs-skills-gems-1280x800.png'),
        fullPage: false,
      });

      // 1c. Minimalist Simulator & Breakpoint Calculator view
      await rsRun.page.evaluate(() => {
        const el = document.getElementById('rotations');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 68);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rsRun.page);
      await rsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v2-sim-calc-1280x800.png'),
        fullPage: false,
      });

      // Optional extra diagnostic frames for thorough visual review
      if (EXTRA_SCREENSHOT_DIR) {
        const extraTargets: Array<{ name: string; fn: () => void }> = [
          {
            name: 'v2-rs-gems-arkgrid-1280x800.png',
            fn: () => {
              const heading = Array.from(document.querySelectorAll('#skills h3')).find(
                (h) => h.textContent?.trim() === 'Самоцветы Т4',
              );
              const card = heading?.closest('.anikka-panel');
              if (card) {
                const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 220);
                window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
              }
            },
          },
          {
            name: 'v2-rs-cores-1280x800.png',
            fn: () => {
              const el = document.getElementById('cores-heading');
              if (el) {
                const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 84);
                window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
              }
            },
          },
          {
            name: 'v2-rs-calculator-1280x800.png',
            fn: () => {
              const el = document.getElementById('calculator-heading');
              if (el) {
                const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 84);
                window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
              }
            },
          },
          {
            name: 'v2-rs-raid-tips-footer-1280x800.png',
            fn: () => {
              const el = document.getElementById('raid-tips-heading');
              if (el) {
                const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 84);
                window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
              }
            },
          },
        ];

        for (const target of extraTargets) {
          await rsRun.page.evaluate(target.fn);
          await waitForStableApp(rsRun.page);
          await rsRun.page.screenshot({
            path: path.join(EXTRA_SCREENSHOT_DIR, target.name),
            fullPage: false,
          });
        }
      }

      rsRun.collectors.assertClean('screenshots-rs-v2');
    } finally {
      await rsRun.context.close();
    }

    // 2. EO/SA 222 Jade Minimalist Full Build Sheet 1280x800
    const eoRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await eoRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(eoRun.page);
      await revealAndLoadAllImages(eoRun.page);

      await eoRun.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(eoRun.page);
      await eoRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v2-eo-build-sheet-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        await eoRun.page.evaluate(() => {
          const heading = Array.from(document.querySelectorAll('#skills h3')).find(
            (h) => h.textContent?.trim() === 'Навыки и самоцветы',
          );
          const card = heading?.closest('.anikka-panel');
          if (card) {
            const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 76);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(eoRun.page);
        await eoRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v2-eo-skills-gems-1280x800.png'),
          fullPage: false,
        });
      }

      eoRun.collectors.assertClean('screenshots-eo-v2');
    } finally {
      await eoRun.context.close();
    }

    // 3. Mobile 375x812 responsive check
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
        path: path.join(SCREENSHOT_DIR, 'v2-mobile-375x812.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        await mobRun.page.evaluate(() => {
          const heading = Array.from(document.querySelectorAll('#skills h3')).find(
            (h) => h.textContent?.trim() === 'Самоцветы Т4',
          );
          const card = heading?.closest('.anikka-panel');
          if (card) {
            const top = Math.max(0, card.getBoundingClientRect().top + window.scrollY - 76);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(mobRun.page);
        await mobRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v2-mobile-gems-375x812.png'),
          fullPage: false,
        });
      }

      mobRun.collectors.assertClean('screenshots-mobile-v2');
    } finally {
      await mobRun.context.close();
    }
  });
});
